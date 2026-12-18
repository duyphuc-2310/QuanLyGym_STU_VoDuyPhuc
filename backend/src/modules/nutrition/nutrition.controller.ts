import { Request, Response } from 'express';
import prisma from '../../config/db.js';
import { AuthRequest } from '../../middlewares/auth.middleware.js';
import { FitnessGoal, MealType, NutritionSourceType } from '@prisma/client';
import { STANDARD_FOOD_ITEMS_VI } from '../../data/v4SeedCatalog.js';

interface GeminiParsedMeal {
  isFood: boolean;
  foodName: string;
  portionGrams: number;
  detectedIngredients: string[];
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  healthScore: number;
  aiFeedback: string;
}

const GEMINI_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  properties: {
    isFood: { type: 'BOOLEAN' },
    foodName: { type: 'STRING' },
    portionGrams: { type: 'NUMBER' },
    detectedIngredients: {
      type: 'ARRAY',
      items: { type: 'STRING' },
    },
    calories: { type: 'NUMBER' },
    proteinG: { type: 'NUMBER' },
    carbsG: { type: 'NUMBER' },
    fatG: { type: 'NUMBER' },
    healthScore: { type: 'NUMBER' },
    aiFeedback: { type: 'STRING' },
  },
  required: [
    'isFood',
    'foodName',
    'portionGrams',
    'detectedIngredients',
    'calories',
    'proteinG',
    'carbsG',
    'fatG',
    'healthScore',
    'aiFeedback',
  ],
};

/**
 * UC-11 Lớp 1 & Lớp 2: Backend Proxy gọi Google Gemini Vision API (gemini-2.5-flash)
 * trả về JSON có cấu trúc, đối chiếu kho thực phẩm chuẩn food_items & bẫy lỗi Fallback
 */
export const analyzeMealImage = async (req: AuthRequest, res: Response) => {
  try {
    const { imageBase64, mimeType = 'image/jpeg', mealType = 'LUNCH', dishHint = '' } = req.body;

    if (!imageBase64) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng chụp hoặc tải ảnh món ăn (imageBase64) để phân tích.',
      });
    }

    const cleanBase64 = String(imageBase64).replace(/^data:image\/\w+;base64,/, '');
    const apiKey = process.env.GEMINI_API_KEY;

    // Nếu chưa cấu hình GEMINI_API_KEY trên máy chủ, chuyển sang chế độ đối chiếu thông minh Lớp 2 (Fallback an toàn)
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
      const fallbackFoods = await getFallbackFoodSuggestions(String(dishHint));
      return res.status(200).json({
        success: true,
        source: 'FALLBACK_LAYER2_DB',
        fallbackToManualDb: true,
        message:
          'Chế độ Sandbox (chưa khai báo GEMINI_API_KEY): Hệ thống tự động đối chiếu với Kho thực phẩm chuẩn Viện Dinh dưỡng QG & USDA.',
        data: buildSmartFallbackAnalysis(String(dishHint), fallbackFoods),
        suggestedStandardFoods: fallbackFoods,
      });
    }

    const prompt = `Bạn là chuyên gia dinh dưỡng thể hình tại Việt Nam (CITYGYM AI Coach).
Hãy phân tích ảnh món ăn này (bữa: ${mealType}${dishHint ? `, gợi ý: ${dishHint}` : ''}).
Yêu cầu:
1. Nếu ảnh KHÔNG phải đồ ăn/thức uống, trả về isFood = false.
2. Nếu là món ăn, nhận diện tên món bằng tiếng Việt chuẩn (ưu tiên món Việt như Cơm tấm, Phở bò, Bún thịt nướng, Ức gà áp chảo...), liệt kê từng thành phần kèm định lượng ước tính (ví dụ: "Cơm trắng 200g", "Sườn heo nướng 120g", "Trứng ốp la 1 quả"), ước tính tổng khối lượng gram, tổng Calories (kcal), Protein (g), Carbs (g), Fat (g) sát với Bảng thành phần thực phẩm Việt Nam (Viện Dinh dưỡng QG) và USDA.
3. Chấm điểm healthScore (1-10) và viết aiFeedback ngắn gọn (2 câu) tư vấn cách ăn tối ưu cho hội viên tập Gym.`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);

    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(geminiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: String(mimeType),
                  data: cleanBase64,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: GEMINI_RESPONSE_SCHEMA,
        },
      }),
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const status = response.status;
      const fallbackFoods = await getFallbackFoodSuggestions(String(dishHint));
      return res.status(status === 429 ? 429 : 503).json({
        success: false,
        code: status === 429 ? 'GEMINI_QUOTA_EXCEEDED' : 'GEMINI_UPSTREAM_ERROR',
        fallbackToManualDb: true,
        message:
          status === 429
            ? 'Gemini Vision API đang vượt hạn mức yêu cầu (429). Vui lòng chọn món trực tiếp từ Kho thực phẩm chuẩn!'
            : 'Dịch vụ AI tạm thời gián đoạn. Hệ thống đã mở Kho thực phẩm chuẩn để bạn chọn món dự phòng.',
        suggestedStandardFoods: fallbackFoods,
      });
    }

    const rawJson: any = await response.json();
    const textContent = rawJson?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!textContent) {
      throw new Error('Không đọc được dữ liệu JSON từ Gemini Vision API.');
    }

    const parsed: GeminiParsedMeal = JSON.parse(textContent);

    if (!parsed.isFood) {
      const fallbackFoods = await getFallbackFoodSuggestions('');
      return res.status(422).json({
        success: false,
        code: 'NOT_FOOD_IMAGE',
        fallbackToManualDb: true,
        message: 'Ảnh chụp không nhận diện được món ăn rõ ràng. Vui lòng chụp lại gần hơn hoặc chọn từ Kho thực phẩm chuẩn!',
        suggestedStandardFoods: fallbackFoods,
      });
    }

    // Lớp 2: Tìm món chuẩn gần nhất trong bảng food_items để hội viên dễ đối chiếu
    const matchedStandardFoods = await getFallbackFoodSuggestions(parsed.foodName);

    return res.json({
      success: true,
      source: 'GEMINI_VISION_API',
      fallbackToManualDb: false,
      data: parsed,
      suggestedStandardFoods: matchedStandardFoods,
    });
  } catch (error: any) {
    const fallbackFoods = await getFallbackFoodSuggestions(String(req.body?.dishHint || ''));
    return res.status(503).json({
      success: false,
      code: 'GEMINI_TIMEOUT_OR_NETWORK',
      fallbackToManualDb: true,
      message:
        'Kết nối Gemini Vision API quá thời gian phản hồi. Bạn có thể chọn nhanh món ăn từ Kho thực phẩm chuẩn (Viện Dinh dưỡng QG & USDA).',
      suggestedStandardFoods: fallbackFoods,
    });
  }
};

