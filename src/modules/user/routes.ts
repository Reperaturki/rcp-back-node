import { Router } from 'express';
import { UserController } from './controllers/UserController';
import { isAdmin } from '../../middlewares/isAdmin';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/me',
  /*
  #swagger.tags = ['User']
  #swagger.summary = 'Get current user'
  #swagger.description = 'Returns details of the currently authenticated user.'
  #swagger.responses[200] = {
    description: 'User data retrieved successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid", example: "c762a442-38d6-4f4c-b2cf-c34f52dfd088" },
            email: { type: "string", example: "admin@example.com" },
            role: { type: "string", example: "admin" },
            username: { type: "string", example: "adminuser" },
            isActive: { type: "boolean", example: true },
            createdAt: { type: "string", format: "date-time", example: "2024-01-10T12:30:45.000Z" },
            updatedAt: { type: "string", format: "date-time", example: "2024-04-28T08:22:10.000Z" }
          }
        }
      }
    }
  }
*/
  requireAuth(),
  UserController.getMe
);
router.get('/', requireAuth(Roles.ADMIN), UserController.getUserByRole);
router.put(
  '/me/update',
  /*
  #swagger.tags = ['User']
  #swagger.summary = 'Update current user'
  #swagger.description = 'Allows the currently authenticated user to update their own account details.'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            username: { type: "string", example: "newUsername" },
            email: { type: "string", example: "newemail@example.com" }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'User updated successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid", example: "c762a442-38d6-4f4c-b2cf-c34f52dfd088" },
            email: { type: "string", example: "newemail@example.com" },
            role: { type: "string", example: "admin" },
            username: { type: "string", example: "newUsername" },
            createdAt: { type: "string", format: "date-time", example: "2024-01-10T12:30:45.000Z" },
            updatedAt: { type: "string", format: "date-time", example: "2025-04-29T09:45:00.000Z" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  UserController.updateMe
);

export default router;
