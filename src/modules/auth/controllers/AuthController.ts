import { Request, Response, NextFunction } from "express";
import { UserService } from "../services/UserService";
import passport from "passport";
import {
  ChangePasswordSchema,
  RequestPasswordResetSchema,
  ResetPasswordSchema,
} from "../../../types/schemas/auth";

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    const user = req.user;

    res.status(200).json({ user }); // Type of LoginResponse
    return;
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    req.logout((err) => {
      if (err) return next(err);
      res.status(200).json({ message: "Logout successful" });
      return;
    });
  }

  static async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      // const { newPassword, oldPassword, reOldPassword } = req.body;
      const validatedData = ChangePasswordSchema.parse(req.body);

      const userId = (req.user as any).id;
      const result = await UserService.updatePassword(
        userId,
        validatedData.newPassword,
        validatedData.oldPassword,
        validatedData.reOldPassword
      );
      res.status(200).json(result);
      return;
    } catch (error) {
      next(error);
      return;
    }
  }

  static async requestPasswordReset(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const validatedData = RequestPasswordResetSchema.parse(req.body);

      const response = await UserService.requestPasswordReset(
        validatedData.email
      );

      if (response.retryAfterSeconds) {
        res.status(429).json(response);
        return;
      }

      res.status(200).json(response);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = ResetPasswordSchema.parse(req.body);

      const response = await UserService.resetPassword(
        validatedData.token,
        validatedData.newPassword
      );
      res.status(200).json(response);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }

  static async acceptInvite(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = ResetPasswordSchema.parse(req.body);

      const response = await UserService.acceptInvite(
        validatedData.token,
        validatedData.newPassword
      );

      res.status(200).json(response);
      return;
    } catch (e) {
      next(e);
      return;
    }
  }
}
