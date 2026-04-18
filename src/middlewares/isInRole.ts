import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';
import { prisma } from '../config/database';
import { Roles } from '../constants/roles';

export function requireAuth(allowedRoles?: string | string[] | null) {
    const rolesArray = Array.isArray(allowedRoles)
        ? allowedRoles
        : allowedRoles
          ? [allowedRoles]
          : null;

    return async function (req: Request, res: Response, next: NextFunction) {
        const user = req.user as any;

        if (!user) {
            if (rolesArray?.includes(Roles.ADMIN)) {
                const readerId = req.headers['x-reader-id'] as string;

                if (readerId) {
                    const reader = await prisma.cardReader.findUnique({
                        where: { deletedAt: null, id: readerId },
                    });

                    if (reader) return next();
                }
            }

            return next(
                new AppError(ErrorNames.AUTHENTICATION_ERROR, 401, 'User not authenticated'),
            );
        }

        if (rolesArray === null) {
            return next();
        }

        const userRole = user.role?.name;

        if (userRole && rolesArray.includes(userRole)) {
            return next();
        }

        return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));
    };
}
