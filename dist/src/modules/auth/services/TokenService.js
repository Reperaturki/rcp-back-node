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
exports.TokenService = void 0;
const redis_1 = require("../../../config/redis");
const crypto_1 = __importDefault(require("crypto"));
class TokenService {
    static createToken(type_1, userId_1, email_1) {
        return __awaiter(this, arguments, void 0, function* (type, userId, email, expiresInMinutes = 15) {
            const token = crypto_1.default.randomBytes(32).toString("hex");
            const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;
            // Przechowujemy w Redis (token -> userId lub email)
            const key = `token:${type}:${token}`;
            yield redis_1.redisClient.setex(key, expiresInMinutes * 60, JSON.stringify({ userId, email }));
            return token;
        });
    }
    static verifyToken(type, token) {
        return __awaiter(this, void 0, void 0, function* () {
            const key = `token:${type}:${token}`;
            const data = yield redis_1.redisClient.get(key);
            if (!data)
                return null;
            return JSON.parse(data);
        });
    }
    static deleteToken(type, token) {
        return __awaiter(this, void 0, void 0, function* () {
            const key = `token:${type}:${token}`;
            yield redis_1.redisClient.del(key);
        });
    }
}
exports.TokenService = TokenService;
