"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sessionMiddleware = void 0;
require("dotenv/config");
const express_session_1 = __importDefault(require("express-session"));
const connect_redis_1 = require("connect-redis");
const redis_1 = require("../config/redis");
const { SESSION_SECRET, NODE_ENV } = process.env;
exports.sessionMiddleware = (0, express_session_1.default)({
    store: new connect_redis_1.RedisStore({ client: redis_1.redisClient }),
    secret: SESSION_SECRET || "supersecret",
    resave: true,
    rolling: true,
    saveUninitialized: false,
    cookie: {
        secure: NODE_ENV === "production",
        httpOnly: true,
        maxAge: 24 * 60 * 60 * 1000,
        sameSite: "lax",
    },
});
