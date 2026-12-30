import { parseDate } from '@internationalized/date';

export const attendanceZone = 'Europe/Warsaw';

export function attendanceRange(firstDay: string, months = 0) {
    const start = parseDate(firstDay);
    const end = start.add(months ? { months } : { days: 1 });
    return { gte: start.toDate(attendanceZone), lt: end.toDate(attendanceZone) };
}

type Reading = { timestamp: Date; metadata: unknown; travelMinutes: number | null };

export function adjustedTimestamp(record: Reading) {
    if (!record.travelMinutes) return record.timestamp;
    const action = (record.metadata as { action?: string } | null)?.action;
    const offset = action === 'EXIT' ? -record.travelMinutes : record.travelMinutes;
    return new Date(record.timestamp.getTime() + offset * 60000);
}

export function withAdjustedTimestamp<T extends Reading>(record: T) {
    return { ...record, adjustedTimestamp: adjustedTimestamp(record) };
}

export function calculateMinutes(records: Reading[], allowance: number) {
    let firstExit: number | undefined;
    let breaks = 0;
    let travelMinutes = 0;
    for (const { timestamp, metadata, travelMinutes: travel } of records) {
        travelMinutes += travel ?? 0;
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
    // Płatna przerwa obejmuje tylko rzeczywiste przerwy. Każdy dojazd odliczamy w całości.
    const worked = Math.max(0, Math.round(elapsed) - overBreak - travelMinutes);
    return { breaks, overBreak, travelMinutes, worked };
}
