"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UpdateMeSchema = exports.GetMeSchema = void 0;
const zod_1 = require("zod");
exports.GetMeSchema = zod_1.z.object({});
exports.UpdateMeSchema = zod_1.z.object({
    // userId: z.st We are not validating it since it is attached to every request of logged in user
    username: zod_1.z
        .string({ message: "Username must be string" })
        .min(1, "Username is required"),
});
