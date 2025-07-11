"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetPreferredWorkingHoursSchema = exports.SetPreferredWorkingHoursSchema = exports.GetEmployeeEmploymentSchema = exports.GetEmploymentTypeByIdSchema = exports.GetAllEmploymentTypesSchema = exports.UnassignEmploymentSchema = exports.AssignEmploymentSchema = exports.DeleteEmploymentTypeSchema = exports.CreateEmploymentTypeSchema = void 0;
const zod_1 = require("zod");
exports.CreateEmploymentTypeSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Employment type name is required"),
    workingHours: zod_1.z.number({ message: "Working hours must a nuber" }),
    breakTimeMinutes: zod_1.z.number({
        message: "Break time minutes must be a number",
    }),
});
exports.DeleteEmploymentTypeSchema = zod_1.z.object({
    employmentId: zod_1.z.string().uuid("Employment type ID must be UUID"),
});
exports.AssignEmploymentSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee ID is required" })
        .uuid("Employee ID must be UUID"),
    employmentTypeId: zod_1.z
        .string({ message: "Employment type ID is required" })
        .uuid("Employment type ID must be UUID"),
    startDate: zod_1.z
        .string({ message: "Start date is required" })
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
    endDate: zod_1.z.union([
        zod_1.z
            .string()
            .regex(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, "Invalid date format, expected: YYYY-MM-DD"),
        zod_1.z.literal(null),
    ]),
});
exports.UnassignEmploymentSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee ID is required" })
        .uuid("Employee ID must be UUID"),
    employmentTypeId: zod_1.z
        .string({ message: "Employment type ID is required" })
        .uuid("Employment type ID must be UUID"),
});
exports.GetAllEmploymentTypesSchema = zod_1.z.object({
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
exports.GetEmploymentTypeByIdSchema = zod_1.z.object({
    employmentTypeId: zod_1.z
        .string({ message: "Employment type ID is required" })
        .uuid("Employment type ID is required"),
});
exports.GetEmployeeEmploymentSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("EmployeeId must be UUID"),
});
exports.SetPreferredWorkingHoursSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("EmployeeId must be UUID"),
    startTime: zod_1.z
        .string()
        .min(5, "Start time is too short")
        .max(5, "Start time is too long")
        .regex(new RegExp(/^(?:\d{2}):(?:\d{2})/), "Invalid start time format, expexted: HH:mm (24hour clock)"),
    startDate: zod_1.z
        .string({ message: "Start date is required" })
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
    endDate: zod_1.z.union([
        zod_1.z
            .string()
            .regex(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/, "Invalid date format, expected: YYYY-MM-DD"),
        zod_1.z.literal(null),
    ]),
});
exports.GetPreferredWorkingHoursSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("EmployeeId must be UUID"),
});
