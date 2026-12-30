import { test, vi } from 'vitest';
import assert from 'node:assert/strict';

const { prisma, redisClient } = vi.hoisted(() => ({ prisma: {}, redisClient: {} }));
vi.mock('../../src/config/database', () => ({ prisma }));
vi.mock('../../src/config/redis', () => ({ redisClient }));
vi.mock('../../src/config/logger', () => ({ logger: {} }));
vi.mock('../../src/modules/notification/services/EmailService', () => ({ EmailService: {} }));

test('Eksport Optima zachowuje arkusz, dziewięć kolumn i tekst zamiast formuł', async () => {
    const { LeaveService } = await import('../../src/modules/leave/services/LeaveService');
    const { default: PizZip } = await import('pizzip');
    prisma.leave = { findMany: async () => [{
        employee: { firstName: 'Anna', lastName: 'Łącka' }, type: 'VACATION',
        startDate: new Date('2026-03-29T12:00Z'), endDate: new Date('2026-03-31T12:00Z'),
        reason: '=1+1',
    }] };
    const { stream, fileName } = await LeaveService.generateMonthlyReportOptimaXLSX(2026, 3);
    const chunks = [];
    for await (const chunk of stream) chunks.push(chunk);
    const zip = new PizZip(Buffer.concat(chunks));
    assert.equal(fileName, 'monthly_leave_report_OPTIMA_2026_3.xlsx');
    assert.match(zip.file('xl/workbook.xml').asText(), /name="Nieobecnosci"/);
    const sheet = zip.file('xl/worksheets/sheet1.xml').asText();
    assert.match(sheet, /r="I2"/);
    assert.doesNotMatch(sheet, /<f[ >]/);
    const strings = zip.file('xl/sharedStrings.xml').asText();
    for (const value of ['Kod', 'Urlop_na_zadanie', 'ŁĄCKA ANNA', '2026-03-29', '=1+1']) {
        assert.ok(strings.includes(value));
    }
});
