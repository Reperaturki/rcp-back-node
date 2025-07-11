import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const redisClient = new Redis(process.env.REDIS_URL as string);

redisClient.on("error", (err) => {
  console.error("Redis error:", err);
});

export { redisClient };
