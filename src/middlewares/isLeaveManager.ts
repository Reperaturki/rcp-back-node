import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';
import { Roles } from '../constants/roles';

/**
 * @deprecated Use 'requireAuth' function instead.
 */

export function isLeaveManager(req: Request, res: Response, next: NextFunction) {
  if (!req.user || (req.user as any).role.name !== Roles.LEAVES_MANAGER) {
    return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));
  }
  next();
}
