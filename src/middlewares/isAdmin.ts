import { Request, Response, NextFunction } from "express";
import { AppError, ErrorNames } from "../errors/errorHandler";

export function isAdmin(req: Request, res: Response, next: NextFunction) {
  if (!req.user || (req.user as any).role !== "admin") {
    return next(new AppError(ErrorNames.FORBIDDEN, 403, "Access denied"));
  }
  next();
}
