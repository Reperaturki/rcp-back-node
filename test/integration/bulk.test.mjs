import { test, expect, beforeAll, afterAll } from 'vitest'
import { buffer, text, json } from 'node:stream/consumers'
import { prisma } from '../../src/config/database'
import { redisClient } from '../../src/config/redis'
import { AttendanceService as Attendance } from '../../src/modules/attendance/services/AttendanceService'
import { BulkAttendanceService as Bulk } from '../../src/modules/attendance/services/BulkAttendanceService'
import { EmployeeService as Employees } from '../../src/modules/employee/services/EmployeeService'
import { CardService as Cards } from '../../src/modules/card/services/CardService'
import { CardReaderService as Readers } from '../../src/modules/cardReader/services/CardReaderService'
import { EmploymentService as Jobs } from '../../src/modules/employment/services/EmploymentService'
import { PreferredWorkingHoursService as Schedule } from '../../src/modules/employment/services/PreferredWorkingHoursService'
import { LeaveService as Leaves } from '../../src/modules/leave/services/LeaveService'
import { HolidayService as Holidays } from '../../src/modules/holiday/services/HolidayService'
import { StatisticsService as Stats } from '../../src/modules/statistics/services/StatisticsService'
import { LeaveTypes } from '../../src/constants/leaveTypes'

