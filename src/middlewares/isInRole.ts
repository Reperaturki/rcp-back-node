import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';

export function requireAuth(allowedRoles?: string | string[] | null) {
  const rolesArray = Array.isArray(allowedRoles)
    ? allowedRoles
    : allowedRoles
    ? [allowedRoles]
    : null;

  return function (req: Request, res: Response, next: NextFunction) {
    const user = req.user as any;

    if (!user) {
      return next(
        new AppError(ErrorNames.AUTHENTICATION_ERROR, 401, 'User not authenticated')
      );
    }

    if (rolesArray === null) {
      // Zalogowany użytkownik, ale bez wymagań co do roli
      return next();
    }

    const userRole = user.role?.name;
    if (!userRole || !rolesArray.includes(userRole)) {
      return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));
    }

    next();
  };
}
