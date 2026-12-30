import { test, vi } from 'vitest';
import assert from 'node:assert/strict';

const { prisma, redisClient } = vi.hoisted(() => ({ prisma: {}, redisClient: {} }));
vi.mock('../../src/config/database', () => ({ prisma }));
vi.mock('../../src/config/redis', () => ({ redisClient }));
vi.mock('../../src/config/logger', () => ({ logger: {} }));
vi.mock('../../src/modules/notification/services/EmailService', () => ({ EmailService: {} }));

import { attendanceRange, calculateMinutes } from '../../src/utils/attendanceTime';
import { AttendanceService } from '../../src/modules/attendance/services/AttendanceService';
import { AttendanceController } from '../../src/modules/attendance/controllers/AttendanceController';
import { HolidayService } from '../../src/modules/holiday/services/HolidayService';
import { GetAttendanceForDateSchema, MonthlyReportParamsSchema } from '../../src/types/schemas/attendance';
import { requireAuth } from '../../src/middlewares/isInRole';
import { Roles } from '../../src/constants/roles';
const readerId = '2a88257b-8adf-44b3-b282-ac43f802234a';
const reading = (time, action) => ({ timestamp: new Date(time), metadata: { action } });

test('Doba w Warszawie ma 23 lub 25 godzin przy zmianie czasu', () => {
    for (const [day, duration] of [['2026-03-29', 23], ['2026-10-25', 25]]) {
        const { gte, lt } = attendanceRange(day);
        assert.equal(lt - gte, duration * 3600000);
    }
    const july = attendanceRange('2026-07-01', 1);
    assert.equal(july.gte.toISOString(), '2026-06-30T22:00:00.000Z');
    assert.equal(july.lt.toISOString(), '2026-07-31T22:00:00.000Z');
});

test('Walidacja dat kalendarzowych i pełnego miesiąca', () => {
    assert.ok(GetAttendanceForDateSchema.safeParse({ date: '2024-02-29' }).success);
    assert.equal(GetAttendanceForDateSchema.safeParse({ date: '2025-02-29' }).success, false);
    assert.equal(MonthlyReportParamsSchema.safeParse({
        employeeId: readerId, year: '2026', month: '012',
    }).success, false);
});

test('Czas pracy uwzględnia rzeczywisty upływ minut i nadwyżkę przerw', () => {
    const records = [reading(0, 'ENTRY'), reading(600000, 'EXIT'),
        reading(900000, 'EXIT'), reading(1800000, 'ENTRY'), reading(28800000, 'EXIT')];
    assert.deepEqual(calculateMinutes(records, 15), { breaks: 20, overBreak: 5, travelMinutes: 0, worked: 475 });
    assert.equal(calculateMinutes([reading(0, 'ENTRY')], 0).worked, 0);
    assert.equal(calculateMinutes([
        reading('2026-10-25T02:30:00+02:00', 'ENTRY'),
        reading('2026-10-25T02:30:00+01:00', 'EXIT'),
    ], 0).worked, 60);
});

test('Każdy dojazd odlicza się osobno, również przy płatnej przerwie', () => {
    const records = [0, 180, 190, 480].map((minute, i) => ({
        ...reading(minute * 60000, i % 2 ? 'EXIT' : 'ENTRY'), travelMinutes: 15,
    }));
    assert.deepEqual(calculateMinutes(records, 15), {
        breaks: 10, overBreak: 0, travelMinutes: 60, worked: 420,
    });
    assert.equal(calculateMinutes(records.slice(1, 3), 15).worked, 0);
});

test('Czytnik nie dziedziczy praw administratora, błędy bazy trafiają do next', async () => {
    const req = { headers: { 'x-reader-id': readerId } };
    const check = (allowReader = false) => requireAuth(Roles.ADMIN, allowReader)(req, {}, e => e);
    assert.equal((await check()).statusCode, 401);
    prisma.cardReader = { findUnique: async ({ where }) => {
        assert.deepEqual(where, { deletedAt: null, id: readerId });
        return { id: readerId };
    }};
    assert.equal(await check(true), undefined);
    prisma.cardReader.findUnique = async () => null;
    assert.equal((await check(true)).statusCode, 401);
    const error = new Error('offline');
    prisma.cardReader.findUnique = async () => { throw error; };
    assert.equal(await check(true), error);
    req.user = { role: { name: Roles.USER } };
    assert.equal((await check(true)).statusCode, 403);
    req.user.role.name = Roles.ADMIN;
    assert.equal(await check(), undefined);
});

