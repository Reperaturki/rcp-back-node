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
exports.InviteController = void 0;
const InviteService_1 = require("../services/InviteService");
const auth_1 = require("../../../types/schemas/auth");
class InviteController {
    static createInvite(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.CreateInviteSchema.parse(req.body);
                const result = yield InviteService_1.InviteService.createInvite(validatedData.email);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static resendInvite(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.ResendInviteSchema.parse(req.body);
                const result = yield InviteService_1.InviteService.resendInvite(validatedData.id);
                res.status(200).json(result);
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
                const validatedData = auth_1.AcceptInviteSchema.parse(req.body);
                console.log("=== TRYING TO ACCEPT INVITE ===");
                const result = yield InviteService_1.InviteService.acceptInvite(validatedData.token, validatedData.username, validatedData.password);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static getInviteById(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.GetInviteByIdSchema.parse(req.params);
                const result = yield InviteService_1.InviteService.getInviteById(validatedData.id);
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static deleteInvite(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const validatedData = auth_1.RemoveInviteSchema.parse(req.body);
                const result = yield InviteService_1.InviteService.removeInvite(validatedData.id);
                res.status(204).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
    static listInvites(req, res, next) {
        return __awaiter(this, void 0, void 0, function* () {
            try {
                const result = yield InviteService_1.InviteService.listInvites();
                res.status(200).json(result);
                return;
            }
            catch (e) {
                next(e);
                return;
            }
        });
    }
}
exports.InviteController = InviteController;
