import { Prisma } from '../../../generated/prisma/client';
import { createHash } from 'crypto';
import { prisma } from '../../../config/database';
import { AppError, ErrorNames } from '../../../errors/errorHandler';
import type { AttendanceRange, BulkAttendanceRequest } from '../../../types/schemas/attendance';
import { HolidayService } from '../../holiday/services/HolidayService';

const dayMs = 86400000;
const minuteMs = 60000;
const calendar = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' });
const clock = new Intl.DateTimeFormat('pl-PL', {
    timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

type Reading = { id: string; timestamp: Date; metadata: Prisma.JsonValue };
type Period = { startDate: Date; endDate: Date | null };
type DayPlan = { reason: string } | { start?: Date; exit?: Date; previous?: Reading };

function covers(period: Period, day: number) {
    return period.startDate.getTime() < day + dayMs &&
        (!period.endDate || period.endDate.getTime() >= day);
}

// W dni robocze przesunięcie Warszawy względem UTC jest stałe przez cały dzień.
function scheduledStart(day: number, time: string) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return null;
    const [hour, minute] = time.split(':').map(Number);
    const offsetHours = Number(clock.format(day).split(':')[0]);
    return new Date(day + ((hour - offsetHours) * 60 + minute) * minuteMs);
}

function planDay(records: Reading[], start: Date | null, minutes: number, allowance: number,
    extendExit: boolean): DayPlan {
    if (!records.length) {
        if (!start) return { reason: 'Brak godziny rozpoczęcia w grafiku' };
        return { start, exit: new Date(start.getTime() + minutes * minuteMs) };
    }

    let breaks = 0;
    for (const [i, record] of records.entries()) {
        const action = (record.metadata as Prisma.JsonObject | null)?.action;
        if (records.length === 1 && action === 'EXIT') {
            return { start: new Date(record.timestamp.getTime() - minutes * minuteMs) };
        }
        if (action !== (i % 2 ? 'EXIT' : 'ENTRY')) {
            return { reason: 'Nietypowa kolejność odbić' };
        }
        if (i && i % 2 === 0) {
            breaks += Math.round((record.timestamp.getTime() - records[i - 1].timestamp.getTime()) / minuteMs);
        }
    }

    const last = records[records.length - 1];
    const complete = records.length % 2 === 0;
    const elapsed = (last.timestamp.getTime() - records[0].timestamp.getTime()) / minuteMs;
    const missing = minutes + Math.max(0, breaks - allowance) - Math.round(elapsed);
    if (missing <= 0) {
        return { reason: complete ? 'Czas już osiągnięty' : 'Brak wyjścia mimo osiągnięcia czasu' };
    }
    if (complete && !extendExit) return { reason: 'Przesuwanie wyjść wyłączone' };
    return {
        previous: complete ? last : undefined,
        exit: new Date(last.timestamp.getTime() + missing * minuteMs),
    };
}

async function getCalendar(db: Prisma.TransactionClient, data: AttendanceRange) {
    const from = Date.parse(data.from);
    const to = Date.parse(data.to);
    const holidays = new Set<string>();
    for (let year = new Date(from).getUTCFullYear(); year <= new Date(to).getUTCFullYear(); year++) {
        const list = await HolidayService.getHolidaysForYear(year, db);
        list.forEach((holiday) => holidays.add(holiday.date));
    }

    const range = { gte: new Date(from), lt: new Date(to + dayMs) };
    const workdays = [];
    for (let day = from; day <= to; day += dayMs) {
        const current = new Date(day);
        const weekday = current.getUTCDay();
        if (!weekday || weekday === 6 || holidays.has(current.toLocaleDateString('pl-PL', { timeZone: 'UTC' }))) continue;
        const date = calendar.format(current);
        workdays.push({ day, date });
    }
    const leaves = {
        where: {
            startDate: { lt: range.lt }, endDate: { gte: range.gte },
            rejectedAt: null, isApproved: true,
        },
        select: { startDate: true, endDate: true },
    };
    const readings = { deletedAt: null, timestamp: { gte: new Date(from - dayMs), lt: range.lt } };
    return { from, to, range, workdays, leaves, readings };
}

export class BulkAttendanceService {
    static async emptyDays(data: AttendanceRange) {
        const { workdays, leaves, readings } = await getCalendar(prisma, data);
        const counts: Record<string, number> = {};
        if (!workdays.length) return counts;

        const employees = await prisma.employee.findMany({
            where: { deletedAt: null },
            select: {
                id: true, leaves,
                timestamps: { where: readings, select: { timestamp: true } },
            },
        });
        for (const employee of employees) {
            const present = new Set(employee.timestamps.map((record) => calendar.format(record.timestamp)));
            const count = workdays.filter(({ day, date }) =>
                !present.has(date) && !employee.leaves.some((leave) => covers(leave, day)),
            ).length;
            if (count) counts[employee.id] = count;
        }
        return counts;
    }

    static async fill(data: BulkAttendanceRequest, userId: string) {
        return prisma.$transaction(async (tx) => {
            const { from, to, range, workdays, leaves, readings } = await getCalendar(tx, data);
            const active = {
                deletedAt: null, startDate: { lt: range.lt },
                OR: [{ endDate: null }, { endDate: { gte: range.gte } }],
            };
            const adjustments = await tx.specialWorkdayAdjustment.findMany({
                where: { date: range, deletedAt: null, type: 'LATE_START' },
            });
            const lateStarts = new Map(adjustments.map((item) => [calendar.format(item.date), item.time]));
            const readers = await tx.cardReader.findMany({
                where: { deletedAt: null }, orderBy: { createdAt: 'asc' },
            });
            const entryReader = readers.find((r) => r.type === 'ENTRY');
            const exitReader = readers.find((r) => r.type === 'EXIT');
            const employees = await tx.employee.findMany({
                where: { id: { in: data.employeeIds }, deletedAt: null },
                orderBy: { id: 'asc' },
                select: {
                    id: true, firstName: true, lastName: true,
                    cards: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' }, take: 1 },
                    employmentRecords: {
                        where: active, orderBy: { startDate: 'desc' }, include: { employmentType: true },
                    },
                    preferredWorkingHours: { where: active, orderBy: { startDate: 'desc' } },
                    leaves,
                    timestamps: {
                        where: readings,
                        orderBy: [{ timestamp: 'asc' }, { id: 'asc' }],
                        select: { id: true, timestamp: true, metadata: true },
                    },
                },
            });
            if (employees.length !== new Set(data.employeeIds).size) {
                throw new AppError(ErrorNames.CONFLICT, 409, 'Odśwież listę pracowników.');
            }

            const additions: Prisma.AttendanceCreateManyInput[] = [];
            const updates: { id: string; timestamp: Date; metadata: Prisma.InputJsonObject }[] = [];
            const rows: { employee: string; date: string; description: string; skipped: boolean }[] = [];
            let daysOff = ((to - from) / dayMs + 1 - workdays.length) * employees.length;
            for (const person of employees) {
                const byDate = new Map<string, Reading[]>();
                for (const record of person.timestamps) {
                    const key = calendar.format(record.timestamp);
                    if (!byDate.has(key)) byDate.set(key, []);
                    byDate.get(key)!.push(record);
                }
                const employee = person.lastName + ' ' + person.firstName;
                for (const { day, date } of workdays) {
                    if (person.leaves.some((leave) => covers(leave, day))) {
                        daysOff++;
                        continue;
                    }
                    const skip = (description: string) => rows.push({ employee, date, description, skipped: true });
                    const records = byDate.get(date) ?? [];
                    if (!records.length && data.skipEmptyDays) {
                        skip('Brak odbić');
                        continue;
                    }
                    const job = person.employmentRecords.find((period) => covers(period, day))?.employmentType;
                    const minutes = data.minutes ?? (job?.workingHours ?? 0) * 60;
                    if (minutes <= 0) {
                        skip('Brak aktywnego etatu');
                        continue;
                    }
                    let start = null;
                    if (!records.length) {
                        const schedule = person.preferredWorkingHours.find((period) => covers(period, day));
                        start = scheduledStart(day, lateStarts.get(date) ?? schedule?.startTime ?? '');
                    }
                    const plan = planDay(records, start, minutes, job?.breakTimeMinutes ?? 0, data.extendExit);
                    if ('reason' in plan) {
                        skip(plan.reason);
                        continue;
                    }
                    if ((plan.start && calendar.format(plan.start) !== date) ||
                        (plan.exit && calendar.format(plan.exit) !== date)) {
                        skip('Odbicie wypada poza wybranym dniem');
                        continue;
                    }
                    const timestamp = plan.exit;
                    const audit = { source: 'bulk-fill', userId };
                    let description: string;
                    if (plan.previous && timestamp) {
                        const { id, metadata, timestamp: old } = plan.previous;
                        const original = metadata as Prisma.JsonObject;
                        updates.push({
                            id, timestamp,
                            metadata: {
                                ...original, ...audit,
                                originalTimestamp: original.originalTimestamp ?? old.toISOString(),
                            },
                        });
                        description = 'Przesuń wyjście ' + clock.format(old) + ' → ' + clock.format(timestamp);
                    } else {
                        const cardId = person.cards[0]?.id;
                        if (!cardId || (timestamp && !exitReader) || (plan.start && !entryReader)) {
                            skip(!cardId ? 'Brak aktywnej karty' : 'Brak czytnika');
                            continue;
                        }
                        const base = { employeeId: person.id, cardId };
                        const changes = [];
                        if (plan.start && entryReader) {
                            additions.push({
                                ...base, timestamp: plan.start, readerId: entryReader.id,
                                metadata: { ...audit, action: 'ENTRY' },
                            });
                            changes.push('wejście ' + clock.format(plan.start));
                        }
                        if (timestamp && exitReader) {
                            additions.push({
                                ...base, timestamp, readerId: exitReader.id,
                                metadata: { ...audit, action: 'EXIT' },
                            });
                            changes.push('wyjście ' + clock.format(timestamp));
                        }
                        description = 'Dodaj ' + changes.join(', ');
                    }
                    rows.push({ employee, date, description, skipped: false });
                }
            }

            const previewId = createHash('sha256').update(JSON.stringify({ additions, updates, rows, daysOff })).digest('hex');
            if (data.previewId) {
                if (data.previewId !== previewId) {
                    throw new AppError(ErrorNames.CONFLICT, 409, 'Dane uległy zmianie. Odśwież podgląd.');
                }
                if (additions.length) await tx.attendance.createMany({ data: additions });
                for (const { id, ...change } of updates) {
                    await tx.attendance.update({ where: { id }, data: change });
                }
            }
            return { previewId, rows, daysOff, added: additions.length, moved: updates.length };
        }, { isolationLevel: 'Serializable', timeout: 60000 });
    }
}
