import { z } from 'zod';

const attendanceRange = z.object({
    from: z.string().date(),
    to: z.string().date(),
});
const validRange = ({ from, to }: z.infer<typeof attendanceRange>) =>
    from <= to && Date.parse(to) - Date.parse(from) <= 365 * 86400000;
const rangeError = 'Wybierz zakres od 1 do 366 dni.';
export const AttendanceRangeSchema = attendanceRange.refine(validRange, rangeError);
export type AttendanceRange = z.infer<typeof AttendanceRangeSchema>;

export const BulkAttendanceSchema = attendanceRange.extend({
    employeeIds: z.array(z.string().uuid()).nonempty(),
    minutes: z.number().int().positive().lt(1440).optional(),
    skipEmptyDays: z.boolean().default(true),
    extendExit: z.boolean(),
    previewId: z.string().length(64).optional(),
}).refine(validRange, rangeError);

export type BulkAttendanceRequest = z.infer<typeof BulkAttendanceSchema>;

export const RegisterAttendanceSchema = z.object({
    cardKey: z.string().min(1, 'Card key is required'),
    readerId: z.string().uuid('Reader ID must be UUID format'),
    dateTimeRead: z.number(),
});

export type RegisterAttendanceRequest = z.infer<typeof RegisterAttendanceSchema>;

export const DeleteAttendanceSchema = z.object({
    attendanceId: z.string().uuid('Attendance ID must be UUID format'),
});

export type DeleteAttendanceRequest = z.infer<typeof DeleteAttendanceSchema>;

export const GetAttendanceSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be UUID format'),
    limit: z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(z.number().min(50, 'Minimal limit is 50').max(200, 'Maximal limit is 200'))
        .optional(),

    offset: z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(z.number().min(0, 'Minimal offset is 0'))
        .optional(),
    orderBy: z.string().optional(),
    sort: z.string().optional(),
});

export type GetAttendanceRequest = z.infer<typeof GetAttendanceSchema>;

export const GetMonthlyAttendanceForEmployeeSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be UUID format'),
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
    limit: z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(z.number().min(50, 'Minimal limit is 50').max(200, 'Maximum limit is 200'))
        .optional(),

    offset: z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(z.number().min(0, 'Minimal offset is 0'))
        .optional(),
    orderBy: z.string().optional(),
    sort: z.string().optional(),
});

export type GetMonthlyAttendanceForEmployeeRequest = z.infer<
    typeof GetMonthlyAttendanceForEmployeeSchema
>;

export const CalculateWorkHoursSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be UUID format'),
    date: z
        .string()
        .min(10, 'Date it too short')
        .max(10, 'Date is too long')
        .regex(
            new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
            'Invalid date format, expected: YYYY-MM-DD',
        ),
});

export type CalculateWorkHoursRequest = z.infer<typeof CalculateWorkHoursSchema>;

export const CalculateDaliyNormSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be UUID format'),
    date: z
        .string()
        .min(10, 'Date it too short')
        .max(10, 'Date is too long')
        .regex(
            new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
            'Invalid date format, expected: YYYY-MM-DD',
        ),
});

export type CalculateDailyNormRequest = z.infer<typeof CalculateDaliyNormSchema>;

export const GetMonthlyNormSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be a string'),
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type GetMonthlyNormRequest = z.infer<typeof GetMonthlyNormSchema>;

export const GetMonthlySummarySchema = z.object({
    employeeId: z.string().uuid('Employee ID must be string'),
    startDate: z
        .string()
        .min(10, 'Start date it too short')
        .max(10, 'Start Date is too long')
        .regex(
            new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
            'Invalid start date format, expected: YYYY-MM-DD',
        ),
    endDate: z
        .string()
        .min(10, 'End date it too short')
        .max(10, 'End Date is too long')
        .regex(
            new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
            'Invalid end date format, expected: YYYY-MM-DD',
        ),
});

export type GetMonthlySummaryRequest = z.infer<typeof GetMonthlySummarySchema>;

export const MonthlyReportParamsSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be a string'),
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlyReportParams = z.infer<typeof MonthlyReportParamsSchema>;

export const MonthlyReportForEveryoneParamsSchema = z.object({
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlyReportForEveryoneParams = z.infer<typeof MonthlyReportForEveryoneParamsSchema>;

export const MonthlyAttendanceListParamsSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be a string'),
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlyAttendanceListParams = z.infer<
    typeof MonthlyAttendanceListParamsSchema
>;

export const MonthlyAttendanceListForEveryoneParamsSchema = z.object({
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlyAttendanceListForEveryoneParams = z.infer<
    typeof MonthlyAttendanceListForEveryoneParamsSchema
>;

export const GetAttendanceForDateSchema = z.object({
    date: z
        .string({ message: 'Date is required' })
        .min(10, 'Date it too short')
        .max(10, 'Date is too long')
        .regex(
            new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/),
            'Invalid date format, expected: YYYY-MM-DD',
        ),
});

export type GetAttendanceForDateRequest = z.infer<typeof GetAttendanceForDateSchema>;

export const MonthlySummaryParamsSchema = z.object({
    employeeId: z.string().uuid('Employee ID must be a string'),
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlySummaryParams = z.infer<typeof MonthlySummaryParamsSchema>;

export const MonthlySummaryForEveryoneParamsSchema = z.object({
    year: z.string().regex(new RegExp(/^(?:\d{4})/), 'Invalid year format, must have four digits'),
    month: z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), 'Invalid month format, must have two digits'),
});

export type MonthlySummaryForEveryoneParams = z.infer<
    typeof MonthlySummaryForEveryoneParamsSchema
>;
