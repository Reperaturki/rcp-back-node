import { Router } from "express";
import { EmploymentController } from "./controllers/EmploymentController";
import { PreferredWorkingHoursController } from "./controllers/PreferredWorkingHoursController";
import { isAuthenticated } from "../../middlewares/authMiddleware";
import { isAdmin } from "../../middlewares/isAdmin";

const router = Router();

router.post(
  "/employment-type",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Create new employment type'
  #swagger.description = 'Creates a new employment type with defined working hours and optional metadata.'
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
*/
  isAuthenticated,
  isAdmin,
  EmploymentController.createEmploymentType
);
router.delete(
  "/employment-type/:employmentId",
  isAuthenticated,
  isAdmin,
  EmploymentController.deleteEmploymentType
);
router.get(
  "/employment-types",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Get all employment types'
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
*/
  isAuthenticated,
  isAdmin,
  EmploymentController.getEmploymentTypes
);
router.get(
  "/employment-types/:employmentTypeId",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Get employment type by ID'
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
*/
  isAuthenticated,
  isAdmin,
  EmploymentController.getEmploymentTypeById
);
router.post(
  "/assign-employment",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Assign employment type to employee'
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
*/
  isAuthenticated,
  isAdmin,
  EmploymentController.assignEmployment
);
router.delete(
  "/unassign-employment/:employeeId/:employmentTypeId",
  isAuthenticated,
  isAdmin,
  EmploymentController.unassignEmployment
);
router.get(
  "/employee-employment/:employeeId",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = "Get employee's employment records"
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
*/
  isAuthenticated,
  isAdmin,
  EmploymentController.getEmployeeEmployment
);

router.post(
  "/preferred-working-hours",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = 'Set preferred working hours'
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
*/
  isAuthenticated,
  isAdmin,
  PreferredWorkingHoursController.setPreferredWorkingHours
);
router.get(
  "/preferred-working-hours/:employeeId",
  /*
  #swagger.tags = ['Employment']
  #swagger.summary = "Get employee's preferred working hours"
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
*/
  isAuthenticated,
  isAdmin,
  PreferredWorkingHoursController.getPreferredWorkingHours
);

export default router;
