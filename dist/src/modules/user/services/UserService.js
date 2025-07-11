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
const errorHandler_1 = require("../../../errors/errorHandler");
class UserService {
    // Pobiera użytkownika na podstawie ID
    static getUserById(userId) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = yield database_1.prisma.user.findUnique({
                where: { id: userId, isActive: true },
                select: {
                    id: true,
                    email: true,
                    role: true,
                    username: true,
                    isActive: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!user) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
            }
            return user;
        });
    }
    // Aktualizuje dane użytkownika (np. username, email)
    static updateUser(userId, data) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = yield database_1.prisma.user.findUnique({
                where: { id: userId, isActive: true },
            });
            if (!user) {
                throw new errorHandler_1.AppError(errorHandler_1.ErrorNames.RESOURCE_NOT_FOUND, 404, "User not found");
            }
            // Aktualizacja użytkownika
            const updatedUser = yield database_1.prisma.user.update({
                where: { id: userId },
                data,
                select: {
                    id: true,
                    email: true,
                    role: true,
                    username: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            return updatedUser;
        });
    }
}
exports.UserService = UserService;
