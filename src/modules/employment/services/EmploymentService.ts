import { prisma } from '../../../config/database';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import {
  CreateEmploymentTypeResponse,
  GetAllEmploymentTypesResponse,
  AssignEmploymentResponse,
  GetEmployeeEmploymentResponse,
  GetEmploymentTypeByIdResponse,
  DeleteEmploymentTypeResponse,
  UnassignEmploymentResponse,
} from '../../../types/models/employment';

export class EmploymentService {
  static async createEmploymentType(
    name: string,
    workingHours: number,
    breakTimeMinutes: number
  ): Promise<CreateEmploymentTypeResponse> {
    return prisma.employmentType.create({
      data: { name, workingHours, breakTimeMinutes },
      select: {
        id: true,
        name: true,
        workingHours: true,
        breakTimeMinutes: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async deleteEmploymentType(employmentId: string): Promise<DeleteEmploymentTypeResponse> {
    await prisma.$transaction(async (tx) => {
      const employment = await tx.employmentType.findUnique({
        where: { id: employmentId, deletedAt: null },
        select: { id: true },
      });
      if (!employment) {
        throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employment type not found');
      }
      const active = await tx.employmentRecord.findFirst({
        where: { employmentTypeId: employmentId, deletedAt: null, employee: { deletedAt: null } },
        select: { id: true },
      });
      if (active) {
        throw new AppError(
          ErrorNames.CONFLICT,
          400,
          'Cannot delete employment type because there is at least one employee using this type.'
        );
      }

      const deletedAt = new Date();
      await tx.employmentRecord.updateMany({
        where: { employmentTypeId: employmentId, deletedAt: null },
        data: { deletedAt },
      });
      await tx.employmentType.update({ where: { id: employmentId }, data: { deletedAt } });
    }, { isolationLevel: 'Serializable' });

    return {
      message: 'Employment type deleted successfully.',
    };
  }

  static async getEmploymentTypes(
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = 'createdAt',
    sort: string = 'desc'
  ): Promise<GetAllEmploymentTypesResponse> {
    const result = await Promise.allSettled([
      prisma.employmentType.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          name: true,
          workingHours: true,
          breakTimeMinutes: true,
          metadata: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { [_orderBy]: sort },
        take: limit,
        skip: offset,
      }),
      prisma.employmentType.count({
        where: { deletedAt: null },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment types, promise rejected: ${result[0].reason}`
      );
    }

    const employmentTypes = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting employment types, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      employmentTypes,
      offset,
      limit,
      count,
    };
  }

  static async getEmploymentTypeById(id: string): Promise<GetEmploymentTypeByIdResponse> {
    const employmentType = await prisma.employmentType.findUnique({
      where: { id, deletedAt: null },
      select: {
        id: true,
        name: true,
        workingHours: true,
        breakTimeMinutes: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!employmentType) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'Employment type of provided ID not found'
      );
    }

    return employmentType;
  }

  static async assignEmploymentToEmployee(
    employeeId: string,
    employmentTypeId: string,
    startDate: Date,
    endDate?: Date
  ): Promise<AssignEmploymentResponse> {
    if (endDate && endDate < startDate) {
      throw new AppError(ErrorNames.BAD_REQUEST, 400, 'Invalid employment period');
    }
    return prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId, deletedAt: null },
        select: { id: true },
      });
      if (!employee) throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found');
      const type = await tx.employmentType.findUnique({
        where: { id: employmentTypeId, deletedAt: null },
        select: { id: true },
      });
      if (!type) throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employment type not found');
      // Sprawdzenie, czy pracownik ma już aktywny etat (czyli taki, który nie ma endDate)
      const activeEmployment = await tx.employmentRecord.findFirst({
        where: {
          employeeId,
          deletedAt: null,
          endDate: null, // Szukamy obecnego aktywnego etatu
        },
      });

      if (activeEmployment && startDate <= activeEmployment.startDate) {
        throw new AppError(ErrorNames.CONFLICT, 409, 'Start date must follow the current period');
      }
      if (activeEmployment) {
        // Jeśli istnieje aktywny etat, ustawiamy jego endDate na dzień przed nowym etatem
        await tx.employmentRecord.update({
          where: { id: activeEmployment.id },
          data: { endDate: new Date(startDate.getTime() - 86400000) }, // dzień przed nowym startDate
        });
      }

      // Tworzymy nowy etat dla pracownika
      return tx.employmentRecord.create({
        data: {
          employeeId,
          employmentTypeId,
          startDate,
          endDate: endDate || null, // Jeśli nie podano endDate, zostawiamy jako null (bezterminowo)
        },
        select: {
          id: true,
          employmentType: {
            select: {
              id: true,
              name: true,
              workingHours: true,
              breakTimeMinutes: true,
              metadata: true,
              createdAt: true,
              updatedAt: true,
            },
          },
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              metadata: true,
            },
          },
          startDate: true,
          endDate: true,
          metadata: true,
          createdAt: true,
          updatedAt: true,
        },
      });
    }, { isolationLevel: "Serializable" });
  }

  static async unassignEmployment(
    employeeId: string,
    employmentId: string
  ): Promise<UnassignEmploymentResponse> {
    const record = await prisma.employmentRecord.findFirst({
      where: { employeeId, employmentTypeId: employmentId, deletedAt: null },
      orderBy: { startDate: 'desc' },
    });
    if (!record) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'Employment type with ID X is not assigned to employee with ID Y.'
      );
    }

    await prisma.employmentRecord.update({
      where: { id: record.id },
      data: { deletedAt: new Date() },
    });

    return {
      message: `Employment type (ID ${employmentId}) successfully unassigned from employee (ID ${employeeId})`,
    };
  }

  static async getEmployeeEmployment(
    employeeId: string
  ): Promise<GetEmployeeEmploymentResponse | null> {
    return await prisma.employmentRecord.findFirst({
      where: { employeeId, deletedAt: null },
      // include: { employmentType: true },
      orderBy: { startDate: 'desc' },
      select: {
        id: true,
        employmentType: {
          select: {
            id: true,
            name: true,
            workingHours: true,
            breakTimeMinutes: true,
            metadata: true,
            createdAt: true,
            updatedAt: true,
          },
        },
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            metadata: true,
          },
        },
        startDate: true,
        endDate: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