test('Odrzuca niezgodność nagłówka i treści odbicia', async () => {
    let error;
    await AttendanceController.registerAttendance({
        headers: { 'x-reader-id': 'other' },
        body: { readerId, cardKey: 'a', dateTimeRead: Date.now() },
    }, {}, e => { error = e; });
    assert.equal(error.statusCode, 403);
});

test('Odczyt offline zachowuje czas czytnika, wycofana karta nie tworzy obecności', async () => {
    prisma.$transaction = async fn => fn(prisma);
    prisma.$queryRaw = async () => [{ departmentId: 'home' }];
    prisma.cardReader = { findUnique: async () => ({
        id: readerId, type: 'EXIT', departmentId: 'home',
    }) };
    prisma.card = { findMany: async () => [{ id: 'a', employeeId: 'b', deletedAt: null }] };
    prisma.attendance = { findFirst: async () => null, create: async ({ data }) => data };
    const time = Date.parse('2026-03-31T22:00Z');
    const record = await AttendanceService.registerAttendance('a', readerId, time);
    assert.equal(record.timestamp.getTime(), time);
    assert.equal(record.metadata.action, 'EXIT');
    assert.equal(record.outsideDepartment, false);
    assert.equal(record.travelMinutes, null);
    assert.equal(record.adjustedTimestamp.getTime(), time);
    prisma.card.findMany = async () => [];
    let stored;
    redisClient.set = async (...args) => { stored = args; };
    await assert.rejects(AttendanceService.registerAttendance('a', readerId, time), { statusCode: 404 });
    assert.deepEqual(stored.slice(2), [{ expiration: { type: 'EX', value: 86400 } }]);
    assert.equal(JSON.parse(stored[1]).timestamp, time);
});

test('Ponowne wydanie karty rozdziela właścicieli, luka i nakładanie blokują zapis', async () => {
    prisma.$transaction = async fn => fn(prisma);
    prisma.$queryRaw = async () => [{ departmentId: null }];
    prisma.cardReader = { findUnique: async () => ({ type: 'ENTRY' }) };
    const old = { id: 'a', employeeId: 'first', createdAt: new Date(10), deletedAt: new Date(20) };
    const next = { id: 'b', employeeId: 'second', createdAt: new Date(30), deletedAt: null };
    prisma.card = { findMany: async ({ where }) => where.deletedAt === null ? [next] : [next, old] };
    const saved = [];
    prisma.attendance = { findFirst: async () => null, create: async ({ data }) => {
        saved.push([data.cardId, data.employeeId]);
        return data;
    } };
    const read = (stamp, source) => AttendanceService.registerAttendance('a', readerId, stamp, source);
    await read(10);
    await assert.rejects(read(20), { statusCode: 422 });
    await read(30);
    await read(10, 'manual');
    old.deletedAt = new Date(31);
    await assert.rejects(read(30), { statusCode: 422 });
    assert.deepEqual(saved, [['a', 'first'], ['b', 'second'], ['b', 'second']]);
});

