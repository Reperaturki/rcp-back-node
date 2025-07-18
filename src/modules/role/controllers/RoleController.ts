import { NextFunction, Request, Response } from 'express';
import { RoleService } from '../services/RoleService';

export class RoleController {
  static async GetAllRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await RoleService.GetAllRoles();

      res.status(200).json(data);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
