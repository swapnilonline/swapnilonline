import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const token = (bytes = 24) => randomBytes(bytes).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

function secret(): string {
  const s = process.env.APP_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production" && !process.env.DATABASE_URL && !process.env.LOCAL_DB) {
    // No database means no accounts, invoices or private links. Only free downloads and rate limits are signed, so another
    // private value will do, and a website set up before this platform keeps working without a new setting.
    const other = process.env.LEAD_WEBHOOK_URL || process.env.RESEND_API_KEY;
    return other ? sha256(`without-database:${other}`) : (spare ||= token(32));
  }
  if (process.env.NODE_ENV === "production" && !process.env.LOCAL_DB) throw new Error("APP_SECRET must be set to at least 32 characters");
  return "local-development-only-secret-not-for-production";
}
let spare = "";
export const hmac = (data: string, key = secret()) => createHmac("sha256", key).update(data).digest("hex");
export function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}
/** Signed value for links in emails, for example unsubscribe. */
export const sign = (purpose: string, value: string) => hmac(`${purpose}:${value}`).slice(0, 32);
export const verifySig = (purpose: string, value: string, sig: string) => safeEqual(sign(purpose, value), sig);
/** IP addresses are only kept as a keyed hash. */
export const hashIp = (ip: string) => hmac(`ip:${ip}`).slice(0, 24);
