import { Router } from 'express';
import { HolidayController } from './controllers/HolidayController';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/:year',
  /*
  #swagger.tags = ['Holiday']
  #swagger.summary = 'Get holidays for a given year'
  #swagger.description = 'Returns a list of holidays defined for a specific year.'
  #swagger.path = '/holiday/{year}'
  #swagger.parameters['year'] = {
    in: 'path',
    required: true,
    type: 'integer',
    example: 2025,
    description: 'The year for which holidays are returned'
  }
  #swagger.responses[200] = {
    description: 'List of holidays for the year',
    content: {
      "application/json": {
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid", nullable: true },
              name: { type: "string", example: "Nowy Rok" },
              date: { type: "string", format: "date", example: "2025-01-01" },
              isFixed: { type: "boolean", example: true },
              createdAt: { type: "string", format: "date-time", nullable: true },
              updatedAt: { type: "string", format: "date-time", nullable: true }
            }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  HolidayController.getHolidays
);
router.post(
  '/add',
  /*
  #swagger.tags = ['Holiday']
  #swagger.summary = 'Add a new holiday'
  #swagger.description = 'Adds a new holiday to the calendar. Used to define non-working days.'
  #swagger.path = '/holiday/add'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["name", "date", "isFixed"],
          properties: {
            name: { type: "string", example: "Boże Narodzenie" },
            date: { type: "string", format: "date", example: "2025-12-25" },
            isFixed: { type: "boolean", example: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Holiday successfully added',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string", example: "Boże Narodzenie" },
            isFixed: { type: "boolean", example: true },
            date: { type: "string", format: "date", example: "2025-12-25" },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  HolidayController.addHoliday
);
router.delete(
  '/:id',
  /*
  #swagger.tags = ['Holiday']
  #swagger.summary = 'Delete a holiday'
  #swagger.description = 'Deletes a specific holiday by its ID.'
  #swagger.path = '/holiday/{id}'
  #swagger.parameters['id'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '2d7c60d0-3fc3-4a6f-b2a9-b20f9d11e2a4'
  }
  #swagger.responses[200] = {
    description: 'Holiday successfully deleted',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Holiday deleted successfully." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  HolidayController.deleteHoliday
);

export default router;
