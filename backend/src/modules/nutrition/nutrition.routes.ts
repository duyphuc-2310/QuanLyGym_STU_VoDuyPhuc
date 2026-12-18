import { Router } from 'express';
import {
  analyzeMealImage,
  getFoodItems,
  createFoodItem,
  updateFoodItem,
  getNutritionLogs,
  createNutritionLog,
  deleteNutritionLog,
  addPtNutritionFeedback,
  getMealRecommendations,
} from './nutrition.controller.js';
import { requireAiNutritionAccess } from './nutrition.middleware.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

// Kho thực phẩm chuẩn (Viện Dinh dưỡng QG & USDA): Hội viên tra cứu, Admin/PT quản trị
router.get('/foods', getFoodItems);
router.post('/foods', authenticateJWT, requireRoles(Role.ADMIN, Role.PT), createFoodItem);
router.put('/foods/:id', authenticateJWT, requireRoles(Role.ADMIN, Role.PT), updateFoodItem);

// Phân tích ảnh món ăn qua Gemini Vision API (Bắt buộc đăng nhập + Gói tập có has_ai_nutrition = TRUE)
router.post('/analyze-image', authenticateJWT, requireAiNutritionAccess, analyzeMealImage);

// Nhật ký bữa ăn & Đề xuất thực đơn bù TDEE
router.get('/logs', authenticateJWT, getNutritionLogs);
router.post('/logs', authenticateJWT, createNutritionLog);
router.patch('/logs/:id/pt-feedback', authenticateJWT, requireRoles(Role.PT, Role.ADMIN), addPtNutritionFeedback);
router.delete('/logs/:id', authenticateJWT, deleteNutritionLog);
router.get('/recommendations', authenticateJWT, getMealRecommendations);

export default router;
