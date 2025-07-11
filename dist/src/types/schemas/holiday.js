"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteHolidaySchema = exports.GetHolidaysSchema = exports.AddHolidaySchema = void 0;
const zod_1 = require("zod");
exports.AddHolidaySchema = zod_1.z.object({
    name: zod_1.z.string({ message: "Holiday name is required" }),
    date: zod_1.z
        .string({ message: "Date is required" })
        .min(10, "Date it too short")
        .max(10, "Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid date format, expected: YYYY-MM-DD"),
    isFixed: zod_1.z.boolean(),
});
exports.GetHolidaysSchema = zod_1.z.object({
    year: zod_1.z
        .string()
        .transform((val) => (val !== undefined ? Number(val) : undefined))
        .pipe(zod_1.z
        .number({ message: "Year must be a number" })
        .int({ message: "Year must be integer" })),
});
exports.DeleteHolidaySchema = zod_1.z.object({
    id: zod_1.z
        .string({ message: "Holiday id must be string" })
        .uuid("Holiday id must be UUID"),
});
