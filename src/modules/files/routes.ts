import express, { Router } from 'express';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';
import path from 'path';

const router = Router();

router.use(
  '/',
  /*
  #swagger.tags = ['Files']
  #swagger.summary = 'Serve static files'
  #swagger.description = 'Serves static files from the application static directory. Access is restricted to administrators.'
  #swagger.path = '/files'
  #swagger.responses[200] = {
    description: 'Static file served successfully'
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
  */
  requireAuth(Roles.ADMIN),
  express.static(path.join(__dirname, '../../../static'))
);

export default router;