const tag = 'bulk' + Date.now().toString(36)
const actor = '872f71f6-e277-490a-b490-3f02788aa558'
const date = '2026-02-10'
const params = (id, opts) => ({ employeeIds: [id], from: date, to: date, extendExit: false, skipEmptyDays: false, ...opts })
const apply = (input, preview) => Bulk.fill({ ...input, previewId: preview.previewId }, actor)
let department, job, entry, exit, seq = 0
beforeAll(async () => {
    await redisClient.connect()
    department = await prisma.department.create({ data: { name: tag } })
    job = await Jobs.createEmploymentType(tag, 8, 15)
    entry = await Readers.createReader({ name: tag + 'in', type: 'ENTRY', departmentId: department.id })
    exit = await Readers.createReader({ name: tag + 'out', type: 'EXIT', departmentId: department.id })
})
afterAll(async () => {
    if (redisClient.isOpen) await redisClient.quit()
    await prisma.$disconnect()
})
async function worker({ start = '07:00', active = true, card = true } = {}) {
    const key = tag + ++seq
    const { id } = await Employees.create('Iga', key, null, department.id)
    if (active) await Jobs.assignEmploymentToEmployee(id, job.id, new Date('2026-01-01'))
    if (start) await Schedule.setPreferredWorkingHours(id, start, new Date('2026-01-01'))
    if (card) await Cards.assignCard(id, key)
    const readings = () => prisma.attendance.findMany({ where: { employeeId: id }, orderBy: { timestamp: 'asc' } })
    const punch = (reader, time, day = date) => Attendance.registerAttendance(key, reader.id, Date.parse(day + 'T' + time + ':00Z'))
    return { id, key, readings, punch }
}
test('I-DB: bulk preview is read-only, writes two audited local punches once and rejects replay', async () => {
    const { id, readings } = await worker()
    const input = params(id)
    const preview = await Bulk.fill(input, actor)
    expect(preview).toMatchObject({ added: 2, moved: 0, daysOff: 0 })
    expect(preview.rows[0].description).toMatch(/07:00.*15:00/)
    expect(await readings()).toHaveLength(0)
    await apply(input, preview)
    const list = await readings()
    expect(list.map(r => r.timestamp.toISOString().slice(11, 16))).toEqual(['06:00', '14:00'])
    expect(list.map(r => r.metadata.action)).toEqual(['ENTRY', 'EXIT'])
    expect(list.every(r => r.metadata.userId === actor && r.metadata.source === 'bulk-fill')).toBe(true)
    await expect(apply(input, preview)).rejects.toMatchObject({ statusCode: 409 })
    expect(await readings()).toHaveLength(2)
    expect((await Bulk.fill(input, actor)).rows[0].description).toMatch(/osiągnięty/)
})
test('I-DB: changed punch invalidates all employees in an unapplied preview', async () => {
    const a = await worker(), b = await worker()
    const input = params(a.id, { employeeIds: [a.id, b.id] })
    const preview = await Bulk.fill(input, actor)
    expect(preview.added).toBe(4)
    await b.punch(entry, '09:00')
    await expect(apply(input, preview)).rejects.toMatchObject({ statusCode: 409 })
    expect(await a.readings()).toHaveLength(0)
    expect(await b.readings()).toHaveLength(1)
    await expect(Bulk.fill(params(actor), actor)).rejects.toMatchObject({ statusCode: 409 })
})
test('I-DB: public holiday, weekend and approved vacation excluded from empty-day count', async () => {
    const { id } = await worker()
    const holiday = await Holidays.addHoliday(tag + 'day', '2026-02-12', false)
    try {
        await Leaves.addLeave(id, '2026-02-13', '2026-02-13', LeaveTypes.VACATION)
        const input = params(id, { from: '2026-02-11', to: '2026-02-16' })
        expect((await Bulk.emptyDays(input))[id]).toBe(2)
        expect(await Bulk.fill(input, actor)).toMatchObject({ daysOff: 4, added: 4 })
        expect(await Bulk.emptyDays({ from: '2026-02-14', to: '2026-02-15' })).toEqual({})
    } finally { await Holidays.deleteHoliday(holiday.id) }
})
test('I-DB: skip reasons distinguish disabled fill, no job, missing schedule, missing card and overnight', async () => {
    const cases = [[{}, { skipEmptyDays: true }, /Brak odbić/], [{ active: false }, {}, /etatu/],
        [{ start: null }, {}, /grafiku/], [{ card: false }, {}, /karty/], [{ start: '22:30' }, {}, /poza/]]
    for (const [options, settings, reason] of cases) {
        const { id } = await worker(options)
        const plan = await Bulk.fill(params(id, settings), actor)
        expect(plan.added).toBe(0)
        expect(plan.rows[0]).toMatchObject({ skipped: true, description: expect.stringMatching(reason) })
    }
})
test('I-DB: preferred start and summer time applied before storing UTC readings', async () => {
    const { id, readings } = await worker({ start: '09:15' })
    const day = '2026-07-14'
    const input = params(id, { from: day, to: day, minutes: 240 })
    const preview = await Bulk.fill(input, actor)
    expect(preview.rows[0].description).toMatch(/09:15.*13:15/)
    await apply(input, preview)
    expect((await readings()).map(r => r.timestamp.toISOString())).toEqual([
        '2026-07-14T07:15:00.000Z', '2026-07-14T11:15:00.000Z',
    ])
})
test('I-DB: lone exit generates corresponding entry and a lone entry gets an exit', async () => {
    for (const [reader, time] of [[exit, '14:00'], [entry, '06:00']]) {
        const { id, punch, readings } = await worker()
        await punch(reader, time)
        const input = params(id, { skipEmptyDays: true })
        const plan = await Bulk.fill(input, actor)
        expect(plan.added).toBe(1)
        await apply(input, plan)
        expect((await readings()).map(r => [r.metadata.action, r.timestamp.getUTCHours()])).toEqual([['ENTRY', 6], ['EXIT', 14]])
    }
})
test('I-DB: bulk fill accounts for travel on existing punches only', async () => {
    for (const readers of [[entry], [exit], [entry, exit]]) {
        const { id, punch, readings } = await worker()
        for (const reader of readers) {
            const record = await punch(reader, reader === entry ? '06:00' : '14:00')
            await prisma.attendance.update({
                where: { id: record.id }, data: { outsideDepartment: true, travelMinutes: 15 },
            })
        }
        const input = params(id, { extendExit: true })
        await apply(input, await Bulk.fill(input, actor))
        const [start, end] = await readings()
        expect((end.timestamp - start.timestamp) / 60000).toBe(480 + readers.length * 15)
        expect(await Attendance.calculateWorkHours(id, date)).toMatchObject({
            hoursWorked: 8, minutesWorked: 0, travelMinutes: readers.length * 15,
        })
    }
})
test('I-DB: moving an exit compensates unpaid break and preserves original timestamp across corrections', async () => {
    const { id, punch, readings } = await worker()
    for (const [reader, time] of [[entry, '06:00'], [exit, '09:00'], [entry, '09:25'], [exit, '13:00']]) await punch(reader, time)
    expect((await Bulk.fill(params(id), actor)).rows[0].description).toMatch(/wyłączone/)
    for (const minutes of [480, 510]) {
        const input = params(id, { extendExit: true, minutes })
        const plan = await Bulk.fill(input, actor)
        expect(plan).toMatchObject({ added: 0, moved: 1 })
        await apply(input, plan)
        const last = (await readings()).at(-1)
        expect(last.metadata.originalTimestamp).toBe(date + 'T13:00:00.000Z')
        expect(last.timestamp.getTime()).toBe(Date.parse(date + 'T06:00:00Z') + (minutes + 10) * 60000)
    }
})
test('I-DB: repeated entries require manual review, no synthetic exit', async () => {
    const { id, punch } = await worker()
    await punch(entry, '07:00')
    await punch(entry, '08:00')
    const result = await Bulk.fill(params(id), actor)
    expect(result.rows[0].description).toMatch(/kolejność/)
    expect(result.added).toBe(0)
})
test('I-DB: monthly records respect Warsaw month boundary, page size and ordering', async () => {
    const { id, punch } = await worker()
    await punch(entry, '22:59', '2026-02-28')
    const hit = await punch(exit, '23:00', '2026-02-28')
    const feb = await Attendance.getMonthlyAttendanceForEmployee(id, 2026, 2)
    const mar = await Attendance.getMonthlyAttendanceForEmployee(id, 2026, 3)
    expect([feb.count, mar.count]).toEqual([1, 1])
    const page = await Attendance.getAttendanceForEmployee(id, 1, 0)
    expect(page.count).toBe(2)
    expect(page.attendances.map(x => x.id)).toEqual([hit.id])
    const day = await Attendance.getAttendanceForDate('2026-03-01')
    expect(day.attendances.map(x => x.id)).toContain(hit.id)
})
test('I-DB: export CSV, JSON, PDF timesheet and attendance list for the same shift', async () => {
    const { id, key, punch } = await worker()
    await punch(entry, '06:15')
    await punch(exit, '14:15')
    const csv = await Attendance.createMonthlyReportCsv(id, 2026, 2)
    expect(csv.fileName).toContain(id)
    const rows = await text(csv.stream)
    expect(rows).toContain('Rozpoczęcie pracy')
    expect(rows).toMatch(/07:15.*15:15/)
    const summary = await Attendance.createMonthlySummaryJson(id, 2026, 2)
    expect(await json(summary.stream)).toMatchObject({ uuid: id, lastName: key, workedHours: 8, workedMinutes: 0 })
    for (const method of ['createMonthlyReportPdf', 'createMonthlyAttendanceListPdf']) {
        const doc = await Attendance[method](id, 2026, 2)
        const pdf = await buffer(doc.stream)
        expect(pdf.subarray(0, 5).toString()).toBe('%PDF-')
        expect(pdf.subarray(-10).toString()).toContain('%%EOF')
    }
})
test('I-DB: dashboard count and seven-day chart change after a current punch', async () => {
    const { key } = await worker()
    const before = await Stats.summary()
    const chart = await Stats.attendanceChartData()
    await Attendance.registerAttendance(key, entry.id, Date.now())
    expect((await Stats.summary()).attendanceCount).toBe(before.attendanceCount + 1)
    const after = await Stats.attendanceChartData()
    expect(after.labels).toHaveLength(7)
    expect(after.data.at(-1)).toBe(chart.data.at(-1) + 1)
})
