import { prisma } from '../../../config/database';
import { hashPassword, verifyPassword } from '../../../utils/passwordUtils';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import { TokenService } from './TokenService';
import { EmailService } from '../../notification/services/EmailService';
import {
  ChangePasswordResponse,
  RequestPasswordResetResponse,
  ResetPasswordResponse,
} from '../../../types/models/auth';

export class UserService {
  static async updatePassword(
    userId: string,
    newPassword: string,
    oldPassword: string,
    reOldPassword: string
  ): Promise<ChangePasswordResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { passwords: { orderBy: { createdAt: 'desc' }, take: 5 } }, // Ostatnie 5 haseł
    });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'User not found');
    }

    if (oldPassword !== reOldPassword) {
      throw new AppError(
        ErrorNames.VALIDATION_ERROR,
        422,
        'Password and rePassword are not matching'
      );
    }

    if (
      !(await verifyPassword(
        oldPassword,
        user.passwords[0].hash,
        user.passwords[0].salt
      ))
    ) {
      throw new AppError(ErrorNames.FORBIDDEN, 403, 'Old password is wrong');
    }

    for (const oldPassword of user.passwords) {
      if (await verifyPassword(newPassword, oldPassword.hash, oldPassword.salt)) {
        throw new AppError(
          ErrorNames.BAD_REQUEST,
          400,
          'New password cannot be one of the last 5 used'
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

    return { message: 'Password updated successfully' };
  }

  static async requestPasswordReset(
    email: string
  ): Promise<RequestPasswordResetResponse> {
    const user = await prisma.user.findUnique({ where: { email, isActive: true } });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'User not found');
    }

    const reset = await TokenService.createToken(user.id);
    if ('retryAfterSeconds' in reset) {
      return { message: 'Reset already requested', retryAfterSeconds: reset.retryAfterSeconds };
    }
    const { token } = reset;
    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;

    await EmailService.sendEmail(
      user.email,
      'Reset Your Password',
      'reset-password',
      {
        username: user.username,
        resetLink,
      }
    );

    return { message: 'Password reset link sent' };
  }

  static async resetPassword(
    token: string,
    newPassword: string
  ): Promise<ResetPasswordResponse> {
    const data = await TokenService.verifyToken(token);
    if (!data?.userId) {
      throw new AppError(
        ErrorNames.BAD_REQUEST,
        400,
        'Invalid or expired reset token'
      );
    }

    const previousPasswords = await prisma.password.findMany({
      where: { userId: data.userId },
      orderBy: { createdAt: 'desc' },
      take: 5,
      include: { user: true },
    });

    if (!previousPasswords[0]?.user.isActive) {
      throw new AppError(ErrorNames.BAD_REQUEST, 400, 'Invalid or expired reset token');
    }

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
          'New password cannot be one of the last 5 used'
        );
      }
    }

    // 3. Hashujemy i zapisujemy nowe hasło
    const hashedPassword = await hashPassword(newPassword);

    if (!await TokenService.consumeToken(token, data.userId)) {
      throw new AppError(ErrorNames.BAD_REQUEST, 400, 'Invalid or expired reset token');
    }

    await prisma.password.create({
      data: {
        userId: data.userId,
        hash: hashedPassword.hash,
        salt: hashedPassword.salt,
      },
    });

    await EmailService.sendEmail(
      previousPasswords[0].user.email,
      'Hasło zostało zresetowane',
      'password-reseted',
      { username: previousPasswords[0].user.username }
    );

    return { message: 'Password has been reset successfully' };
  }
}
