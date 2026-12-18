import { Router } from 'express';
import {
  getPtPayrolls,
  generateMonthlyPayrollsByAdmin,
  updateOrFinalizePayrollByAdmin,
} from './ptPayrolls.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateJWT);

router.get('/', requireRoles(Role.ADMIN, Role.PT), getPtPayrolls);
router.post('/generate', requireRoles(Role.ADMIN), generateMonthlyPayrollsByAdmin);
router.patch('/:id', requireRoles(Role.ADMIN), updateOrFinalizePayrollByAdmin);

export default router;
