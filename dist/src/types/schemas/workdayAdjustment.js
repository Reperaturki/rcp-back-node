"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteAdjustmentSchema = exports.CreateAdjustmentSchema = exports.GetAdjustmentByIdSchema = exports.GetAdjustmentsByMonthSchema = exports.GetAllAdjustmentsSchema = void 0;
const zod_1 = require("zod");
exports.GetAllAdjustmentsSchema = zod_1.z.object({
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
exports.GetAdjustmentsByMonthSchema = zod_1.z.object({
    year: zod_1.z.number({ message: "Year must be number" }),
    month: zod_1.z
        .number({ message: "Month must be number" })
        .min(1, "Month must be greater or equal 1")
        .max(12, "Month must be less or equal 12"),
});
exports.GetAdjustmentByIdSchema = zod_1.z.object({
    adjustmentId: zod_1.z
        .string({ message: "Adjustment ID is required" })
        .uuid("Adjustment ID must be UUID"),
});
exports.CreateAdjustmentSchema = zod_1.z.object({
    date: zod_1.z
        .string({ message: "Date is required" })
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
    type: zod_1.z
        .string({ message: "Type must be string" })
        .refine((type) => type === "EARLY_END" || "LATE_START", {
        message: "Type must be either 'EARLY_END' or 'LATE_START'",
    }),
    time: zod_1.z
        .string()
        .min(5, "Time is too short")
        .max(5, "Time is too long")
        .regex(new RegExp(/^(?:\d{2}):(?:\d{2})/), "Invalid time format, expexted: HH:mm (24hour clock)"),
    reason: zod_1.z.string().optional(),
});
exports.DeleteAdjustmentSchema = zod_1.z.object({
    id: zod_1.z.string({ message: "Id must be string" }).uuid("Id must be uuid"),
});
