import { TokenService } from './TokenService';
import { EmailService } from '../../notification/services/EmailService';
import { AppError } from '../../../errors/errorHandler';
import { ErrorNames } from '../../../errors/errorHandler';
import { hashPassword, verifyPassword } from '../../../utils/passwordUtils';
import { prisma } from '../../../config/database';
import crypto from 'crypto';
import { ListInvitesResponse } from '../../../types/models/auth';

export class InviteService {
  static async createInvite(
    email: string,
    roleId: string
  ): Promise<{ token: string }> {
    const selectedRole = await prisma.role.findFirst({
      where: {
        id: roleId,
        deletedAt: null,
      },
    });

    if (!selectedRole) {
      throw new AppError(ErrorNames.CONFLICT, 409, 'Provided role does not exist');
    }

    const existingInvite = await prisma.invite.findUnique({
      where: { email },
    });

    if (existingInvite) {
      throw new AppError(ErrorNames.CONFLICT, 409, 'Invite already exists');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7d

    const link = `${process.env.FRONTEND_URL}/accept-invite?token=${token}`;

    await EmailService.sendEmail(email, 'Zaproszenie do systemu RCP', 'invite', {
      inviteLink: link,
    });

    const invite = await prisma.invite.create({
      data: {
        email,
        token,
        expiresAt,
        roleId: selectedRole.id,
      },
    });

    return { token };
  }

  static async resendInvite(id: string): Promise<{ token: string }> {
    const invite = await prisma.invite.findFirst({
      where: { id },
    }); // Będzie dostępne ID zaproszenia więc może lepiej po id poprostu

    if (!invite) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Invite not found');
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000);

    await prisma.invite.update({
      where: { id: invite.id },
      data: {
        token,
        expiresAt,
      },
    });

    const link = `${process.env.FRONTEND_URL}/accept-invite?token=${token}`;

    await EmailService.sendEmail(
      invite.email,
      'Ponowne zaproszenie do systemu RCP',
      'invite',
      {
        inviteLink: link,
      }
    );

    return { token };
  }

  static async acceptInvite(token: string, username: string, password: string) {
    const invite = await prisma.invite.findUnique({
      where: { token },
    });

    if (!invite || invite.expiresAt < new Date()) {
      throw new AppError(ErrorNames.BAD_REQUEST, 400, 'Invalid or expired token');
    }

    if (invite.acceptedAt) {
      throw new AppError(ErrorNames.FORBIDDEN, 403, 'Invite already accepted');
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: invite.email },
    });

    if (existingUser) {
      throw new AppError(ErrorNames.CONFLICT, 409, 'User already exists');
    }

    const { hash, salt } = await import('../../../utils/passwordUtils').then((m) =>
      m.hashPassword(password)
    );

    const user = await prisma.user.create({
      data: {
        username,
        email: invite.email,
        roleId: invite.roleId,
        passwords: {
          create: { hash, salt },
        },
      },
    });

    await prisma.invite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date(), accepted: true },
    });

    await EmailService.sendEmail(invite.email, 'Witamy w systemie RCP', 'welcome', {
      username: user.username,
    });

    return user;
  }

  static async getInviteById(id: string): Promise<ListInvitesResponse> {
    const invite = await prisma.invite.findUnique({
      where: { id },
      select: {
        id: true,
        accepted: true,
        acceptedAt: true,
        email: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!invite) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Invite not found');
    }

    return invite;
  }

  static async removeInvite(id: string): Promise<{ message: string }> {
    const invite = await prisma.invite.findUnique({
      where: { id },
    });

    if (!invite) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Invite not found');
    }

    await prisma.invite.delete({
      where: { id },
    });

    return {
      message: 'Invite deleted',
    };
  }

  static async listInvites(): Promise<ListInvitesResponse[]> {
    return prisma.invite.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        accepted: true,
        acceptedAt: true,
        email: true,
        role: {
          select: {
            id: true,
            name: true,
          },
        },
        expiresAt: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
