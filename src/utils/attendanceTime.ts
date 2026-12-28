import { parseDate } from '@internationalized/date';

export const attendanceZone = 'Europe/Warsaw';

export function attendanceRange(firstDay: string, months = 0) {
    const start = parseDate(firstDay);
    const end = start.add(months ? { months } : { days: 1 });
    return { gte: start.toDate(attendanceZone), lt: end.toDate(attendanceZone) };
}

export function calculateMinutes(
    records: { timestamp: Date; metadata: unknown }[],
    allowance: number,
) {
    let firstExit: number | undefined;
    let breaks = 0;
    for (const { timestamp, metadata } of records) {
        const action = (metadata as { action?: string } | null)?.action;
        if (action === 'EXIT') {
            firstExit ??= timestamp.getTime();
        } else if (action === 'ENTRY' && firstExit !== undefined) {
            breaks += Math.max(0, Math.round((timestamp.getTime() - firstExit) / 60000));
            firstExit = undefined;
        }
    }

    const elapsed = records.length < 2 ? 0 :
        (records[records.length - 1].timestamp.getTime() - records[0].timestamp.getTime()) / 60000;
    const overBreak = Math.max(0, breaks - allowance);
    return { breaks, overBreak, worked: Math.max(0, Math.round(elapsed - overBreak)) };
}
