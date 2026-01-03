import { Request, Response, NextFunction } from "express";
import { LeaveService } from "../services/LeaveService";
import {
  RequestForLeaveSchema,
  DisapproveLeaveSchema,
  ApproveLeaveSchema,
  GetLeaveByIdSchema,
  AddLeaveSchema,
  UpdateLeaveAdminSchema,
  GenerateLeaveRequestSchema,
  GenerateMonthlyReportOptimaSchema,
  GetAllLeavesSchema,
  GetAllLeavesForMonth,
} from "../../../types/schemas/leave";

export class LeaveController {
  static async requestForLeave(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = RequestForLeaveSchema.parse(req.body);

      const result = await LeaveService.requestForLeave(
        validatedData.employeeId,
        validatedData.startDate,
        validatedData.endDate,
        validatedData.type,
        validatedData.reason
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
        validatedData.endDate,
        validatedData.type,
        validatedData.reason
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
      const validatedData = GetAllLeavesSchema.parse(req.query);
      const result = await LeaveService.getAllLeaves(
        validatedData.limit,
        validatedData.offset
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async getAllForMonth(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetAllLeavesForMonth.parse(req.params);
      const result = await LeaveService.getAllLeavesForMonth(
        validatedData.year,
        validatedData.month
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

  static async disapproveLeave(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = DisapproveLeaveSchema.parse(req.params);

      const result = await LeaveService.disapproveLeave(validatedData.leaveId);
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async approveLeave(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = ApproveLeaveSchema.parse({
        ...req.params,
        ...req.body,
      });

      const result = await LeaveService.approveLeave(validatedData.leaveId);
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async updateLeaveAdmin(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = UpdateLeaveAdminSchema.parse({
        ...req.params,
        ...req.body,
      });

      const result = await LeaveService.updateLeaveAdmin(
        validatedData.leaveId,
        validatedData.startDate,
        validatedData.endDate,
        validatedData.newType,
        validatedData.newStatus,
        validatedData.newReason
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
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document;"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );

      stream.pipe(res);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async downloadMonthlyReportOptimaXLSX(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = GenerateMonthlyReportOptimaSchema.parse(req.params);

      const { fileName, stream } =
        await LeaveService.generateMonthlyReportOptimaXLSX(
          parseInt(validatedData.year),
          parseInt(validatedData.month)
        );

      res.setHeader(
        "Content-Type",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      );
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${fileName}"`
      );

      stream.pipe(res);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
