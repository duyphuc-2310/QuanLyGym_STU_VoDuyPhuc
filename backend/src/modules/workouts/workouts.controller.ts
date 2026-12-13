import { Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { Role, WorkoutPlanStatus } from '@prisma/client';
import { getIO } from '../../config/socket.js';

interface IncomingPlanItem {
  exerciseId: number;
  dayOfWeek: number;
  orderIndex?: number;
  sets: number;
  reps: string;
  targetWeightKg?: number | null;
  restSeconds?: number;
  ptInstruction?: string | null;
}

export const getWorkoutPlans = async (req: AuthRequest, res: Response) => {
  try {
    const { memberId, ptId, status } = req.query;

    const whereClause: any = {
      ...(status && { status: status as WorkoutPlanStatus }),
    };

    if (req.user!.role === Role.MEMBER) {
      whereClause.memberId = req.user!.id;
    } else {
      if (memberId) whereClause.memberId = parseInt(String(memberId));
      if (ptId) whereClause.ptId = parseInt(String(ptId));
    }

    const plans = await prisma.workoutPlan.findMany({
      where: whereClause,
      include: {
        member: { select: { id: true, fullName: true, phone: true } },
        pt: { select: { id: true, fullName: true, phone: true } },
        items: {
          include: { exercise: true },
          orderBy: [{ dayOfWeek: 'asc' }, { orderIndex: 'asc' }],
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const enriched = plans.map((plan) => {
      const totalItems = plan.items.length;
      const completedItems = plan.items.filter((i) => i.isCompleted).length;
      const completionRate = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
      return {
        ...plan,
        totalItems,
        completedItems,
        completionRate,
      };
    });

    return res.json({ success: true, data: enriched });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-12 & Mục 4.3.1: PT tạo & giao giáo án cá nhân hóa trong Transaction
 * Kiểm tra chặt chẽ: sets > 0, rest_seconds >= 0, day_of_week in [2..8], target_weight_kg >= 0, exercise_id tồn tại
 */
export const createAndAssignWorkoutPlan = async (req: AuthRequest, res: Response) => {
  try {
    const { memberId, title, goal, startDate, endDate, notes, items } = req.body;
    const ptId = req.body.ptId ? parseInt(String(req.body.ptId)) : req.user!.id;

    if (!memberId || !title || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn học viên (memberId), nhập tiêu đề giáo án (title) và ít nhất 01 bài tập.',
      });
    }

    // Validation thông số từng bài tập (Mục 4.3.1 & UC-12 4a)
    const parsedItems: IncomingPlanItem[] = [];
    for (let idx = 0; idx < items.length; idx++) {
      const raw = items[idx];
      const exerciseId = parseInt(String(raw.exerciseId));
      const dayOfWeek = parseInt(String(raw.dayOfWeek ?? 2));
      const sets = parseInt(String(raw.sets ?? 3));
      const restSeconds = parseInt(String(raw.restSeconds ?? 60));
      const targetWeightKg =
        raw.targetWeightKg !== undefined && raw.targetWeightKg !== null && raw.targetWeightKg !== ''
          ? parseFloat(String(raw.targetWeightKg))
          : null;

      if (!exerciseId || isNaN(exerciseId)) {
        return res.status(400).json({
          success: false,
          message: `Bài tập thứ ${idx + 1} thiếu mã bài tập (exercise_id).`,
        });
      }
      if (isNaN(sets) || sets <= 0) {
        return res.status(400).json({
          success: false,
          message: `Thông số không hợp lệ ở bài thứ ${idx + 1}: Số hiệp (sets) phải lớn hơn 0!`,
        });
      }
      if (isNaN(restSeconds) || restSeconds < 0) {
        return res.status(400).json({
          success: false,
          message: `Thông số không hợp lệ ở bài thứ ${idx + 1}: Thời gian nghỉ (rest_seconds) phải ≥ 0!`,
        });
      }
      if (isNaN(dayOfWeek) || dayOfWeek < 2 || dayOfWeek > 8) {
        return res.status(400).json({
          success: false,
          message: `Thông số không hợp lệ ở bài thứ ${idx + 1}: Thứ trong tuần (day_of_week) phải nằm trong đoạn [2..8]!`,
        });
      }
      if (targetWeightKg !== null && (isNaN(targetWeightKg) || targetWeightKg < 0)) {
        return res.status(400).json({
          success: false,
          message: `Thông số không hợp lệ ở bài thứ ${idx + 1}: Mức tạ mục tiêu (target_weight_kg) không được mang giá trị âm!`,
        });
      }

      parsedItems.push({
        exerciseId,
        dayOfWeek,
        orderIndex: raw.orderIndex ? parseInt(String(raw.orderIndex)) : idx + 1,
        sets,
        reps: String(raw.reps || '10-12').trim(),
        targetWeightKg,
        restSeconds,
        ptInstruction: raw.ptInstruction ? String(raw.ptInstruction).trim() : null,
      });
    }

    // Kiểm tra tất cả exercise_id tồn tại trong bảng exercises
    const uniqueExerciseIds = Array.from(new Set(parsedItems.map((i) => i.exerciseId)));
    const existingExercises = await prisma.exercise.findMany({
      where: { id: { in: uniqueExerciseIds } },
      select: { id: true },
    });

    if (existingExercises.length !== uniqueExerciseIds.length) {
      return res.status(400).json({
        success: false,
        message: 'Một hoặc nhiều bài tập (exercise_id) không tồn tại trong kho bài tập chuẩn!',
      });
    }

    // Lưu đồng bộ workout_plans & workout_plan_items bên trong Transaction ACID
    const createdPlan = await prisma.$transaction(async (tx) => {
      // Đóng các giáo án ACTIVE cũ của học viên này (chuyển sang ARCHIVED) để luôn rõ giáo án hiện hành
      await tx.workoutPlan.updateMany({
        where: {
          memberId: parseInt(String(memberId)),
          status: WorkoutPlanStatus.ACTIVE,
        },
        data: { status: WorkoutPlanStatus.ARCHIVED },
      });

      return tx.workoutPlan.create({
        data: {
          memberId: parseInt(String(memberId)),
          ptId,
          title: String(title).trim(),
          goal: goal ? String(goal).trim() : null,
          startDate: startDate ? new Date(startDate) : new Date(),
          endDate: endDate ? new Date(endDate) : null,
          status: WorkoutPlanStatus.ACTIVE,
          notes: notes ? String(notes).trim() : null,
          items: {
            create: parsedItems.map((item) => ({
              exerciseId: item.exerciseId,
              dayOfWeek: item.dayOfWeek,
              orderIndex: item.orderIndex || 1,
              sets: item.sets,
              reps: item.reps,
              targetWeightKg: item.targetWeightKg,
              restSeconds: item.restSeconds ?? 60,
              ptInstruction: item.ptInstruction,
            })),
          },
        },
        include: {
          member: { select: { id: true, fullName: true, phone: true } },
          pt: { select: { id: true, fullName: true, phone: true } },
          items: {
            include: { exercise: true },
            orderBy: [{ dayOfWeek: 'asc' }, { orderIndex: 'asc' }],
          },
        },
      });
    });

    try {
      const io = getIO();
      io.emit('workout_plan_assigned', {
        planId: createdPlan.id,
        memberId: createdPlan.memberId,
        title: createdPlan.title,
      });
    } catch {}

    return res.status(201).json({
      success: true,
      message: 'Đã lưu và giao giáo án cá nhân hóa cho học viên thành công!',
      data: createdPlan,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Kịch bản 19: Học viên tick hoàn thành bài tập & đồng bộ tỷ lệ % về Cổng PT
 */
export const toggleWorkoutItemComplete = async (req: AuthRequest, res: Response) => {
  try {
    const { itemId } = req.params;
    const { isCompleted } = req.body;

    const existing = await prisma.workoutPlanItem.findUnique({
      where: { id: parseInt(itemId) },
      include: { plan: true },
    });

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Mục bài tập không tồn tại.' });
    }

    const nextCompleted = isCompleted !== undefined ? Boolean(isCompleted) : !existing.isCompleted;

    const updatedItem = await prisma.workoutPlanItem.update({
      where: { id: existing.id },
      data: {
        isCompleted: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
      include: { exercise: true },
    });

    const allPlanItems = await prisma.workoutPlanItem.findMany({
      where: { planId: existing.planId },
    });
    const totalItems = allPlanItems.length;
    const completedItems = allPlanItems.filter((i) => i.isCompleted).length;
    const completionRate = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

    try {
      const io = getIO();
      io.emit('workout_progress_updated', {
        planId: existing.planId,
        memberId: existing.plan.memberId,
        ptId: existing.plan.ptId,
        itemId: updatedItem.id,
        isCompleted: updatedItem.isCompleted,
        completionRate,
      });
    } catch {}

    return res.json({
      success: true,
      message: nextCompleted
        ? `Đã đánh dấu hoàn thành bài tập! Tiến độ giáo án: ${completionRate}%`
        : 'Đã bỏ đánh dấu hoàn thành bài tập.',
      data: {
        item: updatedItem,
        totalItems,
        completedItems,
        completionRate,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
