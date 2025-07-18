import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';

export function isHolidayManager(req: Request, res: Response, next: NextFunction) {
  if (!req.user || (req.user as any).role.name !== 'holidayManager') {
    return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));
  }
  next();
}
