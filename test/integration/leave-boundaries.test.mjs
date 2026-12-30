import { test, expect, beforeAll, afterAll } from 'vitest'
import { prisma } from '../../src/config/database'
import { redisClient } from '../../src/config/redis'
import { AttendanceService as Attendance } from '../../src/modules/attendance/services/AttendanceService'
import { EmployeeService as Employees } from '../../src/modules/employee/services/EmployeeService'
import { CardReaderService as Readers } from '../../src/modules/cardReader/services/CardReaderService'
import { EmploymentService as Jobs } from '../../src/modules/employment/services/EmploymentService'
import { PreferredWorkingHoursService as Schedule } from '../../src/modules/employment/services/PreferredWorkingHoursService'
import { LeaveService as Leaves } from '../../src/modules/leave/services/LeaveService'
import { SpecialWorkdayAdjustmentService as Adjustments } from '../../src/modules/workdayAdjustment/services/SpecialWorkdayAdjustmentService'
import { LeaveStatuses as Status } from '../../src/constants/leaveStatus'
import { LeaveTypes } from '../../src/constants/leaveTypes'
const tag = 'lab' + Date.now().toString(36)
let department, full, entry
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
  entry = await Readers.createReader(tag + 'in', 'ENTRY')
})
afterAll(async () => {
  if (redisClient.isOpen) await redisClient.quit()
  await prisma.$disconnect()
})
const dayKey = date => new Date(date).toLocaleDateString('pl-PL', { timeZone: 'UTC' })
const day = '2026-03-10'
const next = '2026-03-11'
const stopWork = async (employeeId, endDate) => {
  const change = await prisma.employmentRecord.updateMany({ where: { employeeId }, data: { endDate: new Date(endDate) } })
  expect(change.count).toBe(1)
}
test('I-DB: data zakończenia zatrudnienia pokrywa cały ostatni dzień, kolejny dzień jest odrzucony', async () => {
  const id = await employed()
  await stopWork(id, day + 'T23:59:59.999Z')
  const last = await Leaves.requestForLeave(id, day, day, vacation)
  expect(last.startDate.toISOString().slice(0,10)).toBe(day)
  await expect(Leaves.requestForLeave(id, next, next, vacation)).rejects.toMatchObject({ statusCode: 403 })
})
test('I-DB: obie daty graniczne etatu zapisanego o północy należą do okresu zatrudnienia', async () => {
  const { id } = await person()
  await Jobs.assignEmploymentToEmployee(id, full.id, new Date(day), new Date(next))
  const item = await Leaves.requestForLeave(id, day, next, vacation)
  expect((await Leaves.approveLeave(item.id)).isApproved).toBe(true)
})
test('I-DB: zmiana wymiaru etatu bez przerwy pozwala na jeden urlop przez oba okresy', async () => {
  const id = await employed()
  const half = await Jobs.createEmploymentType(tag + 'half', 4, 0)
  await Jobs.assignEmploymentToEmployee(id, half.id, new Date('2026-04-01'))
  const item = await Leaves.requestForLeave(id, '2026-03-30', '2026-04-03', vacation)
  expect((await Leaves.approveLeave(item.id)).isApproved).toBe(true)
  expect((await Attendance.getMonthlyReport(id, 2026, 3)).totalLeaveHours).toBe(16)
  expect((await Attendance.getMonthlyReport(id, 2026, 4)).totalLeaveHours).toBe(12)
})
test('I-DB: przerwa w zatrudnieniu przez weekend wymaga osobnych urlopów', async () => {
  const { id } = await person()
  const friday = '2026-03-13'
  const monday = '2026-03-16'
  await Jobs.assignEmploymentToEmployee(id, full.id, new Date(day), new Date(friday))
  await Jobs.assignEmploymentToEmployee(id, full.id, new Date(monday))
  await expect(Leaves.requestForLeave(id, friday, monday, vacation)).rejects.toMatchObject({ statusCode: 403 })
  const item = await Leaves.addLeave(id, friday, friday, vacation)
  await expect(Leaves.updateLeaveAdmin(item.id, friday, monday, vacation, Status.APPROVED))
    .rejects.toMatchObject({ statusCode: 403 })
  expect((await Leaves.getById(item.id)).endDate).toEqual(item.endDate)
  expect((await Leaves.addLeave(id, monday, monday, vacation)).isApproved).toBe(true)
})
test('I-DB: dodanie zatwierdzonego urlopu nie może obejmować dnia przed początkiem etatu', async () => {
  const id = await employed(next)
  await expect(Leaves.addLeave(id, day, next, vacation)).rejects.toMatchObject({ statusCode: 403 })
  expect(await prisma.leave.count({ where: { employeeId: id } })).toBe(0)
})
test('I-DB: przy akceptacji po skróceniu umowy następuje ponowna walidacja', async () => {
  const id = await employed()
  const pending = await Leaves.requestForLeave(id, day, next, vacation)
  await stopWork(id, day + 'T23:59:59.999Z')
  await expect(Leaves.approveLeave(pending.id)).rejects.toMatchObject({ statusCode: 403 })
  expect((await Leaves.getById(pending.id)).isApproved).toBe(false)
})
test('I-DB: po przesunięciu początku etatu akceptacja wcześniejszego urlopu jest blokowana', async () => {
  const id = await employed()
  const item = await Leaves.requestForLeave(id, day, next, vacation)
  await prisma.employmentRecord.updateMany({ where: { employeeId: id }, data: { startDate: new Date(next) } })
  await expect(Leaves.approveLeave(item.id)).rejects.toMatchObject({ statusCode: 403 })
  expect(await Leaves.getById(item.id)).toMatchObject({ isApproved: false, rejectedAt: null })
})
test('I-DB: ponowne otwarcie odrzuconego wniosku sprawdza aktualność etatu', async () => {
  const id = await employed()
  const item = await Leaves.requestForLeave(id, day, next, vacation)
  await Leaves.disapproveLeave(item.id)
  await stopWork(id, '2026-03-01T23:59:59.999Z')
  await expect(Leaves.updateLeaveAdmin(item.id, day, next, vacation, Status.PENDING)).rejects.toMatchObject({ statusCode: 403 })
  expect((await prisma.leave.findUnique({ where: { id: item.id } })).rejectedAt).toBeTruthy()
})
test('I-DB: zmiana typu usuwa niedotyczący już powód, oczekujący wniosek nie obniża normy', async () => {
  const id = await employed()
  const item = await Leaves.addLeave(id, day, day, LeaveTypes.BEREAVEMENT, 'syntetyczny')
  const pending = await Leaves.updateLeaveAdmin(item.id, day, day, vacation, Status.PENDING)
  expect(pending).toMatchObject({ reason: null, isApproved: false, type: vacation })
  expect((await Attendance.calculateMonthlyNorm(id, 2026, 3)).days[dayKey(day)].leaveMinutes).toBe(0)
})
test('I-DB: edycja bez zmiany daty nie przesuwa końca urlopu po przejściu na czas letni', async () => {
  const id = await employed()
  const when = '2026-03-30'
  const item = await Leaves.requestForLeave(id, when, when, vacation)
  const updated = await Leaves.updateLeaveAdmin(item.id, when, when, vacation, Status.APPROVED)
  expect(updated.startDate.toISOString()).toBe(when + 'T00:00:00.000Z')
  expect(updated.endDate.toISOString()).toBe(when + 'T23:59:59.999Z')
  expect(updated.endDate.toISOString()).toEqual(item.endDate.toISOString())
})
test('I-DB: urlop przez granicę miesięcy obniża normę każdego dnia dokładnie raz', async () => {
  const id = await employed()
  await Leaves.addLeave(id, '2026-03-31', '2026-04-01', vacation)
  for (const month of [3,4]) {
    expect(await Leaves.getEmployeeLeavesForMonth(id, 2026, month)).toHaveLength(1)
    expect((await Attendance.getMonthlyReport(id, 2026, month)).totalLeaveHours).toBe(8)
  }
  expect(await Leaves.getEmployeeLeavesForMonth(id, 2026, 5)).toHaveLength(0)
})
test('I-DB: obcy identyfikator i status spoza słownika nie tworzą wniosku', async () => {
  await expect(Leaves.updateLeaveAdmin(missing, day, next, vacation, Status.PENDING)).rejects.toMatchObject({ statusCode: 404 })
  await expect(Leaves.updateLeaveAdmin(missing, day, next, vacation, 'OTHER')).rejects.toMatchObject({ statusCode: 409 })
})
test('I-DB: równoczesne wnioski na ten sam dzień nie dublują aktywnego urlopu', async () => {
  const id = await employed()
  const result = await Promise.allSettled([1, 2].map(() => Leaves.requestForLeave(id, day, day, vacation)))
  expect(result.filter(item => item.status === 'fulfilled')).toHaveLength(1)
  expect(result.find(item => item.status === 'rejected').reason).toMatchObject({ statusCode: 409 })
  expect(await prisma.leave.count({ where: { employeeId: id, rejectedAt: null } })).toBe(1)
})
test('I-DB: przywrócenie wniosku i dodanie urlopu na wspólny dzień nie mogą jednocześnie się udać', async () => {
  const id = await employed()
  const item = await Leaves.requestForLeave(id, day, next, vacation)
  await Leaves.disapproveLeave(item.id)
  const result = await Promise.allSettled([
    Leaves.updateLeaveAdmin(item.id, day, next, vacation, Status.PENDING),
    Leaves.addLeave(id, next, '2026-03-12', LeaveTypes.BEREAVEMENT, 'syntetyczny'),
  ])
  expect(result.filter(row => row.status === 'fulfilled')).toHaveLength(1)
  expect(result.find(row => row.status === 'rejected').reason).toMatchObject({ statusCode: 409 })
  expect(await prisma.leave.count({ where: { employeeId: id, rejectedAt: null } })).toBe(1)
})
// Hipoteza biznesowa do uzgodnienia: korekta oznacza godzinę zegarową względem planu 08:00–16:00.
test('I-DB: skrócenie zmiany do 13:30 nie podnosi normy ponad etat i zachowuje pół godziny', async () => {
  const id = await employed()
  await Schedule.setPreferredWorkingHours(id, '08:00', new Date('2026-02-01'))
  const a = await Adjustments.createAdjustment(day, 'EARLY_END', '13:30', tag)
  try {
    const daily = await Attendance.calculateDailyNorm(id, new Date(day))
    const monthly = await Attendance.calculateMonthlyNorm(id, 2026, 3)
    expect(daily.adjustedEndTime).toMatch(/^13:30/)
    expect(monthly.days[dayKey(day)].requiredMinutes).toBe(330)
  } finally { await Adjustments.deleteAdjustment(a.id) }
})
test('I-DB: rozpoczęcie o 09:15 przy końcu o 16:00 zachowuje 405 minut', async () => {
  const id = await employed()
  await Schedule.setPreferredWorkingHours(id, '08:00', new Date('2026-02-01'))
  const a = await Adjustments.createAdjustment(next, 'LATE_START', '09:15', tag)
  try {
    const daily = await Attendance.calculateDailyNorm(id, new Date(next))
    expect(daily.adjustedStartTime).toBe('09:15')
    expect((await Attendance.calculateMonthlyNorm(id, 2026, 3)).days[dayKey(next)].requiredMinutes).toBe(405)
  } finally { await Adjustments.deleteAdjustment(a.id) }
})
test('I-DB: odczyt niezarejestrowanej karty zachowuje czas urządzenia przy opóźnieniu transmisji', async () => {
  const key = tag + 'offline'
  const stamp = Date.parse('2026-03-29T01:05:00Z')
  await expect(Attendance.registerAttendance(key, entry.id, stamp)).rejects.toMatchObject({ statusCode: 404 })
  const hits = (await Attendance.getUnregisteredCardReads()).filter(row => row.cardKey === key)
  expect(hits).toEqual([{ cardKey: key, timestamp: stamp, readerId: entry.id, reason: 'CARD_NOT_FOUND' }])
})
test('I-DB: Redis z ponad 200 zdarzeniami pomija uszkodzony wpis i sortuje po czasie', async () => {
  const keys = Array.from({ length: 205 }, (_, i) => 'unregistered_card:' + tag + ':' + i)
  const tx = redisClient.multi()
  keys.forEach((key, i) => tx.set(key, i === 1 ? '{' : JSON.stringify({ cardKey: tag, timestamp: i }), { expiration: { type: 'EX', value: 120 } }))
  await tx.exec()
  const rows = (await Attendance.getUnregisteredCardReads()).filter(row => row.cardKey === tag)
  expect(rows).toHaveLength(204)
  expect(rows.map(row => row.timestamp)).toEqual(Array.from({ length: 205 }, (_,i) => 204 - i).filter(i => i !== 1))
})
