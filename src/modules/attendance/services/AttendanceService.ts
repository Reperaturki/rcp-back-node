import { prisma } from '../../../config/database';
import { AppError, ErrorNames, isAppError } from '../../../errors/errorHandler';
import { HolidayService } from '../../holiday/services/HolidayService';
import { LeaveService } from '../../leave/services/LeaveService';
import { SpecialWorkdayAdjustmentService } from '../../workdayAdjustment/services/SpecialWorkdayAdjustmentService';
import {
  RegisterAttendanceResponse,
  DeleteAttendanceResponse,
  GetAttendanceForEmployeeResponse,
  CalculateDailyNormResponse,
  CalculateWorkHoursResponse,
  CalculateMonthlyNormResponse,
  GenerateMonthlyReportResponse,
  GetMonthlyAttendanceForEmployeeResponse,
  DownloadMonthlyReportResponse,
  GetUnregisteredCardReadsResponse,
  GetAttendanceForDateResponse,
  DownloadMonthlyAttendanceListResponse,
} from '../../../types/models/attendance';
import { createObjectCsvStringifier } from 'csv-writer';
import path from 'path';
import { PassThrough } from 'stream';
import PDFDocument from 'pdfkit-table';
import { redisClient } from '../../../config/redis';
import { log } from 'console';
import { drawDivider, drawJustifiedRow } from '../../../utils/pdfUtils';
import { roundTime } from '../../../utils/roundTime';

export class AttendanceService {
  static buildLeaveMapForMonth(
    leaves: { startDate: Date; endDate: Date }[],
    requiredMinutes: number,
    year: number,
    month: number
  ): Map<string, number> {
    const leaveMap = new Map<string, number>();

    // Zakres analizowanego miesiąca
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

    leaves.forEach((leave) => {
      let current = new Date(leave.startDate);

      while (current <= leave.endDate) {
        const isInMonth = current >= startOfMonth && current <= endOfMonth;

        if (isInMonth) {
          const dateKey = current.toLocaleDateString('pl-PL');
          leaveMap.set(dateKey, requiredMinutes * 60);
        }

        // Przejdź do następnego dnia
        current.setUTCDate(current.getUTCDate() + 1);
      }
    });

    return leaveMap;
  }

  static async registerAttendance(
    cardKey: string,
    readerId: string,
    dateTimeRead: number
  ): Promise<RegisterAttendanceResponse> {
    const result = await Promise.allSettled([
      prisma.card.findFirst({
        where: { key: cardKey, deletedAt: null },
        include: { employee: true },
      }),
      prisma.cardReader.findUnique({
        where: { id: readerId },
      }),
    ]);

    const cardResult = result[0];
    const readerResult = result[1];

    // Sprawdzamy, czy karta istnieje i jest przypisana do pracownika
    // if (result[0].status === "fulfilled") {
    //   if (!result[0].value) {
    //     throw new AppError(
    //       ErrorNames.RESOURCE_NOT_FOUND,
    //       404,
    //       "Card not found"
    //     );
    //   }

    //   if (!result[0].value.employee) {
    //     throw new AppError(
    //       ErrorNames.BAD_REQUEST,
    //       400,
    //       "Card is not assigned to an employee"
    //     );
    //   }
    // } else {
    //   throw new AppError(
    //     ErrorNames.DATABASE_ERROR,
    //     500,
    //     `Error getting card, promise rejected: ${result[0].reason}`
    //   );
    // }

    // // Sprawdzamy, czy czytnik istnieje
    // if (result[1].status === "fulfilled") {
    //   if (!result[1].value) {
    //     throw new AppError(
    //       ErrorNames.RESOURCE_NOT_FOUND,
    //       404,
    //       "Reader not found"
    //     );
    //   }
    // } else {
    //   throw new AppError(
    //     ErrorNames.DATABASE_ERROR,
    //     500,
    //     `Error getting reader, promise rejected: ${result[1].reason}`
    //   );
    // }

    if (cardResult.status === 'fulfilled') {
      if (!cardResult.value || !cardResult.value.employee) {
        const date = Date.now();
        await redisClient.set(
          `unregistered_card:${cardKey}:${date}`,
          JSON.stringify({
            cardKey,
            readerId,
            timestamp: dateTimeRead,
            reason: !cardResult.value
              ? 'CARD_NOT_FOUND'
              : 'CARD_NOT_ASSIGNED_TO_EMPLOYEE',
          })
        );

        await redisClient.expire(
          `unregistered_card:${cardKey}:${date}`,
          60 * 60 * 24
        );

        throw new AppError(
          ErrorNames.RESOURCE_NOT_FOUND,
          404,
          !cardResult.value
            ? 'Card not found'
            : 'Card is not assigned to an employee'
        );
      }
    } else {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        500,
        `Error getting card, promise rejected: ${cardResult.reason}`
      );
    }

