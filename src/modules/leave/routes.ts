import { Router } from 'express';
import { LeaveController } from './controllers/LeaveController';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';

const router = Router();

router.post(
  '/',
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Add a leave record'
  #swagger.description = 'Creates a leave record for a specific employee.'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["employeeId", "date", "hours"],
          properties: {
            employeeId: { type: "string", format: "uuid", example: "f713efde-1fd0-4f7b-9bcf-725703c6fda1" },
            date: { type: "string", format: "date", example: "2025-06-10" },
            hours: { type: "number", example: 8 },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Leave successfully added',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            date: { type: "string", format: "date" },
            hours: { type: "number" },
            metadata: { type: "object", nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  LeaveController.addLeave
);
router.get('/', isAuthenticated, LeaveController.getAll);
router.get(
  '/for-employee',
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get all leaves'
  #swagger.description = 'Returns a list of leave records.'
  #swagger.responses[200] = {
    description: 'List of leave records',
    content: {
      "application/json": {
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              date: { type: "string", format: "date" },
              hours: { type: "number" },
              metadata: { type: "object", nullable: true },
              employee: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  firstName: { type: "string" },
                  lastName: { type: "string" }
                }
              },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" }
            }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  isAdmin,
  LeaveController.getLeaves
);
router.get(
  '/remaining/:employeeId',
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get remaining leave hours for an employee'
  #swagger.description = 'Returns how many leave hours the employee has used and how many are left.'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '88dc2853-1144-4cd0-81fb-6b91c09c7cbe'
  }
  #swagger.responses[200] = {
    description: 'Remaining leave data',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            usedHours: { type: "number", example: 16 },
            remainingHours: { type: "number", example: 104 }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  isAdmin
  //LeaveController.getRemainingLeave
);
router.get(
  `/:leaveId`,
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get leave by ID'
  #swagger.description = 'Returns the details of a specific leave.'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'd841a3e0-1cde-4e45-bd9c-999d25e6ed94'
  }
  #swagger.responses[200] = {
    description: 'Leave record details',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            date: { type: "string", format: "date" },
            hours: { type: "number" },
            metadata: { type: "object", nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  isAdmin,
  LeaveController.getById
);
router.delete(
  '/:leaveId',
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Delete a leave record'
  #swagger.description = 'Removes a specific leave from the system.'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'fae98f54-eabb-4a53-b0e9-768de962fe3a'
  }
  #swagger.responses[200] = {
    description: 'Leave successfully removed',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Leave removed successfully" }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  LeaveController.removeLeave
);
router.patch(
  '/:leaveId',
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Update a leave record'
  #swagger.description = 'Updates the date, hours, or metadata of a leave.'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'be21f6e6-89c6-4e0f-b24f-3b1749ae3e7d'
  }
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            date: { type: "string", format: "date", example: "2025-06-20" },
            hours: { type: "number", example: 4 },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Leave updated successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            date: { type: "string", format: "date" },
            hours: { type: "number" },
            metadata: { type: "object", nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  isAuthenticated,
  LeaveController.updateLeave
);

export default router;
