import { Router } from 'express';
import { LeaveController } from './controllers/LeaveController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.post('/', requireAuth(Roles.ADMIN), LeaveController.addLeave);
router.post(
  '/request',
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
  requireAuth([Roles.ADMIN, Roles.LEAVES_REQUESTER]),
  LeaveController.requestForLeave
);
router.get(
  '/',
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.getAll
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
  requireAuth(Roles.ADMIN),
  LeaveController.getById
);
router.get(
  '/request/pdf/:leaveId',
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.downloadLeaveRequest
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
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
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
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.updateLeave
);
router.patch(
  '/admin/:leaveId',
  requireAuth(Roles.ADMIN),
  LeaveController.updateLeaveAdmin
);

export default router;
