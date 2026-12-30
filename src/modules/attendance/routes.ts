import { Router } from 'express';
import { AttendanceController } from './controllers/AttendanceController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get('/empty-days', requireAuth(Roles.ADMIN), AttendanceController.emptyDays);

router.post(
    '/bulk-fill',
    requireAuth(Roles.ADMIN),
    AttendanceController.bulkFill,
);

router.post(
    '/read',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = 'Registers an attendance by reading card data'
  #swagger.description = 'Each device scan outside the employee department records the configured travel minutes. Manual corrections do not incur travel time. Scans are accepted even when travel time is not configured.'
  #swagger.path = '/attendance/read'
  #swagger.parameters['x-reader-id'] = {
    in: 'header',
    description: 'UUID of the reader making the request',
    type: 'string',
    example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
  }
  #swagger.requestBody = {
    required: true,
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            cardKey: { type: "string", example: "123" },
            readerId: { type: "string", format: "uuid", example: "b9220257-51ac-4973-926a-96a42d0c7a47" },
            dateTimeRead: { type: "integer", format: "timestamp", example: 1714321231231 }
          },
          required: ["cardKey", "readerId", "dateTimeRead"]
        }
      }
    }
  }
  #swagger.responses[201] = {
    description: 'Attendance successfully registered',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            id: { type: "string", format: "uuid", example: "8df4c8b6-bb62-4b2a-9a1e-39c99132c0de" },
            timestamp: { type: "string", format: "date-time" },
            outsideDepartment: { type: "boolean", example: true },
            adjustedTimestamp: { type: "string", format: "date-time", description: "Entry plus travel time or exit minus travel time." },
            travelMinutes: {
              type: "integer", nullable: true, example: 15,
              description: "Travel time saved for this scan. Null if no route applies or the route has no configured time."
            },
            card: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                key: { type: "string" },
                metadata: { type: "object" }
              }
            },
            reader: {
              type: "object",
              properties: {
                id: { type: "string", format: "uuid" },
                name: { type: "string" },
                type: { type: "string", enum: ["ENTRY", "EXIT", "BOTH"] },
                metadata: { type: "object" }
              }
            },
            employee: {
              type: "object",
              nullable: true,
              properties: {
                id: { type: "string", format: "uuid" },
                firstName: { type: "string" },
                lastName: { type: "string" },
                metadata: { type: "object" }
              }
            },
            metadata: { type: "object" }
          }
        }
      }
    }
  }
  #swagger.responses[422] = { description: 'Invalid input' }
    */
    requireAuth([Roles.ADMIN], true),
    AttendanceController.registerAttendance,
);
router.delete(
    '/:attendanceId',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = 'Deletes a specific attendance record by ID'
  #swagger.description = 'Endpoint to remove an attendance entry identified by its UUID. Requires admin privileges.'
  #swagger.path = '/attendance/{attendanceId}'
  #swagger.parameters['attendanceId'] = {
    in: 'path',
    description: 'UUID of the attendance record to delete',
    required: true,
    type: 'string',
    format: 'uuid',
    example: '8df4c8b6-bb62-4b2a-9a1e-39c99132c0de'
  }
  #swagger.responses[200] = {
    description: 'Attendance record successfully deleted',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            message: { type: 'string', example: 'Attendance record deleted successfully' }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  #swagger.responses[404] = { description: 'Attendance record not found' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.deleteAttendance,
);
router.get(
    '/monthly/:employeeId/:year/:month',
    /*
    #swagger.tags = ['Attendance']
    #swagger.summary = "Get employee's monthly attendance"
    #swagger.description = "Used to display data about monthly attendance of the employee"
    #swagger.path = "/attendance/monthly/{employeeId}/{year}/{month}"
    #swagger.parameters["employeeId"] = {
      in: "path",
      type: "string",
      required: true,
      example: "e9bed270-80fc-4420-8dfe-192e4f92fe47"
    }
    #swagger.parameters["year"] = {
      in: "path",
      type: "number",
      required: true,
      example: 2025
    }
    #swagger.parameters["month"] = {
      in: "path",
      type: "number",
      required: true,
      example: 4
    }
    #swagger.parameters["limit"] = {
      in: "query", required: false, type: "number", example: 100
    }
    #swagger.parameters["offset"] = {
      in: "query", required: false, type: "number", example: 0
    }
    #swagger.parameters["orderBy"] = {
      in: "query", required: false, type: "string", example: "timestamp"
    }
    #swagger.parameters["sort"] = {
      in: "query", required: false, type: "string", enum: ["asc", "desc"], example: "desc"
    }
    #swagger.responses[200] = {
      description: "Successful response",
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              attendances: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    id: { type: "string", format: "uuid" },
                    timestamp: { type: "string", format: "date-time" },
                    adjustedTimestamp: { type: "string", format: "date-time" },
                    outsideDepartment: { type: "boolean" },
                    travelMinutes: { type: "integer", nullable: true, example: 15 },
                    card: {
                      type: "object",
                      properties: {
                        id: { type: "string", format: "uuid" },
                        key: { type: "string" },
                        metadata: { type: "object", nullable: true }
                      }
                    },
                    reader: {
                      type: "object",
                      properties: {
                        id: { type: "string", format: "uuid" },
                        name: { type: "string" },
                        type: { type: "string" },
                        metadata: { type: "object", nullable: true }
                      }
                    },
                    metadata: { type: "object", nullable: true }
                  }
                }
              },
              count: { type: "number", example: 123 },
              offset: { type: "number", example: 0 },
              limit: { type: "number", example: 100 }
            }
          }
        }
      }
    }
  */
    requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER]),
    AttendanceController.getMonthlyAttendanceForEmployee,
);
router.get(
    '/work-hours/:employeeId/:date',
    /*
    #swagger.tags = ['Attendance']
    #swagger.summary = 'Get employee worked hours for the day'
    #swagger.description = 'Used mainly by card readers to display information to employee about his day at work.'
    #swagger.path = '/attendance/work-hours/{employeeId}/{date}'
    #swagger.parameters['x-reader-id'] = {
      in: 'header',
      description: 'UUID of the reader making the request',
      type: 'string',
      example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
    }
    #swagger.parameters['employeeId'] = {
      in: 'path',
      type: 'string',
      required: true,
      example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
    }
    #swagger.parameters['date'] = {
      in: 'path',
      type: 'string',
      required: true,
      example: '2025-04-30'
    }
    #swagger.responses[200] = {
      description: 'Successful response',
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              entry: {type: "string", example: "08:00"},
              exit: {type: "string", example: "16:18"},
              hoursWorked: {type: "number", example: 8},
              minutesWorked: {type: "number", example: 15},
              shortBreakMinutes: {type: "number", example: 3},
              travelMinutes: { type: "integer", example: 30 },
              missingMinutes: {type: "number", example: 0},
              projectedExitTime: {
                type: "string",
                example: "16:18",
                description: "If employee reads Exit before making the daily norm, this will show him the estimated time he should leave, in order to fulfill the daily working norm."
              },
              normStatus: {type: "string", example: "Norma spełniona"},
              normMessage: {type: "string", example: "Etat 8h"},
              adjustedEndTime: {type: "string", example: "Norma spełniona co do joty"}
            }
          }
        }
      }
    }
  */
    requireAuth([Roles.ADMIN], true),
    AttendanceController.getWorkHours,
);
router.get(
    '/daily-norm/:employeeId/:date',
    /* 
    #swagger.tags = ['Attendance']
    #swagger.summary = 'Get employee daily norm for the day'
    #swagger.description = 'Used maily by card reader to display information to employee about how much work does he has that day'
    #swagger.path = '/attendance/daily-norm/{employeeId}/{date}'
    #swagger.parameters['x-reader-id'] = {
      in: 'header',
      description: 'UUID of the reader making the request',
      type: 'string',
      example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
    }
    #swagger.parameters['employeeId'] = {
      in: 'path',
      type: 'string',
      required: true,
      example: 'e9bed270-80fc-4420-8dfe-192e4f92fe47'
    }
    #swagger.parameters['date'] = {
      in: 'path',
      type: 'string',
      required: true,
      example: '2025-04-30'
    }
    #swagger.responses[200] = {
      description: 'Successful response',
      content: {
        "application/json": {
          schema: {
            type: "object",
            properties: {
              requiredMinutes: {type: 'number', example: 0},
              requiredHours: {type: "number", example: 6},
              adjustedStartTime: {type: "string", example: "08:00", description: "Estimated start time, based on preferred start time of the employee"},
              adjustedEndTime: {type: "string", example: "14:00", description: "Estimated end time, based on preferred start time and employment type hours of the employee"},
              isHoliday: {type: "boolean", example: false},
              isWeekend: {type: "boolean", example: false},
              totalLeaveMinutes: {type: "number", example: 120, description: "Leave minutes assigned to employee for the date"}
            }
          }
        }
      }
    }
  */
    requireAuth([Roles.ADMIN], true),
    AttendanceController.calculateDailyNorm,
);
router.get(
    '/monthly-norm/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = "Get monthly norm for employee"
  #swagger.description = "Returns expected working time for each day of the month, considering working hours, holidays and approved leaves."
  #swagger.path = '/attendance/monthly-norm/{employeeId}/{year}/{month}'
  #swagger.parameters["employeeId"] = {
    in: "path", required: true, type: "string", example: "e9bed270-80fc-4420-8dfe-192e4f92fe47"
  }
  #swagger.parameters["year"] = {
    in: "path", required: true, type: "number", example: 2025
  }
  #swagger.parameters["month"] = {
    in: "path", required: true, type: "number", example: 4
  }
  #swagger.responses[200] = {
    description: "Successful response",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            requiredMonthlyHours: { type: "number", example: 160 },
            requiredMonthlyMinutes: { type: "number", example: 0 },
            days: {
              type: "object",
              additionalProperties: {
                type: "object",
                properties: {
                  day: { type: "number", example: 1 },
                  type: { type: "string", example: "Workday" },
                  requiredMinutes: { type: "number", example: 480 },
                  requiredHours: { type: "string", example: "8.00" },
                  leaveMinutes: { type: "number", example: 0 }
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
    AttendanceController.getMonthlyNorm,
);
router.get(
    '/monthly-report/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = "Get full monthly attendance report"
  #swagger.description = "Returns a detailed summary of the employee's attendance for the specified month."
  #swagger.path = '/attendance/monthly-report/{employeeId}/{year}/{month}'
  #swagger.parameters["employeeId"] = {
    in: "path", required: true, type: "string"
  }
  #swagger.parameters["year"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.parameters["month"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.parameters['x-reader-id'] = {
    in: 'header',
    description: 'UUID of the reader making the request',
    type: 'string',
    example: 'b9220257-51ac-4973-926a-96a42d0c7a47'
  }
  #swagger.responses[200] = {
    description: "Report data with statistics",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            reportData: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  date: { type: "string", example: "01.04.2025" },
                  type: { type: "string", example: "Workday" },
                  requiredHours: { type: "number", example: 8 },
                  requiredMinutes: { type: "number", example: 0 },
                  workedHours: { type: "number", example: 7 },
                  workedMinutes: { type: "number", example: 30 },
                  shortBreakTime: { type: "number", example: "0" },
                  travelMinutes: { type: "integer", example: 30 },
                  startTime: { type: "string", example: "08:05" },
                  endTime: { type: "string", example: "15:35" }
                }
              }
            },
            totalWorkedHours: { type: "number", example: 160 },
            totalWorkedMinutes: { type: "number", example: 0 },
            requiredMonthlyHours: { type: "number", example: 160 },
            requiredMonthlyMinutes: { type: "number", example: 0 },
            totalDeficitHours: { type: "number", example: 0 },
            totalDeficitMinutes: { type: "number", example: 0 },
            overtimeWeekdaysHours: { type: "number", example: 2 },
            overtimeWeekdaysMinutes: { type: "number", example: 30 },
            overtimeSaturdaysHours: { type: "number", example: 4 },
            overtimeSaturdaysMinutes: { type: "number", example: 0 },
            finalOvertimeHours: { type: "number", example: 4 },
            finalOvertimeMinutes: { type: "number", example: 0 },
            missingNormHours: { type: "number", example: 0 },
            missingNormMinutes: { type: "number", example: 0 }
          }
        }
      }
    }
  }
