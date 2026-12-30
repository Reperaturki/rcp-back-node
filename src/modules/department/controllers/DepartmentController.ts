import { NextFunction, Request, Response } from 'express';
import { DepartmentService } from '../services/DepartmentService';
import {
  CreateDepartmentSchema,
  DeleteDepartmentSchema,
  GetDepartmentDetailsSchema,
  UpdateDepartmentSchema,
  UpdateTravelTimesSchema,
} from '../../../types/schemas/department';

export class DepartmentController {
  static async GetTravelTimes(req: Request, res: Response, next: NextFunction) {
    try {
      res.status(200).json(await DepartmentService.GetTravelTimes());
    } catch (e) {
      next(e);
    }
  }

  static async UpdateTravelTimes(req: Request, res: Response, next: NextFunction) {
    try {
      await DepartmentService.UpdateTravelTimes(UpdateTravelTimesSchema.parse(req.body));
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  }

  static async GetAllDepartments(req: Request, res: Response, next: NextFunction) {
    try {
      const departments = await DepartmentService.GetAllDepartments();

      res.status(200).json(departments);
      return;
    } catch (e) {
      next(e);
    }
  }

  static async CreateDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = CreateDepartmentSchema.parse(req.body);

      const newDepartment = await DepartmentService.CreateDepartment(
        validatedData.name,
        validatedData.userId
      );

      res.status(201).json(newDepartment);
      return;
    } catch (e) {
      next(e);
    }
  }

  static async DeleteDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteDepartmentSchema.parse(req.params);

      const result = await DepartmentService.DeleteDepartment(
        validatedData.departmentId
      );

      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
    }
  }

  static async UpdateDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const departmentData = {
        ...req.body,
        departmentId: req.params.departmentId || undefined,
      };
      const validatedData = UpdateDepartmentSchema.parse(departmentData);

      const result = await DepartmentService.UpdateDepartment(
        validatedData.departmentId,
        validatedData.name,
        validatedData.userId
      );

      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
    }
  }

  static async GetDepartmentDetails(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GetDepartmentDetailsSchema.parse(req.params);

      const result = await DepartmentService.GetDepartmentDetails(
        validatedData.departmentId
      );

      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
    }
  }
}
