import { Router } from 'express';
import { EmployeeController } from './controllers/EmployeeController';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { isAdmin } from '../../middlewares/isAdmin';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Get all employees'
  #swagger.description = 'Returns a paginated list of all employees.'
  #swagger.responses[200] = {
    description: 'List of employees',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            employees: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  firstName: { type: "string" },
                  middleName: { type: "string", nullable: true },
                  lastName: { type: "string" },
                  metadata: { type: "object", nullable: true },
                  createdAt: { type: "string", format: "date-time" },
                  updatedAt: { type: "string", format: "date-time" }
                }
              }
            },
            count: { type: "number" },
            offset: { type: "number" },
            limit: { type: "number" }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  EmployeeController.getAll
);
router.get(
  '/by-department/:departmentId',
  requireAuth(),
  EmployeeController.getByDepartment
);
router.post(
  '/',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Create a new employee'
  #swagger.description = 'Adds a new employee to the system.'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["firstName", "lastName"],
          properties: {
            firstName: { type: "string", example: "Jan" },
            middleName: { type: "string", nullable: true, example: "Adam" },
            lastName: { type: "string", example: "Kowalski" },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Employee created',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            firstName: { type: "string" },
            middleName: { type: "string", nullable: true },
            lastName: { type: "string" },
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
  EmployeeController.create
);
router.get(
  '/:id',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Get one employee'
  #swagger.description = 'Returns full employee details by ID, including cards, leaves, employment records, and preferred hours.'
  #swagger.parameters['id'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
  }
  #swagger.responses[200] = {
    description: 'Employee details',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            firstName: { type: "string" },
            middleName: { type: "string", nullable: true },
            lastName: { type: "string" },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            cards: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  key: { type: "string" },
                  metadata: { type: "object", nullable: true }
                }
              }
            },
            leaves: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  date: { type: "string", format: "date" },
                  hours: { type: "number" },
                  metadata: { type: "object", nullable: true }
                }
              }
            },
            employmentRecords: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  startDate: { type: "string", format: "date" },
                  endDate: { type: "string", format: "date", nullable: true },
                  metadata: { type: "object", nullable: true },
                  employmentType: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      name: { type: "string" },
                      workingHours: { type: "number" },
                      metadata: { type: "object", nullable: true }
                    }
                  }
                }
              }
            },
            preferredWorkingHours: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  startDate: { type: "string", format: "date" },
                  endDate: { type: "string", format: "date", nullable: true },
                  startTime: { type: "string", example: "08:00" },
                  metadata: { type: "object", nullable: true }
                }
              }
            }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  EmployeeController.getOne
);
router.patch(
  '/:employeeId',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Update employee'
  #swagger.description = 'Updates details of an existing employee.'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
  }
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            firstName: { type: "string", example: "Jan" },
            middleName: { type: "string", nullable: true, example: "Adam" },
            lastName: { type: "string", example: "Nowak" },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Employee updated',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            firstName: { type: "string" },
            middleName: { type: "string", nullable: true },
            lastName: { type: "string" },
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
  EmployeeController.update
);

router.delete(
  '/:id',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Delete employee'
  #swagger.description = 'Soft deletes the employee (marks as deleted).'
  #swagger.parameters['id'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
  }
  #swagger.responses[200] = {
    description: 'Employee deleted',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Employee successfully deleted." }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  EmployeeController.delete
);

export default router;
