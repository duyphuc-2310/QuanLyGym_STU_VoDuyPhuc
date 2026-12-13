import { Router } from 'express';
import {
  createPTBooking,
  confirmPTBooking,
  cancelPTBooking,
  completePTBooking,
  getPTBookings,
} from './bookings.controller.js';
import { authenticateJWT, requireRoles } from '../../middlewares/auth.middleware.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticateJWT);

router.post('/', requireRoles(Role.MEMBER, Role.STAFF, Role.ADMIN), createPTBooking);
router.patch('/:id/confirm', requireRoles(Role.PT, Role.STAFF, Role.ADMIN), confirmPTBooking);
router.patch('/:id/cancel', requireRoles(Role.MEMBER, Role.PT, Role.STAFF, Role.ADMIN), cancelPTBooking);
router.patch('/:id/complete', requireRoles(Role.PT, Role.STAFF, Role.ADMIN), completePTBooking);
router.get('/', getPTBookings);

export default router;