test('Norma i raport obejmują zmianę etatu, urlop, święto ruchome i lukę w zatrudnieniu', async () => {
    const job = (day, end, hours) => ({
        startDate: new Date(day), endDate: end && new Date(end),
        employmentType: { workingHours: hours, breakTimeMinutes: 15 },
    });
    prisma.employmentRecord = { findMany: async () => [
        job('2025-04-01', '2025-04-09', 8), job('2025-04-11', null, 6),
    ] };
    prisma.holiday = { findMany: async () => [], findFirst: async () => null };
    prisma.leave = { findMany: async () => [{
        startDate: new Date('2025-04-11'), endDate: new Date('2025-04-11T23:59Z'),
    }] };
    prisma.attendance = { findMany: async ({ where }) => {
        assert.equal(where.timestamp.gte.toISOString(), '2025-03-31T22:00:00.000Z');
        return [reading('2025-03-31T22:10Z', 'ENTRY'), reading('2025-04-01T06:10Z', 'EXIT')];
    }};
    const norm = await AttendanceService.calculateMonthlyNorm('employee', 2025, 4);
    const report = await AttendanceService.getMonthlyReport('employee', 2025, 4);
    assert.equal(norm.requiredMonthlyHours, report.requiredMonthlyHours);
    assert.equal(norm.days['11.04.2025'].leaveMinutes, 360);
    assert.equal(report.totalLeaveHours, 6);
    assert.equal(report.reportData[0].workedHours, 8);
    assert.equal(report.reportData[9].requiredHours, 0);
    assert.equal(report.reportData[20].requiredHours, 0);
    assert.ok(await HolidayService.isHoliday(new Date('2025-04-21')));
});

test('Limit nadgodzin zależy od etatu danego dnia, także w niedzielę', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: Date.parse('2026-12-28T07:06Z') });
    prisma.employmentRecord = { findMany: async () => [
        { startDate: new Date('2026-12-01'), endDate: new Date('2026-12-01'),
            deletedAt: new Date('2026-12-01T23:00Z'), employmentType: { workingHours: 0 } },
        { startDate: new Date('2026-12-02'), endDate: null, employmentType: { workingHours: 4 } },
    ] };
    prisma.holiday = { findMany: async () => [] };
    prisma.leave = { findMany: async () => [] };
    prisma.attendance = { findMany: async () => ['01', '02', '05', '06'].flatMap(day => [
        reading(`2026-12-${day}T07:00Z`, 'ENTRY'), reading(`2026-12-${day}T16:00Z`, 'EXIT'),
    ]) };
    const report = await AttendanceService.getMonthlyReport('employee', 2026, 12);
    assert.deepEqual(report.reportData.slice(0, 6).map(d => d.workedHours), [9, 8, 0, 0, 9, 4]);
});

test('Historia etatu uwzględnia datę usunięcia, pierwszeństwo i konflikty', async () => {
    const archived = {
        startDate: new Date('2026-07-01'), endDate: new Date('2026-07-02'),
        deletedAt: new Date('2026-07-02T22:00Z'), employmentType: { workingHours: 6 },
    };
    const active = { ...archived, deletedAt: null, employmentType: { workingHours: 8 } };
    prisma.holiday = { findMany: async () => [] };
    prisma.leave = { findMany: async () => [] };
    const norm = (...records) => {
        prisma.employmentRecord = { findMany: async () => records };
        return AttendanceService.calculateMonthlyNorm('employee', 2026, 7);
    };
    assert.equal((await norm(archived)).requiredMonthlyHours, 12);
    assert.equal((await norm(archived, active)).requiredMonthlyHours, 16);
    await assert.rejects(norm(archived, archived), { statusCode: 409 });
    await assert.rejects(norm(active, active), { statusCode: 409 });
    await assert.rejects(norm(
        { ...archived, deletedAt: new Date('2026-07-02T21:59Z') },
        { ...archived, endDate: null },
        { ...active, endDate: new Date('2026-06-30') },
    ), { statusCode: 404 });
});

test('Norma dzienna i przewidywane wyjście korzystają z grafiku i czasu warszawskiego', async () => {
    prisma.employmentRecord = { findMany: async () => [{
        startDate: new Date('2025-01-01'), endDate: null, deletedAt: null,
        employmentType: { workingHours: 8, breakTimeMinutes: 15 },
    }] };
    prisma.preferredWorkingHours = { findFirst: async () => ({ startTime: '07:30' }) };
    prisma.holiday = { findFirst: async () => null };
    prisma.leave = { findFirst: async () => null };
    prisma.attendance = { findMany: async () => [
        reading('2025-04-02T05:30Z', 'ENTRY'), reading('2025-04-02T13:00Z', 'EXIT'),
    ] };
    const norm = await AttendanceService.calculateDailyNorm('employee', new Date('2025-04-02'));
    assert.equal(norm.adjustedEndTime, '15:30:00');
    const hours = await AttendanceService.calculateWorkHours('employee', '2025-04-02');
    assert.equal(hours.missingMinutes, 30);
    assert.equal(hours.projectedExitTime, '15:30');
});

