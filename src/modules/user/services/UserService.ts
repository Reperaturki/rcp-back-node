import { prisma } from '../../../config/database';
import { hashPassword, verifyPassword } from '../../../utils/passwordUtils';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import { GetMeResponse, UpdateMeResponse } from '../../../types/models/user';

export class UserService {
  // Pobiera użytkownika na podstawie ID
  static async getUserById(userId: string): Promise<GetMeResponse> {
    const user = await prisma.user.findFirst({
      where: { id: userId, isActive: true },
      select: {
        id: true,
        email: true,
        role: true,
        username: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'User not found');
    }

    return user;
  }

  // Aktualizuje dane użytkownika (np. username, email)
  static async updateUser(
    userId: string,
    username: string
  ): Promise<UpdateMeResponse> {
    const user = await prisma.user.findUnique({
      where: { id: userId, isActive: true },
    });

    if (!user) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'User not found');
    }

    // Aktualizacja użytkownika
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        username,
      },
      select: {
        id: true,
        email: true,
        role: true,
        username: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return updatedUser;
  }
}
