import { Router } from 'express';
import { EmploymentController } from './controllers/EmploymentController';
import { PreferredWorkingHoursController } from './controllers/PreferredWorkingHoursController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.post(
  '/employment-type',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Create new employment type'
  #swagger.description = 'Creates a new employment type with defined working hours and optional metadata.'
  #swagger.path = '/employment/employment-type'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["name", "workingHours", "breakTimeMinutes"],
          properties: {
            name: { type: "string", example: "Pełny etat" },
            workingHours: { type: "number", example: 8 },
            breakTimeMinutes: { type: "number", example: 30 },
            metadata: { type: "object", example: { note: "dla programistów" } }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Employment type created',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            workingHours: { type: "number" },
            breakTimeMinutes: { type: "number" },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  EmploymentController.createEmploymentType
);
router.delete(
  '/employment-type/:employmentId',
  /*
  #swagger.tags = ['Employment'],
  #swagger.summary = 'Delete employment type',
  #swagger.description = 'Deletes an employment type by its ID. Requires admin privileges.',
  #swagger.path = '/employment/employment-type/{employmentId}',
  #swagger.parameters['employmentId'] = {
    in: 'path',
    description: 'UUID of the employment type',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '5f2e65ac-95a4-47be-9b6c-df7f7ff4c999'
  },
  #swagger.responses[200] = {
    description: 'Employment type deleted successfully',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Employment type deleted successfully.' }
          }
        }
      }
    }
  },
  */
  requireAuth(Roles.ADMIN),
  EmploymentController.deleteEmploymentType
);
router.get(
  '/employment-types',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Get all employment types'
  #swagger.description = 'Returns all employment types available for assignment.'
  #swagger.path = '/employment/employment-types'
  #swagger.responses[200] = {
    description: 'List of employment types',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            employmentTypes: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string", format: "uuid" },
                  name: { type: "string" },
                  workingHours: { type: "number" },
                  breakTimeMinutes: { type: "number" },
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
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  EmploymentController.getEmploymentTypes
);
router.get(
  '/employment-types/:employmentTypeId',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Get employment type by ID'
  #swagger.description = 'Returns details of a single employment type.'
  #swagger.path = '/employment/employment-types/{employmentTypeId}'
  #swagger.parameters['employmentTypeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: 'c4208f0b-ffb6-4d92-aace-f5bbf65fba32'
  }
  #swagger.responses[200] = {
    description: 'Employment type details',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            name: { type: "string" },
            workingHours: { type: "number" },
            breakTimeMinutes: { type: "number" },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  EmploymentController.getEmploymentTypeById
);
router.post(
  '/assign-employment',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Assign employment type to employee'
  #swagger.description = 'Creates an employment record linking an employee to an employment type for a selected date range.'
  #swagger.path = '/employment/assign-employment'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["employeeId", "employmentTypeId", "startDate"],
          properties: {
            employeeId: { type: "string", format: "uuid" },
            employmentTypeId: { type: "string", format: "uuid" },
            startDate: { type: "string", format: "date", example: "2025-04-01" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Employment assigned',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            employmentType: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                name: { type: "string" },
                workingHours: { type: "number" },
                breakTimeMinutes: { type: "number" },
                metadata: { type: "object", nullable: true },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" }
              }
            },
            employee: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                metadata: { type: "object", nullable: true }
              }
            },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  EmploymentController.assignEmployment
);
router.delete(
  '/unassign-employment/:employeeId/:employmentTypeId',
  /*
  #swagger.tags = ['Employment'],
  #swagger.summary = 'Unassign employment type from employee',
  #swagger.description = 'Unassigns a specific employment type from a given employee. Requires admin privileges.',
  #swagger.path = '/employment/unassign-employment/{employeeId}/{employmentTypeId}',
  #swagger.parameters['employeeId'] = {
    in: 'path',
    description: 'UUID of the employee',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '9ad0ae34-f3db-4761-a481-807f87ec62cb'
  },
  #swagger.parameters['employmentTypeId'] = {
    in: 'path',
    description: 'UUID of the employment type',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '03d0e14d-d2a6-4ff9-9de6-71dc8a86f23e'
  },
  #swagger.responses[200] = {
    description: 'Employment type unassigned successfully from the employee',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Employment type unassigned successfully.' }
          }
        }
      }
    }
  },
  */
  requireAuth(Roles.ADMIN),
  EmploymentController.unassignEmployment
);
router.get(
  '/employee-employment/:employeeId',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = "Get employee's employment records"
  #swagger.description = 'Returns employment history assigned to a specific employee.'
  #swagger.path = '/employment/employee-employment/{employeeId}'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: '9d149849-861c-4c34-bb07-27546c9a6a40'
  }
  #swagger.responses[200] = {
    description: 'Employee employment history',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            employmentType: {
              type: "object",
              properties: {
                id: { type: "string" },
                name: { type: "string" },
                workingHours: { type: "number" },
                breakTimeMinutes: { type: "number" },
                metadata: { type: "object", nullable: true },
                createdAt: { type: "string", format: "date-time" },
                updatedAt: { type: "string", format: "date-time" }
              }
            },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                metadata: { type: "object", nullable: true }
              }
            },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  EmploymentController.getEmployeeEmployment
);

router.post(
  '/preferred-working-hours',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Set preferred working hours'
  #swagger.description = 'Creates preferred working hours for an employee for a selected date range.'
  #swagger.path = '/employment/preferred-working-hours'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["employeeId", "startTime", "startDate"],
          properties: {
            employeeId: { type: "string", format: "uuid" },
            startTime: { type: "string", example: "08:00" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Preferred hours set',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            startTime: { type: "string" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                metadata: { type: "object", nullable: true }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  PreferredWorkingHoursController.setPreferredWorkingHours
);
router.get(
  '/preferred-working-hours/:employeeId',
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = "Get employee's preferred working hours"
  #swagger.description = 'Returns preferred working hours configured for a specific employee.'
  #swagger.path = '/employment/preferred-working-hours/{employeeId}'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    required: true,
    type: 'string',
    example: '17392cc9-30f1-4e5c-b0d2-3ebf06dc1698'
  }
  #swagger.responses[200] = {
    description: 'Preferred working hours',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string" },
            startTime: { type: "string" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date", nullable: true },
            metadata: { type: "object", nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                metadata: { type: "object", nullable: true }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
*/
  requireAuth(Roles.ADMIN),
  PreferredWorkingHoursController.getPreferredWorkingHours
);

export default router;
