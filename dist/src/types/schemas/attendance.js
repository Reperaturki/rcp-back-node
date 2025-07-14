"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetAttendanceForDateSchema = exports.GenerateMonthlyReportSchema = exports.GetMonthlySummarySchema = exports.GetMonthlyNormSchema = exports.CalculateDaliyNormSchema = exports.CalculateWorkHoursSchema = exports.GetMonthlyAttendanceForEmployeeSchema = exports.GetAttendanceSchema = exports.DeleteAttendanceSchema = exports.RegisterAttendanceSchema = void 0;
const zod_1 = require("zod");
exports.RegisterAttendanceSchema = zod_1.z.object({
    cardKey: zod_1.z.string().min(1, "Card key is required"),
    readerId: zod_1.z.string().uuid("Reader ID must be UUID format"),
    dateTimeRead: zod_1.z.number(),
});
exports.DeleteAttendanceSchema = zod_1.z.object({
    attendanceId: zod_1.z.string().uuid("Attendance ID must be UUID format"),
});
exports.GetAttendanceSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID format"),
    limit: zod_1.z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(zod_1.z.number().min(50, "Minimal limit is 50").max(200, "Maximal limit is 200"))
        .optional(),
    offset: zod_1.z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(zod_1.z.number().min(0, "Minimal offset is 0"))
        .optional(),
    orderBy: zod_1.z.string().optional(),
    sort: zod_1.z.string().optional(),
});
exports.GetMonthlyAttendanceForEmployeeSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID format"),
    year: zod_1.z
        .string()
        .regex(new RegExp(/^(?:\d{4})/), "Invalid year format, must have four digits"),
    month: zod_1.z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), "Invalid month format, must have two digits"),
    limit: zod_1.z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(zod_1.z.number().min(50, "Minimal limit is 50").max(200, "Maximum limit is 200"))
        .optional(),
    offset: zod_1.z
        .string()
        .optional()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(zod_1.z.number().min(0, "Minimal offset is 0"))
        .optional(),
    orderBy: zod_1.z.string().optional(),
    sort: zod_1.z.string().optional(),
});
exports.CalculateWorkHoursSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID format"),
    date: zod_1.z
        .string()
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
});
exports.CalculateDaliyNormSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID format"),
    date: zod_1.z
        .string()
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
});
exports.GetMonthlyNormSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be a string"),
    year: zod_1.z
        .string()
        .regex(new RegExp(/^(?:\d{4})/), "Invalid year format, must have four digits"),
    month: zod_1.z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), "Invalid month format, must have two digits"),
});
exports.GetMonthlySummarySchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be string"),
    startDate: zod_1.z
        .string()
        .min(10, "Start date it too short")
        .max(10, "Start Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid start date format, expected: YYYY-MM-DD"),
    endDate: zod_1.z
        .string()
        .min(10, "End date it too short")
        .max(10, "End Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid end date format, expected: YYYY-MM-DD"),
});
exports.GenerateMonthlyReportSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be a string"),
    year: zod_1.z
        .string()
        .regex(new RegExp(/^(?:\d{4})/), "Invalid year format, must have four digits"),
    month: zod_1.z
        .string()
        .regex(new RegExp(/^(?:0[1-9]|1[0-2])/), "Invalid month format, must have two digits"),
});
exports.GetAttendanceForDateSchema = zod_1.z.object({
    date: zod_1.z
        .string({ message: "Date is required" })
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
});
