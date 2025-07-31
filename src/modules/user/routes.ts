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
  #swagger.path = '/user/me'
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
router.get(
  '/',
  /*
  #swagger.tags = ['User']
  #swagger.summary = 'Get users by role'
  #swagger.description = 'Returns a list of users filtered by role.'
  #swagger.path = '/user'
  #swagger.parameters['role'] = {
    in: 'query',
    required: true,
    type: 'string',
    description: 'Name of the role to filter users by',
    example: 'EMPLOYEE'
  }

  #swagger.responses[200] = {
    description: 'List of users with the specified role',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            users: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", example: "b7a2dc7d-13ae-42a6-9c45-80a2a3a9c5bb" },
                  email: { type: "string", example: "jan.kowalski@example.com" },
                  username: { type: "string", example: "jan.kowalski" },
                  role: {
                    type: "object",
                    properties: {
                      id: { type: "string", example: "a2d0e1b5-142e-4c79-8d94-01ecafadf5ea" },
                      name: { type: "string", example: "EMPLOYEE" },
                      createdAt: { type: "string", format: "date-time", example: "2024-01-01T08:00:00.000Z" },
                      updatedAt: { type: "string", format: "date-time", example: "2024-06-01T08:00:00.000Z" }
                    }
                  },
                  department: {
                    type: "object",
                    nullable: true,
                    properties: {
                      id: { type: "string", example: "d1e2f3a4-b5c6-7d8e-9f01-23456789abcd" },
                      name: { type: "string", example: "IT Department" }
                    }
                  },
                  createdAt: { type: "string", format: "date-time", example: "2024-03-10T09:30:00.000Z" },
                  updatedAt: { type: "string", format: "date-time", example: "2024-06-15T14:45:00.000Z" }
                }
              }
            }
          }
        }
      }
    }
  }

  #swagger.responses[400] = {
    description: 'Missing or invalid role parameter',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            error: { type: "string", example: "Role is required" }
          }
        }
      }
    }
  }
  */
  requireAuth(Roles.ADMIN),
  UserController.getUserByRole
);

router.put(
  '/me/update',
  /*
  #swagger.tags = ['User']
  #swagger.summary = 'Update current user'
  #swagger.description = 'Allows the currently authenticated user to update their own account details.'
  #swagger.path = '/user/me/update'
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
