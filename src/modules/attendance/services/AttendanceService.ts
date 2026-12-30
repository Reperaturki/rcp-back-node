import { AppError, ErrorNames } from '../../../errors/errorHandler';
import {
    adjustedTimestamp, attendanceRange, attendanceZone, calculateMinutes, withAdjustedTimestamp,
} from '../../../utils/attendanceTime';
import { departmentPair } from '../../department/services/DepartmentService';
import { today } from '@internationalized/date';
import { prisma } from '../../../config/database';
import { HolidayService } from '../../holiday/services/HolidayService';
import { LeaveService } from '../../leave/services/LeaveService';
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

const registeredAttendanceSelect = {
    id: true,
    timestamp: true,
    outsideDepartment: true,
    travelMinutes: true,
    card: { select: { id: true, metadata: true, key: true, deletedAt: true } },
    reader: { select: { id: true, type: true, metadata: true, name: true } },
    employee: { select: { id: true, firstName: true, lastName: true, metadata: true } },
    metadata: true,
} as const;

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

function dailyNorm(dayOfWeek: number, workingHours: number, isHoliday: boolean, onLeave: boolean) {
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const scheduledMinutes = isWeekend || isHoliday ? 0 : Math.max(0, workingHours * 60);
    const leaveMinutes = onLeave ? scheduledMinutes : 0;
    return { isWeekend, scheduledMinutes, leaveMinutes, requiredMinutes: scheduledMinutes - leaveMinutes };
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
        source: 'reader' | 'manual' = 'reader',
    ): Promise<RegisterAttendanceResponse> {
        const timestamp = new Date(dateTimeRead);
        const result = await prisma.$transaction(async (tx) => {
            const assignments = await tx.card.findMany({
                where: source === 'manual' ? { key: cardKey, deletedAt: null } : { key: cardKey },
                select: { id: true, employeeId: true, createdAt: true, deletedAt: true },
            });
            // Zachowaj możliwość uzupełnienia historii przy jedynym aktywnym przypisaniu.
            // Dla ponownie wydanego UID rozstrzyga wyłącznie przedział [createdAt, deletedAt).
            const candidates = assignments.length === 1 && !assignments[0].deletedAt
                ? assignments
                : assignments.filter(({ createdAt, deletedAt }) =>
                    createdAt <= timestamp && (!deletedAt || timestamp < deletedAt));
            if (!candidates.length && !assignments.some(item => !item.deletedAt)) return 'CARD_NOT_FOUND';
            if (candidates.length !== 1) {
                throw new AppError(ErrorNames.VALIDATION_ERROR, 422, 'Unresolved card assignment at read time');
            }
            const [card] = candidates;

            // Blokada chroni przed podwójnym zapisem przy równoczesnej retransmisji odczytu.
            const employeeId = card.employeeId;
            const [employee] = await tx.$queryRaw<{ departmentId: string | null }[]>`
                SELECT "departmentId" FROM "Employee"
                WHERE id = ${employeeId} AND "deletedAt" IS NULL FOR UPDATE
            `;
            if (!employee) return 'CARD_NOT_ASSIGNED_TO_EMPLOYEE';

            const reader = await tx.cardReader.findUnique({
                where: { id: readerId, deletedAt: null },
                select: {
                    type: true,
                    departmentId: true,
                },
            });
            if (!reader) {
                throw new AppError(ErrorNames.RESOURCE_NOT_FOUND, 404, 'Reader not found');
            }

            const reading = { employeeId, cardId: card.id, readerId, timestamp };
            // Ponowna wysyłka tego samego odczytu po utracie odpowiedzi API.
            const existing = source === 'reader' ? await tx.attendance.findFirst({
                where: { ...reading, deletedAt: null },
                select: registeredAttendanceSelect,
            }) : null;

            if (existing) return existing;

            const pair = source === 'reader' && employee.departmentId && reader.departmentId &&
                employee.departmentId !== reader.departmentId
                ? departmentPair(employee.departmentId, reader.departmentId)
                : null;
            const route = pair ? await tx.departmentTravelTime.findUnique({
                where: {
                    departmentAId_departmentBId: pair,
                    departmentA: { deletedAt: null },
                    departmentB: { deletedAt: null },
                },
                select: { minutes: true },
            }) : null;

            return tx.attendance.create({
                data: {
                    ...reading,
                    outsideDepartment: pair !== null,
                    travelMinutes: route?.minutes ?? null,
                    metadata: { action: reader.type === 'EXIT' ? 'EXIT' : 'ENTRY' },
                },
                select: registeredAttendanceSelect,
            });
        }, { isolationLevel: 'ReadCommitted' });

        if (typeof result !== 'string') return withAdjustedTimestamp(result);

        await redisClient.set(
            `unregistered_card:${cardKey}:${Date.now()}`,
            JSON.stringify({ cardKey, readerId, timestamp: dateTimeRead, reason: result }),
            { expiration: { type: 'EX', value: 86400 } },
        );
        throw new AppError(
            ErrorNames.RESOURCE_NOT_FOUND,
            404,
            result === 'CARD_NOT_FOUND' ? 'Card not found' : 'Card is not assigned to an employee',
        );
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
                    outsideDepartment: true,
                    travelMinutes: true,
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

        const attendances = result[0].value.map(withAdjustedTimestamp);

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
                    outsideDepartment: true,
                    travelMinutes: true,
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

        const attendances = result[0].value.map(withAdjustedTimestamp);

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
                `Error fetching holidays, promise rejected: ${result[2].reason}`,
            );
        }

        const isHoliday = result[2].value;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leaves, promise rejected: ${result[3].reason}`,
            );
        }

        const leave = result[3].value;

        if (!employment) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                'No active employment record found.',
            );
        }

        const { isWeekend, scheduledMinutes, requiredMinutes, leaveMinutes } = dailyNorm(
            date.getUTCDay(), employment.employmentType.workingHours, isHoliday, Boolean(leave),
        );
        const adjustedStartTime = preferredHours?.startTime || '08:00';
        const [hour, minute] = adjustedStartTime.split(':').map(Number);
        const adjustedEndTime = new Date(date);
        if (isHoliday || isWeekend) adjustedEndTime.setUTCHours(0, 0, 0, 0);
        else adjustedEndTime.setUTCHours(hour, minute + scheduledMinutes, 0, 0);

        return {
            requiredMinutes: requiredMinutes % 60,
            requiredHours: Math.floor(requiredMinutes / 60),
            adjustedStartTime,
            adjustedEndTime: adjustedEndTime.toLocaleTimeString('pl-PL', { timeZone: 'UTC' }),
            isHoliday,
            isWeekend,
            totalLeaveMinutes: leaveMinutes,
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
        const isHoliday = result[2].value;

        if (result[3].status === 'rejected') {
            throw new AppError(
                ErrorNames.DATABASE_ERROR,
                400,
                `Error fetching leave records: ${result[3].reason}`,
            );
        }
        const leave = result[3].value;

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

        const dayOfWeek = startOfDay.getUTCDay();
        const { requiredMinutes } = dailyNorm(
            dayOfWeek, employment.employmentType.workingHours, isHoliday, Boolean(leave),
        );

        // Pobranie odczytów czasu pracy
        const exit = new Date(attendanceRecords[attendanceRecords.length - 1].timestamp);

        const { worked: totalMinutes, overBreak: overBreakTime, travelMinutes } = calculateMinutes(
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
            }).format(adjustedTimestamp(attendanceRecords[0])),
            exit: new Intl.DateTimeFormat('pl-PL', {
                hour: '2-digit',
                minute: '2-digit',
                timeZone: 'Europe/Warsaw',
            }).format(adjustedTimestamp(attendanceRecords[attendanceRecords.length - 1])),
            hoursWorked: Math.floor(totalMinutes / 60),
            minutesWorked: Number(Math.round(totalMinutes % 60)),
            shortBreakMinutes: Number(Math.round(overBreakTime)),
            travelMinutes,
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

        if (!employment.length) {
            throw new AppError(
                ErrorNames.RESOURCE_NOT_FOUND,
                404,
                'No active employment record found.',
            );
        }

        let totalRequiredMinutes = 0;

        const leaveDays = this.leaveDaysForMonth(leaves, year, month);

        const dayDetails: Record<string, any> = {};

        // Iterujemy po dniach miesiąca, biorąc pod uwagę wszystkie wyjątki
        for (let day = 1; day <= endOfMonth.getUTCDate(); day++) {
            const currentDate = new Date(Date.UTC(year, month - 1, day));
            const dateKey = currentDate.toLocaleDateString('pl-PL', { timeZone: 'UTC' });
            const dayOfWeek = currentDate.getUTCDay(); // 0 = Niedziela, 6 = Sobota

            const job = employmentForDay(employment, currentDate);
            const isHoliday = holidays.some((h) => h.date === dateKey);
            const { requiredMinutes, leaveMinutes } = dailyNorm(
                dayOfWeek, job?.employmentType.workingHours ?? 0, isHoliday, leaveDays.has(dateKey),
            );
            let dayType = 'Workday';
            if (dayOfWeek === 6) dayType = 'Saturday';
            else if (isHoliday) dayType = 'Holiday';
            else if (dayOfWeek === 0) dayType = 'Sunday';
            else if (leaveMinutes > 0) dayType = 'Leave';

            totalRequiredMinutes += requiredMinutes;
            dayDetails[dateKey] = {
                day,
                type: dayType,
                requiredMinutes,
                requiredHours: (requiredMinutes / 60).toFixed(2),
                leaveMinutes,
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
                `Error fetching attendances, promise rejected: ${result[3].reason}`,
            );
        }

        const workRecords = result[3].value;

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

        const workMap = new Map<string, typeof workRecords>();
        workRecords.forEach((record) => {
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
            const allowedBreakTime = currentEmployment?.employmentType.breakTimeMinutes ?? 0;
            let dayType = 'Workday';
            const attendanceRecords = workMap.get(dateKey) || [];
            const adjustedEndTime: Date | number =
                attendanceRecords.length >= 2
                    ? adjustedTimestamp(attendanceRecords[attendanceRecords.length - 1])
                    : 0;
            const holiday = holidays.find((h) => h.date === dateKey);
            const { requiredMinutes, leaveMinutes } = dailyNorm(
                dayOfWeek, workingHours, Boolean(holiday), leaveDays.has(dateKey),
            );
            if (holiday) dayType = holiday.name;
            else if (dayOfWeek === 0) dayType = 'Sunday';
            else if (dayOfWeek === 6) dayType = 'Saturday';
            else if (leaveMinutes > 0) dayType = 'Leave';

            totalRequiredMinutes += requiredMinutes;

            const minutes = calculateMinutes(attendanceRecords, allowedBreakTime);
            let workedMinutes = minutes.worked;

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
                shortBreakTime: minutes.breaks,
                travelMinutes: minutes.travelMinutes,
                startTime:
                    attendanceRecords.length > 0
                        ? new Intl.DateTimeFormat('pl-PL', {
                              hour: '2-digit',
                              minute: '2-digit',
                              timeZone: 'Europe/Warsaw',
                          }).format(adjustedTimestamp(attendanceRecords[0]))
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
                { id: 'workedMinutes', title: 'Przepracowane minuty' },
                { id: 'travelMinutes', title: 'Dojazdy (minuty)' },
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
                    outsideDepartment: true,
                    travelMinutes: true,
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

        const attendances = result[0].value.map(withAdjustedTimestamp);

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
