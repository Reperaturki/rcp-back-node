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
exports.UserController = void 0;
const UserService_1 = require("../services/UserService");
const user_1 = require("../../../types/schemas/user");
class UserController {
    static getMe(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                // @ts-expect-error
                const user = yield UserService_1.UserService.getUserById(req.user.id);
                res.status(200).json(user);
                return;
            }
            catch (error) {
                next(error);
            }
        });
    }
    static updateMe(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = user_1.UpdateMeSchema.parse(req.body);
                const userId = req.user.id;
                const updatedUser = yield UserService_1.UserService.updateUser(userId, {
                    username: validatedData.username,
                });
                res.status(200).json(updatedUser);
                return;
            }
            catch (error) {
                next(error);
            }
        });
    }
}
exports.UserController = UserController;
