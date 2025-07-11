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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const passport_1 = __importDefault(require("passport"));
const passport_local_1 = require("passport-local");
const database_1 = require("./database");
const passwordUtils_1 = require("../utils/passwordUtils");
const errorHandler_1 = require("../errors/errorHandler");
passport_1.default.use(new passport_local_1.Strategy({
    usernameField: "email", // Używamy emaila zamiast username
    passwordField: "password",
}, (email, password, done) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = yield database_1.prisma.user.findUnique({ where: { email } });
        if (!user) {
            return done(new errorHandler_1.AppError(errorHandler_1.ErrorNames.UNAUTHORIZED, 401, "Invalid credentials"));
        }
        // Pobieramy ostatnie hasło użytkownika
        const lastPassword = yield database_1.prisma.password.findFirst({
            where: { userId: user.id },
            orderBy: { createdAt: "desc" },
        });
        if (!lastPassword ||
            !(yield (0, passwordUtils_1.verifyPassword)(password, lastPassword.hash, lastPassword.salt))) {
            return done(new errorHandler_1.AppError(errorHandler_1.ErrorNames.UNAUTHORIZED, 401, "Invalid credentials"));
        }
        if (!user.isActive) {
            return done(new errorHandler_1.AppError(errorHandler_1.ErrorNames.FORBIDDEN, 403, "User is inactive"));
        }
        return done(null, user);
    }
    catch (error) {
        return done(error);
    }
})));
// Serializacja użytkownika (zapisywanie do sesji)
passport_1.default.serializeUser((user, done) => {
    done(null, user.id);
});
// Deserializacja użytkownika (pobieranie z sesji)
passport_1.default.deserializeUser((id, done) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = yield database_1.prisma.user.findUnique({ where: { id } });
        done(null, user);
    }
    catch (error) {
        done(error);
    }
}));
exports.default = passport_1.default;