    if (readerResult.status === 'fulfilled') {
      if (!readerResult.value) {
        throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Reader not found');
      }
    } else {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        500,
        `Error getting reader, promise rejected: ${readerResult.reason}`
      );
    }

    // Określamy, czy to wejście czy wyjście
    let action = 'ENTRY'; // domyślnie zakładamy wejście

    if (readerResult.value.type === 'EXIT') {
      action = 'EXIT';
    }

    // Zapisujemy odczyt w bazie
    const attendance = await prisma.attendance.create({
      data: {
        timestamp: new Date(dateTimeRead), // Tutaj powinno być wysyłane przez czytnik o której miał miejsce odczyt, na wypadek gdyby była chwilowa przerwa łącza czy coś
        cardId: cardResult.value.id,
        readerId: readerResult.value.id,
        employeeId: cardResult.value.employee.id,
        metadata: { action }, // Dodatkowe info
      },
      select: {
        id: true,
        timestamp: true,
        card: {
          select: {
            id: true,
            metadata: true,
            key: true,
          },
        },
        reader: {
          select: {
            id: true,
            type: true,
            metadata: true,
            name: true,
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
        metadata: true,
      },
    });

    return { ...attendance };
  }

  static async deleteAttendance(
    attendanceId: string
  ): Promise<DeleteAttendanceResponse> {
    await prisma.attendance.delete({
      where: { id: attendanceId },
    });

    return { message: 'Attendance deleted successfully!' };
  }

  static async getAttendanceForEmployee(
    employeeId: string,
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = 'timestamp',
    sort: string = 'desc'
  ): Promise<GetAttendanceForEmployeeResponse> {
    const result = await Promise.allSettled([
      prisma.attendance.findMany({
        where: { employeeId },
        select: {
          id: true,
          timestamp: true,
          card: {
            select: {
              id: true,
              key: true,
              metadata: true,
            },
          },
          reader: {
            select: {
              id: true,
              name: true,
              type: true,
              metadata: true,
            },
          },
          metadata: true,
        },
        orderBy: { [_orderBy]: sort },
        take: limit,
        skip: offset,
      }),
      prisma.attendance.count({
        where: { employeeId },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendances, promise rejected: ${result[0].reason}`
      );
    }

    const attendances = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting attendances, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      attendances,
      limit,
      offset,
      count,
    };
  }

  static async getMonthlyAttendanceForEmployee(
    employeeId: string,
    year: number,
    month: number,
    limit: number = 100,
    offset: number = 0,
    _orderBy: string = 'timestamp',
    sort: string = 'desc'
  ): Promise<GetMonthlyAttendanceForEmployeeResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`
    );
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const result = await Promise.allSettled([
      prisma.attendance.findMany({
        where: {
          employeeId,
          AND: [
            { timestamp: { lte: endOfMonth } },
            { timestamp: { gte: startOfMonth } },
          ],
        },
        select: {
          id: true,
          timestamp: true,
          card: {
            select: {
              id: true,
              key: true,
              metadata: true,
            },
          },
          reader: {
            select: {
              id: true,
              name: true,
              type: true,
              metadata: true,
            },
          },
          metadata: true,
        },
        orderBy: { [_orderBy]: sort },
        take: limit,
        skip: offset,
      }),
      prisma.attendance.count({
        where: {
          employeeId,
          AND: [
            { timestamp: { lte: endOfMonth } },
            { timestamp: { gte: startOfMonth } },
          ],
        },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendances, promise rejected: ${result[0].reason}`
      );
    }

    const attendances = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error counting attendances, promise rejected: ${result[1].reason}`
      );
    }

    const count = result[1].value;

    return {
      attendances,
      limit,
      offset,
      count,
    };
  }

  static async calculateDailyNorm(
    employeeId: string,
    date: Date
  ): Promise<CalculateDailyNormResponse> {
    const dateString = date.toISOString().split('T')[0];

    const result = await Promise.allSettled([
      prisma.employmentRecord.findFirst({
        where: {
          employeeId,
          startDate: { lte: date },
          OR: [{ endDate: null }, { endDate: { gte: date } }],
        },
        include: { employmentType: true },
      }),
      prisma.preferredWorkingHours.findFirst({
        where: {
          employeeId,
          startDate: { lte: date },
          OR: [{ endDate: null }, { endDate: { gte: date } }],
        },
      }),
      SpecialWorkdayAdjustmentService.getAdjustmentForDate(date),
      HolidayService.isHoliday(date),
      LeaveService.getLeaveForDate(employeeId, dateString),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment records, promise rejected: ${result[0].reason}`
      );
    }

    const employment = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching preferred working hours, promise rejected: ${result[1].reason}`
      );
    }

    const preferredHours = result[1].value;

    if (result[2].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching special day adjustments, promise rejected: ${result[2].reason}`
      );
    }

    const adjustment = result[2].value;

    if (result[3].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching holidays, promise rejected: ${result[3].reason}`
      );
    }

    const isHoliday = result[3].value;

    if (result[4].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leaves, promise rejected: ${result[4].reason}`
      );
    }

    const leave = result[4].value;

    if (!employment) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'No active employment record found.'
      );
    }

    // I Obliczenia
    let requiredMinutes = employment.employmentType.workingHours * 60;
    let adjustedStartTime = preferredHours?.startTime || '08:00';
    let adjustedEndTime = new Date(date);
    adjustedEndTime.setHours(
      parseInt(adjustedStartTime.split(':')[0]),
      parseInt(adjustedStartTime.split(':')[1])
    );

    if (adjustment) {
      if (adjustment.type === 'LATE_START') {
        adjustedStartTime = adjustment.time;
      } else if (adjustment.type === 'EARLY_END') {
        adjustedEndTime.setHours(
          parseInt(adjustment.time.split(':')[0]),
          parseInt(adjustment.time.split(':')[1])
        );
      }
    }

    if (isHoliday) {
      requiredMinutes = 0;
      adjustedEndTime.setHours(0, 0, 0, 0);
    }

    const dayOfWeek = date.getDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      requiredMinutes = 0;
      adjustedEndTime.setHours(0, 0, 0, 0);
    }

    const totalLeaveMinutes = leave ? requiredMinutes : 0;
    requiredMinutes -= totalLeaveMinutes;

    if (requiredMinutes < 0) requiredMinutes = 0;

    return {
      requiredMinutes: requiredMinutes % 60,
      requiredHours: Math.ceil(requiredMinutes / 60),
      adjustedStartTime,
      adjustedEndTime: adjustedEndTime.toLocaleTimeString('pl-PL'), // Format HH:MM
      isHoliday,
      isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
      totalLeaveMinutes,
    };
  }

  static async calculateWorkHours(
    employeeId: string,
    date: string
  ): Promise<CalculateWorkHoursResponse> {
    const startOfDay = new Date(date + 'T00:00:00.000Z');
    const endOfDay = new Date(date + 'T23:59:59.999Z');

    const result = await Promise.allSettled([
      prisma.attendance.findMany({
        where: {
          employeeId,
          timestamp: {
            gte: startOfDay,
            lte: endOfDay,
          },
        },
        orderBy: { timestamp: 'asc' },
      }),
      prisma.employmentRecord.findFirst({
        where: {
          employeeId,
          startDate: { lte: endOfDay },
          OR: [{ endDate: null }, { endDate: { gte: startOfDay } }],
        },
        include: { employmentType: true },
      }),
      prisma.preferredWorkingHours.findFirst({
        where: {
          employeeId,
          startDate: { lte: endOfDay },
          OR: [{ endDate: null }, { endDate: { gte: startOfDay } }],
        },
      }),
      HolidayService.isHoliday(startOfDay),
      SpecialWorkdayAdjustmentService.getAdjustmentForDate(startOfDay),
      LeaveService.getLeaveForDate(employeeId, date),
    ] as const);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendance records: ${result[0].reason}`
      );
    }
    const attendanceRecords = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment record: ${result[1].reason}`
      );
    }
    const employment = result[1].value;

    if (result[2].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching preferred working hours: ${result[2].reason}`
      );
    }
    const preferredHours = result[2].value;

    if (result[3].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching holiday status: ${result[3].reason}`
      );
    }
    const isHoliday = result[3].value as boolean;

    if (result[4].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching workday adjustments: ${result[4].reason}`
      );
    }
    const adjustment = result[4].value;

    if (result[5].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leave records: ${result[5].reason}`
      );
    }
    const leaves = result[5].value;

    if (!Array.isArray(attendanceRecords) || attendanceRecords.length < 2) {
      throw new AppError(
        ErrorNames.FORBIDDEN,
        403,
        'Not enough records to calculate work hours.'
      );
    }

    if (!employment) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'No active employment record found.'
      );
    }

    let startTime = preferredHours?.startTime || '08:00';
    let requiredMinutes = employment.employmentType.workingHours * 60;
    let adjustedStartTime = startTime;

    // Sprawdzenie, czy dzień jest wolny od pracy (święta)

    if (isHoliday) {
      requiredMinutes = 0;
    }

    // Sprawdzenie, czy jest to sobota
    const dayOfWeek = startOfDay.getUTCDay(); // 0 - Niedziela, 6 - Sobota
    if (dayOfWeek === 6) {
      requiredMinutes = 0; // Sobota nie liczy się do normy
    }

    // Sprawdzenie, czy dzień ma specjalne dostosowania (np. późniejszy start)
    if (adjustment) {
      if (adjustment.type === 'LATE_START') adjustedStartTime = adjustment.time;
      if (adjustment.type === 'EARLY_END') {
        const [h, m] = adjustment.time.split(':').map(Number);
        requiredMinutes = h * 60 + m;
      }
    }

    // Sprawdzenie, czy pracownik ma urlop na ten dzień
    const totalLeaveMinutes = leaves ? requiredMinutes : 0;
    requiredMinutes -= totalLeaveMinutes;
    if (requiredMinutes < 0) requiredMinutes = 0;

    // Pobranie odczytów czasu pracy
    const entry = new Date(attendanceRecords[0].timestamp);
    const exit = new Date(attendanceRecords[attendanceRecords.length - 1].timestamp);

    let workMinutes = (exit.getTime() - entry.getTime()) / (1000 * 60);
    let shortBreakMinutes = 0;

    // Obsługa krótkich wyjść
    // let shortExits: any[] = [];
    // attendanceRecords.forEach((record) => {
    //   // @ts-expect-error
    //   if (record.metadata?.action === "EXIT") {
    //     shortExits.push(record);
    //   }
    // });

    // if (shortExits.length > 0) {
    //   for (let i = 0; i < shortExits.length; i++) {
    //     const shortExitIndex = attendanceRecords.findIndex(
    //       (record) => record.id === shortExits[i].id
    //     );

    //     if (
    //       shortExitIndex !== -1 &&
    //       shortExitIndex + 1 < attendanceRecords.length
    //     ) {
    //       const nextEntry = attendanceRecords[shortExitIndex + 1];

    //       if (nextEntry) {
    //         let breakDuration =
    //           (nextEntry.timestamp.getTime() -
    //             shortExits[i].timestamp.getTime()) /
    //           (1000 * 60);
    //         breakTimeUsed += breakDuration;
    //       }
    //     }
    //   }
    // }

    let firstExit: Date | null = null;

    for (let i = 0; i < attendanceRecords.length - 1; i++) {
      const current = attendanceRecords[i];
      // const next = attendanceRecords[i + 1];

      // @ts-expect-error
      const action = current.metadata?.action;

      // if (
      //   // @ts-expect-error
      //   current.metadata?.action === "EXIT" &&
      //   // @ts-expect-error
      //   next.metadata?.action === "ENTRY"
      // ) {
      //   const breakDuration =
      //     (next.timestamp.getTime() - current.timestamp.getTime()) / 60000;
      //   breakTimeUsed += breakDuration;
      // }

      if (action === 'EXIT') {
        if (!firstExit) {
          firstExit = new Date(current.timestamp);
        }
      } else if (action === 'ENTRY') {
        if (firstExit) {
          const returnTime = new Date(current.timestamp);
          const breakDuration = Math.round(
            (returnTime.getTime() - firstExit.getTime()) / 60000
          );

          if (breakDuration > 0) {
            shortBreakMinutes += breakDuration;
          }

          firstExit = null;
        }
      }
    }

    // shortBreakMinutes = breakTimeUsed;
    // let overBreakTime =
    //   breakTimeUsed - employment.employmentType.breakTimeMinutes;

    // if (overBreakTime < 0) overBreakTime = 0;

    const overBreakTime = Math.max(
      0,
      shortBreakMinutes - employment.employmentType.breakTimeMinutes
    );

    const totalMinutes = Math.round(workMinutes - overBreakTime);

    // let totalMinutes = workMinutes - overBreakTime;

    // Obliczenie ile brakuje do spełnienia normy
    let missingMinutes = requiredMinutes - totalMinutes;

    missingMinutes = Math.round(missingMinutes);

    let normStatus = 'Norma spełniona'; // Domyślnie
    let adjustedEndTimeMessage = '';

    if (missingMinutes > 0 && entry.getDay() !== 6 && entry.getDay() !== 0) {
      normStatus = 'Brakuje do normy';
      adjustedEndTimeMessage = `Brakuje ${Math.floor(missingMinutes / 60)}h ${
        missingMinutes % 60
      }m`;
    } else if (missingMinutes < 0 || entry.getDay() === 6 || entry.getDay() === 0) {
      normStatus = 'Ponad normę';
      adjustedEndTimeMessage = `Ponad normę: ${Math.floor(
        Math.abs(missingMinutes) / 60
      )}h ${Math.round(Math.abs(missingMinutes) % 60)}m`;
    } else {
      adjustedEndTimeMessage = 'Norma spełniona co do joty';
    }

    // Obliczenie przewidywanej godziny wyjścia
    let projectedExitTime = new Date(exit);
    projectedExitTime.setMinutes(
      projectedExitTime.getMinutes() + (missingMinutes > 0 ? missingMinutes : 0)
    );

    // let projectedExitTimeString = projectedExitTime.toLocaleTimeString("pl-PL"); // Format HH:MM

    let projectedExitTimeString = new Intl.DateTimeFormat('pl-PL', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Europe/Warsaw',
    }).format(projectedExitTime);

    console.log(`Brakuje do spełnienia normy: ${missingMinutes} minut`);
    console.log(`Przewidywana godzina wyjścia: ${projectedExitTimeString}`);
    console.log(`Status normy: ${normStatus}`);

    return {
      // entry: new Date(attendanceRecords[0].timestamp).toLocaleTimeString(
      //   "pl-PL"
      // ),
      // exit: new Date(
      //   attendanceRecords[attendanceRecords.length - 1].timestamp
      // ).toLocaleTimeString("pl-PL"),
      entry: new Intl.DateTimeFormat('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Warsaw',
      }).format(new Date(attendanceRecords[0].timestamp)),
      exit: new Intl.DateTimeFormat('pl-PL', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Europe/Warsaw',
      }).format(new Date(attendanceRecords[attendanceRecords.length - 1].timestamp)),
      hoursWorked: Math.floor(totalMinutes / 60),
      minutesWorked: Number(Math.round(totalMinutes % 60)),
      shortBreakMinutes: Number(Math.round(overBreakTime)),
      missingMinutes,
      projectedExitTime: projectedExitTimeString,
      normStatus,
      normMessage:
        entry.getDay() < 6 && entry.getDay() > 0
          ? `Etat: ${employment.employmentType.workingHours}h`
          : 'Brak normy do spełnienia',
      adjustedEndTime: adjustedEndTimeMessage,
    };
  }

  static async calculateMonthlyNorm(
    employeeId: string,
    year: number,
    month: number
  ): Promise<CalculateMonthlyNormResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`
    );
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const result = await Promise.allSettled([
      HolidayService.getHolidaysForMonth(year, month),
      SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
      LeaveService.getLeavesForMonth(employeeId, year, month),
      prisma.employmentRecord.findFirst({
        where: {
          employeeId,
          startDate: { lte: endOfMonth },
          OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
        },
        include: { employmentType: true },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching holidays, promise rejected: ${result[0].reason}`
      );
    }

    const holidays = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching workday adjustments, promise rejected: ${result[1].reason}`
      );
    }

    const adjustments = result[1].value;

    if (result[2].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leaves, promise rejected: ${result[2].reason}`
      );
    }

    const leaves = result[2].value;

    if (result[3].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment records, promise rejected: ${result[3].reason}`
      );
    }

    const employment = result[3].value;

    if (!employment) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        'No active employment record found.'
      );
    }

    const requiredDailyMinutes = employment.employmentType.workingHours * 60;
    let totalRequiredMinutes = 0;

    const leaveMap = this.buildLeaveMapForMonth(
      leaves,
      requiredDailyMinutes,
      year,
      month
    );

    const adjustmentMap = new Map<string, { type: string; time: string }>();
    adjustments.forEach(
      (adjustment: { date: Date | string; type: string; time: string }) => {
        const dateKey =
          typeof adjustment.date === 'string'
            ? adjustment.date
            : adjustment.date.toLocaleDateString('pl-PL');
        adjustmentMap.set(dateKey, {
          type: adjustment.type,
          time: adjustment.time,
        });
      }
    );

    const dayDetails: Record<string, any> = {};

    // Iterujemy po dniach miesiąca, biorąc pod uwagę wszystkie wyjątki
    for (let day = 1; day <= endOfMonth.getDate(); day++) {
      const currentDate = new Date(year, month - 1, day);
      const dateKey = currentDate.toLocaleDateString('pl-PL');
      const dayOfWeek = currentDate.getDay(); // 0 = Niedziela, 6 = Sobota

      let dailyRequiredMinutes = requiredDailyMinutes;
      let dayType = 'Workday';

      // 🔹 Jeśli to **święto lub niedziela**, nie liczymy do normy.
      if (holidays.some((h) => h.date === dateKey) || dayOfWeek === 0) {
        dayType = holidays.some((h) => h.date === dateKey) ? 'Holiday' : 'Sunday';
        dailyRequiredMinutes = 0;
      }

      // 🔹 Jeśli to **sobota**, norma = 0h (wszystko co przepracowane to nadgodziny).
      if (dayOfWeek === 6) {
        dayType = 'Saturday';
        dailyRequiredMinutes = 0;
      }

      // 🔹 Jeśli pracownik ma urlop, zmniejszamy wymaganą liczbę godzin.
      const leaveMinutes = leaveMap.get(dateKey) || 0;
      if (leaveMinutes > 0) {
        dayType = 'Leave';
      }
      dailyRequiredMinutes -= leaveMinutes;

      // 🔹 Sprawdzamy czy są **firmowe zmiany godzin pracy**.
      const adjustment = adjustmentMap.get(dateKey);
      let adjustmentInfo: { type: string; time: string } | null = null;
      if (adjustment) {
        adjustmentInfo = { type: adjustment.type, time: adjustment.time };
        if (adjustment.type === 'LATE_START') {
          const hoursLost = parseInt(adjustment.time.split(':')[0]) * 60;
          dailyRequiredMinutes -= hoursLost;
        } else if (adjustment.type === 'EARLY_END') {
          dailyRequiredMinutes = parseInt(adjustment.time.split(':')[0]) * 60;
        }
      }

      // 🔹 Zapewniamy, że wartość nie spadnie poniżej 0.
      dailyRequiredMinutes = Math.max(dailyRequiredMinutes, 0);
      totalRequiredMinutes += dailyRequiredMinutes;

      // 🔹 Zapisujemy szczegóły dnia
      dayDetails[dateKey] = {
        day: day,
        type: dayType,
        requiredMinutes: dailyRequiredMinutes,
        requiredHours: (dailyRequiredMinutes / 60).toFixed(2),
        leaveMinutes: leaveMinutes,
        adjustment: adjustmentInfo,
      };
    }

    return {
      requiredMonthlyHours: Math.floor(totalRequiredMinutes / 60),
      requiredMonthlyMinutes: totalRequiredMinutes % 60,
      days: dayDetails,
    };
  }

  static async generateMonthlyReport(
    employeeId: string,
    year: number,
    month: number
  ): Promise<GenerateMonthlyReportResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`
    );
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);

    const isCurrentMonth: boolean =
      new Date().getMonth() === startOfMonth.getMonth() &&
      new Date().getFullYear() === startOfMonth.getFullYear();

    const result = await Promise.allSettled([
      HolidayService.getHolidaysForMonth(year, month),
      LeaveService.getLeavesForMonth(employeeId, year, month),
      prisma.employmentRecord.findMany({
        where: {
          employeeId,
          startDate: { lte: endOfMonth },
          OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
        },
        orderBy: {
          startDate: 'asc',
        },
        include: { employmentType: true },
      }),
      prisma.preferredWorkingHours.findFirst({
        where: {
          employeeId,
          startDate: { lte: endOfMonth },
          OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
        },
      }),
      SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
      prisma.attendance.findMany({
        where: {
          employeeId,
          timestamp: {
            gte: startOfMonth,
            lte: endOfMonth,
          },
        },
        orderBy: { timestamp: 'asc' },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching holidays, promise rejected: ${result[0].reason}`
      );
    }

    const holidays = result[0].value;

    if (result[1].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching leaves, promise rejected: ${result[1].reason}`
      );
    }

    const leaves = result[1].value;

    if (result[2].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching employment records, promise rejected: ${result[2].reason}`
      );
    }

    const employment = result[2].value;

    if (result[3].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching preferred working hours, promise rejected: ${result[3].reason}`
      );
    }

    const preferredHours = result[3].value;

    if (result[4].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching adjustments, promise rejected: ${result[4].reason}`
      );
    }

    const adjustments = result[4].value;

    if (result[5].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendances, promise rejected: ${result[5].reason}`
      );
    }

    const workRecords = result[5].value;

    if (employment.length < 1) {
      throw new AppError(
        ErrorNames.RESOURCE_NOT_FOUND,
        404,
        `No active employment record found for employee with ID: ${employeeId}`
      );
    }

    let reportData: any[] = [];
    let totalWorkedMinutes = 0;
    let totalRequiredMinutes = 0;
    let totalLeaveMinutes = 0;
    let totalDeficit = 0;
    let overtimeWeekdays = 0;
    let overtimeSaturdays = 0;
    let noEmploymentType = false;
    // const requiredDailyMinutes = employment.employmentType.workingHours * 60;
    // const allowedBreakTime = employment.employmentType.breakTimeMinutes;

    const requiredDailyMinutes = employment[0].employmentType.workingHours;
    const leaveMap = this.buildLeaveMapForMonth(
      leaves,
      requiredDailyMinutes,
      year,
      month
    );

    const adjustmentMap = new Map<string, { type: string; time: string }>();
    adjustments.forEach((adjustment: { date: Date; type: string; time: string }) => {
      const dateKey = adjustment.date.toLocaleDateString('pl-PL');
      adjustmentMap.set(dateKey, {
        type: adjustment.type,
        time: adjustment.time,
      });
    });

    const workMap = new Map<string, any[]>();
    workRecords.forEach((record: { timestamp: Date }) => {
      const dateKey = new Date(record.timestamp).toLocaleDateString('pl-PL');
      if (!workMap.has(dateKey)) workMap.set(dateKey, []);
      workMap.get(dateKey)?.push(record);
    });

    const startedEmploymentThisMonth: boolean =
      employment[0].startDate.getMonth() === startOfMonth.getMonth() &&
      employment[0].startDate.getFullYear() === startOfMonth.getFullYear();

    const notTakeFullMonthIntoAccount: boolean =
      startedEmploymentThisMonth &&
      startOfMonth.getDate() < employment[0].startDate.getDate();

    for (
      let d = notTakeFullMonthIntoAccount
        ? new Date(employment[0].startDate)
        : new Date(startOfMonth);
      d <=
      (isCurrentMonth
        ? new Date(
            startOfMonth.getFullYear(),
            startOfMonth.getMonth(),
            new Date().getDate() - 1,
            23,
            59,
            999
          )
        : endOfMonth);
      d.setDate(d.getDate() + 1)
    ) {
      const dateKey = d.toLocaleDateString('pl-PL');
      const dayOfWeek = d.getDay(); // 0 - niedziela, 6 - sobota
      const currentEmployment = employment.find((employment) => {
        // sprawidz czy enddate jest null jesli jest null no to zwrocic to employment
        // jesli nie jest to sprawdzic czy juz sie skonczylo wzgledem sprawdzanej daty
        // jak sie skonczylo to powinno juz byc inne
        // wiec trzeba sprawdzic czy start date jest mniejszy badz rowny obecnie sprawdzanej daty
        if (
          employment.endDate &&
          employment.endDate >= d &&
          employment.startDate <= d
        ) {
          return employment;
        }

        if (employment.startDate <= d && !employment.endDate) {
          return employment;
        }
      });
      // let requiredMinutes = ;
      // let requiredMinutes =
      // let allowedBreakTime =
      let requiredMinutes = currentEmployment?.employmentType.workingHours! * 60;
      if (!requiredMinutes) {
        noEmploymentType = true;
      }
      let allowedBreakTime = currentEmployment?.employmentType.breakTimeMinutes!;
      let dayType = 'Workday';
      let shortBreakMinutes = 0;
      let attendanceRecords = workMap.get(dateKey) || [];
      let adjustedEndTime: Date | number =
        attendanceRecords.length >= 2
          ? attendanceRecords[attendanceRecords.length - 1].timestamp
          : 0;
      // 🎯 Sprawdzamy święta i niedziele
      if (holidays.some((h) => h.date === dateKey) || dayOfWeek === 0) {
        dayType = holidays.some((h) => h.date === dateKey)
          ? holidays.find((holiday) => holiday.date === dateKey)
            ? holidays.find((holiday) => holiday.date === dateKey)!.name
            : 'Holiday'
          : 'Sunday';
        requiredMinutes = 0;
      }

      // 🎯 Sobota - brak normy
      if (dayOfWeek === 6) {
        dayType = 'Saturday';
        requiredMinutes = 0;
      }

      // 🎯 Uwzględniamy urlop
      const leaveMinutes = leaveMap.get(dateKey) || 0;
      if (leaveMinutes > 0) {
        if (leaveMinutes < currentEmployment?.employmentType.workingHours! * 60) {
          dayType = 'Partial Leave';
        } else {
          dayType = 'Leave';
        }
      }
      requiredMinutes -= leaveMinutes;

      // 🎯 Uwzględniamy firmowe dostosowania godzin pracy
      const adjustment = adjustmentMap.get(dateKey);
      let adjustmentInfo: { type: string; time: string } | null = null;
      if (adjustment) {
        adjustmentInfo = { type: adjustment.type, time: adjustment.time };
        if (adjustment.type === 'LATE_START') {
          const hoursLost = parseInt(adjustment.time.split(':')[0]) * 60;
          requiredMinutes -= hoursLost;
        } else if (adjustment.type === 'EARLY_END') {
          requiredMinutes = parseInt(adjustment.time.split(':')[0]) * 60;
        }
      }

      requiredMinutes = Math.max(requiredMinutes, 0);
      totalRequiredMinutes += requiredMinutes;

      // 🎯 Pobieramy obecność
      let workedMinutes = 0;

      if (attendanceRecords.length >= 2) {
        const start = new Date(attendanceRecords[0].timestamp);
        const end = new Date(
          attendanceRecords[attendanceRecords.length - 1].timestamp
        );
        // workedMinutes = (end.getTime() - start.getTime()) / 60000;
        // adjustedEndTime = end.toLocaleTimeString().split(" ")[0];

        // Obsługa krótkich wyjść
        let firstExit: Date | null = null;
        // for (let i = 0; i < attendanceRecords.length - 1; i++) {
        //   const current = attendanceRecords[i];
        //   const next = attendanceRecords[i + 1];

        //   if (current.metadata?.action === "EXIT" && next) {
        //     const exitTime = new Date(current.timestamp);
        //     const returnTime = new Date(next.timestamp);
        //     let breakDuration =
        //       (returnTime.getTime() - exitTime.getTime()) / 60000;
        //     shortBreakMinutes += breakDuration;
        //   }
        // }
        for (let i = 0; i < attendanceRecords.length; i++) {
          const record = attendanceRecords[i];
          const action = record.metadata?.action;

          if (action === 'EXIT') {
            // Jeśli nie jesteśmy w trakcie przerwy, zapamiętaj pierwszy EXIT
            if (!firstExit) {
              firstExit = new Date(record.timestamp);
            }
            // Inne EXIT-y w tej samej przerwie ignorujemy
          } else if (action === 'ENTRY') {
            if (firstExit) {
              const returnTime = new Date(record.timestamp);
              const breakDuration = Math.round(
                (returnTime.getTime() - firstExit.getTime()) / 60000
              );

              if (breakDuration > 0) {
                shortBreakMinutes += breakDuration;
              }

              firstExit = null; // przerwa zakończona
            }
            // ENTRY bez EXIT? ignorujemy
          }
        }

        const totalTimeInCompany = (end.getTime() - start.getTime()) / 60000;
        const overBreak = Math.max(0, shortBreakMinutes - allowedBreakTime);

        workedMinutes = Math.round(totalTimeInCompany - overBreak);
        adjustedEndTime = end;
      }

      // Cut more than 2 hours overtime on weekdays - made for request in order to avoid unpleasant situations
      // like worker doing e.g. 4 hours overtime each day and not showing up whole last week of the month
      if (isCurrentMonth && dayOfWeek !== 6 && dayType !== 'Leave') {
        let overtime = workedMinutes - requiredMinutes;
        if (overtime > 120 && !noEmploymentType) {
          overtime = 120;
          workedMinutes = requiredMinutes + 120;
        }
      }

      totalWorkedMinutes += Math.min(workedMinutes, requiredMinutes);
      let dailyDifference = workedMinutes - requiredMinutes;

      if (dailyDifference < 0) {
        totalDeficit += dailyDifference;
      } else {
        if (dayOfWeek === 6) {
          overtimeSaturdays += dailyDifference;
        } else {
          overtimeWeekdays += dailyDifference;
        }
      }

      totalLeaveMinutes += leaveMinutes;

      reportData.push({
        date: dateKey,
        type: dayType,
        requiredHours: Math.floor(requiredMinutes / 60),
        requiredMinutes: requiredMinutes % 60,
        // workedHours: (workedMinutes / 60).toFixed(2),
        workedHours: Math.floor(workedMinutes / 60),
        workedMinutes: workedMinutes % 60,
        shortBreakTime: shortBreakMinutes,
        startTime:
          attendanceRecords.length > 0
            ? new Intl.DateTimeFormat('pl-PL', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Europe/Warsaw',
              }).format(attendanceRecords[0].timestamp)
            : '-',
        endTime:
          attendanceRecords.length >= 2
            ? new Intl.DateTimeFormat('pl-PL', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Europe/Warsaw',
              }).format(adjustedEndTime) || '-'
            : '-',
        leaveHours: Math.floor(leaveMinutes / 60),
        leaveMinutes: leaveMinutes % 60,
      });
    }

    // if (totalWorkedMinutes < totalRequiredMinutes && overtimeWeekdays > 0) {
    //   const overtimeToAddAndSubtract = overtimeWeekdays;
    //   totalWorkedMinutes += overtimeWeekdays;
    //   overtimeWeekdays -= overtimeToAddAndSubtract;
    // }

    // if (overtimeWeekdays > 0) {
    //   overtimeWeekdays = 0; // Zerujemy nadgodziny z tygodnia jako że nie są brane pod uwagę, dobrze byłoby to przenieść do jakichś ustawień dla dynamicznych zmian z poziomu dashboardu
    // }

    // if (totalWorkedMinutes < totalRequiredMinutes && overtimeSaturdays > 0) {
    //   const differenceToNorm = totalRequiredMinutes - totalWorkedMinutes;
    //   if (overtimeSaturdays > differenceToNorm) {
    //     totalWorkedMinutes += differenceToNorm;
    //     overtimeSaturdays -= differenceToNorm;
    //   } else {
    //     totalWorkedMinutes += overtimeSaturdays;
    //     overtimeSaturdays = 0;
    //   }
    // }

    // ^ Doliczało nadgodziny które już były w normie

    // if (!isCurrentMonth && totalWorkedMinutes < totalRequiredMinutes) {
    //   const overtimeToUse = Math.min(
    //     overtimeWeekdays,
    //     totalRequiredMinutes - totalWorkedMinutes
    //   );
    //   totalWorkedMinutes += overtimeToUse;
    //   overtimeWeekdays -= overtimeToUse;
    // }

    totalDeficit += overtimeSaturdays;

    // const totalWorkedMinutesWithoutSaturdays =
    //   totalWorkedMinutes - overtimeSaturdays;
    // if (totalWorkedMinutesWithoutSaturdays > totalRequiredMinutes) {
    //   totalWorkedMinutes = totalRequiredMinutes + overtimeSaturdays;
    // }

    // if (totalWorkedMinutes < totalRequiredMinutes && overtimeSaturdays > 0) {
    //   const overtimeToUse = Math.min(
    //     overtimeSaturdays,
    //     totalRequiredMinutes - totalWorkedMinutes
    //   );
    //   totalWorkedMinutes += overtimeToUse;
    //   overtimeSaturdays -= overtimeToUse;
    // }

    // if (!isCurrentMonth) {
    //   overtimeWeekdays = 0; // Zerujemy nadgodziny z tygodnia jako że nie są brane pod uwagę, dobrze byłoby to przenieść do jakichś ustawień dla dynamicznych zmian z poziomu dashboardu
    // }

    // if (totalWorkedMinutes < totalRequiredMinutes) {
    //   overtimeSaturdays = 0; // Zerujemy nadgodziny w soboty jeśli nie spełniona norma
    // }

    if (totalWorkedMinutes < totalRequiredMinutes) {
      const maxWeekdayOvertimeToUse = Math.min(
        overtimeWeekdays,
        totalRequiredMinutes - totalWorkedMinutes
      );
      totalWorkedMinutes += maxWeekdayOvertimeToUse;
      overtimeWeekdays -= maxWeekdayOvertimeToUse;

      const maxSaturdayOvertimeToUse = Math.min(
        overtimeSaturdays,
        totalRequiredMinutes - totalWorkedMinutes
      );
      totalWorkedMinutes += maxSaturdayOvertimeToUse;
      overtimeSaturdays -= maxSaturdayOvertimeToUse;
    }

    const totalOvertimeMinutes = overtimeWeekdays + overtimeSaturdays;

    const missingNorm = Math.max(totalRequiredMinutes - totalWorkedMinutes, 0); // TODO: Send fix to server and check it

    return {
      reportData,
      totalWorkedHours: Math.floor(totalWorkedMinutes / 60),
      totalWorkedMinutes: Math.round(totalWorkedMinutes % 60),
      requiredMonthlyHours: Math.floor(totalRequiredMinutes / 60),
      requiredMonthlyMinutes: Math.round(totalRequiredMinutes % 60),
      totalDeficitHours: -Math.trunc(
        (totalRequiredMinutes - totalWorkedMinutes) / 60
      ),
      totalDeficitMinutes: Math.trunc(
        (totalRequiredMinutes - totalWorkedMinutes) % 60
      ),
      overtimeWeekdaysHours: Math.floor(overtimeWeekdays / 60),
      overtimeWeekdaysMinutes: Math.round(overtimeWeekdays % 60),
      overtimeSaturdaysHours: Math.floor(overtimeSaturdays / 60),
      overtimeSaturdaysMinutes: Math.round(overtimeSaturdays % 60),
      finalOvertimeHours: Math.floor(totalOvertimeMinutes / 60),
      finalOvertimeMinutes: Math.round(totalOvertimeMinutes % 60),
      // missingNormHours: Math.floor(totalDeficit / 60),
      // missingNormMinutes: Math.round(totalDeficit % 60),
      missingNormHours: Math.floor(missingNorm / 60),
      missingNormMinutes: Math.round(missingNorm % 60),
      totalLeaveHours: Math.floor(totalLeaveMinutes / 60),
      totalLeaveMinutes: Math.round(totalLeaveMinutes % 60),
    };
  }

  static async generateCSVReport(
    employeeId: string,
    year: number,
    month: number
  ): Promise<DownloadMonthlyReportResponse> {
    const report = await this.generateMonthlyReport(employeeId, year, month);

    const csvWriter = createObjectCsvStringifier({
      header: [
        { id: 'date', title: 'Data' },
        { id: 'startTime', title: 'Rozpoczęcie pracy' },
        { id: 'endTime', title: 'Zakończenie pracy' },
        { id: 'requiredHours', title: 'Wymagana liczba godzin' },
        { id: 'workedHours', title: 'Przepracowane godziny' },
        { id: 'shortBreakMinutes', title: 'Przerwy (minuty)' },
        { id: 'shouldStart', title: 'Preferowana godzina rozpoczęcia pracy' },
      ],
    });

    const csvContent =
      csvWriter.getHeaderString() + csvWriter.stringifyRecords(report.reportData);

    const stream = new PassThrough();
    stream.end(csvContent);

    // await fs.promises.writeFile(csvPath, csvContent, "utf8"); // Używamy `fs.promises.writeFile`

    return {
      fileName: `monthly_report_${employeeId}_${year}_${month}.csv`,
      stream,
    };
  }

  static async generatePDFReport(
    employeeId: string,
    year: number,
    month: number
  ): Promise<DownloadMonthlyReportResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`
    );
    // const startOfMonth = new Date(`${year}-${month}-01T00:00:00.000Z`);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    const currentMonth = endOfMonth.toLocaleDateString('pl-PL', {
      month: 'long',
    });
    const currentYear = endOfMonth.toLocaleDateString('default', {
      year: 'numeric',
    });
    const report = await this.generateMonthlyReport(employeeId, year, month);
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        preferredWorkingHours: {
          where: {
            startDate: { lte: endOfMonth },
            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
          },
        },
        employmentRecords: {
          where: {
            startDate: { lte: endOfMonth },
            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
          },
          include: { employmentType: true },
        },
      },
    });

    if (!employee) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found.');
    }

    const doc = new PDFDocument({
      margins: {
        top: 6,
        bottom: 0,
        left: 30,
        right: 30,
      },
    });

    const stream = new PassThrough();

    doc.pipe(stream);

    doc.registerFont(
      'OpenSans',
      path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf')
    );
    doc.font('OpenSans');

    // **Nagłówek**
    doc
      .fontSize(18)
      .text(
        `${currentMonth} ${currentYear} \n${employee.firstName} ${employee.lastName}`,
        {
          align: 'center',
        }
      );

    drawDivider(doc, 5);

    drawJustifiedRow(
      doc,
      'Czas pracy:'.padEnd(15) +
        `${String(report.totalWorkedHours).padStart(2, '0')}:${String(
          report.totalWorkedMinutes
        ).padStart(2, '0')}`,
      `Tydzień: ${String(report.overtimeWeekdaysHours).padStart(2, '0')}:${String(
        report.overtimeWeekdaysMinutes
      ).padStart(2, '0')}`,
      12
    );

    drawJustifiedRow(
      doc,
      'Norma:'.padEnd(15) +
        `${String(report.requiredMonthlyHours).padStart(2, '0')}:${String(
          report.requiredMonthlyMinutes
        ).padStart(2, '0')}`,
      `Soboty: ${String(report.overtimeSaturdaysHours).padStart(2, '0')}:${String(
        report.overtimeSaturdaysMinutes
      ).padStart(2, '0')}`,
      12
    );

    const { hours: roundedOvertimeHours, minutes: roundedOvertimeMinutes } =
      roundTime(report.finalOvertimeHours, report.finalOvertimeMinutes);

    drawJustifiedRow(
      doc,
      'Różnica:'.padEnd(15) +
        `${String(report.totalDeficitHours).padStart(2, '0')}:${String(
          report.totalDeficitMinutes
        ).padStart(2, '0')}`,
      `Łącznie: ${String(roundedOvertimeHours).padStart(2, '0')}:${String(
        roundedOvertimeMinutes
      ).padStart(2, '0')}`,
      12
    );

    doc.moveDown();

    await doc.table(
      {
        headers: [
          'Data',
          'Start',
          'Koniec',
          'Wymagane',
          'Przepracowane',
          'Przerwy (min)',
        ],
        rows: report.reportData.map((row) => [
          row.date,
          row.startTime,
          row.endTime,
          row.requiredHours !== 0
            ? String(row.requiredHours).padStart(2, '0') +
              ':' +
              String(row.requiredMinutes).padStart(2, '0')
            : row.type === 'Leave'
            ? 'UR'
            : '-',
          row.workedHours !== 0
            ? String(row.workedHours).padStart(2, '0') +
              ':' +
              String(row.workedMinutes).padStart(2, '0')
            : row.type === 'Leave'
            ? 'UR'
            : '-',
          row.shortBreakTime.toString(),
        ]),
      },
      {
        prepareHeader: () => doc.font('OpenSans').fontSize(10),
        prepareRow: () => doc.font('OpenSans').fontSize(9),
        columnsSize: [80, 80, 80, 100, 100, 100], // szerokości kolumn
        padding: [5, 5, 5, 5],
        columnSpacing: 5,
        divider: {
          header: { disabled: false, width: 1, opacity: 1 },
          horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
        },
      }
    );

    doc.end();

    return {
      fileName: `monthly_report_${employeeId}_${year}_${month}.pdf`,
      stream,
    };
  }

  static async generatePDFReportForEveryone(
    year: number,
    month: number
  ): Promise<DownloadMonthlyReportResponse> {
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    const currentMonth = endOfMonth.toLocaleDateString('pl-PL', {
      month: 'long',
    });
    const currentYear = endOfMonth.toLocaleDateString('default', {
      year: 'numeric',
    });
    const employees = await prisma.employee.findMany({
      where: {
        deletedAt: null,
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    if (!employees) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'No active employees.');
    }

    const doc = new PDFDocument({
      margins: {
        top: 6,
        bottom: 0,
        left: 30,
        right: 30,
      },
    });

    const stream = new PassThrough();

    doc.pipe(stream);

    doc.registerFont(
      'OpenSans',
      path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf')
    );
    doc.font('OpenSans');

    for (const employee of employees) {
      try {
        const report = await this.generateMonthlyReport(employee.id, year, month);
        // **Nagłówek**
        doc
          .fontSize(18)
          .text(
            `${currentMonth} ${currentYear} \n${employee.firstName} ${employee.lastName}`,
            {
              align: 'center',
            }
          );

        drawDivider(doc, 5);

        drawJustifiedRow(
          doc,
          'Czas pracy:'.padEnd(15) +
            `${String(report.totalWorkedHours).padStart(2, '0')}:${String(
              report.totalWorkedMinutes
            ).padStart(2, '0')}`,
          `Tydzień: ${String(report.overtimeWeekdaysHours).padStart(
            2,
            '0'
          )}:${String(report.overtimeWeekdaysMinutes).padStart(2, '0')}`,
          12
        );

        drawJustifiedRow(
          doc,
          'Norma:'.padEnd(15) +
            `${String(report.requiredMonthlyHours).padStart(2, '0')}:${String(
              report.requiredMonthlyMinutes
            ).padStart(2, '0')}`,
          `Soboty: ${String(report.overtimeSaturdaysHours).padStart(
            2,
            '0'
          )}:${String(report.overtimeSaturdaysMinutes).padStart(2, '0')}`,
          12
        );

        const { hours: roundedOvertimeHours, minutes: roundedOvertimeMinutes } =
          roundTime(report.finalOvertimeHours, report.finalOvertimeMinutes);

        drawJustifiedRow(
          doc,
          'Różnica:'.padEnd(15) +
            `${String(report.totalDeficitHours).padStart(2, '0')}:${String(
              report.totalDeficitMinutes
            ).padStart(2, '0')}`,
          `Łącznie: ${String(roundedOvertimeHours).padStart(2, '0')}:${String(
            roundedOvertimeMinutes
          ).padStart(2, '0')}`,
          12
        );

        doc.moveDown();

        await doc.table(
          {
            headers: [
              'Data',
              'Start',
              'Koniec',
              'Wymagane',
              'Przepracowane',
              'Przerwy (min)',
            ],
            rows: report.reportData.map((row) => [
              row.date,
              row.startTime,
              row.endTime,
              row.requiredHours !== 0
                ? String(row.requiredHours).padStart(2, '0') +
                  ':' +
                  String(row.requiredMinutes).padStart(2, '0')
                : row.type === 'Leave'
                ? 'UR'
                : '-',
              row.workedHours !== 0
                ? String(row.workedHours).padStart(2, '0') +
                  ':' +
                  String(row.workedMinutes).padStart(2, '0')
                : row.type === 'Leave'
                ? 'UR'
                : '-',
              row.shortBreakTime.toString(),
            ]),
          },
          {
            prepareHeader: () => doc.font('OpenSans').fontSize(10),
            prepareRow: () => doc.font('OpenSans').fontSize(9),
            columnsSize: [80, 80, 80, 100, 100, 100], // szerokości kolumn
            padding: [5, 5, 5, 5],
            columnSpacing: 5,
            divider: {
              header: { disabled: false, width: 1, opacity: 1 },
              horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
            },
          }
        );
      } catch (e: any) {
        doc
          .rect(
            doc.page.margins.left,
            doc.page.margins.top,
            doc.page.width - doc.page.margins.left - doc.page.margins.right,
            doc.page.height - doc.page.margins.top - doc.page.margins.bottom
          )
          .fill('#FFFFFF');
        doc.moveDown();

        doc
          .fillColor('red')
          .fontSize(14)
          .text(`Błąd generowanie raportu dla pracownika. Powód: ${e.message}`, {
            align: 'center',
          });
      } finally {
        doc.addPage();
      }
    }
    doc.end();

    return {
      fileName: `monthly_report_EVERYONE_${year}_${month}.pdf`,
      stream,
    };
  }

  static async generateMonthlyAttendanceListPDF(
    employeeId: string,
    year: number,
    month: number
  ): Promise<DownloadMonthlyAttendanceListResponse> {
    const startOfMonth = new Date(
      `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`
    );
    // const startOfMonth = new Date(`${year}-${month}-01T00:00:00.000Z`);
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    const currentMonth = endOfMonth.toLocaleDateString('pl-PL', {
      month: 'long',
    });
    const currentYear = endOfMonth.toLocaleDateString('pl-PL', {
      year: 'numeric',
    });
    const report = await this.generateMonthlyReport(employeeId, year, month);
    const employee = await prisma.employee.findUnique({
      where: { id: employeeId },
      include: {
        preferredWorkingHours: {
          where: {
            startDate: { lte: endOfMonth },
            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
          },
        },
        employmentRecords: {
          where: {
            startDate: { lte: endOfMonth },
            OR: [{ endDate: null }, { endDate: { gte: startOfMonth } }],
          },
          include: { employmentType: true },
        },
      },
    });

    if (!employee) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found.');
    }

    const doc = new PDFDocument({ margin: 30 });

    const stream = new PassThrough();

    doc.pipe(stream);

    doc.registerFont(
      'OpenSans',
      path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf')
    );
    doc.font('OpenSans');

    // **Nagłówek**
    doc.fontSize(18).text(`Lista obecności\n${currentMonth} ${currentYear}`, {
      align: 'center',
    });
    doc.moveDown();

    drawJustifiedRow(
      doc,
      `Pracownik: ${employee.firstName} ${employee.lastName}`,
      'Podpis: .......................',
      12
    );
    doc.moveDown();

    await doc.table(
      {
        headers: ['Data', 'Dzień tygodnia', 'Czy obecny?'],
        rows: report.reportData.map((row) => {
          const [day, month, year] = row.date.split('.');
          const isoDate = `${year}-${month.padStart(2, '0')}-${day.padStart(
            2,
            '0'
          )}`;
          const weekday = new Date(isoDate).toLocaleDateString('pl-PL', {
            weekday: 'long',
          });

          return [
            row.date,
            weekday,
            row.startTime !== '-'
              ? '| TAK |'
              : row.type === 'Leave'
              ? '| UR |'
              : 'NIE',
          ];
        }),
      },
      {
        prepareHeader: () => doc.font('OpenSans').fontSize(10),
        prepareRow: () => doc.font('OpenSans').fontSize(9),
        columnsSize: [180, 180, 180], // szerokości kolumn
        padding: [5, 5, 5, 5],
        columnSpacing: 5,
        divider: {
          header: { disabled: false, width: 1, opacity: 1 },
          horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
        },
      }
    );

    doc.end();

    return {
      fileName: `monthly_report_${employeeId}_${year}_${month}.pdf`,
      stream,
    };
  }

  static async generateMonthlyAttendanceListForEveryonePDF(
    year: number,
    month: number
  ): Promise<DownloadMonthlyAttendanceListResponse> {
    const endOfMonth = new Date(year, month, 0, 23, 59, 59, 999);
    const currentMonth = endOfMonth.toLocaleDateString('pl-PL', {
      month: 'long',
    });
    const currentYear = endOfMonth.toLocaleDateString('pl-PL', {
      year: 'numeric',
    });
    const employees = await prisma.employee.findMany({
      where: {
        deletedAt: null,
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
    });

    if (!employees) {
      throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'No active employees.');
    }

    const doc = new PDFDocument({ margin: 30 });

    const stream = new PassThrough();

    doc.pipe(stream);

    doc.registerFont(
      'OpenSans',
      path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf')
    );
    doc.font('OpenSans');

    for (const employee of employees) {
      try {
        const report = await this.generateMonthlyReport(employee.id, year, month);

        // **Nagłówek**
        doc.fontSize(18).text(`Lista obecności\n${currentMonth} ${currentYear}`, {
          align: 'center',
        });
        doc.moveDown();

        drawJustifiedRow(
          doc,
          `Pracownik: ${employee.firstName} ${employee.lastName}`,
          'Podpis: .......................',
          12
        );
        doc.moveDown();

        await doc.table(
          {
            headers: ['Data', 'Dzień tygodnia', 'Czy obecny?'],
            rows: report.reportData.map((row) => {
              const [day, month, year] = row.date.split('.');
              const isoDate = `${year}-${month.padStart(2, '0')}-${day.padStart(
                2,
                '0'
              )}`;
              const weekday = new Date(isoDate).toLocaleDateString('pl-PL', {
                weekday: 'long',
              });

              return [
                row.date,
                weekday,
                row.startTime !== '-'
                  ? '| TAK |'
                  : row.type === 'Leave'
                  ? '| UR |'
                  : 'NIE',
              ];
            }),
          },
          {
            prepareHeader: () => doc.font('OpenSans').fontSize(10),
            prepareRow: () => doc.font('OpenSans').fontSize(9),
            columnsSize: [180, 180, 180],
            padding: [5, 5, 5, 5],
            columnSpacing: 5,
            divider: {
              header: { disabled: false, width: 1, opacity: 1 },
              horizontal: { disabled: false, width: 0.5, opacity: 0.5 },
            },
          }
        );
      } catch (e: any) {
        doc
          .rect(
            doc.page.margins.left,
            doc.page.margins.top,
            doc.page.width - doc.page.margins.left - doc.page.margins.right,
            doc.page.height - doc.page.margins.top - doc.page.margins.bottom
          )
          .fill('#FFFFFF');
        doc.moveDown();

        doc
          .fillColor('red')
          .fontSize(14)
          .text(`Błąd generowanie listy dla pracownika. Powód: ${e.message}`, {
            align: 'center',
          });
      } finally {
        doc.addPage();
      }
    }

    doc.end();

    return {
      fileName: `attendance_list_EVERYONE_${year}_${month}.pdf`,
      stream,
    };
  }

  static async getUnregisteredCardReads(): Promise<
    GetUnregisteredCardReadsResponse[]
  > {
    const keys = await redisClient.keys('unregistered_card:*');
    console.log('keys:', keys);

    if (!keys.length) return [];

    const values = await redisClient.mget(keys);
    const parsed = values
      .map((val) => {
        try {
          return val ? JSON.parse(val) : null;
        } catch {
          return null;
        }
      })
      .filter(Boolean);

    parsed.sort((a, b) => b.timestamp - a.timestamp);

    return parsed;
  }

  static async getAttendanceForDate(
    date: string
  ): Promise<GetAttendanceForDateResponse> {
    const utcStart = new Date(date + 'T00:00:00.000Z');
    const StartDate = new Date(utcStart.getTime() - 12 * 60 * 60 * 1000);
    const EndDate = new Date(utcStart.getTime() + 38 * 60 * 60 * 1000 - 1);

    const result = await Promise.allSettled([
      prisma.attendance.findMany({
        where: {
          timestamp: {
            gte: StartDate,
            lte: EndDate,
          },
        },
        orderBy: [
          {
            timestamp: 'asc',
          },
        ],
        select: {
          id: true,
          timestamp: true,
          card: {
            select: {
              id: true,
              key: true,
              metadata: true,
            },
          },
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          reader: {
            select: {
              id: true,
              name: true,
              type: true,
              metadata: true,
            },
          },
          metadata: true,
        },
      }),
    ]);

    if (result[0].status === 'rejected') {
      throw new AppError(
        ErrorNames.DATABASE_ERROR,
        400,
        `Error fetching attendances, promise rejected: ${result[0].reason}`
      );
    }

    const attendances = result[0].value;

    return {
      attendances,
    };
  }
}
