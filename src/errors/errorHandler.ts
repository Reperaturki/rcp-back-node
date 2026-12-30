import { Request, Response, NextFunction } from 'express';
import { Prisma } from '../generated/prisma/client';
import { logger } from '../config/logger';
import { ZodError } from 'zod';

type PrismaError =
  | Prisma.PrismaClientKnownRequestError
  | Prisma.PrismaClientUnknownRequestError
  | Prisma.PrismaClientRustPanicError
  | Prisma.PrismaClientInitializationError
  | Prisma.PrismaClientValidationError;

export enum ErrorNames {
  VALIDATION_ERROR = 'ValidationError',
  OUTSIDE_DEPARTMENT_LIMIT_EXCEEDED = 'OutsideDepartmentLimitExceeded',
  AUTHORIZATION_ERROR = 'AuthorizationError',
  AUTHENTICATION_ERROR = 'AuthenticationError',
  RESOURCE_NOT_FOUND = 'ResourceNotFound',
  DATABASE_ERROR = 'DatabaseError',
  INTERNAL_SERVER_ERROR = 'InternalServerError',
  BAD_REQUEST = 'BadRequest',
  FORBIDDEN = 'Forbidden',
  CONFLICT = 'Conflict',
  UNAUTHORIZED = 'Unauthorized',
}

export class AppError extends Error {
  public readonly name: ErrorNames;
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    name: ErrorNames,
    statusCode: number,
    description: string,
    isOperational: boolean = true
  ) {
    super(description);
    Object.setPrototypeOf(this, new.target.prototype);

    this.name = name;
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this);
  }
}

export function isPrismaError(e: any): e is PrismaError {
  return (
    e instanceof Prisma.PrismaClientKnownRequestError ||
    e instanceof Prisma.PrismaClientUnknownRequestError ||
    e instanceof Prisma.PrismaClientRustPanicError ||
    e instanceof Prisma.PrismaClientInitializationError ||
    e instanceof Prisma.PrismaClientValidationError
  );
}

export function isAppError(err: any): err is AppError {
  return (
    typeof err === 'object' &&
    err !== null &&
    err.constructor?.name === 'AppError' &&
    'statusCode' in err &&
    'isOperational' in err
  );
}

export class ErrorHandler {
  static notFound(req: Request, res: Response, next: NextFunction) {
    res.status(404).json({ message: 'Resource not found!' });
    return;
  }
}

export function errorHandler(
  err: AppError | Error | ZodError | Prisma.PrismaClientUnknownRequestError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const isDevelopment = process.env.NODE_ENV === 'development';

  if (res.headersSent) return next(err);

  if (isPrismaError(err)) {
    const code = 'code' in err ? err.code : 'unknown';
    logger.error(`Prisma Error: ${err.name} - ${code}`);

    if (!isDevelopment) {
      res.status(500).json({ message: 'Internal Server Error' });
      return;
    } else {
      res.status(500).json({
        name: err.name,
        code,
        message: err.message,
        stack: err.stack,
      });
      return;
    }
  }

  if (err instanceof ZodError) {
    res.status(422).json({
      error: err.issues.map((issue) => ({
        path: issue.path.join('.'), // Pobiera pole, np. "date"
        message: issue.message, // Pobiera komunikat błędu
        code: issue.code, // Pobiera kod błędu Zod
      })),
    });
    return;
  }

  if (err.name === 'ZodError' && typeof err === 'object' && 'issues' in err) {
    res.status(422).json({
      error: (err as any).issues.map((issue: any) => ({
        path: issue.path.join('.'),
        message: issue.message,
        code: issue.code,
      })),
    });
    return;
  }

  if (isAppError(err)) {
    if (err.statusCode !== 500) {
      res.status(err.statusCode).json({
        error: {
          message: !isDevelopment && err.name === ErrorNames.DATABASE_ERROR
            ? 'Database error'
            : err.message,
          name: err.name,
        },
      });
      return;
    } else {
      logger.error(isDevelopment ? err.stack || err.message : err.name);
      if (!isDevelopment) {
        res.status(500).json({
          error: {
            message: 'Internal Server Error',
          },
        });
      } else {
        res.status(500).json({
          error: {
            message: err.message,
            name: err.name,
          },
        });
      }
      return;
    }
  } else {
    logger.error(isDevelopment ? err.stack || err.message : err.name);
    if (!isDevelopment) {
      res.status(500).json({
        error: {
          message: 'Internal Server Error',
        },
      });
    } else {
      res.status(500).json({
        error: {
          message: err.message,
          name: err.name,
        },
      });
    }
    return;
  }
}
