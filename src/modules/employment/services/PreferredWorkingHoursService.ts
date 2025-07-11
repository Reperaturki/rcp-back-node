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
    // Sprawdzamy, czy istnieje aktywny wpis i go zamykamy
    const activeRecord = await prisma.preferredWorkingHours.findFirst({
      where: {
        employeeId,
        endDate: null,
      },
    });

    if (activeRecord) {
      await prisma.preferredWorkingHours.update({
        where: { id: activeRecord.id },
        data: { endDate: new Date(startDate.getTime() - 86400000) }, // Dzień przed nowym startDate
      });
    }

    return prisma.preferredWorkingHours.create({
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
  }

  static async getPreferredWorkingHours(
    employeeId: string
  ): Promise<GetPreferredWorkingHoursResponse | null> {
    return prisma.preferredWorkingHours.findFirst({
      where: { employeeId },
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
