import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import {
  CreateAdjustmentResponse,
  DeleteAdjustmentResponse,
  GetAdjustmentsByMonthResponse,
  GetAllAdjustmentsResponse,
  GetAdjustmentByIdResponse,
} from "../../../types/models/workdayAdjustment";

export class SpecialWorkdayAdjustmentService {
  static async getAdjustmentForDate(date: Date) {
    return prisma.specialWorkdayAdjustment.findFirst({
      where: { date, deletedAt: null },
    });
  }

  static async addSpecialWorkday(
    date: Date,
    type: "LATE_START" | "EARLY_END",
    time: string,
    reason?: string
  ) {
    return prisma.specialWorkdayAdjustment.create({
      data: { date, type, time, reason },
    });
  }

  static async getAll(
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = "createdAt",
    sort: string = "desc"
  ): Promise<GetAllAdjustmentsResponse> {
    const result = await Promise.allSettled([
      prisma.specialWorkdayAdjustment.findMany({
        where: { deletedAt: null },
        select: {
          id: true,
          date: true,
          time: true,
          type: true,
          reason: true,
          metadata: true,
          createdAt: true,
          updatedAt: true,
        },
        take: limit,
        skip: offset,
        orderBy: { [_orderBy]: sort },
      }),
      prisma.specialWorkdayAdjustment.count({ where: { deletedAt: null } }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching adjustments, promise rejected: ${result[0].reason}`
      );
    }

    const adjustments = result[0].value;

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting adjustments, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      adjustments,
      limit,
      offset,
      count,
    };
  }

  static async getById(
    adjustmentId: string
  ): Promise<GetAdjustmentByIdResponse> {
    const result = await prisma.specialWorkdayAdjustment.findUnique({
      where: {
        id: adjustmentId,
        deletedAt: null,
      },
      select: {
        id: true,
        date: true,
        time: true,
        type: true,
        reason: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!result) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Workday adjustment of privided ID not found"
      );
    }

    return result;
  }

  static async getAdjustmentsForMonth(
    year: number,
    month: number
  ): Promise<GetAdjustmentsByMonthResponse[]> {
    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    return await prisma.specialWorkdayAdjustment.findMany({
      where: {
        date: {
          gte: startDate,
          lte: endDate,
        },
        deletedAt: null,
      },
      orderBy: { date: "asc" },
      select: {
        id: true,
        date: true,
        time: true,
        type: true,
        reason: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async createAdjustment(
    date: string,
    type: string,
    time: string,
    reason?: string
  ): Promise<CreateAdjustmentResponse> {
    return await prisma.specialWorkdayAdjustment.create({
      data: {
        date: new Date(date),
        type,
        time,
        reason,
      },
      select: {
        id: true,
        date: true,
        time: true,
        type: true,
        reason: true,
        metadata: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  static async deleteAdjustment(id: string): Promise<DeleteAdjustmentResponse> {
    const result = await prisma.specialWorkdayAdjustment.findUnique({
      where: { id, deletedAt: null },
    });

    if (!result) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        "Cannot remove resource that doesn't exist"
      );
    }

    await prisma.specialWorkdayAdjustment.update({
      where: { id },
      data: {
        deletedAt: new Date(),
      },
    });

    return { message: "Special workday adjustment deleted successfully" };
  }
}
