import {
  CreateDepartmentResponse,
  DeleteDepartmentResponse,
  GetAllDepartmentsResponse,
  GetDepartmentDetailsResponse,
  GetTravelTimesResponse,
  UpdateDepartmentResponse,
} from '../../../types/models/department';
import type { UpdateTravelTimesRequest } from '../../../types/schemas/department';
import { prisma } from '../../../config/database';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import { Roles } from '../../../constants/roles';

// Oba kierunki przejazdu mają wspólny klucz w bazie.
export function departmentPair(from: string, to: string) {
  const [departmentAId, departmentBId] = [from, to].sort();
  return { departmentAId, departmentBId };
}

export class DepartmentService {
  static async GetTravelTimes(): Promise<GetTravelTimesResponse> {
    const [departments, travelTimes] = await prisma.$transaction([
      prisma.department.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true },
        orderBy: { name: 'asc' },
      }),
      prisma.departmentTravelTime.findMany({
        where: { departmentA: { deletedAt: null }, departmentB: { deletedAt: null } },
        select: { departmentAId: true, departmentBId: true, minutes: true },
      }),
    ]);
    return { departments, travelTimes };
  }

  static async UpdateTravelTimes({ travelTimes }: UpdateTravelTimesRequest) {
    const pairs = travelTimes.map(({ departmentAId, departmentBId, minutes }) => ({
      ...departmentPair(departmentAId, departmentBId), minutes,
    }));
    const keys = new Set(pairs.map(p => p.departmentAId + ':' + p.departmentBId));
    if (keys.size !== pairs.length) {
      throw new AppError(ErrorNames.VALIDATION_ERROR, 422, 'Duplicate department pair');
    }

    const ids = new Set(pairs.flatMap(p => [p.departmentAId, p.departmentBId]));
    await prisma.$transaction(async (tx) => {
      const count = await tx.department.count({
        where: { id: { in: [...ids] }, deletedAt: null },
      });
      if (count !== ids.size) {
        throw new AppError(ErrorNames.VALIDATION_ERROR, 422, 'Invalid department selection');
      }

      for (const { departmentAId, departmentBId, minutes } of pairs) {
        const pair = { departmentAId, departmentBId };
        if (minutes === null) {
          await tx.departmentTravelTime.deleteMany({ where: pair });
        } else {
          await tx.departmentTravelTime.upsert({
            where: { departmentAId_departmentBId: pair },
            create: { ...pair, minutes },
            update: { minutes },
          });
        }
      }
    }, { isolationLevel: 'Serializable' });
  }

  static async GetAllDepartments(
    _orderBy: string = 'createdAt',
    sort: string = 'desc'
  ): Promise<GetAllDepartmentsResponse> {
    const departments = await prisma.department.findMany({
      where: {
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            email: true,
            username: true,
          },
        },
      },
      orderBy: {
        [_orderBy]: sort,
      },
    });

    return { departments };
  }

  static async CreateDepartment(
    name: string,
    userId: string
  ): Promise<CreateDepartmentResponse> {
    const existingDepartment = await prisma.department.findFirst({
      where: {
        name: name,
        deletedAt: null,
      },
    });

    if (existingDepartment) {
      throw new AppError(
        ErrorNames.CONFLICT,
        409,
        'Department with this name already exists'
      );
    }

    const providedUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: {
          select: {
            name: true,
          },
        },
      },
    });

    if (!providedUser) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'User with provided id not found'
      );
    } else if (providedUser?.role.name !== Roles.LEAVES_REQUESTER) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        403,
        'User with provided id does not have permission to be assigned as department manager.'
      );
    }

    const department = await prisma.department.create({
      data: { name, userId },
    });

    return department;
  }

  static async DeleteDepartment(
    departmentId: string
  ): Promise<DeleteDepartmentResponse> {
    return prisma.$transaction(async (tx) => {
      const existingDepartment = await tx.department.findUnique({
        where: { id: departmentId, deletedAt: null },
        select: {
          cardReaders: {
            where: { deletedAt: null },
            select: { name: true },
            take: 1,
          },
        },
      });

      if (!existingDepartment) {
        throw new AppError(
          ErrorNames.RESOURCE_NOT_FOUND,
          404,
          'Department with provided id not found'
        );
      }

      const [reader] = existingDepartment.cardReaders;
      if (reader) {
        throw new AppError(
          ErrorNames.CONFLICT,
          409,
          `Przed usunięciem działu przypisz czytnik „${reader.name}” do innego działu.`
        );
      }

      await tx.department.update({
        where: { id: departmentId },
        data: { deletedAt: new Date() },
      });

      return { message: 'Department deleted successfully' };
    }, { isolationLevel: 'Serializable' });
  }

  static async UpdateDepartment(
    departmentId: string,
    name: string,
    userId: string | null
  ): Promise<UpdateDepartmentResponse> {
    const existingDepartment = await prisma.department.findUnique({
      where: {
        id: departmentId,
      },
    });

    if (!existingDepartment) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'Department with provided id not found'
      );
    }

    if (userId !== null) {
      const providedUser = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          role: {
            select: {
              name: true,
            },
          },
        },
      });

      if (!providedUser) {
        throw new AppError(
          ErrorNames.RESOURCE_NOT_FOUND,
          404,
          'User with provided id not found'
        );
      } else if (providedUser?.role.name !== Roles.LEAVES_REQUESTER) {
        throw new AppError(
          ErrorNames.RESOURCE_NOT_FOUND,
          403,
          'User with provided id does not have permission to be assigned as department manager.'
        );
      }
    }

    const department = await prisma.department.update({
      where: { id: departmentId },
      data: { name, userId },
    });

    return department;
  }

  static async GetDepartmentDetails(
    departmentId: string
  ): Promise<GetDepartmentDetailsResponse> {
    const department = await prisma.department.findFirst({
      where: {
        id: departmentId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            username: true,
            email: true,
          },
        },
      },
    });

    if (!department) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Department not found');
    }

    return department;
  }
}
