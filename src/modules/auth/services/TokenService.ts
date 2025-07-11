import { redisClient } from "../../../config/redis";
import crypto from "crypto";

export class TokenService {
  static async createToken(
    type: "password_reset" | "invite",
    userId?: string,
    email?: string,
    expiresInMinutes = 15
  ) {
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = Date.now() + expiresInMinutes * 60 * 1000;

    // Przechowujemy w Redis (token -> userId lub email)
    const key = `token:${type}:${token}`;
    await redisClient.setex(
      key,
      expiresInMinutes * 60,
      JSON.stringify({ userId, email })
    );

    return token;
  }

  static async verifyToken(type: "password_reset" | "invite", token: string) {
    const key = `token:${type}:${token}`;
    const data = await redisClient.get(key);

    if (!data) return null;
    return JSON.parse(data);
  }

  static async deleteToken(type: "password_reset" | "invite", token: string) {
    const key = `token:${type}:${token}`;
    await redisClient.del(key);
  }
}
