import { Request, Response, NextFunction } from "express";
import { SpecialWorkdayAdjustmentService } from "../services/SpecialWorkdayAdjustmentService";
import {
  CreateAdjustmentSchema,
  DeleteAdjustmentSchema,
  GetAdjustmentsByMonthSchema,
  GetAllAdjustmentsSchema,
  GetAdjustmentByIdSchema,
} from "../../../types/schemas/workdayAdjustment";

export class WorkdayAdjustmentController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllAdjustmentsSchema.parse(req.query);

      const adjustments = await SpecialWorkdayAdjustmentService.getAll(
        validatedData.limit,
        validatedData.offset,
        validatedData.orderBy,
        validatedData.sort
      );
      res.status(200).json(adjustments);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getByMonth(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAdjustmentsByMonthSchema.parse(req.params);

      const adjustments =
        await SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(
          validatedData.year,
          validatedData.month
        );
      res.status(200).json(adjustments);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAdjustmentByIdSchema.parse(req.params);

      const adjustment = await SpecialWorkdayAdjustmentService.getById(
        validatedData.adjustmentId
      );

      res.status(200).json(adjustment);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = CreateAdjustmentSchema.parse(req.body);

      const adjustment = await SpecialWorkdayAdjustmentService.createAdjustment(
        validatedData.date,
        validatedData.type,
        validatedData.time,
        validatedData.reason
      );
      res.status(201).json(adjustment);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteAdjustmentSchema.parse(req.params);

      const result = await SpecialWorkdayAdjustmentService.deleteAdjustment(
        validatedData.id
      );
      res.status(204).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }
}
