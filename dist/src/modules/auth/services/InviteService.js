"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InviteService = void 0;
const EmailService_1 = require("../../notification/services/EmailService");
const errorHandler_1 = require("../../../errors/errorHandler");
const errorHandler_2 = require("../../../errors/errorHandler");
const database_1 = require("../../../config/database");
const crypto_1 = __importDefault(require("crypto"));
class InviteService {
    static createInvite(email_1) {
        return __awaiter(this, arguments, void 0, function* (email, role = "admin") {
            const existingInvite = yield database_1.prisma.invite.findUnique({
                where: { email },
            });
            if (existingInvite) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.CONFLICT, 409, "Invite already exists");
            }
            const token = crypto_1.default.randomBytes(32).toString("hex");
            const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7d
            const invite = yield database_1.prisma.invite.create({
                data: {
                    email,
                    token,
                    expiresAt,
                    role,
                },
            });
            const link = `${process.env.FRONTEND_URL}/accept-invite?token=${token}`;
            yield EmailService_1.EmailService.sendEmail(email, "Zaproszenie do systemu RCP", "invite", {
                inviteLink: link,
            });
            return { token };
        });
    }
    static resendInvite(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const invite = yield database_1.prisma.invite.findFirst({
                where: { id },
            }); // Będzie dostępne ID zaproszenia więc może lepiej po id poprostu
            if (!invite) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Invite not found");
            }
            const token = crypto_1.default.randomBytes(32).toString("hex");
            const expiresAt = new Date(Date.now() + 60 * 60 * 1000);
            yield database_1.prisma.invite.update({
                where: { id: invite.id },
                data: {
                    token,
                    expiresAt,
                },
            });
            const link = `${process.env.FRONTEND_URL}/accept-invite?token=${token}`;
            yield EmailService_1.EmailService.sendEmail(invite.email, "Ponowne zaproszenie do systemu RCP", "invite", {
                inviteLink: link,
            });
            return { token };
        });
    }
    static acceptInvite(token, username, password) {
        return __awaiter(this, void 0, void 0, function* () {
            const invite = yield database_1.prisma.invite.findUnique({
                where: { token },
            });
            if (!invite || invite.expiresAt < new Date()) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.BAD_REQUEST, 400, "Invalid or expired token");
            }
            if (invite.acceptedAt) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.FORBIDDEN, 403, "Invite already accepted");
            }
            const existingUser = yield database_1.prisma.user.findUnique({
                where: { email: invite.email },
            });
            if (existingUser) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.CONFLICT, 409, "User already exists");
            }
            const { hash, salt } = yield Promise.resolve().then(() => __importStar(require("../../../utils/passwordUtils"))).then((m) => m.hashPassword(password));
            const user = yield database_1.prisma.user.create({
                data: {
                    username,
                    email: invite.email,
                    role: invite.role,
                    passwords: {
                        create: { hash, salt },
                    },
                },
            });
            yield database_1.prisma.invite.update({
                where: { id: invite.id },
                data: { acceptedAt: new Date(), accepted: true },
            });
            yield EmailService_1.EmailService.sendEmail(invite.email, "Witamy w systemie RCP", "welcome", {
                username: user.username,
            });
            return user;
        });
    }
    static getInviteById(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const invite = yield database_1.prisma.invite.findUnique({
                where: { id },
                select: {
                    id: true,
                    accepted: true,
                    acceptedAt: true,
                    email: true,
                    role: true,
                    expiresAt: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
            if (!invite) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Invite not found");
            }
            return invite;
        });
    }
    static removeInvite(id) {
        return __awaiter(this, void 0, void 0, function* () {
            const invite = yield database_1.prisma.invite.findUnique({
                where: { id },
            });
            if (!invite) {
                throw new errorHandler_1.AppError(errorHandler_2.ErrorNames.RESOURCE_NOT_FOUND, 404, "Invite not found");
            }
            yield database_1.prisma.invite.delete({
                where: { id },
            });
            return {
                message: "Invite deleted",
            };
        });
    }
    static listInvites() {
        return __awaiter(this, void 0, void 0, function* () {
            return database_1.prisma.invite.findMany({
                orderBy: { createdAt: "desc" },
                select: {
                    id: true,
                    accepted: true,
                    acceptedAt: true,
                    email: true,
                    role: true,
                    expiresAt: true,
                    createdAt: true,
                    updatedAt: true,
                },
            });
        });
    }
}
exports.InviteService = InviteService;