test('Odtworzenie sesji wymaga aktywnego konta i roli', async () => {
    const { default: passport } = await import('../../src/config/passport');
    prisma.user = { findUnique: async ({ where }) => {
        assert.deepEqual(where, { id: 'user', isActive: true, role: { deletedAt: null } });
        return null;
    }};
    const user = await new Promise((resolve, reject) =>
        passport.deserializeUser('user', (error, value) => error ? reject(error) : resolve(value))
    );
    assert.equal(user, false);
});

test('RedisStore.touch odświeża TTL bez nadpisywania zawartości sesji', async () => {
    const { RedisStore } = await import('connect-redis');
    let expiry;
    const store = new RedisStore({ client: {
        expire: async (...args) => { expiry = args; return 1; },
    } });
    await store.touch('sample', { cookie: {} });
    assert.deepEqual(expiry, ['sess:sample', 86400]);
});

test('Hasła zachowują zgodność z dotychczasowym PBKDF2', async () => {
    const { pbkdf2Sync } = await import('node:crypto');
    const { verifyPassword, hashPassword } = await import('../../src/utils/passwordUtils');
    const { hash, salt } = await hashPassword('fixture');
    assert.equal(hash, pbkdf2Sync('fixture', salt, 1000000, 64, 'sha512').toString('hex'));
    assert.equal(await verifyPassword('fixture', hash, salt), true);
    assert.equal(await verifyPassword('different', hash, salt), false);
});

test('Korekta zbiorcza wymaga aktualnego podglądu i zachowuje czas warszawski', async () => {
    const { BulkAttendanceService } = await import('../../src/modules/attendance/services/BulkAttendanceService');
    const period = { startDate: new Date('2025-01-01'), endDate: null };
    const employee = {
        id: 'employee', firstName: 'Test', lastName: 'RCP', cards: [{ id: 'card' }],
        leaves: [], timestamps: [], preferredWorkingHours: [{ ...period, startTime: '07:30' }],
        employmentRecords: [{ ...period, employmentType: { workingHours: 8, breakTimeMinutes: 15 } }],
    };
    const writes = [];
    const tx = {
        holiday: { findMany: async () => [] },
        cardReader: { findMany: async () => [{ id: 'a', type: 'ENTRY' }, { id: 'b', type: 'EXIT' }] },
        employee: { findMany: async () => [employee] },
        attendance: { createMany: async ({ data }) => writes.push(...data) },
    };
    prisma.$transaction = async (fn, options) => {
        assert.equal(options.isolationLevel, 'Serializable');
        return fn(tx);
    };
    const data = {
        from: '2025-03-31', to: '2025-03-31', employeeIds: ['employee'],
        skipEmptyDays: false, extendExit: false,
    };
    const { previewId } = await BulkAttendanceService.fill(data, 'admin');
    assert.equal(writes.length, 0);
    employee.leaves.push(period);
    await assert.rejects(BulkAttendanceService.fill({ ...data, previewId }, 'admin'), { statusCode: 409 });
    assert.equal(writes.length, 0);
    employee.leaves = [];
    await BulkAttendanceService.fill({ ...data, previewId }, 'admin');
    assert.deepEqual(writes.map(r => r.timestamp.toISOString()), [
        '2025-03-31T05:30:00.000Z', '2025-03-31T13:30:00.000Z',
    ]);
});

test('Zmiana etatu nie może utworzyć ujemnego okresu zatrudnienia', async () => {
    const { EmploymentService } = await import('../../src/modules/employment/services/EmploymentService');
    prisma.$transaction = async fn => fn({
        employee: { findUnique: async () => ({ id: 'employee' }) },
        employmentType: { findUnique: async () => ({ id: 'job' }) },
        employmentRecord: { findFirst: async () => ({ startDate: new Date('2026-02-01') }) },
    });
    await assert.rejects(
        EmploymentService.assignEmploymentToEmployee('employee', 'job', new Date('2026-01-01')),
        { statusCode: 409 },
    );
});
