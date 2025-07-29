import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';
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

  console.log('=== ERROR HANDLER DEBUG ===');
  console.log('Error constructor name:', err.constructor.name);
  console.log('Error instanceof AppError:', err instanceof AppError);
  console.log('Error instanceof Error:', err instanceof Error);
  console.log('Error prototype:', Object.getPrototypeOf(err));
  console.log('AppError prototype:', AppError.prototype);
  console.log('Error name property:', err.name);
  console.log('Error has statusCode:', 'statusCode' in err);
  if ('statusCode' in err) {
    console.log('Error statusCode:', (err as any).statusCode);
  }
  console.log('===========================');

  if (isPrismaError(err)) {
    let code = '';
    if (err! instanceof Prisma.PrismaClientUnknownRequestError) {
      // @ts-expect-error
      code = err.code;
    } else {
      code = 'unknown';
    }
    logger.error(
      `Prisma Error: ${err.name} - ${code}, ${err.message}, ${err.stack}`
    );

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

  logger.error(`Received Error:`, err);

  if (err instanceof ZodError) {
    logger.error(`Validation Error: ${JSON.stringify(err.issues, null, 2)}`);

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
    logger.error(`ZodError detected but not instance of ZodError:`, err);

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
          message: err.message,
          name: err.name,
        },
      });
      return;
    } else {
      logger.error(`Error: ${err.name}, ${err.message}, ${err.stack}`);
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
    logger.error(`Error: ${err.name}, ${err.message}, ${err.stack}`);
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
