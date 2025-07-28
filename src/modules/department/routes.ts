import { Router } from 'express';
import { DepartmentController } from './controllers/DepartmentController';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get('/', requireAuth(Roles.ADMIN), DepartmentController.GetAllDepartments);
router.get(
  '/:departmentId',
  requireAuth(Roles.ADMIN),
  DepartmentController.GetDepartmentDetails
);
router.post('/', requireAuth(Roles.ADMIN), DepartmentController.CreateDepartment);
router.delete(
  '/:departmentId',
  requireAuth(Roles.ADMIN),
  DepartmentController.DeleteDepartment
);
router.patch(
  '/:departmentId',
  requireAuth(Roles.ADMIN),
  DepartmentController.UpdateDepartment
);

export default router;
