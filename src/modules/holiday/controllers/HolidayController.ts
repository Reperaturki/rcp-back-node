import { Request, Response, NextFunction } from "express";
import { HolidayService } from "../services/HolidayService";
import {
  AddHolidaySchema,
  DeleteHolidaySchema,
  GetHolidaysSchema,
} from "../../../types/schemas/holiday";

export class HolidayController {
  static async addHoliday(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = AddHolidaySchema.parse(req.body);

      const holiday = await HolidayService.addHoliday(
        validatedData.name,
        validatedData.date,
        validatedData.isFixed
      );
      res.status(201).json(holiday);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getHolidays(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetHolidaysSchema.parse(req.params);

      const holidays = await HolidayService.getHolidaysForYear(
        validatedData.year
      );
      res.status(200).json(holidays);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async deleteHoliday(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteHolidaySchema.parse(req.params);

      const result = await HolidayService.deleteHoliday(validatedData.id);

      res.status(204).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }
}
