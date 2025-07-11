"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DeleteCardReaderSchema = exports.GetCardReaderByIdSchema = exports.UpdateCardReaderSchema = exports.CreateCardReaderSchema = exports.GetAllReadersSchema = void 0;
const zod_1 = require("zod");
exports.GetAllReadersSchema = zod_1.z.object({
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
exports.CreateCardReaderSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Card reader name is required"),
    type: zod_1.z.string().refine((type) => ["ENTRY", "EXIT", "BOTH"].includes(type), {
        message: "Card reader type must be one of: ENTRY, EXIT or BOTH",
    }),
});
exports.UpdateCardReaderSchema = zod_1.z.object({
    readerId: zod_1.z.string().uuid("Reader id must be UUID"),
    name: zod_1.z.string().min(1, "Card reader name is required"),
    type: zod_1.z.string().refine((type) => ["ENTRY", "EXIT", "BOTH"].includes(type), {
        message: "Card reader type must be one of: ENTRY, EXIT or BOTH",
    }),
});
exports.GetCardReaderByIdSchema = zod_1.z.object({
    readerId: zod_1.z.string().uuid("Reader id must be UUID"),
});
exports.DeleteCardReaderSchema = zod_1.z.object({
    readerId: zod_1.z.string().uuid("Card reader id must be UUID"),
});
