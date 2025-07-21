import { Request, Response, NextFunction } from 'express';
import { EmployeeService } from '../services/EmployeeService';
import {
  CreateEmployeeSchema,
  DeleteEmployeeSchema,
  GetAllEmployeesSchema,
  GetEmployeesByDepartmentSchema,
  GetOneEmployeeSchema,
  UpdateEmployeeSchema,
} from '../../../types/schemas/employee';

export class EmployeeController {
  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllEmployeesSchema.parse(req.query);

      const employees = await EmployeeService.getAll(
        validatedData.limit,
        validatedData.offset,
        validatedData.orderBy,
        validatedData.sort
      );
      res.status(200).json(employees);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async getByDepartment(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetEmployeesByDepartmentSchema.parse(req.params);

      const employees = await EmployeeService.getByDepartment(
        validatedData.departmentId
      );

      res.status(200).json(employees);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async getOne(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetOneEmployeeSchema.parse(req.params);
      const employee = await EmployeeService.getOne(validatedData.id);
      res.status(200).json(employee);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = CreateEmployeeSchema.parse(req.body);
      // const { firstName, lastName } = req.body;
      const employee = await EmployeeService.create(
        validatedData.firstName,
        validatedData.lastName,
        validatedData.middleName,
        validatedData.departmentId
      );
      res.status(201).json(employee);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = UpdateEmployeeSchema.parse({
        ...req.params,
        ...req.body,
      });

      const employee = await EmployeeService.update(
        validatedData.employeeId,
        validatedData.firstName,
        validatedData.lastName,
        validatedData.middleName,
        validatedData.departmentId
      );

      res.status(200).json(employee);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = DeleteEmployeeSchema.parse(req.params);
      const result = await EmployeeService.delete(validatedData.id);
      res.status(204).send();
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
