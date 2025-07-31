import { Router } from 'express';
import { WorkdayAdjustmentController } from './controllers/WorkdayAdjustmentController';
import { isAdmin } from '../../middlewares/isAdmin';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/',
  /*
  #swagger.tags = ['Workday adjustment']
  #swagger.summary = 'Get all workday adjustments'
  #swagger.description = 'Returns a paginated list of all workday adjustments.'
  #swagger.path = '/workday-adjustment'
  #swagger.responses[200] = {
    description: 'List of workday adjustments',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            adjustments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  date: { type: "string", format: "date" },
                  time: { type: "string", example: "08:00" },
                  type: { type: "string", example: "EARLY" },
                  reason: { type: "string", nullable: true },
                  metadata: { type: "object", nullable: true },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" }
                }
              }
            },
            count: { type: "number", example: 2 },
            offset: { type: "number", example: 0 },
            limit: { type: "number", example: 100 }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  WorkdayAdjustmentController.getAll
);
router.post(
  '/',
  /*
  #swagger.tags = ['Workday adjustment']
  #swagger.summary = 'Create a new workday adjustment'
  #swagger.description = 'Adds a new adjustment to the employee workday calendar.'
  #swagger.path = '/workday-adjustment'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["date", "time", "type"],
          properties: {
            date: { type: "string", format: "date", example: "2025-05-15" },
            time: { type: "string", example: "07:45" },
            type: { type: "string", example: "EARLY" },
            reason: { type: "string", nullable: true, example: "Zmiana godzin pracy" },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Adjustment created successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            date: { type: "string", format: "date" },
            time: { type: "string", example: "07:45" },
            type: { type: "string", example: "EARLY" },
            reason: { type: "string", nullable: true },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  WorkdayAdjustmentController.create
);
router.get(
  '/:year/:month',
  /*
  #swagger.tags = ['Workday adjustment']
  #swagger.summary = 'Get workday adjustments by year and month'
  #swagger.description = 'Returns adjustments for the given year and month.'
  #swagger.path = '/workday-adjustment/{year}/{month}'
  #swagger.parameters["year"] = {
    in: "path",
    required: true,
    type: "number",
    example: 2025
  }
  #swagger.parameters["month"] = {
    in: "path",
    required: true,
    type: "number",
    example: 5
  }
  #swagger.responses[200] = {
    description: 'List of adjustments for the month',
    content: {
      "application/json": {
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              date: { type: "string", format: "date" },
              time: { type: "string" },
              type: { type: "string" },
              reason: { type: "string", nullable: true },
              metadata: { type: "object", nullable: true },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" }
            }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  WorkdayAdjustmentController.getByMonth
);
router.get(
  '/:adjustmentId',
  /*
  #swagger.tags = ['Workday adjustment']
  #swagger.summary = 'Get workday adjustment by ID'
  #swagger.description = 'Fetch details of a specific workday adjustment.'
  #swagger.path = '/workday-adjustment/{adjustmentId}'
  #swagger.parameters["adjustmentId"] = {
    in: "path",
    required: true,
    type: "string",
    format: "uuid",
    example: "d7dcb4f2-324e-4970-baaa-dde0a5a9f0f2"
  }
  #swagger.responses[200] = {
    description: 'Adjustment details retrieved',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            date: { type: "string", format: "date" },
            time: { type: "string" },
            type: { type: "string" },
            reason: { type: "string", nullable: true },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  WorkdayAdjustmentController.getById
);
router.delete(
  '/:id',
  /*
  #swagger.tags = ['Workday adjustment']
  #swagger.summary = 'Delete workday adjustment'
  #swagger.description = 'Removes a specific workday adjustment by ID.'
  #swagger.path = '/workday-adjustment/{id}'
  #swagger.parameters["id"] = {
    in: "path",
    required: true,
    type: "string",
    format: "uuid",
    example: "d7dcb4f2-324e-4970-baaa-dde0a5a9f0f2"
  }
  #swagger.responses[200] = {
    description: 'Adjustment deleted successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Adjustment deleted successfully" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  WorkdayAdjustmentController.delete
);

export default router;
