import { Router } from 'express';
import { isAdmin } from '../../middlewares/isAdmin';
import { isAuthenticated } from '../../middlewares/authMiddleware';
import { StatisticsController } from './controllers/StatisticsController';
import { requireAuth } from '../../middlewares/isInRole';
import { Roles } from '../../constants/roles';

const router = Router();

router.get(
  '/summary',
  /*
  #swagger.tags = ['Statistics']
  #swagger.summary = 'Get summary statistics'
  #swagger.description = 'Returns an overview of system statistics including employee count, attendance count, active cards, and attendance days.'
  #swagger.path = '/statistics/summary'
  #swagger.responses[200] = {
    description: 'System summary data',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            employeeCount: { type: "number", example: 42 },
            attendanceCount: { type: "number", example: 1053 },
            activeCardsCount: { type: "number", example: 37 },
            daysWithAttendance: { type: "number", example: 25 }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  StatisticsController.getSummary
);
router.get(
  '/attendance-chart-data',
  /*
  #swagger.tags = ['Statistics']
  #swagger.summary = 'Get attendance chart data'
  #swagger.description = 'Returns a list of labels (e.g., dates) and attendance counts for charting purposes.'
  #swagger.path = '/statistics/attendance-chart-data'
  #swagger.responses[200] = {
    description: 'Chart data for attendance',
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            labels: {
              type: "array",
              items: { type: "string" },
              example: ["2025-04-01", "2025-04-02", "2025-04-03"]
            },
            data: {
              type: "array",
              items: { type: "number" },
              example: [10, 15, 8]
            }
          }
        }
      }
    }
  }
*/
  requireAuth(Roles.ADMIN),
  StatisticsController.getAttendanceChartData
);

export default router;
