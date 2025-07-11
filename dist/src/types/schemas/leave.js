"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GetRemainingLeaveForEmployeeSchema = exports.UpdateLeaveSchema = exports.RemoveLeaveSchema = exports.GetLeaveByIdSchema = exports.GetLeavesForEmployeeSchema = exports.AddLeaveSchema = void 0;
const zod_1 = require("zod");
exports.AddLeaveSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee id must be string" })
        .uuid("Employee id must be uuid"),
    date: zod_1.z
        .string({ message: "Date must be string" })
        .min(10, "Start date it too short")
        .max(10, "Start Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid start date format, expected: YYYY-MM-DD"),
    hours: zod_1.z
        .number({ message: "Hours of leave must be number" })
        .min(1, "Minimum hours is 1")
        .max(24, "Maximum hours is 24"),
});
exports.GetLeavesForEmployeeSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee id must be string" })
        .uuid("Employee id must be UUID"),
    startDate: zod_1.z
        .string({ message: "Date must be string" })
        .min(10, "Start date it too short")
        .max(10, "Start Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid start date format, expected: YYYY-MM-DD"),
    endDate: zod_1.z
        .string({ message: "Date must be string" })
        .min(10, "Start date it too short")
        .max(10, "Start Date is too long")
        .regex(new RegExp(/^(?:\d{4})-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/), "Invalid start date format, expected: YYYY-MM-DD"),
});
exports.GetLeaveByIdSchema = zod_1.z.object({
    leaveId: zod_1.z
        .string({ message: "Leave ID is required" })
        .uuid("Leave ID must be UUID"),
});
exports.RemoveLeaveSchema = zod_1.z.object({
    leaveId: zod_1.z
        .string({ message: "Leave id must be string" })
        .uuid("Leave id must be UUID"),
});
exports.UpdateLeaveSchema = zod_1.z.object({
    leaveId: zod_1.z
        .string({ message: "Leave id must be string" })
        .uuid("Leave id must be UUID"),
    hours: zod_1.z
        .number({ message: "Hours must be number" })
        .min(1, "Minimum hours is 1")
        .max(24, "Maximum hours is 24"),
});
exports.GetRemainingLeaveForEmployeeSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee id must be string" })
        .uuid("Employee id must be UUID"),
});
