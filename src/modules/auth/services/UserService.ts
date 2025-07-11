import { prisma } from "../../../config/database";
import { hashPassword, verifyPassword } from "../../../utils/passwordUtils";
import { AppError } from "../../../errors/errorHandler";
import { ErrorNames } from "../../../errors/errorHandler";
import { TokenService } from "./TokenService";
import { EmailService } from "../../notification/services/EmailService";
import {
  ChangePasswordResponse,
  RequestPasswordResetResponse,
  ResetPasswordResponse,
} from "../../../types/models/auth";
import { redisClient } from "../../../config/redis";

export class UserService {
  static async createUser(
    username: string,
    email: string,
    role: string = "user",
    password?: string | undefined
  ) {
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new AppError(ErrorNames.CONFLICT, 409, "User already exists");
    }

    if (!password) {
      const user = await prisma.user.create({
        data: {
          username,
          email,
          role,
        },
      });

      return user;
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        username,
        email,
        role,
        passwords: {
          create: { hash: hashedPassword.hash, salt: hashedPassword.salt },
        },
      },
    });

    return user;
  }

  static async updatePassword(
    userId: string,
    newPassword: string,
    oldPassword: string,
    reOldPassword: string
  ): Promise<ChangePasswordResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { passwords: { orderBy: { createdAt: "desc" }, take: 5 } }, // Ostatnie 5 haseł
    });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
    }

    if (oldPassword !== reOldPassword) {
      throw new AppError(
        ErrorNames.VALIDATION_ERROR,
        422,
        "Password and rePassword are not matching"
      );
    }

    if (
      !(await verifyPassword(
        oldPassword,
        user.passwords[0].hash,
        user.passwords[0].salt
      ))
    ) {
      throw new AppError(ErrorNames.FORBIDDEN, 403, "Old password is wrong");
    }

    for (const oldPassword of user.passwords) {
      if (
        await verifyPassword(newPassword, oldPassword.hash, oldPassword.salt)
      ) {
        throw new AppError(
          ErrorNames.BAD_REQUEST,
          400,
          "New password cannot be one of the last 5 used"
        );
      }
    }

    const hashedPassword = await hashPassword(newPassword);

    await prisma.password.create({
      data: {
        userId,
        hash: hashedPassword.hash,
        salt: hashedPassword.salt,
      },
    });

    return { message: "Password updated successfully" };
  }

  static async requestPasswordReset(
    email: string
  ): Promise<RequestPasswordResetResponse> {
    const user = await prisma.user.findUnique({ where: { email } });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
    }

    // const existingToken = await prisma.token.findFirst({
    //   where: {
    //     userId: user.id,
    //     type: "password_reset",
    //     createdAt: {
    //       gte: new Date(Date.now() - 1000 * 60 * 10), // np. 10 minut cooldown
    //     },
    //   },
    // });

    const redisKeyPrefix = `token:password_reset:`;
    const keys = await redisClient.keys(`${redisKeyPrefix}*`);

    for (const key of keys) {
      const tokenData = await redisClient.get(key);
      if (!tokenData) continue;

      const parsed = JSON.parse(tokenData);
      if (parsed.userId === user.id) {
        const ttl = await redisClient.ttl(key);
        return {
          message: "Reset already requested",
          retryAfterSeconds: ttl,
        };
      }
    }

    const token = await TokenService.createToken("password_reset", user.id);
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await EmailService.sendEmail(
      user.email,
      "Reset Your Password",
      "reset-password",
      {
        username: user.username,
        resetLink,
      }
    );

    return { message: "Password reset link sent" };
  }

  static async resetPassword(
    token: string,
    newPassword: string
  ): Promise<ResetPasswordResponse> {
    const data = await TokenService.verifyToken("password_reset", token);
    if (!data?.userId) {
      throw new AppError(
        ErrorNames.BAD_REQUEST,
        400,
        "Invalid or expired reset token"
      );
    }

    const previousPasswords = await prisma.password.findMany({
      where: { userId: data.userId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { user: true },
    });

    // 2. Sprawdź, czy nowe hasło nie było już używane
    for (const oldPassword of previousPasswords) {
      const isSame = await verifyPassword(
        newPassword,
        oldPassword.hash,
        oldPassword.salt
      );

      if (isSame) {
        throw new AppError(
          ErrorNames.FORBIDDEN,
          403,
          "New password cannot be one of the last 5 used"
        );
      }
    }

    // 3. Hashujemy i zapisujemy nowe hasło
    const hashedPassword = await hashPassword(newPassword);

    await prisma.password.create({
      data: {
        userId: data.userId,
        hash: hashedPassword.hash,
        salt: hashedPassword.salt,
      },
    });

    // 4. Usuwamy token
    await TokenService.deleteToken("password_reset", token);

    await EmailService.sendEmail(
      previousPasswords[0].user.email,
      "Hasło zostało zresetowane",
      "password-reseted",
      { username: previousPasswords[0].user.username }
    );

    return { message: "Password has been reset successfully" };
  }

  static async acceptInvite(
    token: string,
    newPassword: string
  ): Promise<ResetPasswordResponse> {
    const data = await TokenService.verifyToken("invite", token);
    if (!data.userId) {
      throw new AppError(
        ErrorNames.BAD_REQUEST,
        400,
        `Invalid or expired invite token`
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      include: { passwords: { orderBy: { createdAt: "desc" }, take: 5 } },
    });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
    }

    for (const oldPassword of user.passwords) {
      const isSame = await verifyPassword(
        newPassword,
        oldPassword.hash,
        oldPassword.salt
      );
      if (isSame) {
        throw new AppError(
          ErrorNames.FORBIDDEN,
          403,
          "New password cannot be one of the last 5 used"
        );
      }
    }

    const hashed = await hashPassword(newPassword);

    await prisma.password.create({
      data: {
        userId: user.id,
        hash: hashed.hash,
        salt: hashed.salt,
      },
    });

    await TokenService.deleteToken("invite", token);

    return { message: "Account activated and password set successfully" };
  }
}
