import { Router } from 'express';
import {
  getPtSchedules,
  assignWorkShiftByAdmin,
  requestLeaveOrBusyBlock,
  decidePtScheduleByAdmin,
} from './ptSchedules.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateJWT);

router.get('/', getPtSchedules);
router.post('/work-shift', requireRoles(Role.ADMIN), assignWorkShiftByAdmin);
router.post('/request', requireRoles(Role.PT, Role.ADMIN), requestLeaveOrBusyBlock);
router.patch('/:id/decision', requireRoles(Role.ADMIN), decidePtScheduleByAdmin);

export default router;
