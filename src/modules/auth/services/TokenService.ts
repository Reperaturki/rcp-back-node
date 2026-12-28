import { redisClient } from '../../../config/redis';
import crypto from 'crypto';

const ttl = 15 * 60;
const tokenKey = (token: string) => `token:password_reset:${token}`;
const userKey = (id: string) => `password_reset_user:${id}`;

export class TokenService {
  static async createToken(userId: string): Promise<{ token: string } | { retryAfterSeconds: number }> {
    const token = crypto.randomBytes(32).toString('hex');
    const result = await redisClient.eval(
      `if redis.call('exists', KEYS[1]) == 1 then
         return redis.call('ttl', KEYS[1])
       end
       redis.call('setex', KEYS[1], ARGV[1], KEYS[2])
       redis.call('setex', KEYS[2], ARGV[1], ARGV[2])
       return -2`,
      { keys: [userKey(userId), tokenKey(token)], arguments: [String(ttl), JSON.stringify({ userId })] },
    );
    return result === -2 ? { token } : { retryAfterSeconds: Number(result) };
  }

  static async verifyToken(token: string): Promise<{ userId: string } | null> {
    const data = await redisClient.get(tokenKey(token));
    return data ? JSON.parse(data) : null;
  }

  static async consumeToken(token: string, userId: string) {
    // Starsze tokeny nie mają indeksu użytkownika. Nie usuwaj nowszej blokady.
    const result = await redisClient.eval(
      `if redis.call('del', KEYS[1]) == 0 then return 0 end
       if redis.call('get', KEYS[2]) == KEYS[1] then redis.call('del', KEYS[2]) end
       return 1`,
      { keys: [tokenKey(token), userKey(userId)] },
    );
    return result === 1;
  }
}
