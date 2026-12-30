import { Router } from 'express';
import { DepartmentController } from './controllers/DepartmentController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/travel-times',
  /*
  #swagger.tags = ['Department']
  #swagger.summary = 'Get active departments and symmetric travel times in minutes'
  #swagger.path = '/department/travel-times'
  #swagger.responses[200] = {
    description: 'One travel time per configured pair',
    content: { 'application/json': { schema: { type: 'object', properties: {
      departments: { type: 'array', items: { type: 'object', properties: {
        id: { type: 'string', format: 'uuid' }, name: { type: 'string' }
      } } },
      travelTimes: { type: 'array', items: { type: 'object', properties: {
        departmentAId: { type: 'string', format: 'uuid' },
        departmentBId: { type: 'string', format: 'uuid' },
        minutes: { type: 'integer', minimum: 0 }
      } } }
    } } } }
  }
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.GetTravelTimes
);
router.patch(
  '/travel-times',
  /*
  #swagger.tags = ['Department']
  #swagger.summary = 'Update selected travel times in both directions. Use null to clear a pair.'
  #swagger.path = '/department/travel-times'
  #swagger.requestBody = {
    required: true,
    content: { 'application/json': { schema: {
      type: 'object', required: ['travelTimes'], properties: {
        travelTimes: { type: 'array', minItems: 1, items: {
          type: 'object', required: ['departmentAId', 'departmentBId', 'minutes'],
          properties: {
            departmentAId: { type: 'string', format: 'uuid' },
            departmentBId: { type: 'string', format: 'uuid' },
            minutes: { type: 'integer', minimum: 0, nullable: true }
          }
        } }
      }
    } } }
  }
  #swagger.responses[204] = { description: 'Travel times updated' }
  #swagger.responses[422] = { description: 'Invalid minutes, inactive department or invalid pair' }
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.UpdateTravelTimes
);

router.get(
  '/',
  /* 
  #swagger.tags = ['Department']
  #swagger.summary = 'Get all departments'
  #swagger.description = 'Returns a list of all departments with basic information and associated user (if any).'
  #swagger.path = '/department'
  #swagger.responses[200] = {
    description: 'List of departments',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            departments: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  name: { type: 'string' },
                  user: {
                    oneOf: [
                      {
                        type: 'object',
                        properties: {
                          id: { type: 'string', format: 'uuid' },
                          email: { type: 'string' },
                          username: { type: 'string' }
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
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER, Roles.LEAVES_VIEWER]),
  DepartmentController.GetAllDepartments
);
router.get(
  '/:departmentId',
  /* 
  #swagger.tags = ['Department']
  #swagger.summary = 'Get department details'
  #swagger.description = 'Returns details of a specific department by ID. Requires admin access.'
  #swagger.path = '/department/{departmentId}'
  #swagger.parameters['departmentId'] = {
    in: 'path',
    description: 'UUID of the department',
    required: true,
    type: 'string',
    example: 'b04d37b1-41e1-4657-b68f-08f6e798f489'
  }
  #swagger.responses[200] = {
    description: 'Department details',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            user: {
              oneOf: [
                {
                  type: 'object',
                  properties: {
                    id: { type: 'string', format: 'uuid' },
                    email: { type: 'string' },
                    username: { type: 'string' }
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
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.GetDepartmentDetails
);
router.post(
  '/',
  /* 
  #swagger.tags = ['Department']
  #swagger.summary = 'Create a new department'
  #swagger.description = 'Creates a new department with the specified name and optional user ID. Requires admin access.'
  #swagger.path = '/department'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Marketing' },
            userId: { type: 'string', format: 'uuid', example: 'e0c233d0-38a3-4729-8494-d2fe2ba4a06c' }
          },
          required: ['name', 'userId']
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Department created successfully',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            userId: { type: 'string', format: 'uuid', nullable: true },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            deletedAt: { type: ['string', 'null'], format: 'date-time' }
          }
        }
      }
    }
  }
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.CreateDepartment
);
router.delete(
  '/:departmentId',
  /* 
  #swagger.tags = ['Department']
  #swagger.summary = 'Delete a department'
  #swagger.description = 'Deletes a department by its UUID. Requires admin access.'
  #swagger.path = '/department/{departmentId}'
  #swagger.parameters['departmentId'] = {
    in: 'path',
    description: 'UUID of the department to delete',
    required: true,
    type: 'string',
    example: 'b04d37b1-41e1-4657-b68f-08f6e798f489'
  }
  #swagger.responses[200] = {
    description: 'Department successfully deleted',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Department deleted successfully' }
          }
        }
      }
    }
  }
  #swagger.responses[409] = { description: 'Department is the only active department of a reader' }
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.DeleteDepartment
);
router.patch(
  '/:departmentId',
  /* 
  #swagger.tags = ['Department']
  #swagger.summary = 'Update a department'
  #swagger.description = 'Updates the name and/or userId of a specific department. Requires admin access.'
  #swagger.path = '/department/{departmentId}'
  #swagger.parameters['departmentId'] = {
    in: 'path',
    description: 'UUID of the department',
    required: true,
    type: 'string',
    example: 'b04d37b1-41e1-4657-b68f-08f6e798f489'
  }
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            name: { type: 'string', example: 'Updated Department Name' },
            userId: { type: ['string', 'null'], format: 'uuid', example: 'e0c233d0-38a3-4729-8494-d2fe2ba4a06c' }
          },
          required: ['name', 'userId']
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Department updated successfully',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            userId: { type: ['string', 'null'], format: 'uuid' },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' },
            deletedAt: { type: ['string', 'null'], format: 'date-time' }
          }
        }
      }
    }
  }
  */
  requireAuth(Roles.ADMIN),
  DepartmentController.UpdateDepartment
);

export default router;