async function getFallbackFoodSuggestions(keyword: string) {
  try {
    const clean = keyword.trim();
    const dbFoods = await prisma.foodItem.findMany({
      where: {
        isActive: true,
        ...(clean && {
          name: { contains: clean },
        }),
      },
      take: 6,
      orderBy: { proteinG: 'desc' },
    });

    if (dbFoods.length > 0) return dbFoods;

    const defaultFoods = await prisma.foodItem.findMany({
      where: { isActive: true },
      take: 6,
      orderBy: { id: 'asc' },
    });
    if (defaultFoods.length > 0) return defaultFoods;
  } catch {
    // Fallback to static seed catalog if DB is not running
  }
  return STANDARD_FOOD_ITEMS_VI.slice(0, 6);
}

function buildSmartFallbackAnalysis(hint: string, foods: any[]): GeminiParsedMeal {
  const lower = hint.toLowerCase();
  const matched =
    foods.find((f) => lower && f.name.toLowerCase().includes(lower)) ||
    STANDARD_FOOD_ITEMS_VI.find((f) => lower && f.name.toLowerCase().includes(lower)) ||
    STANDARD_FOOD_ITEMS_VI[25]; // Cơm tấm sườn nướng trứng ốp la

  return {
    isFood: true,
    foodName: matched.name,
    portionGrams: 420,
    detectedIngredients: [
      `${matched.name} (${matched.servingUnit})`,
      'Đối chiếu chuẩn Viện Dinh dưỡng Quốc gia & USDA',
    ],
    calories: Number(matched.calories),
    proteinG: Number(matched.proteinG),
    carbsG: Number(matched.carbsG),
    fatG: Number(matched.fatG),
    healthScore: Number(matched.calories) > 650 ? 6.8 : 9.0,
    aiFeedback:
      Number(matched.calories) > 650
        ? 'Món ăn giàu năng lượng, nên giảm bớt mỡ hành/nước sốt và tăng thêm rau xanh luộc để cân bằng Macro.'
        : 'Khẩu phần cân đối giàu Protein giúp phục hồi sợi cơ hiệu quả sau buổi tập tạ.',
  };
}

// ==================== CRUD KHO THỰC PHẨM CHUẨN (FOOD_ITEMS) ====================

