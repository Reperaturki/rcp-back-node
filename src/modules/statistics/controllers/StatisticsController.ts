import { Request, Response, NextFunction } from "express";
import { StatisticsService } from "../services/StatisticsService";

export class StatisticsController {
  static async getSummary(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatisticsService.summary();

      res.status(200).json(stats);
    } catch (e) {
      next(e);
      return;
    }
  }

  static async getAttendanceChartData(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const chartData = await StatisticsService.attendanceChartData();
      res.status(200).json(chartData);
    } catch (e) {
      next(e);
      return;
    }
  }
}
