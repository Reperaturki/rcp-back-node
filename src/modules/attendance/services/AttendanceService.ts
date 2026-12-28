import { AppError, ErrorNames } from '../../../errors/errorHandler';
import { attendanceRange, attendanceZone, calculateMinutes } from '../../../utils/attendanceTime';
import { today } from '@internationalized/date';
import { prisma } from '../../../config/database';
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
    GetMonthlyReportResponse,
    GetMonthlyAttendanceForEmployeeResponse,
    DownloadMonthlyReportResponse,
    GetUnregisteredCardReadsResponse,
    GetAttendanceForDateResponse,
    DownloadMonthlyAttendanceListResponse,
} from '../../../types/models/attendance';
import { createObjectCsvStringifier } from 'csv-writer';
import path from 'path';
import { PassThrough } from 'stream';
import { redisClient } from '../../../config/redis';
import { PDFSectionBuilder } from '../../../utils/pdfUtils';

async function employmentPeriods(employeeId: string, from: Date, to: Date) {
    const records = await prisma.employmentRecord.findMany({
        where: {
            employeeId,
            startDate: { lte: to },
            OR: [{ endDate: { gte: from } }, { endDate: null, deletedAt: null }],
        },
        orderBy: { startDate: 'asc' },
        include: { employmentType: true },
    });

    return records.filter(({ startDate, endDate, deletedAt }) => {
        if (endDate && endDate < startDate) return false;
        if (!deletedAt) return true;
        // Koniec etatu jest dniem włącznie, a deletedAt chwilą usunięcia.
        return endDate && deletedAt >= attendanceRange(endDate.toISOString().slice(0, 10)).lt;
    });
}

function employmentForDay(
    records: Awaited<ReturnType<typeof employmentPeriods>>,
    day: Date,
) {
    const matching = records.filter((r) => r.startDate <= day && (!r.endDate || r.endDate >= day));
    const active = matching.filter((r) => !r.deletedAt);
    const candidates = active.length ? active : matching;
    if (candidates.length > 1) {
        throw new AppError(ErrorNames.CONFLICT, 409, 'Overlapping employment records');
    }
    return candidates[0];
}

export class AttendanceService {
    private static leaveDaysForMonth(
        leaves: { startDate: Date; endDate: Date }[],
        year: number,
        month: number,
    ) {
        const dates = new Set<string>();
        const from = Date.UTC(year, month - 1, 1);
        const until = Date.UTC(year, month, 1);
        for (const leave of leaves) {
            const day = new Date(Math.max(from, leave.startDate.getTime()));
            day.setUTCHours(0, 0, 0, 0);
            while (day.getTime() < until && day <= leave.endDate) {
                dates.add(day.toLocaleDateString('pl-PL', { timeZone: 'UTC' }));
                day.setUTCDate(day.getUTCDate() + 1);
            }
        }
        return dates;
    }

    static async registerAttendance(
        cardKey: string,
        readerId: string,
        dateTimeRead: number,
    ): Promise<RegisterAttendanceResponse> {
        const result = await Promise.allSettled([
            prisma.card.findFirst({
                where: { key: cardKey, deletedAt: null },
                select: { id: true, employee: { select: { id: true, deletedAt: true } } },
            }),
            prisma.cardReader.findUnique({
                where: { id: readerId, deletedAt: null },
            }),
        ]);

        const cardResult = result[0];
        const readerResult = result[1];

        if (cardResult.status === 'fulfilled') {
            if (!cardResult.value || !cardResult.value.employee || cardResult.value.employee.deletedAt) {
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
                    }),
                    { expiration: { type: 'EX', value: 86400 } },
                );

