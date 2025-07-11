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
exports.AuthController = void 0;
const UserService_1 = require("../services/UserService");
const auth_1 = require("../../../types/schemas/auth");
class AuthController {
    static login(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            const user = req.user;
            res.status(200).json({ user }); // Type of LoginResponse
            return;
        });
    }
    static logout(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            req.logout((err) => {
                if (err)
                    return next(err);
                res.status(200).json({ message: "Logout successful" });
                return;
            });
        });
    }
    static changePassword(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // const { newPassword, oldPassword, reOldPassword } = req.body;
                const validatedData = auth_1.ChangePasswordSchema.parse(req.body);
                const userId = req.user.id;
                const result = yield UserService_1.UserService.updatePassword(userId, validatedData.newPassword, validatedData.oldPassword, validatedData.reOldPassword);
                res.status(200).json(result);
                return;
            }
            catch (error) {
                next(error);
                return;
            }
        });
    }
    static requestPasswordReset(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.RequestPasswordResetSchema.parse(req.body);
                const response = yield UserService_1.UserService.requestPasswordReset(validatedData.email);
                if (response.retryAfterSeconds) {
                    res.status(429).json(response);
                    return;
                }
                res.status(200).json(response);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static resetPassword(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.ResetPasswordSchema.parse(req.body);
                const response = yield UserService_1.UserService.resetPassword(validatedData.token, validatedData.newPassword);
                res.status(200).json(response);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static acceptInvite(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.ResetPasswordSchema.parse(req.body);
                const response = yield UserService_1.UserService.acceptInvite(validatedData.token, validatedData.newPassword);
                res.status(200).json(response);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
}
exports.AuthController = AuthController;
