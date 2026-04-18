import { Request, Response, NextFunction } from 'express';
import { AppError, ErrorNames } from '../errors/errorHandler';
import { prisma } from '../config/database';
import { Roles } from '../constants/roles';

/**
 * @deprecated Use 'requireAuth' function with Roles.ADMIN parameter instead.
 */

export async function isAdminOrReader(req: Request, res: Response, next: NextFunction) {
    if (!req.user || (req.user as any).role.name !== Roles.ADMIN) {
        // Check if it is reader
        const readerId: string | undefined = req.headers['x-reader-id'] as string;
        if (!readerId) return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));

        const reader = await prisma.cardReader.findUnique({
            where: { deletedAt: null, id: readerId },
        });

        if (!reader) return next(new AppError(ErrorNames.FORBIDDEN, 403, 'Access denied'));
    }

    next();
}
