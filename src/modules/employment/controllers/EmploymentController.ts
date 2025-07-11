import { Request, Response, NextFunction } from "express";
import { EmploymentService } from "../services/EmploymentService";
import {
  AssignEmploymentSchema,
  CreateEmploymentTypeSchema,
  DeleteEmploymentTypeSchema,
  GetAllEmploymentTypesSchema,
  GetEmployeeEmploymentSchema,
  GetEmploymentTypeByIdSchema,
  UnassignEmploymentSchema,
} from "../../../types/schemas/employment";
import { CardReaderService } from "modules/cardReader/services/CardReaderService";

export class EmploymentController {
  static async createEmploymentType(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = CreateEmploymentTypeSchema.parse(req.body);
      const employmentType = await EmploymentService.createEmploymentType(
        validatedData.name,
        validatedData.workingHours,
        validatedData.breakTimeMinutes
      );
      res.status(201).json(employmentType);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async deleteEmploymentType(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = DeleteEmploymentTypeSchema.parse(req.params);

      const result = await EmploymentService.deleteEmploymentType(
        validatedData.employmentId
      );

      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
    }
  }

  static async getEmploymentTypes(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetAllEmploymentTypesSchema.parse(req.query);

      const employmentTypes = await EmploymentService.getEmploymentTypes(
        validatedData.limit,
        validatedData.offset,
        validatedData.orderBy,
        validatedData.sort
      );
      res.status(200).json(employmentTypes);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getEmploymentTypeById(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetEmploymentTypeByIdSchema.parse(req.params);

      const employmentType = await EmploymentService.getEmploymentTypeById(
        validatedData.employmentTypeId
      );

      res.status(200).json(employmentType);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async assignEmployment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = AssignEmploymentSchema.parse(req.body);

      const employmentRecord =
        await EmploymentService.assignEmploymentToEmployee(
          validatedData.employeeId,
          validatedData.employmentTypeId,
          new Date(validatedData.startDate),
          validatedData.endDate ? new Date(validatedData.endDate) : undefined
        );
      res.status(201).json(employmentRecord);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async unassignEmployment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = UnassignEmploymentSchema.parse(req.params);

      const employmentRecord = await EmploymentService.unassignEmployment(
        validatedData.employeeId,
        validatedData.employmentTypeId
      );
      res.status(201).json(employmentRecord);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getEmployeeEmployment(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetEmployeeEmploymentSchema.parse(req.params);

      const employment = await EmploymentService.getEmployeeEmployment(
        validatedData.employeeId
      );
      res.status(200).json(employment);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }
}
