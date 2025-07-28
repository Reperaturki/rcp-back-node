import express, { Router } from 'express';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';
import path from 'path';

const router = Router();

router.use(
  '/',
  requireAuth(Roles.ADMIN),
  express.static(path.join(__dirname, '../../../static'))
);

export default router;
