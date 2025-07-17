import { Router } from 'express';
import { DepartmentController } from './controllers/DepartmentController';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';

const router = Router();

router.get('/', isAuthenticated, isAdmin, DepartmentController.GetAllDepartments);
router.get(
  '/:departmentId',
  isAuthenticated,
  isAdmin,
  DepartmentController.GetDepartmentDetails
);
router.post('/', isAuthenticated, isAdmin, DepartmentController.CreateDepartment);
router.delete(
  '/:departmentId',
  isAuthenticated,
  isAdmin,
  DepartmentController.DeleteDepartment
);
router.patch(
  '/:departmentId',
  isAuthenticated,
  isAdmin,
  DepartmentController.UpdateDepartment
);

export default router;
