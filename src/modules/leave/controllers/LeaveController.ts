import { Request, Response, NextFunction } from 'express';
import { LeaveService } from '../services/LeaveService';
import {
  AddLeaveSchema,
  GetLeavesForEmployeeSchema,
  GetRemainingLeaveForEmployeeSchema,
  RemoveLeaveSchema,
  UpdateLeaveSchema,
  GetLeaveByIdSchema,
  GetAllLeavesRequest,
  GetAllLeavesSchema,
} from '../../../types/schemas/leave';

export class LeaveController {
  static async addLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = AddLeaveSchema.parse(req.body);

      const result = await LeaveService.addLeave(
        validatedData.employeeId,
        validatedData.startDate,
        validatedData.endDate
      );
      res.status(201).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllLeavesSchema.parse(req.body);

      const result = await LeaveService.getAllLeaves(validatedData.onlyApproved);
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getLeaves(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetLeavesForEmployeeSchema.parse(req.query);

      const result = await LeaveService.getLeavesForEmployee(
        validatedData.employeeId,
        validatedData.startDate,
        validatedData.endDate,
        validatedData.onlyApproved
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetLeaveByIdSchema.parse(req.params);

      const result = await LeaveService.getById(validatedData.leaveId);

      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async removeLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = RemoveLeaveSchema.parse(req.params);

      const result = await LeaveService.removeLeave(validatedData.leaveId);
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async updateLeave(req: Request, res: Response, next: NextFunction) {
    try {
      // Probably should also validate if the hours of leave are not greater than employment type hours
      const validatedData = UpdateLeaveSchema.parse({
        ...req.params,
        ...req.body,
      });

      const result = await LeaveService.updateLeave(
        validatedData.leaveId,
        validatedData.isApproved
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  // static async getRemainingLeave(
  //   req: Request,
  //   res: Response,
  //   next: NextFunction
  // ) {
  //   try {
  //     const validatedData = GetRemainingLeaveForEmployeeSchema.parse(
  //       req.params
  //     );

  //     const result = await LeaveService.getRemainingLeave(
  //       validatedData.employeeId
  //     );
  //     res.status(200).json(result);
  //     return;
  //   } catch (error) {
  //     next(error);
  //     return;
  //   }
  // }
}
