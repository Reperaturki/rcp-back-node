import { Router } from 'express';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { RoleController } from './controllers/RoleController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const route = Router();

route.get('/', requireAuth(Roles.ADMIN), RoleController.GetAllRoles);

export default route;
