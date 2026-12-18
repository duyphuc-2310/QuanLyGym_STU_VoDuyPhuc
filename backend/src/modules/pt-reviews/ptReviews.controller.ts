import { Request, Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { BookingStatus } from '@prisma/client';

export const getPtReviews = async (req: Request, res: Response) => {
  try {
    const { ptId, memberId } = req.query;

    const reviews = await prisma.ptReview.findMany({
      where: {
        ...(ptId && { ptId: parseInt(String(ptId)) }),
        ...(memberId && { memberId: parseInt(String(memberId)) }),
      },
      include: {
        member: { select: { id: true, fullName: true } },
        pt: { select: { id: true, fullName: true } },
        booking: { select: { id: true, bookingDate: true, startTime: true, endTime: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, data: reviews });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-14 & Kịch bản 22: Hội viên chấm 1-5 sao & nhận xét sau buổi tập COMPLETED
 * Ràng buộc UNIQUE(booking_id) -> 409 Conflict nếu đánh giá trùng
 * Đồng thời tính lại AVG(rating) và COUNT(*) cập nhật pt_profiles trong 1 Transaction ACID
 */
export const submitPtReview = async (req: AuthRequest, res: Response) => {
  try {
    const memberId = req.user!.id;
    const { bookingId, rating, comment } = req.body;

    const parsedBookingId = parseInt(String(bookingId));
    const parsedRating = parseInt(String(rating));

    if (!parsedBookingId || isNaN(parsedBookingId)) {
      return res.status(400).json({ success: false, message: 'Thiếu mã buổi tập (bookingId).' });
    }

    if (isNaN(parsedRating) || parsedRating < 1 || parsedRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Điểm đánh giá sao (rating) phải là số nguyên trong khoảng [1..5]!',
      });
    }

    const booking = await prisma.pTBooking.findUnique({
      where: { id: parsedBookingId },
      include: { review: true },
    });

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy buổi tập.' });
    }

    if (booking.memberId !== memberId && req.user!.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'Bạn chỉ được phép đánh giá các buổi tập thuộc sở hữu của mình.',
      });
    }

    if (booking.status !== BookingStatus.COMPLETED) {
      return res.status(400).json({
        success: false,
        message: 'Chỉ được phép đánh giá sau khi buổi tập đã hoàn thành (COMPLETED)!',
      });
    }

    if (booking.review) {
      return res.status(409).json({
        success: false,
        code: 'REVIEW_ALREADY_EXISTS',
        message: 'Buổi tập này đã được đánh giá trước đó! Mỗi buổi tập chỉ được đánh giá 01 lần.',
      });
    }

    const result = await prisma.$transaction(async (tx) => {
      const review = await tx.ptReview.create({
        data: {
          bookingId: booking.id,
          memberId: booking.memberId,
          ptId: booking.ptId,
          rating: parsedRating,
          comment: comment ? String(comment).trim() : null,
        },
        include: {
          member: { select: { id: true, fullName: true } },
          pt: { select: { id: true, fullName: true } },
        },
      });

      const agg = await tx.ptReview.aggregate({
        where: { ptId: booking.ptId },
        _avg: { rating: true },
        _count: { id: true },
      });

      const newAvg = Number((agg._avg.rating || 5).toFixed(2));
      const newCount = agg._count.id;

      await tx.pTProfile.updateMany({
        where: { userId: booking.ptId },
        data: {
          ratingAvg: newAvg,
          totalReviews: newCount,
        },
      });

      return { review, ratingAvg: newAvg, totalReviews: newCount };
    });

    return res.status(201).json({
      success: true,
      message: `Cảm ơn bạn đã đánh giá ${parsedRating} sao! Điểm trung bình của PT đã cập nhật thành ${result.ratingAvg}/5 (${result.totalReviews} lượt).`,
      data: result,
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(409).json({
        success: false,
        code: 'REVIEW_ALREADY_EXISTS',
        message: 'Buổi tập này đã có bản ghi đánh giá trong hệ thống (UNIQUE booking_id)!',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};
