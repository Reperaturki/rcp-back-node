import { test, expect } from 'vitest'
import { CreateEmploymentTypeSchema } from '../../src/types/schemas/employment'
const tag = 'test-employment'

test('J: contract rejects negative hours and negative break duration', () => {
    for (const [workingHours, breakTimeMinutes] of [[-1, 0], [8, -15]])
        expect.soft(CreateEmploymentTypeSchema.safeParse({ name: tag, workingHours, breakTimeMinutes }).success).toBe(false)
})
