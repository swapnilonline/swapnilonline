import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb) as (p: string, s: Buffer, n: number) => Promise<Buffer>;

export async function hashPassword(p: string): Promise<string> {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${(await scrypt(p, salt, 32)).toString("hex")}`;
}
export async function checkPassword(p: string, stored: string): Promise<boolean> {
  const [s, h] = stored.split(":");
  return timingSafeEqual(await scrypt(p, Buffer.from(s, "hex"), 32), Buffer.from(h, "hex"));
}
