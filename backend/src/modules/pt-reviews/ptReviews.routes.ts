import { Router } from 'express';
import { getPtReviews, submitPtReview } from './ptReviews.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

// Public có thể xem đánh giá sao PT (Landing Page)
router.get('/', getPtReviews);

// Hội viên đánh giá sau buổi tập COMPLETED
router.post('/', authenticateJWT, requireRoles(Role.MEMBER, Role.ADMIN), submitPtReview);

export default router;
