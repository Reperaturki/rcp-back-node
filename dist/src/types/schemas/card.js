"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteCardSchema = exports.GetEmployeeCardsSchema = exports.AssignCardSchema = exports.GetCardByIdSchema = exports.GetAllCardsSchema = void 0;
const zod_1 = require("zod");
exports.GetAllCardsSchema = zod_1.z.object({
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
exports.GetCardByIdSchema = zod_1.z.object({
    cardId: zod_1.z.string().uuid("Card id must be UUID"),
});
exports.AssignCardSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID"),
    cardKey: zod_1.z.string(),
});
exports.GetEmployeeCardsSchema = zod_1.z.object({
    employeeId: zod_1.z.string().uuid("Employee ID must be UUID"),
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
exports.DeleteCardSchema = zod_1.z.object({
    cardId: zod_1.z.string().uuid("Card ID must be UUID"),
});
