"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoveInviteSchema = exports.GetInviteByIdSchema = exports.AcceptInviteSchema = exports.ResendInviteSchema = exports.CreateInviteSchema = exports.ResetPasswordSchema = exports.RequestPasswordResetSchema = exports.ChangePasswordSchema = exports.LoginSchema = void 0;
const zod_1 = require("zod");
exports.LoginSchema = zod_1.z.object({
    email: zod_1.z.string().email("Email not valid"),
    password: zod_1.z
        .string()
        .min(8, "Password is too short")
        .max(40, "Password is too long"),
}); // Login shouldn't be validated to not give a potential hacker a clue which way to go
exports.ChangePasswordSchema = zod_1.z.object({
    newPassword: zod_1.z
        .string()
        .min(8, "Password is too short")
        .max(40, "Password is too long")
        .refine((password) => /[A-Z]/.test(password), {
        message: "Password must contain at least one uppercase letter",
    })
        .refine((password) => /[a-z]/.test(password), {
        message: "Password must contain at least one lowercase letter",
    })
        .refine((password) => /[0-9]/.test(password), {
        message: "Password must contain at least one digit",
    })
        .refine((password) => /[!@#$%^&*(),.?":{}|<>]/.test(password), {
        message: "Password must contain at least one special character (!@#$%^&*())",
    }),
    oldPassword: zod_1.z
        .string()
        .min(8, "Old password is too short")
        .max(40, "Old password is too long"),
    reOldPassword: zod_1.z
        .string()
        .min(8, "Repeated old password is too short")
        .max(40, "Repeated old password is too long"),
});
exports.RequestPasswordResetSchema = zod_1.z.object({
    email: zod_1.z
        .string({ message: "Email must be string" })
        .email("Invalid email format"),
});
exports.ResetPasswordSchema = zod_1.z
    .object({
    token: zod_1.z.string({ message: "Token must be string" }),
    newPassword: zod_1.z
        .string()
        .min(8, "Password is too short")
        .max(40, "Password is too long")
        .refine((password) => /[A-Z]/.test(password), {
        message: "Password must contain at least one uppercase letter",
    })
        .refine((password) => /[a-z]/.test(password), {
        message: "Password must contain at least one lowercase letter",
    })
        .refine((password) => /[0-9]/.test(password), {
        message: "Password must contain at least one digit",
    })
        .refine((password) => /[!@#$%^&*(),.?":{}|<>]/.test(password), {
        message: "Password must contain at least one special character (!@#$%^&*())",
    }),
    reNewPassword: zod_1.z.string(),
})
    .superRefine((data, ctx) => {
    if (data.newPassword !== data.reNewPassword) {
        ctx.addIssue({
            path: ["reNewPassword"],
            code: "custom",
            message: "Passwords do not match",
        });
    }
});
exports.CreateInviteSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email"),
});
exports.ResendInviteSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("ID must be UUID"),
});
exports.AcceptInviteSchema = zod_1.z
    .object({
    token: zod_1.z.string({ message: "Token is required" }),
    username: zod_1.z.string({ message: "Username is required" }),
    password: zod_1.z
        .string()
        .min(8, "Password is too short")
        .max(40, "Password is too long")
        .refine((password) => /[A-Z]/.test(password), {
        message: "Password must contain at least one uppercase letter",
    })
        .refine((password) => /[a-z]/.test(password), {
        message: "Password must contain at least one lowercase letter",
    })
        .refine((password) => /[0-9]/.test(password), {
        message: "Password must contain at least one digit",
    })
        .refine((password) => /[!@#$%^&*(),.?":{}|<>]/.test(password), {
        message: "Password must contain at least one special character (!@#$%^&*())",
    }),
    rePassword: zod_1.z.string(),
})
    .superRefine((data, ctx) => {
    if (data.password !== data.rePassword) {
        ctx.addIssue({
            path: ["reNewPassword"],
            code: "custom",
            message: "Passwords do not match",
        });
    }
});
exports.GetInviteByIdSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("ID must be UUID"),
});
exports.RemoveInviteSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("ID must be UUID"),
});
