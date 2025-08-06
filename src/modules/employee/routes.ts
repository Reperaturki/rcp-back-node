import { Router } from 'express';
import { EmployeeController } from './controllers/EmployeeController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Get all employees'
  #swagger.description = 'Returns a paginated list of all employees.'
  #swagger.path = '/employee/'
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
                  middleName: {
                    anyOf: [
                      { type: "string" },
                      { type: "null" }
                    ]
                  },
                  lastName: { type: "string" },
                  metadata: {
                    anyOf: [
                      { type: "object" },
                      { type: "null" }
                    ]
                  },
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
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  EmployeeController.getAll
);
router.get(
  '/by-department/:departmentId',
  /* 
  #swagger.tags = ['Employee']
  #swagger.summary = 'Get employees by department ID'
  #swagger.description = 'Returns a list of employees assigned to a specific department. Requires authentication.'
  #swagger.path = '/employee/by-department/{departmentId}'
  #swagger.parameters['departmentId'] = {
    in: 'path',
    description: 'UUID of the department',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'b04d37b1-41e1-4657-b68f-08f6e798f489'
  }
  #swagger.responses[200] = {
    description: 'List of employees assigned to the specified department',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            employees: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  firstName: { type: 'string', example: 'John' },
                  middleName: { type: ['string', 'null'], example: 'Edward' },
                  lastName: { type: 'string', example: 'Doe' },
                  department: {
                    oneOf: [
                      {
                        type: 'object',
                        properties: {
                          id: { type: 'string', format: 'uuid' },
                          name: { type: 'string', example: 'HR' }
                        }
                      },
                      { type: 'null' }
                    ]
                  },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' }
                }
              }
            }
          }
        }
      }
    }
  }
  */
  requireAuth(),
  EmployeeController.getByDepartment
);
router.get(
  '/:id',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Get one employee'
  #swagger.description = 'Returns full employee details by ID, including cards, leaves, employment records, and preferred hours.'
  #swagger.path = '/employee/{employeeId}'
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
router.post(
  '/',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Create a new employee'
  #swagger.description = 'Adds a new employee to the system.'
  #swagger.path = '/employee/'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["firstName", "lastName"],
          properties: {
            firstName: { type: "string", example: "Jan" },
            middleName: {
              anyOf: [
                { type: "string" },
                { type: "null" }
              ],
              example: "Adam"
            },
            lastName: { type: "string", example: "Kowalski" },
            metadata: {
              anyOf: [
                { type: "object" },
                { type: "null" }
              ]
            }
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
            middleName: {
              anyOf: [
                { type: "string" },
                { type: "null" }
              ]
            },
            lastName: { type: "string" },
            metadata: {
              anyOf: [
                { type: "object" },
                { type: "null" }
              ]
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
  EmployeeController.create
);
router.patch(
  '/:employeeId',
  /*
  #swagger.tags = ['Employee']
  #swagger.summary = 'Update employee'
  #swagger.description = 'Updates details of an existing employee.'
  #swagger.path = '/employee/{employeeId}'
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
  #swagger.path = '/employee/{employeeId}'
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
