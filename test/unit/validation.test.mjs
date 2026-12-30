import { test, expect } from 'vitest'
import { CreateAdjustmentSchema } from '../../src/types/schemas/workdayAdjustment'
import { CreateEmploymentTypeSchema } from '../../src/types/schemas/employment'
const tag = 'test-workday'

test('J: adjustment type must be EARLY_END or LATE_START', () => {
    const input = { date: '2026-04-10', time: '09:00', reason: tag, type: 'EARLY_END' }
    expect(CreateAdjustmentSchema.safeParse(input).success).toBe(true)
    expect(CreateAdjustmentSchema.safeParse({ ...input, type: 'UNRECOGNIZED' }).success).toBe(false)
})

test('J: contract rejects negative hours and negative break duration', () => {
    for (const [workingHours, breakTimeMinutes] of [[-1, 0], [8, -15]])
        expect.soft(CreateEmploymentTypeSchema.safeParse({ name: tag, workingHours, breakTimeMinutes }).success).toBe(false)
})
