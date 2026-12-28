import {
  GetPreferredWorkingHoursResponse,
  SetPreferredWorkingHoursResponse,
} from "../../../types/models/employment";
import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";

export class PreferredWorkingHoursService {
  static async setPreferredWorkingHours(
    employeeId: string,
    startTime: string,
    startDate: Date,
    endDate?: Date
  ): Promise<SetPreferredWorkingHoursResponse> {
    if (endDate && endDate < startDate) {
      throw new AppError(ErrorNames.BAD_REQUEST, 400, 'Invalid employment period');
    }
    return prisma.$transaction(async (tx) => {
      const employee = await tx.employee.findUnique({
        where: { id: employeeId, deletedAt: null },
        select: { id: true },
      });
      if (!employee) throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found');
      // Sprawdzamy, czy istnieje aktywny wpis i go zamykamy
      const activeRecord = await tx.preferredWorkingHours.findFirst({
        where: {
          employeeId,
          deletedAt: null,
          endDate: null,
        },
      });

      if (activeRecord && startDate <= activeRecord.startDate) {
        throw new AppError(ErrorNames.CONFLICT, 409, 'Start date must follow the current period');
      }
      if (activeRecord) {
        await tx.preferredWorkingHours.update({
          where: { id: activeRecord.id },
          data: { endDate: new Date(startDate.getTime() - 86400000) }, // Dzień przed nowym startDate
        });
      }

      return tx.preferredWorkingHours.create({
        data: {
          employeeId,
          startTime,
          startDate,
          endDate: endDate || undefined,
        },
        select: {
          id: true,
          startTime: true,
          startDate: true,
          endDate: true,
          metadata: true,
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              metadata: true,
            },
          },
          createdAt: true,
          updatedAt: true,
        },
      });
    }, { isolationLevel: "Serializable" });
  }

  static async getPreferredWorkingHours(
    employeeId: string
  ): Promise<GetPreferredWorkingHoursResponse | null> {
    return prisma.preferredWorkingHours.findFirst({
      where: { employeeId, deletedAt: null },
      orderBy: { startDate: "desc" },
      select: {
        id: true,
        startTime: true,
        startDate: true,
        endDate: true,
        metadata: true,
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            metadata: true,
          },
        },
        createdAt: true,
        updatedAt: true,
      },
    });
  }
}
