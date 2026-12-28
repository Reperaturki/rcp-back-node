import crypto from "crypto";
import { promisify } from "util";

const pbkdf2 = promisify(crypto.pbkdf2);

export async function hashPassword(password: string) {
  const salt = crypto.randomBytes(32).toString("hex");
  const hash = await pbkdf2(password, salt, 1000000, 64, "sha512");
  return { salt, hash: hash.toString("hex") };
}

export async function verifyPassword(password: string, hash: string, salt: string) {
  if (!/^[a-f0-9]{128}$/.test(hash)) return false;
  const actual = await pbkdf2(password, salt, 1000000, 64, "sha512");
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), actual);
}
