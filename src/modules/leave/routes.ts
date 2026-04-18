import { Router } from "express";
import { LeaveController } from "./controllers/LeaveController";
import { requireAuth } from "../../middlewares/isInRole";
import { Roles } from "../../constants/roles";

const router = Router();

router.post(
  "/",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Add a leave request'
  #swagger.description = 'Creates a leave request for an employee. Requires admin privileges.'
  #swagger.path = '/leave'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: 'object',
          required: ['employeeId', 'startDate', 'endDate'],
          properties: {
            employeeId: { type: 'string', format: 'uuid', example: 'e3a1b15f-1234-4abc-8fdd-1234567890ab' },
            startDate: { type: 'string', format: 'date', example: '2025-08-01' },
            endDate: { type: 'string', format: 'date', example: '2025-08-05' }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Leave request created successfully',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            startDate: { type: 'string', format: 'date' },
            endDate: { type: 'string', format: 'date' },
            isApproved: { type: 'boolean' },
            metadata: { type: 'object', nullable: true },
            employee: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                firstName: { type: 'string' },
                lastName: { type: 'string' }
              }
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.addLeave
);
router.post(
  "/request",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Request a leave (pending status)'
  #swagger.description = `
    Allows an employee to **request** a leave record.  

    The leave will be created with **pending** status and must be later reviewed and approved by an administrator.

    - Requires one of the roles: **ADMIN** or **LEAVES_REQUESTER**.
    - ADMINs may optionally create leaves directly using the /leave/add endpoint instead.
  `
  #swagger.path = '/leave/request'
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          required: ["employeeId", "startDate", "endDate"],
          properties: {
            employeeId: {
              type: "string",
              format: "uuid",
              example: "f713efde-1fd0-4f7b-9bcf-725703c6fda1"
            },
            startDate: {
              type: "string",
              format: "date",
              example: "2025-06-10"
            },
            endDate: {
              type: "string",
              format: "date",
              example: "2025-06-15"
            },
            metadata: {
              type: "object",
              nullable: true
            }
          }
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Leave request successfully created (pending)',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
            isApproved: { type: "boolean", example: false },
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
  "/",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get all leaves'
  #swagger.description = 'Retrieves all leave requests. Requires admin or manager role.'
  #swagger.path = '/leave'
  #swagger.responses[200] = {
    description: 'List of leave requests',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            leaves: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  isApproved: { type: 'boolean' },
                  metadata: { type: ['object', 'null'], nullable: true },
                  employee: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', format: 'uuid' },
                      firstName: { type: 'string' },
                      lastName: { type: 'string' }
                    }
                  },
                  createdAt: { type: 'string', format: 'date-time' },
                  updatedAt: { type: 'string', format: 'date-time' },
                  rejectedAt: { type: ['string', 'null'], format: 'date-time', nullable: true }
                }
              }
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin or leave manager required' }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER, Roles.LEAVES_VIEWER]),
  LeaveController.getAll
);
router.get(
  "/for-month/:year/:month",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get leaves for a specific month'
  #swagger.description = 'Returns all leave requests that overlap the specified year and month. Available to administrators and leave roles.'
  #swagger.path = '/leave/for-month/{year}/{month}'
  #swagger.parameters['year'] = {
    in: 'path',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '08'
  }
  #swagger.responses[200] = {
    description: 'List of leaves for the selected month',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            leaves: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid' },
                  startDate: { type: 'string', format: 'date' },
                  endDate: { type: 'string', format: 'date' },
                  isApproved: { type: 'boolean' },
                  metadata: { type: ['object', 'null'], nullable: true },
                  employee: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', format: 'uuid' },
                      firstName: { type: 'string' },
                      lastName: { type: 'string' }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: missing leave permissions' }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER, Roles.LEAVES_VIEWER]),
  LeaveController.getAllForMonth
);
router.get(
  `/:leaveId`,
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Get leave by ID'
  #swagger.description = 'Returns the details of a specific leave.'
  #swagger.path = '/leave/{leaveId}'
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
            id: { type: "string", format: "uuid" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
            isApproved: { type: "boolean" },
            metadata: { type: ["object", "null"], nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
            rejectedAt: { type: ["string", "null"], format: "date-time", nullable: true }
          },
          required: ["id", "startDate", "endDate", "isApproved", "employee", "createdAt", "updatedAt", "rejectedAt"]
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' }
  */
  requireAuth(Roles.ADMIN),
  LeaveController.getById
);
router.get(
  "/request/pdf/:leaveId",
  /*
  #swagger.tags = ['Leave', 'Reports']
  #swagger.summary = 'Download leave request PDF'
  #swagger.description = 'Generates and streams a PDF version of a leave request. Requires admin or manager role.'
  #swagger.path = '/leave/request/pdf/{leaveId}'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    description: 'UUID of the leave request',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'f9a7b13c-22d4-4abc-afdd-442233556677'
  }
  #swagger.responses[200] = {
    description: 'Leave request PDF generated and streamed',
    content: {
      "application/pdf": {
        schema: { type: 'string', format: 'binary' }
      }
    },
    headers: {
      'Content-Disposition': {
        description: 'Suggested filename',
        schema: { type: 'string', example: 'leave_request_f9a7b13c.pdf' }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin or leave manager role required' }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.downloadLeaveRequest
);
router.get(
  "/report/xlsx/:year/:month",
  /*
  #swagger.tags = ['Leave', 'Reports']
  #swagger.summary = 'Download monthly leave report XLSX'
  #swagger.description = 'Generates and downloads a monthly leave report in XLSX format for Optima integration. Requires admin or leave manager role.'
  #swagger.path = '/leave/report/xlsx/{year}/{month}'
  #swagger.produces = ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']
  #swagger.parameters['year'] = {
    in: 'path',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '08'
  }
  #swagger.responses[200] = {
    description: 'Monthly leave XLSX report generated and streamed',
    content: {
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": {
        schema: { type: 'string', format: 'binary' }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin or leave manager role required' }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.downloadMonthlyReportOptimaXLSX
);
router.delete(
  "/:leaveId",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Reject a leave request (Leave Manager only)'
  #swagger.description = `
    Allows a **Leave Manager** to **reject** an existing leave request.

    ⚠️ This endpoint is used **only for rejecting** leave requests (setting isApproved to false or deleting them entirely, depending on business logic).  
    To **approve** a leave request, use the dedicated approval endpoint.

    - Requires one of the roles: **ADMIN** or **LEAVES_MANAGER**.
    - Only leave requests with status 'PENDING' should be rejected.
  `
  #swagger.path = '/leave/{leaveId}'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'be21f6e6-89c6-4e0f-b24f-3b1749ae3e7d'
  }
  #swagger.responses[200] = {
    description: 'Leave request rejected successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            message: { type: "string", example: "Leave request rejected successfully" }
          }
        }
      }
    }
  }
  #swagger.responses[404] = {
    description: 'Leave request not found'
  }
  */
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.disapproveLeave
);
router.patch(
  "/:leaveId",
  /*
  #swagger.tags = ['Leave']
  #swagger.summary = 'Approve a leave request (Leave Manager only)'
  #swagger.description = `
    Allows a **Leave Manager** to **approve** an existing leave request.

    ⚠️ This endpoint **only approves** leave requests (sets isApproved to true).  
    To **reject** a leave request, use a dedicated endpoint for rejecting leaves.

    - Requires one of the roles: **ADMIN** or **LEAVES_MANAGER**.
    - Only leave requests with status 'PENDING' can be approved.
  `
  #swagger.path = '/leave/{leaveId}'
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
          required: ["isApproved"],
          properties: {
            isApproved: {
              type: "boolean",
              example: true,
              description: "Must be true to approve the leave."
            }
          }
        }
      }
    }
  }
  #swagger.responses[200] = {
    description: 'Leave approved successfully',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
            isApproved: { type: "boolean" },
            metadata: { type: ["object", "null"], nullable: true },
            employee: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                firstName: { type: "string" },
                lastName: { type: "string" }
              }
            },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" }
          },
          required: ["id", "startDate", "endDate", "isApproved", "employee", "createdAt", "updatedAt"]
        }
      }
    }
  }
*/
  requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
  LeaveController.approveLeave
);
router.patch(
  "/admin/:leaveId",
  /*
  #swagger.tags = ['Leave'],
  #swagger.summary = 'Update leave status (admin)',
  #swagger.description = 'Allows an admin to update a leave request status and date range.',
  #swagger.path = '/leave/admin/{leaveId}'
  #swagger.parameters['leaveId'] = {
    in: 'path',
    description: 'UUID of the leave request to update',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'f9a7b13c-22d4-4abc-afdd-442233556677'
  },
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            newStatus: { type: 'string', enum: ['APPROVED','PENDING','DISAPPROVED'], example: 'APPROVED' },
            startDate: { type: 'string', format: 'date', example: '2025-08-01' },
            endDate: { type: 'string', format: 'date', example: '2025-08-05' }
          },
          required: ['newStatus','startDate','endDate']
        }
      }
    }
  },
  #swagger.responses[200] = {
    description: 'Leave request updated successfully',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            startDate: { type: 'string', format: 'date' },
            endDate: { type: 'string', format: 'date' },
            isApproved: { type: 'boolean' },
            metadata: { type: 'object', nullable: true },
            employee: {
              type: 'object',
              properties: {
                id: { type: 'string', format: 'uuid' },
                firstName: { type: 'string' },
                lastName: { type: 'string' }
              }
            },
            createdAt: { type: 'string', format: 'date-time' },
            updatedAt: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  },
  #swagger.responses[401] = { description: 'Unauthorized: admin role required' },
  #swagger.responses[404] = { description: 'Leave request not found' },
  */
  requireAuth(Roles.ADMIN),
  LeaveController.updateLeaveAdmin
);

export default router;
