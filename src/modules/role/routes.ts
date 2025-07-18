import { Router } from 'express';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { RoleController } from './controllers/RoleController';

const route = Router();

route.get('/', isAuthenticated, isAdmin, RoleController.GetAllRoles);

export default route;
