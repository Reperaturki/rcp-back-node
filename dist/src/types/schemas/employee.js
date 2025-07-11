"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteEmployeeSchema = exports.UpdateEmployeeSchema = exports.CreateEmployeeSchema = exports.GetOneEmployeeSchema = exports.GetAllEmployeesSchema = void 0;
const zod_1 = require("zod");
exports.GetAllEmployeesSchema = zod_1.z.object({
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
exports.GetOneEmployeeSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("Employee ID must be UUID"),
});
exports.CreateEmployeeSchema = zod_1.z.object({
    firstName: zod_1.z.string().min(2, "Firts name is required"),
    middleName: zod_1.z.string().nullable(),
    lastName: zod_1.z.string().min(2, "Last name is required"),
});
exports.UpdateEmployeeSchema = zod_1.z.object({
    employeeId: zod_1.z
        .string({ message: "Employee ID is required" })
        .uuid("Employee ID must be UUID"),
    firstName: zod_1.z.string().min(2, "Firts name is required"),
    middleName: zod_1.z.string().nullable(),
    lastName: zod_1.z.string().min(2, "Last name is required"),
});
exports.DeleteEmployeeSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("Employee ID must be UUID"),
});
