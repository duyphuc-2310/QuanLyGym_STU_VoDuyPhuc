import { Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { BookingStatus, Role, ScheduleStatus, ScheduleType } from '@prisma/client';

// Helper so sánh khung giờ dạng 'HH:mm'
export const isTimeOverlap = (startA: string, endA: string, startB: string, endB: string): boolean => {
  return startA < endB && endA > startB;
};

export const getPtSchedules = async (req: AuthRequest, res: Response) => {
  try {
    const { ptId, scheduleType, status } = req.query;

    const whereClause: any = {
      ...(scheduleType && { scheduleType: scheduleType as ScheduleType }),
      ...(status && { status: status as ScheduleStatus }),
    };

    if (req.user?.role === Role.PT && !ptId) {
      whereClause.ptId = req.user.id;
    } else if (ptId) {
      whereClause.ptId = parseInt(String(ptId));
    }

    const schedules = await prisma.ptSchedule.findMany({
      where: whereClause,
      include: {
        pt: { select: { id: true, fullName: true, phone: true } },
        approver: { select: { id: true, fullName: true } },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    return res.json({ success: true, data: schedules });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-13 Bước 1: Admin phân ca làm việc cố định theo tuần (WORK_SHIFT, status = APPROVED)
 */
export const assignWorkShiftByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { ptId, dayOfWeek, startTime, endTime, reason } = req.body;

    if (!ptId || !dayOfWeek || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin bắt buộc: ptId, dayOfWeek (2..8), startTime, endTime.',
      });
    }

    const dayNum = parseInt(String(dayOfWeek));
    if (isNaN(dayNum) || dayNum < 2 || dayNum > 8) {
      return res.status(400).json({
        success: false,
        message: 'Thứ trong tuần (day_of_week) phải nằm trong khoảng [2..8].',
      });
    }

    if (String(startTime) >= String(endTime)) {
      return res.status(400).json({
        success: false,
        message: 'Khung giờ không hợp lệ: giờ bắt đầu (start_time) phải nhỏ hơn giờ kết thúc (end_time)!',
      });
    }

    const shift = await prisma.ptSchedule.create({
      data: {
        ptId: parseInt(String(ptId)),
        scheduleType: ScheduleType.WORK_SHIFT,
        dayOfWeek: dayNum,
        startTime: String(startTime),
        endTime: String(endTime),
        reason: reason ? String(reason).trim() : 'Ca làm việc tuần do Admin phân công',
        status: ScheduleStatus.APPROVED,
        approvedBy: req.user!.id,
      },
      include: {
        pt: { select: { id: true, fullName: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đã phân ca làm việc tuần cho Huấn luyện viên thành công!',
      data: shift,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-13 Bước 2 & 3: PT gửi yêu cầu Báo bận (BUSY_BLOCK) hoặc Xin nghỉ phép (LEAVE_REQUEST)
 * Tự động kiểm tra các lịch hẹn CONFIRMED bị trùng để cảnh báo PT & Admin
 */
export const requestLeaveOrBusyBlock = async (req: AuthRequest, res: Response) => {
  try {
    const ptId = req.body.ptId && req.user!.role === Role.ADMIN ? parseInt(String(req.body.ptId)) : req.user!.id;
    const { scheduleType, specificDate, startTime, endTime, reason } = req.body;

    if (!specificDate || !startTime || !endTime) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chọn ngày cụ thể (specificDate), giờ bắt đầu và giờ kết thúc.',
      });
    }

    if (String(startTime) >= String(endTime)) {
      return res.status(400).json({
        success: false,
        message: 'Lỗi Validation (400): Giờ kết thúc (end_time) phải lớn hơn giờ bắt đầu (start_time)!',
      });
    }

    const reqType =
      scheduleType === ScheduleType.BUSY_BLOCK ? ScheduleType.BUSY_BLOCK : ScheduleType.LEAVE_REQUEST;
    const dateObj = new Date(specificDate);

    // Kiểm tra các buổi hẹn CONFIRMED trùng khung giờ xin nghỉ
    const sameDayConfirmed = await prisma.pTBooking.findMany({
      where: {
        ptId,
        bookingDate: dateObj,
        status: { in: [BookingStatus.CONFIRMED, BookingStatus.SCHEDULED] },
      },
      include: {
        member: { select: { fullName: true, phone: true } },
      },
    });

    const conflictingBookings = sameDayConfirmed.filter((b) =>
      isTimeOverlap(String(startTime), String(endTime), b.startTime, b.endTime)
    );

    const created = await prisma.ptSchedule.create({
      data: {
        ptId,
        scheduleType: reqType,
        specificDate: dateObj,
        startTime: String(startTime),
        endTime: String(endTime),
        reason: reason ? String(reason).trim() : null,
        status: ScheduleStatus.PENDING,
      },
      include: {
        pt: { select: { id: true, fullName: true } },
      },
    });

    return res.status(201).json({
      success: true,
      message:
        conflictingBookings.length > 0
          ? `Đã gửi đơn chờ duyệt! Cảnh báo: Có ${conflictingBookings.length} buổi tập CONFIRMED trùng giờ cần dời lịch trước khi Admin duyệt.`
          : 'Đã gửi yêu cầu báo bận / xin nghỉ phép thành công, đang chờ Admin phê duyệt!',
      data: created,
      conflictingBookings,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-13 Bước 4 & 5: Admin Phê duyệt (APPROVED) hoặc Từ chối (REJECTED) đơn nghỉ phép/báo bận
 * Chặn duyệt (409 Conflict) nếu còn lịch hẹn CONFIRMED trùng mà chưa dời lịch (trừ khi forceApprove = true)
 */
export const decidePtScheduleByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { decision, forceApprove } = req.body; // 'APPROVED' | 'REJECTED'

    if (decision !== ScheduleStatus.APPROVED && decision !== ScheduleStatus.REJECTED) {
      return res.status(400).json({
        success: false,
        message: 'Trạng thái quyết định phải là APPROVED hoặc REJECTED.',
      });
    }

    const schedule = await prisma.ptSchedule.findUnique({ where: { id: parseInt(id) } });
    if (!schedule) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy bản ghi lịch / đơn nghỉ phép.' });
    }

    if (decision === ScheduleStatus.APPROVED && schedule.specificDate && !forceApprove) {
      const sameDayConfirmed = await prisma.pTBooking.findMany({
        where: {
          ptId: schedule.ptId,
          bookingDate: schedule.specificDate,
          status: { in: [BookingStatus.CONFIRMED, BookingStatus.SCHEDULED] },
        },
        include: {
          member: { select: { fullName: true, phone: true } },
        },
      });

      const conflicts = sameDayConfirmed.filter((b) =>
        isTimeOverlap(schedule.startTime, schedule.endTime, b.startTime, b.endTime)
      );

      if (conflicts.length > 0) {
        return res.status(409).json({
          success: false,
          code: 'PT_HAS_CONFIRMED_BOOKINGS',
          message: `Không thể phê duyệt nghỉ phép: PT còn ${conflicts.length} lịch hẹn CONFIRMED bị trùng giờ cần thông báo dời lịch học viên trước!`,
          conflictingBookings: conflicts,
        });
      }
    }

    const updated = await prisma.ptSchedule.update({
      where: { id: schedule.id },
      data: {
        status: decision,
        approvedBy: req.user!.id,
      },
      include: {
        pt: { select: { id: true, fullName: true } },
        approver: { select: { id: true, fullName: true } },
      },
    });

    return res.json({
      success: true,
      message:
        decision === ScheduleStatus.APPROVED
          ? 'Đã phê duyệt (APPROVED) — Hệ thống tự động khóa các khung giờ tương ứng trên Cổng Hội Viên!'
          : 'Đã từ chối (REJECTED) yêu cầu nghỉ phép / báo bận.',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
