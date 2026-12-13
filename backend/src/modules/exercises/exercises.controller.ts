import { Request, Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { ExerciseDifficulty, MuscleGroup } from '@prisma/client';
import { FREE_EXERCISE_DB_VI } from '../../data/v4SeedCatalog.js';

export const getExercises = async (req: Request, res: Response) => {
  try {
    const { muscleGroup, difficulty, equipment, search, includeInactive } = req.query;

    const exercises = await prisma.exercise.findMany({
      where: {
        ...(includeInactive !== 'true' && { isActive: true }),
        ...(muscleGroup && { muscleGroup: muscleGroup as MuscleGroup }),
        ...(difficulty && { difficulty: difficulty as ExerciseDifficulty }),
        ...(equipment && { equipment: { contains: String(equipment) } }),
        ...(search && { name: { contains: String(search) } }),
      },
      orderBy: [{ muscleGroup: 'asc' }, { name: 'asc' }],
    });

    return res.json({
      success: true,
      count: exercises.length,
      data: exercises,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createExercise = async (req: AuthRequest, res: Response) => {
  try {
    const { externalId, name, muscleGroup, equipment, difficulty, instructions, imageUrl, videoUrl } = req.body;

    if (!name || !muscleGroup) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu trường bắt buộc: name, muscleGroup.',
      });
    }

    const created = await prisma.exercise.create({
      data: {
        externalId: externalId ? String(externalId).trim() : null,
        name: String(name).trim(),
        muscleGroup: muscleGroup as MuscleGroup,
        equipment: equipment ? String(equipment).trim() : 'Dumbbell',
        difficulty: (difficulty as ExerciseDifficulty) || ExerciseDifficulty.BEGINNER,
        instructions: instructions || null,
        imageUrl: imageUrl || null,
        videoUrl: videoUrl || null,
        createdBy: req.user?.id || null,
        isActive: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đã thêm bài tập mới vào kho bài tập chuẩn!',
      data: created,
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: 'Mã định danh external_id của bài tập đã tồn tại trong hệ thống!',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExercise = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, muscleGroup, equipment, difficulty, instructions, imageUrl, videoUrl, isActive } = req.body;

    const updated = await prisma.exercise.update({
      where: { id: parseInt(id) },
      data: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(muscleGroup !== undefined && { muscleGroup: muscleGroup as MuscleGroup }),
        ...(equipment !== undefined && { equipment }),
        ...(difficulty !== undefined && { difficulty: difficulty as ExerciseDifficulty }),
        ...(instructions !== undefined && { instructions }),
        ...(imageUrl !== undefined && { imageUrl }),
        ...(videoUrl !== undefined && { videoUrl }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return res.json({
      success: true,
      message: 'Cập nhật bài tập thành công!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const seedExercisesFromGithub = async (req: AuthRequest, res: Response) => {
  try {
    let syncedCount = 0;
    for (const ex of FREE_EXERCISE_DB_VI) {
      await prisma.exercise.upsert({
        where: { externalId: ex.externalId },
        update: {
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          equipment: ex.equipment,
          difficulty: ex.difficulty,
          instructions: ex.instructions,
          imageUrl: ex.imageUrl,
          videoUrl: ex.videoUrl,
          isActive: true,
        },
        create: {
          externalId: ex.externalId,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          equipment: ex.equipment,
          difficulty: ex.difficulty,
          instructions: ex.instructions,
          imageUrl: ex.imageUrl,
          videoUrl: ex.videoUrl,
          isActive: true,
        },
      });
      syncedCount++;
    }

    return res.json({
      success: true,
      message: `Đã đồng bộ chuẩn hóa ${syncedCount} bài tập từ Free Exercise DB (GitHub) thành công!`,
      syncedCount,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
