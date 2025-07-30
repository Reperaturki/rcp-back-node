import { Request, Response, NextFunction } from 'express';
import { LeaveService } from '../services/LeaveService';
import {
  RequestForLeaveSchema,
  RemoveLeaveSchema,
  UpdateLeaveSchema,
  GetLeaveByIdSchema,
  GetAllLeavesRequest,
  GetAllLeavesSchema,
  AddLeaveSchema,
  UpdateLeaveAdminSchema,
  GenerateLeaveRequestSchema,
} from '../../../types/schemas/leave';

export class LeaveController {
  static async requestForLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = RequestForLeaveSchema.parse(req.body);

      const result = await LeaveService.requestForLeave(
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

      const result = await LeaveService.getAllLeaves();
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

  static async updateLeaveAdmin(req: Request, res: Response, next: NextFunction) {
    try {
      // Probably should also validate if the hours of leave are not greater than employment type hours
      const validatedData = UpdateLeaveAdminSchema.parse({
        ...req.params,
        ...req.body,
      });

      const result = await LeaveService.updateLeaveAdmin(
        validatedData.leaveId,
        validatedData.startDate,
        validatedData.endDate,
        validatedData.newStatus
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async downloadLeaveRequest(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GenerateLeaveRequestSchema.parse(req.params);

      const { fileName, stream } = await LeaveService.generateLeaveRequestDOC(
        validatedData.leaveId
      );

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document;'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);

      stream.pipe(res);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
