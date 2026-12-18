import { Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { BookingStatus, ScheduleStatus, ScheduleType } from '@prisma/client';
import { isTimeOverlap } from '../pt-schedules/ptSchedules.controller.js';

class ConflictError extends Error {
  statusCode = 409;
}

class ValidationError extends Error {
  statusCode = 400;
}

const ACTIVE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING_CONFIRM,
  BookingStatus.CONFIRMED,
  BookingStatus.SCHEDULED,
];

export const createPTBooking = async (req: AuthRequest, res: Response) => {
  try {
    const memberId = req.body.memberId ? parseInt(String(req.body.memberId)) : req.user!.id;
    const { membershipId, ptId, bookingDate, startTime, endTime, ptNote } = req.body;

    if (!membershipId || !ptId || !bookingDate || !startTime) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin bắt buộc: membershipId, ptId, bookingDate, startTime.',
      });
    }

    const dateObj = new Date(bookingDate);

    // Sử dụng Database Transaction + Row-level Locking (SELECT ... FOR UPDATE) chống Race Condition
    const newBooking = await prisma.$transaction(async (tx) => {
      // 1. Khóa dòng hợp đồng để kiểm tra remaining_sessions an toàn đồng thời
      await tx.$queryRaw`SELECT id, remaining_sessions FROM memberships WHERE id = ${parseInt(String(membershipId))} FOR UPDATE`;

      const membership = await tx.membership.findFirst({
        where: {
          id: parseInt(String(membershipId)),
          memberId,
          status: 'ACTIVE',
        },
      });

      if (!membership || membership.remainingSessions < 1) {
        throw new ValidationError('Gói tập không tồn tại hoặc đã hết số buổi tập kèm PT (remaining_sessions = 0).');
      }

      // 1b. UC-05 & Kịch bản 20: Kiểm tra khung giờ có trùng ca nghỉ phép / báo bận đã duyệt (pt_schedules) hay ngoài ca WORK_SHIFT
      const reqStart = String(startTime);
      const reqEnd = String(endTime || '19:00');
      const jsDay = dateObj.getDay(); // 0=CN, 1=T2..6=T7
      const dayOfWeek = jsDay === 0 ? 8 : jsDay + 1; // 2=T2..8=CN

      const approvedLeaveOrBusy = await tx.ptSchedule.findMany({
        where: {
          ptId: parseInt(String(ptId)),
          specificDate: dateObj,
          scheduleType: { in: [ScheduleType.LEAVE_REQUEST, ScheduleType.BUSY_BLOCK] },
          status: ScheduleStatus.APPROVED,
        },
      });

      const isBlockedByLeave = approvedLeaveOrBusy.some((s) =>
        isTimeOverlap(reqStart, reqEnd, s.startTime, s.endTime)
      );

      if (isBlockedByLeave) {
        throw new ConflictError(
          'Huấn luyện viên đã có lịch nghỉ phép hoặc báo bận đã được Admin phê duyệt trong khung giờ này!'
        );
      }

      const ptWorkShifts = await tx.ptSchedule.findMany({
        where: {
          ptId: parseInt(String(ptId)),
          scheduleType: ScheduleType.WORK_SHIFT,
          status: ScheduleStatus.APPROVED,
        },
      });

      if (ptWorkShifts.length > 0) {
        const dayShifts = ptWorkShifts.filter((s) => s.dayOfWeek === dayOfWeek);
        const insideShift = dayShifts.some((s) => reqStart >= s.startTime && reqEnd <= s.endTime);
        if (!insideShift) {
          throw new ConflictError(
            'Khung giờ đặt lịch nằm ngoài ca làm việc tuần (WORK_SHIFT) của Huấn luyện viên!'
          );
        }
      }

      // 2. Kiểm tra xung đột khung giờ của Huấn luyện viên (PENDING_CONFIRM / CONFIRMED)
      const conflictPT = await tx.pTBooking.findFirst({
        where: {
          ptId: parseInt(String(ptId)),
          bookingDate: dateObj,
          startTime: String(startTime),
          status: { in: ACTIVE_BOOKING_STATUSES },
        },
      });

      if (conflictPT) {
        throw new ConflictError('Khung giờ này của Huấn luyện viên đã có người đặt! Vui lòng chọn giờ khác.');
      }

      // 3. Kiểm tra Hội viên có bị trùng lịch cá nhân không
      const conflictMember = await tx.pTBooking.findFirst({
        where: {
          memberId,
          bookingDate: dateObj,
          startTime: String(startTime),
          status: { in: ACTIVE_BOOKING_STATUSES },
        },
      });

      if (conflictMember) {
        throw new ConflictError('Bạn đã có lịch tập khác trong khung giờ này.');
      }

      // 4. Tạo lịch tập ở trạng thái PENDING_CONFIRM (Chờ PT xác nhận trên Thời khóa biểu tuần)
      return tx.pTBooking.create({
        data: {
          membershipId: membership.id,
          memberId,
          ptId: parseInt(String(ptId)),
          bookingDate: dateObj,
          startTime: String(startTime),
          endTime: String(endTime || '19:00'),
          status: BookingStatus.PENDING_CONFIRM,
          ...(ptNote && { ptNote: String(ptNote) }),
        },
        include: {
          trainer: { select: { fullName: true, phone: true } },
          member: { select: { fullName: true, phone: true } },
        },
      });
    });

    return res.status(201).json({
      success: true,
      message: 'Đặt lịch tập thành công! Đang chờ Huấn luyện viên xác nhận.',
      data: newBooking,
    });
  } catch (error: any) {
    const code = error?.statusCode || 400;
    return res.status(code).json({ success: false, message: error.message });
  }
};

