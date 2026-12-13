import { Router } from 'express';
import {
  getWorkoutPlans,
  createAndAssignWorkoutPlan,
  toggleWorkoutItemComplete,
} from './workouts.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateJWT);

router.get('/plans', getWorkoutPlans);
router.post('/plans', requireRoles(Role.PT, Role.ADMIN), createAndAssignWorkoutPlan);
router.patch('/items/:itemId/complete', requireRoles(Role.MEMBER, Role.PT, Role.ADMIN), toggleWorkoutItemComplete);

export default router;
