import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';
import { prisma } from '../config/database';

export function requireAuth(allowedRoles?: string | string[] | null, allowReader = false) {
    const rolesArray = Array.isArray(allowedRoles)
        ? allowedRoles
        : allowedRoles
          ? [allowedRoles]
          : null;

    return async function (req: Request, res: Response, next: NextFunction) {
        const user = req.user as any;

        if (!user) {
            const readerId = req.headers['x-reader-id'];
            if (allowReader && typeof readerId === 'string' && readerId) {
                try {
                    const reader = await prisma.cardReader.findUnique({
                        where: { deletedAt: null, id: readerId },
                        select: { id: true },
                    });
                    if (reader) return next();
                } catch (error) {
                    return next(error);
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
