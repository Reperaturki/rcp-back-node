"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppError = exports.ErrorHandler = exports.ErrorNames = void 0;
exports.isPrismaError = isPrismaError;
exports.errorHandler = errorHandler;
const client_1 = require("@prisma/client");
const logger_1 = require("../config/logger");
const zod_1 = require("zod");
var ErrorNames;
(function (ErrorNames) {
    ErrorNames["VALIDATION_ERROR"] = "ValidationError";
    ErrorNames["AUTHORIZATION_ERROR"] = "AuthorizationError";
    ErrorNames["AUTHENTICATION_ERROR"] = "AuthenticationError";
    ErrorNames["RESOURCE_NOT_FOUND"] = "ResourceNotFound";
    ErrorNames["DATABASE_ERROR"] = "DatabaseError";
    ErrorNames["INTERNAL_SERVER_ERROR"] = "InternalServerError";
    ErrorNames["BAD_REQUEST"] = "BadRequest";
    ErrorNames["FORBIDDEN"] = "Forbidden";
    ErrorNames["CONFLICT"] = "Conflict";
    ErrorNames["UNAUTHORIZED"] = "Unauthorized";
})(ErrorNames || (exports.ErrorNames = ErrorNames = {}));
function isPrismaError(e) {
    return (e instanceof client_1.Prisma.PrismaClientKnownRequestError ||
        e instanceof client_1.Prisma.PrismaClientUnknownRequestError ||
        e instanceof client_1.Prisma.PrismaClientRustPanicError ||
        e instanceof client_1.Prisma.PrismaClientInitializationError ||
        e instanceof client_1.Prisma.PrismaClientValidationError);
}
class ErrorHandler {
    static notFound(req, res, next) {
        res.status(404).json({ message: "Resource not found!" });
        return;
    }
}
exports.ErrorHandler = ErrorHandler;
function errorHandler(err, req, res, next) {
    const isDevelopment = process.env.NODE_ENV === "development";
    if (isPrismaError(err)) {
        let code = "";
        if (err instanceof client_1.Prisma.PrismaClientUnknownRequestError) {
            // @ts-expect-error
            code = err.code;
        }
        else {
            code = "unknown";
        }
        logger_1.logger.error(`Prisma Error: ${err.name} - ${code}, ${err.message}, ${err.stack}`);
        if (!isDevelopment) {
            res.status(500).json({ message: "Internal Server Error" });
            return;
        }
        else {
            res.status(500).json({
                name: err.name,
                code,
                message: err.message,
                stack: err.stack,
            });
            return;
        }
    }
    logger_1.logger.error(`Received Error:`, err);
    if (err instanceof zod_1.ZodError) {
        logger_1.logger.error(`Validation Error: ${JSON.stringify(err.issues, null, 2)}`);
        res.status(422).json({
            error: err.issues.map((issue) => ({
                path: issue.path.join("."), // Pobiera pole, np. "date"
                message: issue.message, // Pobiera komunikat błędu
                code: issue.code, // Pobiera kod błędu Zod
            })),
        });
        return;
    }
    if (err.name === "ZodError" && typeof err === "object" && "issues" in err) {
        logger_1.logger.error(`ZodError detected but not instance of ZodError:`, err);
        res.status(422).json({
            error: err.issues.map((issue) => ({
                path: issue.path.join("."),
                message: issue.message,
                code: issue.code,
            })),
        });
        return;
    }
    if (err instanceof AppError) {
        if (err.statusCode !== 500) {
            res.status(err.statusCode).json({
                error: {
                    message: err.message,
                    name: err.name,
                },
            });
            return;
        }
        else {
            logger_1.logger.error(`Error: ${err.name}, ${err.message}, ${err.stack}`);
            if (!isDevelopment) {
                res.status(500).json({
                    error: {
                        message: "Internal Server Error",
                    },
                });
            }
            else {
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
    else {
        logger_1.logger.error(`Error: ${err.name}, ${err.message}, ${err.stack}`);
        if (!isDevelopment) {
            res.status(500).json({
                error: {
                    message: "Internal Server Error",
                },
            });
        }
        else {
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
class AppError extends Error {
    constructor(name, statusCode, description, isOperational = true) {
        super(description);
        Object.setPrototypeOf(this, new.target.prototype);
        this.name = name;
        this.statusCode = statusCode;
        this.isOperational = isOperational;
        Error.captureStackTrace(this);
    }
}
exports.AppError = AppError;
