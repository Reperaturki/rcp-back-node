import { test, expect } from 'vitest'
import { BulkAttendanceSchema as Schema } from '../../src/types/schemas/attendance'
const actor = '872f71f6-e277-490a-b490-3f02788aa558'
const date = '2026-02-10'
const params = (id, opts) => ({ employeeIds: [id], from: date, to: date, extendExit: false, skipEmptyDays: false, ...opts })

test('J: bulk form defaults to skipping blanks, allows 1439 minutes but no whole day or fraction', () => {
    const request = params(actor, { skipEmptyDays: undefined, minutes: 1439 })
    expect(Schema.parse(request).skipEmptyDays).toBe(true)
    for (const minutes of [0, -1, 1440, 10.5]) expect(Schema.safeParse({ ...request, minutes }).success).toBe(false)
})

test('J: selection, preview length, invalid dates and intervals are checked', () => {
    const original = params(actor)
    for (const bad of [{ employeeIds: [] }, { employeeIds: ['a'] }, { previewId: 'stale' }, { to: '2026-02-30' }, { from: '2026-02-11' }, { to: '2027-02-11' }])
        expect(Schema.safeParse({ ...original, ...bad }).success).toBe(false)
    expect(Schema.safeParse({ ...original, to: '2027-02-10' }).success).toBe(true)
})
