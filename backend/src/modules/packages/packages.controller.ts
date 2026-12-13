import { Request, Response } from 'express';
import prisma from '../../config/db.js';

export const getPackages = async (req: Request, res: Response) => {
  try {
    const { type, includeInactive } = req.query;

    const packages = await prisma.package.findMany({
      where: {
        ...(includeInactive !== 'true' && { isActive: true }),
        ...(type && { packageType: type as any }),
      },
      orderBy: { price: 'asc' },
    });

    return res.json({
      success: true,
      data: packages,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createPackage = async (req: Request, res: Response) => {
  try {
    const {
      code,
      name,
      packageType,
      durationDays,
      ptSessions,
      price,
      maxFreezeDays,
      hasAiNutrition,
      description,
      isActive,
    } = req.body;

    if (!code || !name || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu trường bắt buộc: code, name, price.',
      });
    }

    const newPkg = await prisma.package.create({
      data: {
        code: String(code).trim(),
        name: String(name).trim(),
        packageType: packageType || 'TIME_BASED',
        durationDays: parseInt(String(durationDays || '30')),
        ptSessions: parseInt(String(ptSessions || '0')),
        price: parseFloat(String(price)),
        maxFreezeDays: parseInt(String(maxFreezeDays || '0')),
        hasAiNutrition: Boolean(hasAiNutrition),
        description,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo gói tập mới thành công!',
      data: newPkg,
    });
  } catch (error: any) {
    if (error?.code === 'P2002') {
      return res.status(400).json({
        success: false,
        message: 'Mã gói tập (code) đã tồn tại trên hệ thống!',
      });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updatePackage = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      code,
      name,
      packageType,
      durationDays,
      ptSessions,
      price,
      maxFreezeDays,
      hasAiNutrition,
      description,
      isActive,
    } = req.body;

    const updated = await prisma.package.update({
      where: { id: parseInt(id) },
      data: {
        ...(code !== undefined && { code: String(code).trim() }),
        ...(name !== undefined && { name: String(name).trim() }),
        ...(packageType !== undefined && { packageType }),
        ...(durationDays !== undefined && { durationDays: parseInt(String(durationDays)) }),
        ...(ptSessions !== undefined && { ptSessions: parseInt(String(ptSessions)) }),
        ...(price !== undefined && { price: parseFloat(String(price)) }),
        ...(maxFreezeDays !== undefined && { maxFreezeDays: parseInt(String(maxFreezeDays)) }),
        ...(hasAiNutrition !== undefined && { hasAiNutrition: Boolean(hasAiNutrition) }),
        ...(description !== undefined && { description }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return res.json({
      success: true,
      message: 'Cập nhật gói tập thành công!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
