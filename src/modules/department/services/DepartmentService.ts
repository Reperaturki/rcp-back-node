import {
  CreateDepartmentResponse,
  DeleteDepartmentResponse,
  GetAllDepartmentsResponse,
  GetDepartmentDetailsResponse,
  UpdateDepartmentResponse,
} from 'types/models/department';
import { prisma } from '../../../config/database';
import { AppError, ErrorNames } from '../../../errors/errorHandler';

export class DepartmentService {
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
      },
      orderBy: {
        [_orderBy]: sort,
      },
    });

    return { departments };
  }

  static async CreateDepartment(name: string): Promise<CreateDepartmentResponse> {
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

    const department = await prisma.department.create({
      data: { name },
    });

    return department;
  }

  static async DeleteDepartment(
    departmentId: string
  ): Promise<DeleteDepartmentResponse> {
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

    await prisma.department.update({
      where: {
        id: departmentId,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    return { message: 'Department deleted successfully' };
  }

  static async UpdateDepartment(
    departmentId: string,
    name: string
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

    const department = await prisma.department.update({
      where: { id: departmentId },
      data: { name: name },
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
      },
    });

    if (!department) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Card not found');
    }

    return department;
  }
}
