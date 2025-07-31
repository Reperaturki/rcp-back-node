const swaggerAutogen = require('swagger-autogen')();

const doc = {
  info: {
    title: 'RCP Api',
    description: 'API for RCP system',
  },
  openapi: '3.0.0',
  host: '192.168.2.32:4000',
  tags: [
    {
      name: 'Attendance',
      description: 'Routes for attendance API',
    },
    {
      name: 'Auth',
      description: 'Routes for auth API',
    },
    {
      name: 'Card',
      description: 'Routes for card API',
    },
    {
      name: 'Card Reader',
      description: 'Routes for card reader API',
    },
    {
      name: 'Employee',
      description: 'Routes for employee API',
    },
    {
      name: 'Employment',
      description: 'Routes for employment API',
    },
    {
      name: 'Holiday',
      description: 'Routes for holiday API',
    },
    {
      name: 'Leave',
      description: 'Routes for leave API',
    },
    {
      name: 'Statistics',
      description: 'Routes for statistics API',
    },
    {
      name: 'User',
      description: 'Routes for user API',
    },
    {
      name: 'Workday adjustment',
      description: 'Routes for workday adjustment API',
    },
    {
      name: 'Department',
      description: 'Routes for department API',
    },
    {
      name: 'Reports',
      description: 'Routes for reports API',
    },
  ],
};

const outputFile = './src/swagger/swagger_output.json';
const endpointsFiles = [
  './src/modules/attendance/routes.ts',
  './src/modules/auth/routes.ts',
  './src/modules/card/routes.ts',
  './src/modules/cardReader/routes.ts',
  './src/modules/department/routes.ts',
  './src/modules/employee/routes.ts',
  './src/modules/employment/routes.ts',
  './src/modules/holiday/routes.ts',
  './src/modules/leave/routes.ts',
  './src/modules/statistics/routes.ts',
  './src/modules/user/routes.ts',
  './src/modules/workdayAdjustment/routes.ts',
];

swaggerAutogen(outputFile, endpointsFiles, doc);
