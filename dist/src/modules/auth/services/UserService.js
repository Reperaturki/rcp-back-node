"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const database_1 = require("../../../config/database");
const passwordUtils_1 = require("../../../utils/passwordUtils");
const errorHandler_1 = require("../../../errors/errorHandler");
const errorHandler_2 = require("../../../errors/errorHandler");
const TokenService_1 = require("./TokenService");
const EmailService_1 = require("../../notification/services/EmailService");
const redis_1 = require("../../../config/redis");
class UserService {
    static createUser(username_1, email_1) {
        return __awaiter(this, arguments, void 0, function* (username, email, role = "user", password) {
            const existingUser = yield database_1.prisma.user.findUnique({ where: { email } });
            if (existingUser) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.CONFLICT, 409, "User already exists");
            }
            if (!password) {
                const user = yield database_1.prisma.user.create({
                    data: {
                        username,
                        email,
                        role,
                    },
                });
                return user;
            }
            const hashedPassword = yield (0, passwordUtils_1.hashPassword)(password);
            const user = yield database_1.prisma.user.create({
                data: {
                    username,
                    email,
                    role,
                    passwords: {
                        create: { hash: hashedPassword.hash, salt: hashedPassword.salt },
                    },
                },
            });
            return user;
        });
    }
    static updatePassword(userId, newPassword, oldPassword, reOldPassword) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = yield database_1.prisma.user.findUnique({
                where: { id: userId },
                include: { passwords: { orderBy: { createdAt: "desc" }, take: 5 } }, // Ostatnie 5 haseł
            });
            if (!user) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
            }
            if (oldPassword !== reOldPassword) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.VALIDATION_ERROR, 422, "Password and rePassword are not matching");
            }
            if (!(yield (0, passwordUtils_1.verifyPassword)(oldPassword, user.passwords[0].hash, user.passwords[0].salt))) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.FORBIDDEN, 403, "Old password is wrong");
            }
            for (const oldPassword of user.passwords) {
                if (yield (0, passwordUtils_1.verifyPassword)(newPassword, oldPassword.hash, oldPassword.salt)) {
                    throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.BAD_REQUEST, 400, "New password cannot be one of the last 5 used");
                }
            }
            const hashedPassword = yield (0, passwordUtils_1.hashPassword)(newPassword);
            yield database_1.prisma.password.create({
                data: {
                    userId,
                    hash: hashedPassword.hash,
                    salt: hashedPassword.salt,
                },
            });
            return { message: "Password updated successfully" };
        });
    }
    static requestPasswordReset(email) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = yield database_1.prisma.user.findUnique({ where: { email } });
            if (!user) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
            }
            // const existingToken = await prisma.token.findFirst({
            //   where: {
            //     userId: user.id,
            //     type: "password_reset",
            //     createdAt: {
            //       gte: new Date(Date.now() - 1000 * 60 * 10), // np. 10 minut cooldown
            //     },
            //   },
            // });
            const redisKeyPrefix = `token:password_reset:`;
            const keys = yield redis_1.redisClient.keys(`${redisKeyPrefix}*`);
            for (const key of keys) {
                const tokenData = yield redis_1.redisClient.get(key);
                if (!tokenData)
                    continue;
                const parsed = JSON.parse(tokenData);
                if (parsed.userId === user.id) {
                    const ttl = yield redis_1.redisClient.ttl(key);
                    return {
                        message: "Reset already requested",
                        retryAfterSeconds: ttl,
                    };
                }
            }
            const token = yield TokenService_1.TokenService.createToken("password_reset", user.id);
            const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
            yield EmailService_1.EmailService.sendEmail(user.email, "Reset Your Password", "reset-password", {
                username: user.username,
                resetLink,
            });
            return { message: "Password reset link sent" };
        });
    }
    static resetPassword(token, newPassword) {
        return __awaiter(this, void 0, void 0, function* () {
            const data = yield TokenService_1.TokenService.verifyToken("password_reset", token);
            if (!(data === null || data === void 0 ? void 0 : data.userId)) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.BAD_REQUEST, 400, "Invalid or expired reset token");
            }
            const previousPasswords = yield database_1.prisma.password.findMany({
                where: { userId: data.userId },
                orderBy: { createdAt: "desc" },
                take: 5,
                include: { user: true },
            });
            // 2. Sprawdź, czy nowe hasło nie było już używane
            for (const oldPassword of previousPasswords) {
                const isSame = yield (0, passwordUtils_1.verifyPassword)(newPassword, oldPassword.hash, oldPassword.salt);
                if (isSame) {
                    throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.FORBIDDEN, 403, "New password cannot be one of the last 5 used");
                }
            }
            // 3. Hashujemy i zapisujemy nowe hasło
            const hashedPassword = yield (0, passwordUtils_1.hashPassword)(newPassword);
            yield database_1.prisma.password.create({
                data: {
                    userId: data.userId,
                    hash: hashedPassword.hash,
                    salt: hashedPassword.salt,
                },
            });
            // 4. Usuwamy token
            yield TokenService_1.TokenService.deleteToken("password_reset", token);
            yield EmailService_1.EmailService.sendEmail(previousPasswords[0].user.email, "Hasło zostało zresetowane", "password-reseted", { username: previousPasswords[0].user.username });
            return { message: "Password has been reset successfully" };
        });
    }
    static acceptInvite(token, newPassword) {
        return __awaiter(this, void 0, void 0, function* () {
            const data = yield TokenService_1.TokenService.verifyToken("invite", token);
            if (!data.userId) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.BAD_REQUEST, 400, `Invalid or expired invite token`);
            }
            const user = yield database_1.prisma.user.findUnique({
                where: { id: data.userId },
                include: { passwords: { orderBy: { createdAt: "desc" }, take: 5 } },
            });
            if (!user) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
            }
            for (const oldPassword of user.passwords) {
                const isSame = yield (0, passwordUtils_1.verifyPassword)(newPassword, oldPassword.hash, oldPassword.salt);
                if (isSame) {
                    throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.FORBIDDEN, 403, "New password cannot be one of the last 5 used");
                }
            }
            const hashed = yield (0, passwordUtils_1.hashPassword)(newPassword);
            yield database_1.prisma.password.create({
                data: {
                    userId: user.id,
                    hash: hashed.hash,
                    salt: hashed.salt,
                },
            });
            yield TokenService_1.TokenService.deleteToken("invite", token);
            return { message: "Account activated and password set successfully" };
        });
    }
}
exports.UserService = UserService;
