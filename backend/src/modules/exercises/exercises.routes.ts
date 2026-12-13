import { Router } from 'express';
import {
  getExercises,
  createExercise,
  updateExercise,
  seedExercisesFromGithub,
} from './exercises.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

router.get('/', getExercises);
router.post('/', authenticateJWT, requireRoles(Role.ADMIN, Role.PT), createExercise);
router.put('/:id', authenticateJWT, requireRoles(Role.ADMIN, Role.PT), updateExercise);
router.post('/seed-github', authenticateJWT, requireRoles(Role.ADMIN), seedExercisesFromGithub);

export default router;
