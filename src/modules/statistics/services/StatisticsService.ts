import { prisma } from "../../../config/database";
import { AppError, ErrorNames } from "../../../errors/errorHandler";
import { today } from "@internationalized/date";
import { attendanceZone } from "../../../utils/attendanceTime";

const dayKey = new Intl.DateTimeFormat("sv-SE", { timeZone: attendanceZone });
import {
  GetSummaryResponse,
  GetAttendanceChartDataResponse,
} from "../../../types/models/statiscitcs";

export class StatisticsService {
  static async summary(): Promise<GetSummaryResponse> {
    const result = await Promise.allSettled([
      prisma.employee.count({
        where: { deletedAt: null },
      }),
      prisma.attendance.count({ where: { deletedAt: null } }),
      prisma.card.count({
        where: { deletedAt: null },
      }),
      prisma.attendance
        .findMany({
          select: { timestamp: true },
          where: { deletedAt: null },
        })
        .then((entries) => {
          const uniqueDates = new Set(
            entries.map((e) => dayKey.format(e.timestamp))
          );
          return uniqueDates.size;
        }),
    ]);

    if (result[0].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting employees, promise rejected: ${result[0].reason}`
      );
    }

    if (result[1].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting attendances, promise rejected: ${result[1].reason}`
      );
    }

    if (result[2].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting cards, promise rejected: ${result[2].reason}`
      );
    }

    if (result[3].status === "rejected") {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendances, promise rejected: ${result[3].reason}`
      );
    }

    const employeeCount = result[0].value;
    const attendanceCount = result[1].value;
    const activeCardsCount = result[2].value;
    const daysWithAttendance = result[3].value;

    return {
      employeeCount,
      attendanceCount,
      activeCardsCount,
      daysWithAttendance,
    };
  }

  static async attendanceChartData(): Promise<GetAttendanceChartDataResponse> {
    const currentDay = today(attendanceZone);
    const raw = await prisma.attendance.groupBy({
      by: ["timestamp"],
      where: {
        timestamp: {
          gte: currentDay.subtract({ days: 6 }).toDate(attendanceZone),
          lt: currentDay.add({ days: 1 }).toDate(attendanceZone),
        },
        deletedAt: null,
      },
      _count: true,
    });

    const dateMap = new Map<string, number>();

    // Zainicjuj wszystkie dni od 6 dni temu do dziś
    for (let i = 6; i >= 0; i--) {
      const date = currentDay.subtract({ days: i }).toString();
      dateMap.set(date, 0);
    }

    // Uzupełnij dane
    for (const item of raw) {
      const date = dayKey.format(item.timestamp);
      dateMap.set(date, (dateMap.get(date) || 0) + item._count);
    }

    return {
      labels: Array.from(dateMap.keys()),
      data: Array.from(dateMap.values()),
    };
  }
}
