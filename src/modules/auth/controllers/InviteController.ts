import { Request, Response, NextFunction } from 'express';
import { InviteService } from '../services/InviteService';
import {
  CreateInviteSchema,
  ResendInviteSchema,
  AcceptInviteSchema,
  RemoveInviteSchema,
  GetInviteByIdSchema,
} from '../../../types/schemas/auth';

export class InviteController {
  static async createInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = CreateInviteSchema.parse(req.body);
      const result = await InviteService.createInvite(
        validatedData.email,
        validatedData.roleId
      );
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async resendInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = ResendInviteSchema.parse(req.body);
      const result = await InviteService.resendInvite(validatedData.id);
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async acceptInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = AcceptInviteSchema.parse(req.body);
      console.log('=== TRYING TO ACCEPT INVITE ===');
      const result = await InviteService.acceptInvite(
        validatedData.token,
        validatedData.username,
        validatedData.password
      );
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async getInviteById(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = GetInviteByIdSchema.parse(req.params);
      const result = await InviteService.getInviteById(validatedData.id);
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async deleteInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = RemoveInviteSchema.parse(req.body);
      const result = await InviteService.removeInvite(validatedData.id);
      res.status(204).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async listInvites(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await InviteService.listInvites();
      res.status(200).json(result);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