                throw new AppError(
                    ErrorNames.RESOURCE_NOT_FOUND,
                    404,
                    !cardResult.value ? 'Card not found' : 'Card is not assigned to an employee',
                );
            }
        } else {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                500,
                `Error getting card, promise rejected: ${cardResult.reason}`,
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
                `Error getting reader, promise rejected: ${readerResult.reason}`,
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

    static async deleteAttendance(attendanceId: string): Promise<DeleteAttendanceResponse> {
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
        sort: string = 'desc',
    ): Promise<GetAttendanceForEmployeeResponse> {
        const result = await Promise.allSettled([
            prisma.attendance.findMany({
                where: { employeeId, deletedAt: null },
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
                where: { employeeId, deletedAt: null },
            }),
        ]);

        if (result[0].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching attendances, promise rejected: ${result[0].reason}`,
            );
        }

        const attendances = result[0].value;

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error counting attendances, promise rejected: ${result[1].reason}`,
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
        sort: string = 'desc',
    ): Promise<GetMonthlyAttendanceForEmployeeResponse> {
        const timestamp = attendanceRange(`${year}-${String(month).padStart(2, '0')}-01`, 1);

        const result = await Promise.allSettled([
            prisma.attendance.findMany({
                where: {
                    employeeId,
                    deletedAt: null,
                    timestamp,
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
                    deletedAt: null,
                    timestamp,
                },
            }),
        ]);

        if (result[0].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching attendances, promise rejected: ${result[0].reason}`,
            );
        }

        const attendances = result[0].value;

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error counting attendances, promise rejected: ${result[1].reason}`,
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
        date: Date,
    ): Promise<CalculateDailyNormResponse> {
        const dateString = date.toISOString().split('T')[0];

        const result = await Promise.allSettled([
            employmentPeriods(employeeId, date, date),
            prisma.preferredWorkingHours.findFirst({
                where: {
                    employeeId,
                    deletedAt: null,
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
                `Error fetching employment records, promise rejected: ${result[0].reason}`,
            );
        }

        const employment = employmentForDay(result[0].value, date);

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching preferred working hours, promise rejected: ${result[1].reason}`,
            );
        }

        const preferredHours = result[1].value;

        if (result[2].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching special day adjustments, promise rejected: ${result[2].reason}`,
            );
        }

        const adjustment = result[2].value;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching holidays, promise rejected: ${result[3].reason}`,
            );
        }

        const isHoliday = result[3].value;

        if (result[4].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leaves, promise rejected: ${result[4].reason}`,
            );
        }

        const leave = result[4].value;

        if (!employment) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                'No active employment record found.',
            );
        }

        const dayOfWeek = date.getUTCDay();
        const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
        let requiredMinutes = isHoliday || isWeekend ? 0 : employment.employmentType.workingHours * 60;
        const start = preferredHours?.startTime || '08:00';
        const adjustedStartTime = adjustment?.type === 'LATE_START' ? adjustment.time : start;
        const [hour, minute] = start.split(':').map(Number);
        const adjustedEndTime = new Date(date);
        adjustedEndTime.setUTCHours(hour, minute + requiredMinutes, 0, 0);
        if (adjustment?.type === 'EARLY_END') {
            const [h, m] = adjustment.time.split(':').map(Number);
            adjustedEndTime.setUTCHours(h, m, 0, 0);
        }
        if (isHoliday || isWeekend) adjustedEndTime.setUTCHours(0, 0, 0, 0);

        const totalLeaveMinutes = leave ? requiredMinutes : 0;
        requiredMinutes -= totalLeaveMinutes;

        if (requiredMinutes < 0) requiredMinutes = 0;

        return {
            requiredMinutes: requiredMinutes % 60,
            requiredHours: Math.floor(requiredMinutes / 60),
            adjustedStartTime,
            adjustedEndTime: adjustedEndTime.toLocaleTimeString('pl-PL', { timeZone: 'UTC' }),
            isHoliday,
            isWeekend,
            totalLeaveMinutes,
        };
    }

    static async calculateWorkHours(
        employeeId: string,
        date: string,
    ): Promise<CalculateWorkHoursResponse> {
        const startOfDay = new Date(date + 'T00:00:00.000Z');
        const endOfDay = new Date(date + 'T23:59:59.999Z');

        const result = await Promise.allSettled([
            prisma.attendance.findMany({
                where: {
                    employeeId,
                    deletedAt: null,
                    timestamp: attendanceRange(date),
                },
                orderBy: { timestamp: 'asc' },
            }),
            employmentPeriods(employeeId, startOfDay, endOfDay),
            HolidayService.isHoliday(startOfDay),
            SpecialWorkdayAdjustmentService.getAdjustmentForDate(startOfDay),
            LeaveService.getLeaveForDate(employeeId, date),
        ] as const);

        if (result[0].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching attendance records: ${result[0].reason}`,
            );
        }
        const attendanceRecords = result[0].value;

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching employment record: ${result[1].reason}`,
            );
        }
        const employment = employmentForDay(result[1].value, startOfDay);

        if (result[2].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching holiday status: ${result[2].reason}`,
            );
        }
        const isHoliday = result[2].value as boolean;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching workday adjustments: ${result[3].reason}`,
            );
        }
        const adjustment = result[3].value;

        if (result[4].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leave records: ${result[4].reason}`,
            );
        }
        const leaves = result[4].value;

        if (!Array.isArray(attendanceRecords) || attendanceRecords.length < 2) {
            throw new AppError(
                ErrorNames.FORBIDDEN,
                403,
                'Not enough records to calculate work hours.',
            );
        }

        if (!employment) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                'No active employment record found.',
            );
        }

        let requiredMinutes = employment.employmentType.workingHours * 60;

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
        if (adjustment && requiredMinutes > 0) {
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
        const exit = new Date(attendanceRecords[attendanceRecords.length - 1].timestamp);

        const { worked: totalMinutes, overBreak: overBreakTime } = calculateMinutes(
            attendanceRecords, employment.employmentType.breakTimeMinutes,
        );

        // Obliczenie ile brakuje do spełnienia normy
        const missingMinutes = Math.round(requiredMinutes - totalMinutes);

        let normStatus = 'Norma spełniona'; // Domyślnie
        let adjustedEndTimeMessage = '';

        if (missingMinutes > 0 && dayOfWeek !== 6 && dayOfWeek !== 0) {
            normStatus = 'Brakuje do normy';
            adjustedEndTimeMessage = `Brakuje ${Math.floor(missingMinutes / 60)}h ${
                missingMinutes % 60
            }m`;
        } else if (missingMinutes < 0 || dayOfWeek === 6 || dayOfWeek === 0) {
            normStatus = 'Ponad normę';
            adjustedEndTimeMessage = `Ponad normę: ${Math.floor(
                Math.abs(missingMinutes) / 60,
            )}h ${Math.round(Math.abs(missingMinutes) % 60)}m`;
        } else {
            adjustedEndTimeMessage = 'Norma spełniona co do joty';
        }

        // Obliczenie przewidywanej godziny wyjścia
        const projectedExitTime = new Date(exit.getTime() + Math.max(0, missingMinutes) * 60000);
        const projectedExitTimeString = new Intl.DateTimeFormat('pl-PL', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Europe/Warsaw',
        }).format(projectedExitTime);

        return {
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
                dayOfWeek < 6 && dayOfWeek > 0
                    ? `Etat: ${employment.employmentType.workingHours}h`
                    : 'Brak normy do spełnienia',
            adjustedEndTime: adjustedEndTimeMessage,
        };
    }

    static async calculateMonthlyNorm(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<CalculateMonthlyNormResponse> {
        const startOfMonth = new Date(
            `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`,
        );
        const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

        const result = await Promise.allSettled([
            HolidayService.getHolidaysForMonth(year, month),
            SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
            LeaveService.getEmployeeLeavesForMonth(employeeId, year, month),
            employmentPeriods(employeeId, startOfMonth, endOfMonth),
        ]);

        if (result[0].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching holidays, promise rejected: ${result[0].reason}`,
            );
        }

        const holidays = result[0].value;

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching workday adjustments, promise rejected: ${result[1].reason}`,
            );
        }

        const adjustments = result[1].value;

        if (result[2].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leaves, promise rejected: ${result[2].reason}`,
            );
        }

        const leaves = result[2].value;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching employment records, promise rejected: ${result[3].reason}`,
            );
        }

        const employment = result[3].value;

        if (!employment.length) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                'No active employment record found.',
            );
        }

        let totalRequiredMinutes = 0;

        const leaveDays = this.leaveDaysForMonth(leaves, year, month);

        const adjustmentMap = new Map<string, { type: string; time: string }>();
        adjustments.forEach((adjustment: { date: Date | string; type: string; time: string }) => {
            const dateKey =
                typeof adjustment.date === 'string'
                    ? adjustment.date
                    : adjustment.date.toLocaleDateString('pl-PL', { timeZone: 'UTC' });
            adjustmentMap.set(dateKey, {
                type: adjustment.type,
                time: adjustment.time,
            });
        });

        const dayDetails: Record<string, any> = {};

        // Iterujemy po dniach miesiąca, biorąc pod uwagę wszystkie wyjątki
        for (let day = 1; day <= endOfMonth.getUTCDate(); day++) {
            const currentDate = new Date(Date.UTC(year, month - 1, day));
            const dateKey = currentDate.toLocaleDateString('pl-PL', { timeZone: 'UTC' });
            const dayOfWeek = currentDate.getUTCDay(); // 0 = Niedziela, 6 = Sobota

            const job = employmentForDay(employment, currentDate);
            let dailyRequiredMinutes = (job?.employmentType.workingHours ?? 0) * 60;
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
            const leaveMinutes = leaveDays.has(dateKey) ? dailyRequiredMinutes : 0;
            if (leaveMinutes > 0) {
                dayType = 'Leave';
            }
            dailyRequiredMinutes -= leaveMinutes;

            // 🔹 Sprawdzamy czy są **firmowe zmiany godzin pracy**.
            const adjustment = adjustmentMap.get(dateKey);
            let adjustmentInfo: { type: string; time: string } | null = null;
            if (adjustment && dailyRequiredMinutes > 0) {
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

    static async getMonthlyReport(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<GetMonthlyReportResponse> {
        const startOfMonth = new Date(
            `${year}-${month < 10 ? '0' + month : month}-01T00:00:00.000Z`,
        );
        const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

        const now = today(attendanceZone);
        const isCurrentMonth = now.month === month && now.year === year;

        const result = await Promise.allSettled([
            HolidayService.getHolidaysForMonth(year, month),
            LeaveService.getEmployeeLeavesForMonth(employeeId, year, month),
            employmentPeriods(employeeId, startOfMonth, endOfMonth),
            SpecialWorkdayAdjustmentService.getAdjustmentsForMonth(year, month),
            prisma.attendance.findMany({
                where: {
                    employeeId,
                    deletedAt: null,
                    timestamp: attendanceRange(startOfMonth.toISOString().slice(0, 10), 1),
                },
                orderBy: { timestamp: 'asc' },
            }),
        ]);

        if (result[0].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching holidays, promise rejected: ${result[0].reason}`,
            );
        }

        const holidays = result[0].value;

        if (result[1].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leaves, promise rejected: ${result[1].reason}`,
            );
        }

        const leaves = result[1].value;

        if (result[2].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching employment records, promise rejected: ${result[2].reason}`,
            );
        }

        const employment = result[2].value;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching adjustments, promise rejected: ${result[3].reason}`,
            );
        }

        const adjustments = result[3].value;

        if (result[4].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching attendances, promise rejected: ${result[4].reason}`,
            );
        }

        const workRecords = result[4].value;

        if (employment.length < 1) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                `No active employment record found for employee with ID: ${employeeId}`,
            );
        }

        let reportData: any[] = [];
        let totalWorkedMinutes = 0;
        let totalRequiredMinutes = 0;
        let totalLeaveMinutes = 0;
        let overtimeWeekdays = 0;
        let overtimeSaturdays = 0;

        const leaveDays = this.leaveDaysForMonth(leaves, year, month);

        const adjustmentMap = new Map<string, { type: string; time: string }>();
        adjustments.forEach((adjustment: { date: Date; type: string; time: string }) => {
            const dateKey = adjustment.date.toLocaleDateString('pl-PL', { timeZone: 'UTC' });
            adjustmentMap.set(dateKey, {
                type: adjustment.type,
                time: adjustment.time,
            });
        });

        const workMap = new Map<string, any[]>();
        workRecords.forEach((record: { timestamp: Date }) => {
            const dateKey = record.timestamp.toLocaleDateString('pl-PL', { timeZone: attendanceZone });
            if (!workMap.has(dateKey)) workMap.set(dateKey, []);
            workMap.get(dateKey)?.push(record);
        });

        const firstDay = Math.max(startOfMonth.getTime(), employment[0].startDate.getTime());
        const lastDay = isCurrentMonth ? Date.UTC(year, month - 1, now.day, 23, 59, 59, 999) : endOfMonth.getTime();
        for (let d = new Date(firstDay); d.getTime() <= lastDay; d.setUTCDate(d.getUTCDate() + 1)) {
            const dateKey = d.toLocaleDateString('pl-PL', { timeZone: 'UTC' });
            const dayOfWeek = d.getUTCDay();
            const currentEmployment = employmentForDay(employment, d);
            const workingHours = currentEmployment?.employmentType.workingHours ?? 0;
            let requiredMinutes = workingHours * 60;
            const allowedBreakTime = currentEmployment?.employmentType.breakTimeMinutes ?? 0;
            let dayType = 'Workday';
            let shortBreakMinutes = 0;
            const attendanceRecords = workMap.get(dateKey) || [];
            const adjustedEndTime: Date | number =
                attendanceRecords.length >= 2
                    ? attendanceRecords[attendanceRecords.length - 1].timestamp
                    : 0;
            let leaveMinutes = leaveDays.has(dateKey) ? requiredMinutes : 0;
            const holiday = holidays.find((h) => h.date === dateKey);

            if (holiday || dayOfWeek === 0 || dayOfWeek === 6) {
                dayType = holiday ? holiday.name : dayOfWeek === 0 ? 'Sunday' : 'Saturday';
                leaveMinutes = 0;
                requiredMinutes = 0;
            } else {
                if (leaveMinutes > 0) dayType = 'Leave';
                requiredMinutes -= leaveMinutes;
            }

            // 🎯 Uwzględniamy firmowe dostosowania godzin pracy
            const adjustment = adjustmentMap.get(dateKey);
            if (adjustment && requiredMinutes > 0) {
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
                const minutes = calculateMinutes(attendanceRecords, allowedBreakTime);
                shortBreakMinutes = minutes.breaks;
                workedMinutes = minutes.worked;
            }

            // Cut more than 4 hours overtime on weekdays - made for request in order to avoid unpleasant situations
            // like worker doing e.g. 8 hours overtime each day and not showing up whole last week of the month
            if (isCurrentMonth && dayOfWeek !== 6 && dayType !== 'Leave') {
                const overtime = workedMinutes - requiredMinutes;
                if (overtime > 240 && workingHours > 0) {
                    workedMinutes = requiredMinutes + 240;
                }
            }

            totalWorkedMinutes += Math.min(workedMinutes, requiredMinutes);
            let dailyDifference = workedMinutes - requiredMinutes;

            if (dailyDifference >= 0) {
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

        if (totalWorkedMinutes < totalRequiredMinutes) {
            const maxWeekdayOvertimeToUse = Math.min(
                overtimeWeekdays,
                totalRequiredMinutes - totalWorkedMinutes,
            );
            totalWorkedMinutes += maxWeekdayOvertimeToUse;
            overtimeWeekdays -= maxWeekdayOvertimeToUse;

            const maxSaturdayOvertimeToUse = Math.min(
                overtimeSaturdays,
                totalRequiredMinutes - totalWorkedMinutes,
            );
            totalWorkedMinutes += maxSaturdayOvertimeToUse;
            overtimeSaturdays -= maxSaturdayOvertimeToUse;
        }

        const totalOvertimeMinutes = overtimeWeekdays + overtimeSaturdays;

        const missingNorm = Math.max(totalRequiredMinutes - totalWorkedMinutes, 0);

        return {
            reportData,
            totalWorkedHours: Math.floor(totalWorkedMinutes / 60),
            totalWorkedMinutes: Math.round(totalWorkedMinutes % 60),
            requiredMonthlyHours: Math.floor(totalRequiredMinutes / 60),
            requiredMonthlyMinutes: Math.round(totalRequiredMinutes % 60),
            totalDeficitHours: -Math.trunc((totalRequiredMinutes - totalWorkedMinutes) / 60),
            totalDeficitMinutes: Math.trunc((totalRequiredMinutes - totalWorkedMinutes) % 60),
            overtimeWeekdaysHours: Math.floor(overtimeWeekdays / 60),
            overtimeWeekdaysMinutes: Math.round(overtimeWeekdays % 60),
            overtimeSaturdaysHours: Math.floor(overtimeSaturdays / 60),
            overtimeSaturdaysMinutes: Math.round(overtimeSaturdays % 60),
            finalOvertimeHours: Math.floor(totalOvertimeMinutes / 60),
            finalOvertimeMinutes: Math.round(totalOvertimeMinutes % 60),
            missingNormHours: Math.floor(missingNorm / 60),
            missingNormMinutes: Math.round(missingNorm % 60),
            totalLeaveHours: Math.floor(totalLeaveMinutes / 60),
            totalLeaveMinutes: Math.round(totalLeaveMinutes % 60),
        };
    }

    static async createMonthlyReportCsv(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<DownloadMonthlyReportResponse> {
        const report = await this.getMonthlyReport(employeeId, year, month);

        const csvWriter = createObjectCsvStringifier({
            header: [
                { id: 'date', title: 'Data' },
                { id: 'startTime', title: 'Rozpoczęcie pracy' },
                { id: 'endTime', title: 'Zakończenie pracy' },
                { id: 'requiredHours', title: 'Wymagana liczba godzin' },
                { id: 'workedHours', title: 'Przepracowane godziny' },
                { id: 'shortBreakTime', title: 'Przerwy (minuty)' },
                { id: 'shouldStart', title: 'Preferowana godzina rozpoczęcia pracy' },
            ],
        });

        const csvContent =
            csvWriter.getHeaderString() + csvWriter.stringifyRecords(report.reportData);

        const stream = new PassThrough();
        stream.end(csvContent);

        return {
            fileName: `monthly_report_${employeeId}_${year}_${month}.csv`,
            stream,
        };
    }

    static async createMonthlyReportPdf(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<DownloadMonthlyReportResponse> {
        const formattedDate = new Date(year, month, 0, 23, 59, 59, 999);

        const report = await this.getMonthlyReport(employeeId, year, month);
        const employee = await prisma.employee.findUnique({
            where: { id: employeeId },
        });
        if (!employee) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found.');
        }

        const builder = new PDFSectionBuilder(formattedDate);
        builder.setFont(
            'OpenSans',
            path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf'),
        );

        await builder.addMonthlyReport(
            `${employee.firstName} ${employee.lastName}`,
            report,
            report.reportData,
        );

        const stream = new PassThrough();
        builder.doc.pipe(stream);
        builder.doc.end();

        return {
            fileName: `monthly_report_${employeeId}_${year}_${month}.pdf`,
            stream,
        };
    }

    static async createMonthlyReportPdfForEveryone(
        year: number,
        month: number,
    ): Promise<DownloadMonthlyReportResponse> {
        const formattedDate = new Date(year, month, 0, 23, 59, 59, 999);
        const employees = await prisma.employee.findMany({
            where: {
                deletedAt: null,
            },
            orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        });

        if (!employees) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'No active employees.');
        }

        const builder = new PDFSectionBuilder(formattedDate);
        builder.setFont(
            'OpenSans',
            path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf'),
        );

        for (const employee of employees) {
            try {
                const report = await this.getMonthlyReport(employee.id, year, month);

                await builder.addMonthlyReport(
                    `${employee.firstName} ${employee.lastName}`,
                    report,
                    report.reportData,
                );
            } catch (e: any) {
                builder.addErrorPage(
                    `Błąd generowanie raportu dla pracownika. Powód: ${e.message}`,
                );
            } finally {
                builder.doc.addPage();
            }
        }

        const stream = new PassThrough();
        builder.doc.pipe(stream);
        builder.doc.end();

        return {
            fileName: `monthly_report_EVERYONE_${year}_${month}.pdf`,
            stream,
        };
    }

    static async createMonthlyAttendanceListPdf(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<DownloadMonthlyAttendanceListResponse> {
        const formattedDate = new Date(year, month, 0, 23, 59, 59, 999);

        const report = await this.getMonthlyReport(employeeId, year, month);
        const employee = await prisma.employee.findUnique({
            where: { id: employeeId },
        });

        if (!employee) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found.');
        }

        const builder = new PDFSectionBuilder(formattedDate);
        builder.setFont(
            'OpenSans',
            path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf'),
        );

        await builder.addAttendanceList(`${employee.firstName} ${employee.lastName}`, report.reportData);

        const stream = new PassThrough();
        builder.doc.pipe(stream);
        builder.doc.end();

        return {
            fileName: `monthly_report_${employeeId}_${year}_${month}.pdf`,
            stream,
        };
    }

    static async createMonthlyAttendanceListPdfForEveryone(
        year: number,
        month: number,
    ): Promise<DownloadMonthlyAttendanceListResponse> {
        const formattedDate = new Date(year, month, 0, 23, 59, 59, 999);

        const employees = await prisma.employee.findMany({
            where: {
                deletedAt: null,
            },
            orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        });

        if (!employees) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'No active employees.');
        }

        const builder = new PDFSectionBuilder(formattedDate);
        builder.setFont(
            'OpenSans',
            path.join(__dirname, '../../../assets/fonts/Roboto-Regular.ttf'),
        );

        for (const employee of employees) {
            try {
                const report = await this.getMonthlyReport(employee.id, year, month);

                await builder.addAttendanceList(
                    `${employee.firstName} ${employee.lastName}`,
                    report.reportData,
                );
            } catch (e: any) {
                builder.addErrorPage(`Błąd generowanie listy dla pracownika. Powód: ${e.message}`);
            } finally {
                builder.doc.addPage();
            }
        }

        const stream = new PassThrough();
        builder.doc.pipe(stream);
        builder.doc.end();

        return {
            fileName: `attendance_list_EVERYONE_${year}_${month}.pdf`,
            stream,
        };
    }

    static async getUnregisteredCardReads(): Promise<GetUnregisteredCardReadsResponse[]> {
        const keys = new Set<string>();
        let cursor = '0';
        do {
            const { cursor: next, keys: batch } = await redisClient.scan(cursor, {
                MATCH: 'unregistered_card:*', COUNT: 200,
            });
            batch.forEach((key) => keys.add(key));
            cursor = next;
        } while (cursor !== '0');

        const values: (string | null)[] = [];
        const list = [...keys];
        for (let i = 0; i < list.length; i += 200) {
            values.push(...await redisClient.mGet(list.slice(i, i + 200)));
        }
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

    static async getAttendanceForDate(date: string): Promise<GetAttendanceForDateResponse> {
        const result = await Promise.allSettled([
            prisma.attendance.findMany({
                where: {
                    deletedAt: null,
                    timestamp: attendanceRange(date),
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
                `Error fetching attendances, promise rejected: ${result[0].reason}`,
            );
        }

        const attendances = result[0].value;

        return {
            attendances,
        };
    }

    static async createMonthlySummaryJson(
        employeeId: string,
        year: number,
        month: number,
    ): Promise<{ fileName: string; stream: PassThrough }> {
        const report = await this.getMonthlyReport(employeeId, year, month);

        const employee = await prisma.employee.findUnique({
            where: { id: employeeId },
        });

        if (!employee) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Employee not found.');
        }

        const jsonData = {
            uuid: employeeId,
            firstName: employee.firstName,
            lastName: employee.lastName,

            workedHours: report.totalWorkedHours,
            workedMinutes: report.totalWorkedMinutes,

            overtimeWeekdaysHours: report.overtimeWeekdaysHours,
            overtimeWeekdaysMinutes: report.overtimeWeekdaysMinutes,

            overtimeSaturdaysHours: report.overtimeSaturdaysHours,
            overtimeSaturdaysMinutes: report.overtimeSaturdaysMinutes,

            leaveHours: report.totalLeaveHours,
            leaveMinutes: report.totalLeaveMinutes,
        };

        const stream = new PassThrough();
        stream.end(JSON.stringify(jsonData, null, 2));

        return {
            fileName: `Podsumowanie_Miesieczne_${employee.firstName}_${employee.lastName}_${year}_${month}.json`,
            stream,
        };
    }

    static async createMonthlySummaryJsonForEveryone(
        year: number,
        month: number,
    ): Promise<{ fileName: string; stream: PassThrough }> {
        const employees = await prisma.employee.findMany({
            where: {
                deletedAt: null,
            },
            orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
        });

        if (!employees || employees.length === 0) {
            throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'No active employees.');
        }

        const results: any[] = [];

        for (const employee of employees) {
            try {
                const report = await this.getMonthlyReport(employee.id, year, month);

                results.push({
                    uuid: employee.id,
                    firstName: employee.firstName,
                    lastName: employee.lastName,

                    workedHours: report.totalWorkedHours,
                    workedMinutes: report.totalWorkedMinutes,

                    overtimeWeekdaysHours: report.overtimeWeekdaysHours,
                    overtimeWeekdaysMinutes: report.overtimeWeekdaysMinutes,

                    overtimeSaturdaysHours: report.overtimeSaturdaysHours,
                    overtimeSaturdaysMinutes: report.overtimeSaturdaysMinutes,

                    leaveHours: report.totalLeaveHours,
                    leaveMinutes: report.totalLeaveMinutes,
                });
            } catch (e: any) {
                results.push({
                    uuid: employee.id,
                    firstName: employee.firstName,
                    lastName: employee.lastName,
                    error: e.message,
                });
            }
        }

        const stream = new PassThrough();
        stream.end(JSON.stringify(results, null, 2));

        return {
            fileName: `Podsumowanie_Miesieczne_EVERYONE_${year}_${month}.json`,
            stream,
        };
    }
}