export const getFoodItems = async (req: Request, res: Response) => {
  try {
    const { category, mealTag, search, includeInactive } = req.query;

    const foods = await prisma.foodItem.findMany({
      where: {
        ...(includeInactive !== 'true' && { isActive: true }),
        ...(category && { category: String(category) }),
        ...(mealTag && { mealTag: String(mealTag) }),
        ...(search && { name: { contains: String(search) } }),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    return res.json({ success: true, data: foods });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createFoodItem = async (req: AuthRequest, res: Response) => {
  try {
    const { name, category, servingUnit, calories, proteinG, carbsG, fatG, mealTag, source } = req.body;

    if (!name || !category || calories === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu thông tin bắt buộc: name, category, calories.',
      });
    }

    const created = await prisma.foodItem.create({
      data: {
        name: String(name).trim(),
        category: String(category).trim(),
        servingUnit: String(servingUnit || '100g').trim(),
        calories: parseFloat(String(calories)),
        proteinG: parseFloat(String(proteinG || '0')),
        carbsG: parseFloat(String(carbsG || '0')),
        fatG: parseFloat(String(fatG || '0')),
        mealTag: mealTag ? String(mealTag) : null,
        source: String(source || 'ADMIN'),
        isActive: true,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đã thêm thực phẩm vào kho chuẩn thành công!',
      data: created,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const updateFoodItem = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { name, category, servingUnit, calories, proteinG, carbsG, fatG, mealTag, source, isActive } = req.body;

    const updated = await prisma.foodItem.update({
      where: { id: parseInt(id) },
      data: {
        ...(name !== undefined && { name: String(name).trim() }),
        ...(category !== undefined && { category: String(category).trim() }),
        ...(servingUnit !== undefined && { servingUnit: String(servingUnit).trim() }),
        ...(calories !== undefined && { calories: parseFloat(String(calories)) }),
        ...(proteinG !== undefined && { proteinG: parseFloat(String(proteinG)) }),
        ...(carbsG !== undefined && { carbsG: parseFloat(String(carbsG)) }),
        ...(fatG !== undefined && { fatG: parseFloat(String(fatG)) }),
        ...(mealTag !== undefined && { mealTag }),
        ...(source !== undefined && { source: String(source) }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });

    return res.json({
      success: true,
      message: 'Đã cập nhật thông tin thực phẩm chuẩn!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ==================== NHẬT KÝ DINH DƯỠNG (NUTRITION_LOGS) & ĐỀ XUẤT TDEE ====================

export const getNutritionLogs = async (req: AuthRequest, res: Response) => {
  try {
    const targetMemberId = req.query.memberId ? parseInt(String(req.query.memberId)) : req.user!.id;
    const dateStr = req.query.date ? String(req.query.date) : new Date().toISOString().split('T')[0];

    const startOfDay = new Date(`${dateStr}T00:00:00.000Z`);
    const endOfDay = new Date(`${dateStr}T23:59:59.999Z`);

    const logs = await prisma.nutritionLog.findMany({
      where: {
        memberId: targetMemberId,
        loggedAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
      include: {
        foodItem: true,
        reviewedByPt: { select: { id: true, fullName: true } },
      },
      orderBy: { loggedAt: 'desc' },
    });

    const totals = logs.reduce(
      (acc, item) => ({
        calories: acc.calories + Number(item.calories),
        proteinG: acc.proteinG + Number(item.proteinG),
        carbsG: acc.carbsG + Number(item.carbsG),
        fatG: acc.fatG + Number(item.fatG),
      }),
      { calories: 0, proteinG: 0, carbsG: 0, fatG: 0 }
    );

    return res.json({
      success: true,
      data: {
        date: dateStr,
        totals,
        logs,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createNutritionLog = async (req: AuthRequest, res: Response) => {
  try {
    const memberId = req.body.memberId ? parseInt(String(req.body.memberId)) : req.user!.id;
    const {
      foodItemId,
      mealType,
      foodName,
      detectedIngredients,
      imageUrl,
      calories,
      proteinG,
      carbsG,
      fatG,
      aiFeedback,
      sourceType,
    } = req.body;

    if (!foodName || calories === undefined) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu tên món ăn (foodName) hoặc năng lượng (calories).',
      });
    }

    const log = await prisma.nutritionLog.create({
      data: {
        memberId,
        foodItemId: foodItemId ? parseInt(String(foodItemId)) : null,
        mealType: (mealType as MealType) || MealType.LUNCH,
        foodName: String(foodName).trim(),
        detectedIngredients: Array.isArray(detectedIngredients)
          ? JSON.stringify(detectedIngredients)
          : detectedIngredients || null,
        imageUrl: imageUrl || null,
        calories: parseFloat(String(calories)),
        proteinG: parseFloat(String(proteinG || '0')),
        carbsG: parseFloat(String(carbsG || '0')),
        fatG: parseFloat(String(fatG || '0')),
        aiFeedback: aiFeedback || null,
        sourceType: (sourceType as NutritionSourceType) || NutritionSourceType.AI_CAMERA,
      },
    });

    return res.status(201).json({
      success: true,
      message: 'Đã lưu bữa ăn vào nhật ký dinh dưỡng thành công!',
      data: log,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteNutritionLog = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.nutritionLog.delete({ where: { id: parseInt(id) } });
    return res.json({ success: true, message: 'Đã xóa bản ghi nhật ký bữa ăn.' });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * UC-11 Bước 8 & Kịch bản 21: PT xem nhật ký ăn uống AI Camera và gửi góp ý khẩu phần chuyên môn
 * Cập nhật pt_feedback, reviewed_by_pt_id và reviewed_at trong nutrition_logs
 */
export const addPtNutritionFeedback = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { ptFeedback } = req.body;

    if (!ptFeedback || !String(ptFeedback).trim()) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập nội dung nhận xét / góp ý dinh dưỡng (ptFeedback).',
      });
    }

    const updated = await prisma.nutritionLog.update({
      where: { id: parseInt(id) },
      data: {
        reviewedByPtId: req.user!.id,
        ptFeedback: String(ptFeedback).trim(),
        reviewedAt: new Date(),
      },
      include: {
        reviewedByPt: { select: { id: true, fullName: true } },
      },
    });

    return res.json({
      success: true,
      message: 'Đã gửi góp ý dinh dưỡng chuyên môn đồng bộ sang Cổng Hội Viên!',
      data: updated,
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

/**
 * Kịch bản 17: Tính Calo/Macro còn thiếu so với TDEE + fitness_goal
 * (LOSE_FAT = TDEE - 400, GAIN_MUSCLE = TDEE + 300, MAINTAIN = TDEE)
 * và đề xuất món ăn phù hợp từ bảng food_items
 */
export const getMealRecommendations = async (req: AuthRequest, res: Response) => {
  try {
    const memberId = req.query.memberId ? parseInt(String(req.query.memberId)) : req.user!.id;

    const [profile, latestMetric] = await Promise.all([
      prisma.memberProfile.findUnique({ where: { userId: memberId } }),
      prisma.bodyMetric.findFirst({
        where: { memberId },
        orderBy: { measuredAt: 'desc' },
      }),
    ]);

    const tdee = latestMetric?.tdee || 2300;
    const weightKg = latestMetric ? Number(latestMetric.weight) : 68;
    const goal: FitnessGoal = (req.query.goal as FitnessGoal) || profile?.fitnessGoal || FitnessGoal.MAINTAIN;

    const targetCalories =
      goal === FitnessGoal.LOSE_FAT
        ? Math.max(1200, tdee - 400)
        : goal === FitnessGoal.GAIN_MUSCLE
        ? tdee + 300
        : tdee;

    const targetProteinG = Math.round(weightKg * (goal === FitnessGoal.LOSE_FAT ? 2.2 : 2.0));

    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = await prisma.nutritionLog.findMany({
      where: {
        memberId,
        loggedAt: {
          gte: new Date(`${todayStr}T00:00:00.000Z`),
          lte: new Date(`${todayStr}T23:59:59.999Z`),
        },
      },
    });

    const consumedCalories = todayLogs.reduce((s, l) => s + Number(l.calories), 0);
    const consumedProteinG = todayLogs.reduce((s, l) => s + Number(l.proteinG), 0);

    const remainingCalories = Math.max(0, Math.round(targetCalories - consumedCalories));
    const remainingProteinG = Math.max(0, Math.round(targetProteinG - consumedProteinG));

    const recommendedFoods = await prisma.foodItem.findMany({
      where: {
        isActive: true,
        calories: {
          lte: remainingCalories > 150 ? remainingCalories + 80 : 350,
        },
      },
      orderBy: [{ proteinG: 'desc' }, { calories: 'asc' }],
      take: 6,
    });

    return res.json({
      success: true,
      data: {
        tdee,
        fitnessGoal: goal,
        targetCalories,
        targetProteinG,
        consumedCalories: Math.round(consumedCalories),
        consumedProteinG: Math.round(consumedProteinG),
        remainingCalories,
        remainingProteinG,
        recommendedFoods,
      },
    });
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};