export const confirmPTBooking = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const updated = await prisma.$transaction(async (tx) => {
      const booking = await tx.pTBooking.findUnique({
        where: { id: parseInt(id) },
      });

      if (!booking) {
        throw new ValidationError('Lịch hẹn không tồn tại.');
      }

      // Kiểm tra chống trùng lịch cho PT trước khi xác nhận CONFIRMED
      const conflict = await tx.pTBooking.findFirst({
        where: {
          id: { not: booking.id },
          ptId: booking.ptId,
          bookingDate: booking.bookingDate,
          startTime: booking.startTime,
          status: { in: [BookingStatus.CONFIRMED, BookingStatus.SCHEDULED] },
        },
      });

      if (conflict) {
        throw new ConflictError('Khung giờ này bạn đã xác nhận dạy một học viên khác!');
      }

      return tx.pTBooking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.CONFIRMED },
      });
    });

    return res.json({
      success: true,
      message: 'Huấn luyện viên đã xác nhận lịch tập thành công!',
      data: updated,
    });
  } catch (error: any) {
    const code = error?.statusCode || 400;
    return res.status(code).json({ success: false, message: error.message });
  }
};

export const cancelPTBooking = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    const booking = await prisma.pTBooking.findUnique({
      where: { id: parseInt(id) },
      include: { membership: true },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Lịch tập không tồn tại.' });
    }

    if (booking.status === BookingStatus.COMPLETED) {
      return res.status(400).json({ success: false, message: 'Buổi tập đã hoàn thành, không thể hủy.' });
    }

    // UC-06: Kiểm tra mốc thời gian hủy trước >= 2 giờ (CANCELLED_ON_TIME) hay sát giờ < 2 giờ (CANCELLED_LATE)
    const [hourStr, minStr] = booking.startTime.split(':');
    const sessionStart = new Date(booking.bookingDate);
    sessionStart.setHours(parseInt(hourStr || '18'), parseInt(minStr || '0'), 0, 0);

    const hoursUntilStart = (sessionStart.getTime() - Date.now()) / (1000 * 60 * 60);
    const isOnTime = hoursUntilStart >= 2;
    const nextStatus = isOnTime ? BookingStatus.CANCELLED_ON_TIME : BookingStatus.CANCELLED_LATE;

    const result = await prisma.$transaction(async (tx) => {
      const cancelled = await tx.pTBooking.update({
        where: { id: booking.id },
        data: {
          status: nextStatus,
          ptNote: reason ? `[Hủy lịch]: ${reason}` : booking.ptNote,
        },
      });

      if (!isOnTime && booking.membership.remainingSessions > 0) {
        await tx.membership.update({
          where: { id: booking.membershipId },
          data: { remainingSessions: { decrement: 1 } },
        });
      }

      return cancelled;
    });

    return res.json({
      success: true,
      message: isOnTime
        ? 'Đã hủy lịch trước 02 giờ quy định (Không bị trừ buổi tập).'
        : 'Hủy lịch sát giờ (< 02 tiếng): Hệ thống ghi nhận CANCELLED_LATE và trừ 01 buổi tập theo quy định.',
      data: result,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const completePTBooking = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { ptNote } = req.body;

    const booking = await prisma.pTBooking.findUnique({
      where: { id: parseInt(id) },
      include: { membership: true },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Lịch tập không tồn tại.' });
    }

    if (booking.status === BookingStatus.COMPLETED) {
      return res.status(400).json({ success: false, message: 'Buổi tập này đã được xác nhận hoàn thành trước đó.' });
    }

    if (booking.membership.remainingSessions <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Hợp đồng của học viên đã hết buổi tập PT (remaining_sessions = 0).',
      });
    }

    // UC-07: Trừ 1 buổi tập trong hợp đồng khi hoàn thành bên trong Transaction
    const updated = await prisma.$transaction(async (tx) => {
      const completed = await tx.pTBooking.update({
        where: { id: booking.id },
        data: {
          status: BookingStatus.COMPLETED,
          completedAt: new Date(),
          ...(ptNote && { ptNote }),
        },
      });

      await tx.membership.update({
        where: { id: booking.membershipId },
        data: {
          remainingSessions: {
            decrement: 1,
          },
        },
      });

      return completed;
    });

    return res.json({
      success: true,
      message: 'Xác nhận hoàn thành buổi tập thành công và đã trừ 1 buổi tập của học viên!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getPTBookings = async (req: AuthRequest, res: Response) => {
  try {
    const { ptId, memberId, date, status } = req.query;

    const bookings = await prisma.pTBooking.findMany({
      where: {
        ...(ptId && { ptId: parseInt(String(ptId)) }),
        ...(memberId && { memberId: parseInt(String(memberId)) }),
        ...(status && { status: status as any }),
        ...(date && { bookingDate: new Date(String(date)) }),
      },
      include: {
        trainer: { select: { id: true, fullName: true, phone: true } },
        member: { select: { id: true, fullName: true, phone: true } },
        membership: { include: { package: true } },
      },
      orderBy: [{ bookingDate: 'asc' }, { startTime: 'asc' }],
    });

    return res.json({ success: true, data: bookings });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
