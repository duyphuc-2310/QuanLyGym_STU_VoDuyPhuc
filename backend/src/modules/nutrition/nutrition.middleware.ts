import { Response, NextFunction } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

/**
 * Middleware kiểm tra đặc quyền gói tập AI Dinh dưỡng (Feature Gating - UC-11 & Kịch bản 15)
 * Chỉ cho phép:
 * - ADMIN hoặc PT (phục vụ quản trị / tư vấn học viên)
 * - MEMBER đang sở hữu ít nhất 01 hợp đồng ACTIVE còn hạn thuộc gói có has_ai_nutrition = TRUE
 */
export const requireAiNutritionAccess = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        code: 'UNAUTHORIZED',
        message: 'Yêu cầu đăng nhập để sử dụng phân hệ AI Dinh dưỡng.',
      });
    }

    if (req.user.role === Role.ADMIN || req.user.role === Role.PT) {
      return next();
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeAiMembership = await prisma.membership.findFirst({
      where: {
        memberId: req.user.id,
        status: 'ACTIVE',
        endDate: { gte: today },
        package: {
          hasAiNutrition: true,
        },
      },
      include: {
        package: true,
      },
    });

    if (!activeAiMembership) {
      return res.status(403).json({
        success: false,
        code: 'AI_FEATURE_LOCKED',
        message:
          'Gói tập hiện tại của bạn chưa bao gồm đặc quyền AI Food Scanner (has_ai_nutrition = FALSE). Vui lòng nâng cấp lên gói CityPro hoặc CityVIP để mở khóa!',
      });
    }

    return next();
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message || 'Lỗi kiểm tra quyền gói AI Dinh dưỡng.',
    });
  }
};
