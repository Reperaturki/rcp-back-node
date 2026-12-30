import { test, expect } from 'vitest'
import { attendanceRange, calculateMinutes } from '../../src/utils/attendanceTime'
import { RequestForLeaveSchema, AddLeaveSchema } from '../../src/types/schemas/leave'
import { LeaveTypes } from '../../src/constants/leaveTypes'

const request = {
  employeeId: '4c9f8289-fc91-4a46-9e45-570e5e606112',
  startDate: '2028-02-29', endDate: '2028-02-29', type: LeaveTypes.VACATION,
}
test('J: one day of leave on leap day is valid', () => {
  expect(RequestForLeaveSchema.parse(request)).toMatchObject(request)
  expect(AddLeaveSchema.safeParse(request).success).toBe(true)
})
test('J: reversed dates do not create a request', () => {
  expect(RequestForLeaveSchema.safeParse({ ...request, endDate: '2028-02-28' }).success).toBe(false)
})
test('J: reject a calendar date which would silently roll into March', () => {
  expect(RequestForLeaveSchema.safeParse({ ...request, startDate: '2026-02-30', endDate: '2026-03-04' }).success).toBe(false)
})
test('J: bereavement leave requires a reason on both entry paths', () => {
  const special = { ...request, type: LeaveTypes.BEREAVEMENT }
  for (const schema of [RequestForLeaveSchema, AddLeaveSchema]) {
    expect(schema.safeParse(special).success).toBe(false)
    expect(schema.safeParse({ ...special, reason: 'Wniosek testowy' }).success).toBe(true)
  }
})
test('J: unknown employee ID format or unknown type rejected', () => {
  expect(AddLeaveSchema.safeParse({ ...request, employeeId: '0' }).success).toBe(false)
  expect(RequestForLeaveSchema.safeParse({ ...request, type: 'unknown' }).success).toBe(false)
})

const record = (minute, action) => ({ timestamp: new Date(Date.UTC(2026, 11, 30, 6, minute)), metadata: action ? { action } : null })
test('J: December monthly range ends at Warsaw New Year, exclusive', () => {
  const { gte, lt } = attendanceRange('2026-12-01', 1)
  expect(gte.toISOString()).toBe('2026-11-30T23:00:00.000Z')
  expect(lt.toISOString()).toBe('2026-12-31T23:00:00.000Z')
})
test('J: empty shift and lone punch give no hours', () => {
  for (const records of [[], [record(0, 'ENTRY')]])
    expect(calculateMinutes(records, 15)).toEqual({ breaks: 0, overBreak: 0, travelMinutes: 0, worked: 0 })
})
test('J: repeated exit retains first timestamp and unknown metadata is neutral', () => {
  const punches = [record(0, 'ENTRY'), record(60, 'EXIT'), record(63, 'EXIT'), record(65), record(80, 'ENTRY'), record(480, 'EXIT')]
  expect(calculateMinutes(punches, 15)).toEqual({ breaks: 20, overBreak: 5, travelMinutes: 0, worked: 475 })
})
test('J: several breaks share one allowance, open final exit is not a break', () => {
  const punches = [0, 60, 67, 120, 128, 180].map((t, i) => record(t, i % 2 ? 'EXIT' : 'ENTRY'))
  expect(calculateMinutes(punches, 15)).toEqual({ breaks: 15, overBreak: 0, travelMinutes: 0, worked: 180 })
  expect(calculateMinutes(punches, 0).worked).toBe(165)
})
