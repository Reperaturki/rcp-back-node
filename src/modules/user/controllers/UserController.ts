import { Request, Response, NextFunction } from "express";
import { UserService } from "../services/UserService";
import { UpdateMeSchema } from "../../../types/schemas/user";

export class UserController {
  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      // @ts-expect-error
      const user = await UserService.getUserById(req.user.id);

      res.status(200).json(user);
      return;
    } catch (error) {
      next(error);
    }
  }

  static async updateMe(req: Request, res: Response, next: NextFunction) {
    try {
      const validatedData = UpdateMeSchema.parse(req.body);

      const userId = (req.user as any).id;
      const updatedUser = await UserService.updateUser(userId, {
        username: validatedData.username,
      });
      res.status(200).json(updatedUser);
      return;
    } catch (error) {
      next(error);
    }
  }
}