*/
    requireAuth([Roles.ADMIN, Roles.LEAVES_MANAGER], true),
    AttendanceController.getMonthlyReport,
);
router.get(
    '/monthly-report/csv/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = "Download monthly CSV report"
  #swagger.description = "Returns a CSV stream for employee's monthly attendance."
  #swagger.path = '/attendance/monthly-report/csv/{employeeId}/{year}/{month}'
  #swagger.produces = ["text/csv"]
  #swagger.parameters["employeeId"] = {
    in: "path", required: true, type: "string"
  }
  #swagger.parameters["year"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.parameters["month"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.responses[200] = {
    description: "CSV report stream",
    content: {
      "text/csv": {
        schema: { type: "string", format: "binary" }
      }
    }
  }
*/
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlyReportCsv,
);
router.get(
    '/monthly-report/pdf/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = "Download monthly PDF report"
  #swagger.description = "Returns a PDF stream with employee's attendance report for printing or preview."
  #swagger.path = '/attendance/monthly-report/pdf/{employeeId}/{year}/{month}'
  #swagger.produces = ["application/pdf"]
  #swagger.parameters["employeeId"] = {
    in: "path", required: true, type: "string"
  }
  #swagger.parameters["year"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.parameters["month"] = {
    in: "path", required: true, type: "number"
  }
  #swagger.responses[200] = {
    description: "PDF report stream",
    content: {
      "application/pdf": {
        schema: { type: "string", format: "binary" }
      }
    }
  }
