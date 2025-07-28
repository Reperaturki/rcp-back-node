import { Request, Response, NextFunction } from 'express';
import { AppError } from '../errors/errorHandler';
import { ErrorNames } from '../errors/errorHandler';

/**
 * @deprecated Use 'requireAuth' function instead.
 */

export function isAuthenticated(req: Request, res: Response, next: NextFunction) {
  // console.log(req);

  if (!req.user) {
    next(
      new AppError(ErrorNames.AUTHENTICATION_ERROR, 401, 'User not authenticated')
    );
    return;
  }

  next();
}
