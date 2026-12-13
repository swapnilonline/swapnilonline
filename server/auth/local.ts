import "server-only";
import { cookies } from "next/headers";
import * as OTPAuth from "otpauth";
import { one, query } from "../db";
import { sha256, sign, token, verifySig } from "../crypto";
import { checkPassword, hashPassword } from "./password";
import type { AuthAdapter } from "./types";

/** Development sign-in against the embedded database. Never active when Supabase is configured. */
const COOKIE = "so_session";
const DAYS = 7;

const totp = (secret: string, label = "account") =>
  new OTPAuth.TOTP({ issuer: "Swapnil Online (local)", label, secret: OTPAuth.Secret.fromBase32(secret) });

const current = async () => {
  const c = (await cookies()).get(COOKIE)?.value;
  return c ? one<{ user_id: string; aal: number; totp_confirmed_at: Date | null; token_hash: string }>(
    `select s.user_id, s.aal, s.token_hash, c.totp_confirmed_at from local_auth.sessions s
     join local_auth.credentials c on c.user_id = s.user_id where s.token_hash = $1 and s.expires_at > now()`, [sha256(c)]) : null;
};
const setup = (userId: string) => {
  const payload = `${userId}.${Date.now() + 72 * 3600_000}`;
  return `${payload}.${sign("setup", payload)}`;
};
function readSetup(t: string): string | null {
  const [uid, exp, sig] = t.split(".");
  return uid && exp && sig && verifySig("setup", `${uid}.${exp}`, sig) && Number(exp) > Date.now() ? uid : null;
}

export const localAuth: AuthAdapter = {
  async identity() {
    const s = await current();
    return s ? { userId: s.user_id, aal: s.aal === 2 ? 2 : 1, mfaEnrolled: !!s.totp_confirmed_at } : null;
  },
  async signIn(email, password) {
    const u = await one<{ user_id: string; password_hash: string }>(
      "select c.user_id, c.password_hash from local_auth.credentials c join users u on u.id = c.user_id where u.email = $1 and u.status = 'active'", [email]);
    if (!u) { await hashPassword(password); return { ok: false }; } // same work either way, so timing does not reveal accounts
    if (!(await checkPassword(password, u.password_hash))) return { ok: false };
    const t = token(32);
    await query("insert into local_auth.sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))", [sha256(t), u.user_id, DAYS]);
    (await cookies()).set(COOKIE, t, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !process.env.LOCAL_DB, path: "/", maxAge: DAYS * 86400 });
    return { ok: true, userId: u.user_id };
  },
  async signOut() {
    const jar = await cookies();
    const c = jar.get(COOKIE)?.value;
    if (c) await query("delete from local_auth.sessions where token_hash = $1", [sha256(c)]);
    jar.delete(COOKIE);
  },
  async startMfa(email) {
    const s = await current();
    if (!s || s.totp_confirmed_at) throw new Error("Two-step verification is already set up");
    const secret = new OTPAuth.Secret({ size: 20 }).base32;
    await query("update local_auth.credentials set totp_secret = $1 where user_id = $2", [secret, s.user_id]);
    return { secret, uri: totp(secret, email).toString(), factorId: "local" };
  },
  async verifyMfa(code) {
    const s = await current();
    if (!s) return false;
    const c = await one<{ totp_secret: string | null }>("select totp_secret from local_auth.credentials where user_id = $1", [s.user_id]);
    if (!c?.totp_secret || totp(c.totp_secret).validate({ token: code, window: 1 }) === null) return false;
    await query("update local_auth.credentials set totp_confirmed_at = coalesce(totp_confirmed_at, now()) where user_id = $1", [s.user_id]);
    await query("update local_auth.sessions set aal = 2 where token_hash = $1", [s.token_hash]);
    return true;
  },
  async invite() {
    const u = await one<{ id: string }>("select gen_random_uuid() as id");
    await query("insert into local_auth.credentials (user_id, password_hash) values ($1, $2)", [u!.id, await hashPassword(token(32))]);
    return { userId: u!.id, setupUrl: `/login/set-password?token=${setup(u!.id)}` };
  },
  async setPassword(password, setupToken) {
    const uid = setupToken ? readSetup(setupToken) : (await current())?.user_id;
    if (!uid) return false;
    await query("update local_auth.credentials set password_hash = $1 where user_id = $2", [await hashPassword(password), uid]);
    await query("delete from local_auth.sessions where user_id = $1", [uid]);
    return true;
  },
  async requestReset(email) {
    const u = await one<{ id: string }>("select id from users where email = $1 and status = 'active'", [email]);
    return { setupUrl: u ? `/login/set-password?token=${setup(u.id)}` : null };
  },
  async revokeAll(userId) { await query("delete from local_auth.sessions where user_id = $1", [userId]); },
};