*/
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlyReportPdf,
);
router.get(
    '/monthly-report/everyone/pdf/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = 'Download monthly PDF report for everyone'
  #swagger.description = 'Generates and downloads a comprehensive PDF report for all employees for the specified year and month. Admin access required.'
  #swagger.path = '/attendance/monthly-report/everyone/pdf/{year}/{month}'
  #swagger.parameters['year'] = {
    in: 'path',
    description: 'Year of the report (4 digits)',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    description: 'Month of the report (2 digits, 01-12)',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '07'
  }
  #swagger.responses[200] = {
    description: 'PDF report successfully generated and streamed',
    content: {
      "application/pdf": {
        schema: {
          type: 'string',
          format: 'binary'
        },
        headers: {
          'Content-Disposition': {
            description: 'Suggested filename for the PDF',
            schema: {
              type: 'string',
              example: 'monthly_report_2025_07.pdf'
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlyReportForEveryonePdf,
);
router.get(
    '/monthly-report/attendance-list/pdf/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = 'Download monthly attendance list PDF for one employee'
  #swagger.description = 'Generates and downloads a PDF attendance list for a specified employee for the given year and month. Admin access required.'
  #swagger.path = '/attendance/monthly-report/attendance-list/pdf/{employeeId}/{year}/{month}'
  #swagger.parameters['employeeId'] = {
    in: 'path',
    description: 'UUID of the employee',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'e3a1b15f-1234-4abc-8fdd-1234567890ab'
  }
  #swagger.parameters['year'] = {
    in: 'path',
    description: 'Year of the report (4 digits)',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    description: 'Month of the report (2 digits, 01-12)',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '07'
  }
  #swagger.responses[200] = {
    description: 'PDF attendance list successfully generated and streamed',
    content: {
      "application/pdf": {
        schema: {
          type: 'string',
          format: 'binary'
        },
        headers: {
          'Content-Disposition': {
            description: 'Suggested filename for the PDF',
            schema: {
              type: 'string',
              example: 'attendance_list_john_doe_2025_07.pdf'
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlyAttendanceListPdf,
);
router.get(
    '/monthly-report/attendance-list/everyone/pdf/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = 'Download monthly attendance list PDF for all employees'
  #swagger.description = 'Generates and downloads a PDF attendance list for all employees for the specified year and month. Admin access required.'
  #swagger.path = '/attendance/monthly-report/attendance-list/everyone/pdf/{year}/{month}'
  #swagger.parameters['year'] = {
    in: 'path',
    description: 'Year of the report (4 digits)',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    description: 'Month of the report (2 digits, 01-12)',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '07'
  }
  #swagger.responses[200] = {
    description: 'PDF attendance list for all employees successfully generated and streamed',
    content: {
      "application/pdf": {
        schema: {
          type: 'string',
          format: 'binary'
        },
        headers: {
          'Content-Disposition': {
            description: 'Suggested filename for the PDF',
            schema: {
              type: 'string',
              example: 'attendance_list_all_2025_07.pdf'
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlyAttendanceListForEveryonePdf,
);
router.get(
    '/unregistered',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = "Get unregistered card reads"
  #swagger.description = "Returns card reads which failed due to missing card or employee, stored temporarily in Redis."
  #swagger.path = '/attendance/unregistered'
  #swagger.responses[200] = {
    description: "List of unregistered card reads",
    content: {
      "application/json": {
        schema: {
          type: "array",
          items: {
            type: "object",
            properties: {
              cardKey: { type: "string", example: "ABC123" },
              readerId: { type: "string", format: "uuid" },
              timestamp: { type: "number", example: 1714321231231 },
              reason: { type: "string", example: "Card not assigned to any employee" }
            }
          }
        }
      }
    }
  }
*/
    requireAuth(Roles.ADMIN),
    AttendanceController.getUnregisteredCardReads,
);
router.get(
    '/daily',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = 'Fetches attendance records for a specific date'
  #swagger.description = 'Returns all attendance entries registered on the given date. Requires admin authentication.'
  #swagger.path = '/attendance/daily'
  #swagger.parameters['date'] = {
    in: 'query',
    description: 'Date for which attendance data is requested (format: YYYY-MM-DD)',
    required: true,
    type: 'string',
    example: '2025-07-31'
  }
  #swagger.responses[200] = {
    description: 'List of attendance records for the specified date',
    content: {
      "application/json": {
        schema: {
          type: 'object',
          properties: {
            attendances: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string', format: 'uuid', example: '8df4c8b6-bb62-4b2a-9a1e-39c99132c0de' },
                  timestamp: { type: 'string', format: 'date-time', example: '2025-07-31T08:15:30Z' },
                  adjustedTimestamp: { type: "string", format: "date-time" },
                  outsideDepartment: { type: "boolean" },
                  travelMinutes: { type: "integer", nullable: true, example: 15 },
                  employee: {
                    oneOf: [
                      {
                        type: 'object',
                        properties: {
                          id: { type: 'string', format: 'uuid', example: 'e3a1b15f-1234-4abc-8fdd-1234567890ab' },
                          firstName: { type: 'string', example: 'John' },
                          lastName: { type: 'string', example: 'Doe' }
                        }
                      },
                      { type: 'null' }
                    ]
                  },
                  card: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', format: 'uuid', example: 'c1f5b16d-5678-4abc-9fdd-9876543210cd' },
                      key: { type: 'string', example: '123' },
                      metadata: { type: 'object', nullable: true }
                    }
                  },
                  reader: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', format: 'uuid', example: 'd9e2a99b-4321-4abc-afdd-112233445566' },
                      name: { type: 'string', example: 'Main Entrance Reader' },
                      type: { type: 'string', example: 'ENTRY' },
                      metadata: { type: 'object', nullable: true }
                    }
                  },
                  metadata: { type: 'object', nullable: true }
                }
              }
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.getAttendanceForDate,
);
router.get(
    '/:employeeId',
    /*
  #swagger.tags = ['Attendance']
  #swagger.summary = "Get all attendance records for an employee"
  #swagger.description = "Returns all attendance records for an employee, paginated and optionally sorted."
  #swagger.path = '/attendance/{employeeId}'
  #swagger.parameters["employeeId"] = {
    in: "path", required: true, type: "string"
  }
  #swagger.parameters["limit"] = {
    in: "query", required: false, type: "number", example: 100
  }
  #swagger.parameters["offset"] = {
    in: "query", required: false, type: "number", example: 0
  }
  #swagger.parameters["orderBy"] = {
    in: "query", required: false, type: "string", example: "timestamp"
  }
  #swagger.parameters["sort"] = {
    in: "query", required: false, type: "string", enum: ["asc", "desc"], example: "desc"
  }
  #swagger.responses[200] = {
    description: "Paginated attendance list",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            attendances: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  id: { type: "string" },
                  timestamp: { type: "string", format: "date-time" },
                  adjustedTimestamp: { type: "string", format: "date-time" },
                  outsideDepartment: { type: "boolean" },
                  travelMinutes: { type: "integer", nullable: true, example: 15 },
                  card: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      key: { type: "string" },
                      metadata: { type: "object", nullable: true }
                    }
                  },
                  reader: {
                    type: "object",
                    properties: {
                      id: { type: "string" },
                      name: { type: "string" },
                      type: { type: "string" },
                      metadata: { type: "object", nullable: true }
                    }
                  },
                  metadata: { type: "object", nullable: true }
                }
              }
            },
            count: { type: "number", example: 200 },
            offset: { type: "number", example: 0 },
            limit: { type: "number", example: 100 }
          }
        }
      }
    }
  }
*/
    requireAuth(Roles.ADMIN),
    AttendanceController.getAttendance,
);
router.get(
    '/monthly-report/summary/json/:employeeId/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = 'Download monthly summary JSON for one employee'
  #swagger.description = 'Generates and downloads a monthly attendance summary as a JSON file for the specified employee. Admin access required.'
  #swagger.path = '/attendance/monthly-report/summary/json/{employeeId}/{year}/{month}'
  #swagger.produces = ['application/json']
  #swagger.parameters['employeeId'] = {
    in: 'path',
    description: 'UUID of the employee',
    required: true,
    type: 'string',
    format: 'uuid',
    example: 'e3a1b15f-1234-4abc-8fdd-1234567890ab'
  }
  #swagger.parameters['year'] = {
    in: 'path',
    description: 'Year of the summary (4 digits)',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    description: 'Month of the summary (2 digits, 01-12)',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '07'
  }
  #swagger.responses[200] = {
    description: 'Monthly summary JSON successfully generated and streamed',
    content: {
      'application/json': {
        schema: {
          type: 'string',
          format: 'binary'
        },
        headers: {
          'Content-Disposition': {
            description: 'Suggested filename for the JSON file',
            schema: {
              type: 'string',
              example: 'Podsumowanie_Miesieczne_John_Doe_2025_07.json'
            }
          }
        },
        examples: {
          sample: {
            value: {
              uuid: 'e3a1b15f-1234-4abc-8fdd-1234567890ab',
              firstName: 'John',
              lastName: 'Doe',
              workedHours: 160,
              workedMinutes: 0,
              overtimeWeekdaysHours: 4,
              overtimeWeekdaysMinutes: 30,
              overtimeSaturdaysHours: 0,
              overtimeSaturdaysMinutes: 0,
              leaveHours: 8,
              leaveMinutes: 0
            }
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlySummaryJson,
);
router.get(
    '/monthly-report/summary/everyone/json/:year/:month',
    /*
  #swagger.tags = ['Attendance', 'Reports']
  #swagger.summary = 'Download monthly summary JSON for all employees'
  #swagger.description = 'Generates and downloads a monthly attendance summary as a JSON file for all active employees. Admin access required.'
  #swagger.path = '/attendance/monthly-report/summary/everyone/json/{year}/{month}'
  #swagger.produces = ['application/json']
  #swagger.parameters['year'] = {
    in: 'path',
    description: 'Year of the summary (4 digits)',
    required: true,
    type: 'string',
    pattern: '^\\d{4}$',
    example: '2025'
  }
  #swagger.parameters['month'] = {
    in: 'path',
    description: 'Month of the summary (2 digits, 01-12)',
    required: true,
    type: 'string',
    pattern: '^(0[1-9]|1[0-2])$',
    example: '07'
  }
  #swagger.responses[200] = {
    description: 'Monthly summary JSON for all employees successfully generated and streamed',
    content: {
      'application/json': {
        schema: {
          type: 'string',
          format: 'binary'
        },
        headers: {
          'Content-Disposition': {
            description: 'Suggested filename for the JSON file',
            schema: {
              type: 'string',
              example: 'Podsumowanie_Miesieczne_EVERYONE_2025_07.json'
            }
          }
        },
        examples: {
          sample: {
            value: [
              {
                uuid: 'e3a1b15f-1234-4abc-8fdd-1234567890ab',
                firstName: 'John',
                lastName: 'Doe',
                workedHours: 160,
                workedMinutes: 0,
                overtimeWeekdaysHours: 4,
                overtimeWeekdaysMinutes: 30,
                overtimeSaturdaysHours: 0,
                overtimeSaturdaysMinutes: 0,
                leaveHours: 8,
                leaveMinutes: 0
              },
              {
                uuid: 'f4b2c26a-4321-4def-9abc-abcdef123456',
                firstName: 'Jane',
                lastName: 'Smith',
                error: 'Employee not found.'
              }
            ]
          }
        }
      }
    }
  }
  #swagger.responses[401] = { description: 'Unauthorized: admin privileges required' }
  */
    requireAuth(Roles.ADMIN),
    AttendanceController.downloadMonthlySummaryForEveryoneJson,
);

export default router;
