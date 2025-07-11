import { Request, Response, NextFunction } from "express";
import { PreferredWorkingHoursService } from "../services/PreferredWorkingHoursService";
import {
  GetPreferredWorkingHoursSchema,
  SetPreferredWorkingHoursSchema,
} from "../../../types/schemas/employment";

export class PreferredWorkingHoursController {
  static async setPreferredWorkingHours(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = SetPreferredWorkingHoursSchema.parse(req.body);

      const result =
        await PreferredWorkingHoursService.setPreferredWorkingHours(
          validatedData.employeeId,
          validatedData.startTime,
          new Date(validatedData.startDate),
          validatedData.endDate ? new Date(validatedData.endDate) : undefined
        );
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getPreferredWorkingHours(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetPreferredWorkingHoursSchema.parse(req.params);

      const result =
        await PreferredWorkingHoursService.getPreferredWorkingHours(
          validatedData.employeeId
        );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}
