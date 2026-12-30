import { test, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../src/config/database'
import { redisClient } from '../../src/config/redis'
import { AttendanceService as Attendance } from '../../src/modules/attendance/services/AttendanceService'
import { EmployeeService as Employees } from '../../src/modules/employee/services/EmployeeService'
import { CardService as Cards } from '../../src/modules/card/services/CardService'
import { CardReaderService as Readers } from '../../src/modules/cardReader/services/CardReaderService'
import { EmploymentService as Jobs } from '../../src/modules/employment/services/EmploymentService'
import { PreferredWorkingHoursService as Schedule } from '../../src/modules/employment/services/PreferredWorkingHoursService'
import { LeaveService as Leaves } from '../../src/modules/leave/services/LeaveService'
import { HolidayService as Holidays } from '../../src/modules/holiday/services/HolidayService'
import { LeaveTypes } from '../../src/constants/leaveTypes'
const tag = 'lab' + Date.now().toString(36)
let department, full, entry, exit
const missing = '724ccd2e-e37f-47d2-8dcb-6300803372d5'
const vacation = LeaveTypes.VACATION
const person = () => Employees.create('Jan', tag, null, department.id)
async function employed(start = '2026-01-01') {
  const { id } = await person()
  await Jobs.assignEmploymentToEmployee(id, full.id, new Date(start))
  return id
}
beforeAll(async () => {
  await redisClient.connect()
  department = await prisma.department.create({ data: { name: tag } })
  full = await Jobs.createEmploymentType(tag, 8, 15)
  entry = await Readers.createReader({ name: tag + 'in', type: 'ENTRY', departmentIds: [department.id] })
  exit = await Readers.createReader({ name: tag + 'out', type: 'EXIT', departmentIds: [department.id] })
})
afterAll(async () => {
  if (redisClient.isOpen) await redisClient.quit()
  await prisma.$disconnect()
})
test('I-DB: employee details, change, department list and soft deletion', async () => {
  const { id } = await person()
  expect((await Employees.getOne(id)).firstName).toBe('Jan')
  await Employees.update(id, 'Adam', tag, 'Jan', department.id)
  const list = await Employees.getByDepartment(department.id)
  expect(list.employees.some(e => e.id === id && e.firstName === 'Adam')).toBe(true)
  let listed = false
  for (let offset = 0; ; offset += 100) {
    const { employees } = await Employees.getAll(100, offset)
    if (employees.some(e => e.id === id)) { listed = true; break }
    if (employees.length < 100) break
  }
  expect(listed).toBe(true)
  await Employees.delete(id)
  await expect(Employees.getOne(id)).rejects.toMatchObject({ statusCode: 404 })
  await expect(Cards.assignCard(id, tag + 'removed')).rejects.toMatchObject({ statusCode: 404 })
})
test('I-DB: nonexistent department does not accept a new employee', async () => {
  await expect(Employees.create('Ada', tag, null, missing)).rejects.toMatchObject({ statusCode: 404 })
  await expect(Employees.getByDepartment(missing)).rejects.toMatchObject({ statusCode: 404 })
})
test('I-DB: card key unique among active cards, revoked card cannot register', async () => {
  const id = await employed()
  const key = tag + 'card'
  const card = await Cards.assignCard(id, key)
  await expect(Cards.assignCard(id, key)).rejects.toMatchObject({ statusCode: 409 })
  expect((await Cards.getById(card.id)).employee.id).toBe(id)
  expect((await Cards.getEmployeeCards(id)).count).toBe(1)
  expect((await Cards.getAll()).cards.some(c => c.key === key)).toBe(true)
  await Cards.deleteCard(card.id)
  await expect(Cards.getById(card.id)).rejects.toMatchObject({ statusCode: 404 })
  await expect(Attendance.registerAttendance(key, entry.id, Date.now())).rejects.toMatchObject({ statusCode: 404 })
  const unknown = await Attendance.getUnregisteredCardReads()
  expect(unknown.some(x => x.cardKey === key && x.reason === 'CARD_NOT_FOUND')).toBe(true)
  expect(await prisma.attendance.count({ where: { employeeId: id } })).toBe(0)
})
test('I-DB: reader registration, duplicate, list, retire and reject subsequent punch', async () => {
  const data = { name: tag + 'office', type: 'ENTRY', departmentIds: [department.id] }
  const reader = await Readers.createReader(data)
  await expect(Readers.createReader({ ...data, type: 'EXIT' })).rejects.toMatchObject({ statusCode: 409 })
  expect((await Readers.getReader(reader.id)).name).toBe(tag + 'office')
  expect((await Readers.getAllReaders()).count).toBeGreaterThanOrEqual(3)
  await Readers.deleteReader(reader.id)
  const key = tag + 'no-reader'
  await Cards.assignCard(await employed(), key)
  await expect(Attendance.registerAttendance(key, reader.id, Date.now())).rejects.toMatchObject({ statusCode: 404 })
})
test('I-DB: Warsaw shift, paid break, extra minutes and monthly report agree', async () => {
  const id = await employed()
  const key = tag + 'shift'
  await Cards.assignCard(id, key)
  const day = '2026-02-10'
  for (const [reader, time] of [[entry, '06:00'], [exit, '10:00'], [entry, '10:20'], [exit, '14:05']]) {
    const stamp = Date.parse(day + 'T' + time + ':00Z')
    const row = await Attendance.registerAttendance(key, reader.id, stamp)
    expect(row.timestamp.getTime()).toBe(stamp)
    expect(row.metadata.action).toBe(reader === entry ? 'ENTRY' : 'EXIT')
  }
  expect(await Attendance.calculateWorkHours(id, day)).toMatchObject({ entry: '07:00', exit: '15:05', hoursWorked: 8, minutesWorked: 0 })
  const norm = await Attendance.calculateMonthlyNorm(id, 2026, 2)
  const report = await Attendance.getMonthlyReport(id, 2026, 2)
  expect(report.totalWorkedHours).toBe(8)
  expect(report.requiredMonthlyHours).toBe(norm.requiredMonthlyHours)
  expect(report.requiredMonthlyMinutes).toBe(norm.requiredMonthlyMinutes)
})
test('I-DB: deleted punch excluded from monthly totals', async () => {
  const id = await employed()
  const key = tag + 'edit'
  await Cards.assignCard(id, key)
  await Attendance.registerAttendance(key, entry.id, Date.parse('2026-02-11T08:00:00Z'))
  const hit = await Attendance.registerAttendance(key, exit.id, Date.parse('2026-02-11T12:00:00Z'))
  expect((await Attendance.getMonthlyReport(id, 2026, 2)).totalWorkedHours).toBe(4)
  await Attendance.deleteAttendance(hit.id)
  expect((await Attendance.getMonthlyReport(id, 2026, 2)).totalWorkedHours).toBe(0)
})
test('I-DB: new part-time assignment closes previous record exactly the day before', async () => {
  const id = await employed()
  const half = await Jobs.createEmploymentType(tag + 'part', 4, 0)
  expect((await Jobs.getEmploymentTypeById(half.id)).workingHours).toBe(4)
  expect((await Jobs.getEmploymentTypes()).employmentTypes.some(x => x.id === half.id)).toBe(true)
  await Jobs.assignEmploymentToEmployee(id, half.id, new Date('2026-02-16'))
  const records = await prisma.employmentRecord.findMany({ where: { employeeId: id }, orderBy: { startDate: 'asc' } })
  expect(records).toHaveLength(2)
  expect(records[0].endDate.toISOString().slice(0, 10)).toBe('2026-02-15')
  expect((await Attendance.calculateDailyNorm(id, new Date('2026-02-13'))).requiredHours).toBe(8)
  expect((await Attendance.calculateDailyNorm(id, new Date('2026-02-16'))).requiredHours).toBe(4)
  await expect(Jobs.assignEmploymentToEmployee(id, full.id, new Date('2026-02-16'))).rejects.toMatchObject({ statusCode: 409 })
})
test('I-DB: invalid employment dates or missing type leave no records', async () => {
  const { id } = await person()
  await expect(Jobs.assignEmploymentToEmployee(id, full.id, new Date('2026-02-15'), new Date('2026-02-14'))).rejects.toMatchObject({ statusCode: 400 })
  await expect(Jobs.assignEmploymentToEmployee(id, missing, new Date('2026-02-15'))).rejects.toMatchObject({ statusCode: 404 })
  expect(await Jobs.getEmployeeEmployment(id)).toBeNull()
})
test('I-DB: preferred start time cannot overwrite its own history', async () => {
  const id = await employed()
  const day = new Date('2026-02-03')
  await Schedule.setPreferredWorkingHours(id, '08:00', day)
  await expect(Schedule.setPreferredWorkingHours(id, '09:00', day)).rejects.toMatchObject({ statusCode: 409 })
  await Schedule.setPreferredWorkingHours(id, '07:30', new Date('2026-03-01'))
  expect((await Schedule.getPreferredWorkingHours(id)).startTime).toBe('07:30')
})
test('I-DB: without active employment, neither request nor direct leave is allowed', async () => {
  const { id } = await person()
  for (const work of [Leaves.requestForLeave, Leaves.addLeave])
    await expect(work(id, '2026-02-10', '2026-02-12', vacation)).rejects.toMatchObject({ statusCode: 403 })
})
test('I-DB: future employment does not authorize earlier leave', async () => {
  const id = await employed('2026-05-01')
  await expect(Leaves.requestForLeave(id, '2026-02-10', '2026-02-12', vacation)).rejects.toMatchObject({ statusCode: 403 })
})
test('I-DB: leave approval blocks overlapping dates and affects working time', async () => {
  const id = await employed()
  const item = await Leaves.requestForLeave(id, '2026-02-10', '2026-02-11', vacation)
  expect(item.isApproved).toBe(false)
  await expect(Leaves.addLeave(id, '2026-02-11', '2026-02-12', vacation)).rejects.toMatchObject({ statusCode: 409 })
  expect((await Leaves.approveLeave(item.id)).isApproved).toBe(true)
  expect((await Leaves.getById(item.id)).isApproved).toBe(true)
  await expect(Leaves.disapproveLeave(item.id)).rejects.toMatchObject({ statusCode: 404 })
  expect((await Leaves.getLeaveForDate(id, '2026-02-11')).id).toBe(item.id)
  expect((await Attendance.getMonthlyReport(id, 2026, 2)).totalLeaveHours).toBe(16)
})
test('I-DB: rejected leave frees dates for a new application', async () => {
  const id = await employed()
  const first = await Leaves.requestForLeave(id, '2026-02-12', '2026-02-13', vacation)
  await Leaves.disapproveLeave(first.id)
  await expect(Leaves.approveLeave(first.id)).rejects.toMatchObject({ statusCode: 404 })
  const second = await Leaves.addLeave(id, '2026-02-12', '2026-02-13', LeaveTypes.BEREAVEMENT, 'test')
  expect(second).toMatchObject({ isApproved: true, reason: 'test' })
  expect((await Leaves.getEmployeeLeavesForMonth(id, 2026, 2)).map(x => x.id)).toContain(second.id)
})
test('I-DB: holiday appears in its month and disappears after removal', async () => {
  const holiday = await Holidays.addHoliday(tag, '2026-02-18', false)
  const ids = async () => (await Holidays.getHolidaysForMonth(2026, 2)).map(x => x.id)
  expect(await ids()).toContain(holiday.id)
  await Holidays.deleteHoliday(holiday.id)
  expect(await ids()).not.toContain(holiday.id)
})
test.each([8, 4])('I-DB: daily norm, punches and monthly report agree for a %i-hour shift', async hours => {
  const id = await employed()
  const day = '2026-03-10'
  if (hours === 4) {
    const half = await Jobs.createEmploymentType(tag + 'half', 4, 0)
    await Jobs.assignEmploymentToEmployee(id, half.id, new Date(day))
  }
  await Schedule.setPreferredWorkingHours(id, '07:15', new Date(day))
  const key = tag + 'norm' + hours
  await Cards.assignCard(id, key)
  const start = Date.parse(day + 'T06:15:00Z')
  await Attendance.registerAttendance(key, entry.id, start)
  await Attendance.registerAttendance(key, exit.id, start + hours * 3600000)

  const daily = await Attendance.calculateDailyNorm(id, new Date(day))
  expect(daily).toMatchObject({
    adjustedStartTime: '07:15', adjustedEndTime: (7 + hours) + ':15:00',
    requiredHours: hours, requiredMinutes: 0,
  })
  expect((await Attendance.calculateWorkHours(id, day)).missingMinutes).toBe(0)
  const monthly = await Attendance.calculateMonthlyNorm(id, 2026, 3)
  const report = await Attendance.getMonthlyReport(id, 2026, 3)
  const date = new Date(day).toLocaleDateString('pl-PL', { timeZone: 'UTC' })
  expect(monthly.days[date].requiredMinutes).toBe(hours * 60)
  expect(report.reportData.find(row => row.date === date)).toMatchObject({
    requiredHours: hours, requiredMinutes: 0, workedHours: hours, workedMinutes: 0,
  })
  expect(report.requiredMonthlyHours).toBe(monthly.requiredMonthlyHours)
  expect(report.requiredMonthlyMinutes).toBe(monthly.requiredMonthlyMinutes)
})
