import { Router } from 'express';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { RoleController } from './controllers/RoleController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const route = Router();

route.get(
  '/',
  /*
    #swagger.tags = ['Role']
    #swagger.summary = 'Get all roles'
    #swagger.description = 'Returns a list of all roles available in the system. Access is restricted to administrators.'
    #swagger.path = '/role'
    #swagger.responses[200] = {
      description: 'List of roles',
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              roles: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string", example: "e2fcd25b-39cc-4c0d-a6a9-1114bc7ef4f2" },
                    name: { type: "string", example: "ADMIN" },
                    createdAt: { type: "string", format: "date-time", example: "2024-01-15T12:30:00.000Z" },
                    updatedAt: { type: "string", format: "date-time", example: "2024-06-12T10:00:00.000Z" },
                    deletedAt: { type: "string", format: "date-time", nullable: true, example: null }
                  }
                }
              }
            }
          }
        }
      }
    }
    #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
    */
  requireAuth(Roles.ADMIN),
  RoleController.GetAllRoles
);

export default route;
