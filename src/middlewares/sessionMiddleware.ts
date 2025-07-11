import "dotenv/config";
import session from "express-session";
import { RedisStore } from "connect-redis";
import { redisClient } from "../config/redis";

const { SESSION_SECRET, NODE_ENV } = process.env;

export const sessionMiddleware = session({
  store: new RedisStore({ client: redisClient }),
  secret: SESSION_SECRET! || "supersecret",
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
