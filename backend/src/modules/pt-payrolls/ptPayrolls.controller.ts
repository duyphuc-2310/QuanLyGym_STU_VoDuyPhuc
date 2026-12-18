import { Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { BookingStatus, PayrollStatus, Role } from '@prisma/client';

export const getPtPayrolls = async (req: AuthRequest, res: Response) => {
  try {
    const { ptId, monthYear, status } = req.query;

    const whereClause: any = {
      ...(monthYear && { monthYear: String(monthYear) }),
      ...(status && { status: status as PayrollStatus }),
    };

    if (req.user!.role === Role.PT) {
      whereClause.ptId = req.user!.id;
    } else if (ptId) {
      whereClause.ptId = parseInt(String(ptId));
    }

    const payrolls = await prisma.ptPayroll.findMany({
      where: whereClause,
      include: {
        pt: {
          select: {
            id: true,
            fullName: true,
            phone: true,
            ptProfile: { select: { ratingAvg: true, totalReviews: true, specialty: true } },
          },
        },
        approver: { select: { id: true, fullName: true } },
      },
      orderBy: [{ monthYear: 'desc' }, { ptId: 'asc' }],
    });

    return res.json({ success: true, data: payrolls });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-15 Bước 1-3 & Kịch bản 23: Admin tổng hợp tự động công dạy COMPLETED & tạo bảng lương DRAFT
 */
export const generateMonthlyPayrollsByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { monthYear } = req.body; // 'YYYY-MM', vd '2026-12'

    if (!monthYear || !/^\d{4}-\d{2}$/.test(String(monthYear))) {
      return res.status(400).json({
        success: false,
        message: 'Định dạng kỳ lương không hợp lệ! Vui lòng dùng YYYY-MM (vd: 2026-12).',
      });
    }

    const [yearNum, monthNum] = String(monthYear).split('-').map(Number);
    const startOfMonth = new Date(Date.UTC(yearNum, monthNum - 1, 1));
    const endOfMonth = new Date(Date.UTC(yearNum, monthNum, 0, 23, 59, 59));

    const trainers = await prisma.user.findMany({
      where: { role: Role.PT, status: 'ACTIVE' },
      include: { ptProfile: true },
    });

    const results = [];

    for (const pt of trainers) {
      const existing = await prisma.ptPayroll.findUnique({
        where: { ptId_monthYear: { ptId: pt.id, monthYear: String(monthYear) } },
      });

      // Không ghi đè nếu kỳ lương đã chi trả (PAID)
      if (existing && existing.status === PayrollStatus.PAID) {
        results.push(existing);
        continue;
      }

      const completedSessions = await prisma.pTBooking.count({
        where: {
          ptId: pt.id,
          status: BookingStatus.COMPLETED,
          bookingDate: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
      });

      const baseSalary = pt.ptProfile ? Number(pt.ptProfile.baseSalary) : 6000000;
      const ratePerSession = pt.ptProfile ? Number(pt.ptProfile.commissionRate) : 150000;
      const effectiveRate = ratePerSession < 100 ? 150000 : ratePerSession; // Hỗ trợ cả định mức VNĐ/buổi
      const commissionAmount = completedSessions * effectiveRate;
      const bonusAmount = existing ? Number(existing.bonusAmount) : 0;
      const deductionAmount = existing ? Number(existing.deductionAmount) : 0;
      const totalPay = Math.max(0, baseSalary + commissionAmount + bonusAmount - deductionAmount);

      const saved = await prisma.ptPayroll.upsert({
        where: { ptId_monthYear: { ptId: pt.id, monthYear: String(monthYear) } },
        update: {
          completedSessions,
          baseSalary,
          commissionAmount,
          totalPay,
        },
        create: {
          ptId: pt.id,
          monthYear: String(monthYear),
          completedSessions,
          baseSalary,
          commissionAmount,
          bonusAmount: 0,
          deductionAmount: 0,
          totalPay,
          status: PayrollStatus.DRAFT,
        },
        include: {
          pt: { select: { id: true, fullName: true } },
        },
      });

      results.push(saved);
    }

    return res.status(201).json({
      success: true,
      message: `Đã tổng hợp bảng lương kỳ ${monthYear} cho ${results.length} Huấn luyện viên!`,
      data: results,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-15 Bước 4 & 5 & Ngoại lệ 1a: Điều chỉnh thưởng/khấu trừ & duyệt/chốt PAID
 * Chặn sửa đổi (409 Conflict) khi bảng lương đã khóa sổ PAID
 */
export const updateOrFinalizePayrollByAdmin = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { bonusAmount, deductionAmount, status } = req.body;

    const existing = await prisma.ptPayroll.findUnique({ where: { id: parseInt(id) } });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy phiếu lương PT.' });
    }

    // Kịch bản 23: Khóa tuyệt đối sau khi PAID -> 409 Conflict
    if (existing.status === PayrollStatus.PAID) {
      return res.status(409).json({
        success: false,
        code: 'PAYROLL_ALREADY_PAID',
        message: 'Kỳ lương này đã xác nhận chi trả (PAID) và khóa sổ kế toán, không thể chỉnh sửa!',
      });
    }

    const nextBonus = bonusAmount !== undefined ? parseFloat(String(bonusAmount)) : Number(existing.bonusAmount);
    const nextDeduction =
      deductionAmount !== undefined ? parseFloat(String(deductionAmount)) : Number(existing.deductionAmount);

    if (isNaN(nextBonus) || nextBonus < 0 || isNaN(nextDeduction) || nextDeduction < 0) {
      return res.status(400).json({
        success: false,
        message: 'Lỗi Validation (400): Khoản thưởng (bonus_amount) và khấu trừ (deduction_amount) phải ≥ 0!',
      });
    }

    const totalPay = Math.max(
      0,
      Number(existing.baseSalary) + Number(existing.commissionAmount) + nextBonus - nextDeduction
    );

    const nextStatus = (status as PayrollStatus) || existing.status;

    const updated = await prisma.ptPayroll.update({
      where: { id: existing.id },
      data: {
        bonusAmount: nextBonus,
        deductionAmount: nextDeduction,
        totalPay,
        status: nextStatus,
        ...(nextStatus === PayrollStatus.APPROVED && { approvedBy: req.user!.id }),
        ...(nextStatus === PayrollStatus.PAID && {
          approvedBy: req.user!.id,
          paidAt: new Date(),
        }),
      },
      include: {
        pt: { select: { id: true, fullName: true } },
        approver: { select: { id: true, fullName: true } },
      },
    });

    return res.json({
      success: true,
      message:
        nextStatus === PayrollStatus.PAID
          ? `Đã chốt chi trả (PAID) phiếu lương kỳ ${updated.monthYear} — Tổng thực lĩnh ${Number(updated.totalPay).toLocaleString('vi-VN')} đ!`
          : 'Đã cập nhật phiếu lương PT thành công!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
