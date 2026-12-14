"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { authAdapter, getSession, markLogin } from "@/server/auth";
import { one } from "@/server/db";
import { audit } from "@/server/log";
import { allow } from "@/server/ratelimit";
import { sendEmail } from "@/server/messaging";
import { baseUrl } from "@/lib/site";
import type { ActionState } from "@/server/admin/action";

const no = (message: string): ActionState => ({ ok: false, message, at: Date.now() });
const home = (role: string) => (role === "client" ? "/portal" : "/admin");
/** Only paths inside the two private areas. Anything else could send people to another site after signing in. */
const safeNext = (n: string, role: string) => (/^\/(admin|portal)(\/[\w/-]*)?$/.test(n) && n.startsWith(home(role)) ? n : home(role));

export async function login(_: ActionState, f: FormData): Promise<ActionState> {
  const a = authAdapter();
  if (!a) return no("Sign-in isn't set up on this website yet.");
  const email = String(f.get("email") ?? "").trim().toLowerCase(), password = String(f.get("password") ?? "");
  if (!z.email().safeParse(email).success || !password) return no("Enter your email address and password.");
  const h = await headers();
  if (!(await allow("login-ip", h, 20, 900)) || !(await allow(`login:${email}`, new Headers(), 8, 900))) return no("Too many attempts. Please wait 15 minutes.");
  const r = await a.signIn(email, password);
  if (!r.ok) return no("That email and password don't match.");
  const u = await one<{ role_id: string; mfa_required: boolean; status: string; full_name: string }>("select role_id, mfa_required, status, full_name from users where id = $1", [r.userId]);
  if (!u || u.status !== "active") { await a.signOut(); return no("That email and password don't match."); }
  await markLogin(r.userId);
  await audit({ id: r.userId, label: u.full_name || email }, "auth.login", "user", r.userId);
  redirect(safeNext(String(f.get("next") ?? ""), u.role_id)); // the page itself asks for the second step when it's needed
}
export async function verify(_: ActionState, f: FormData): Promise<ActionState> {
  const s = await getSession(), a = authAdapter();
  if (!s || !a) redirect("/login");
  if (!(await allow(`mfa:${s.userId}`, new Headers(), 8, 600))) return no("Too many attempts. Please wait 10 minutes.");
  const code = String(f.get("code") ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(code) || !(await a.verifyMfa(code, String(f.get("factor") ?? "") || undefined))) return no("That code isn't right. Codes change every 30 seconds, so try the newest one.");
  // Opening a password link signs people in without the sign-in form, so this is also recorded here.
  await markLogin(s.userId);
  await audit({ id: s.userId, label: s.name || s.email }, "auth.verified", "user", s.userId);
  redirect(home(s.role));
}
export async function logout() { await authAdapter()?.signOut(); redirect("/login"); }
export async function forgot(_: ActionState, f: FormData): Promise<ActionState> {
  const email = String(f.get("email") ?? "").trim().toLowerCase(), a = authAdapter();
  if (!a) return no("Sign-in isn't set up on this website yet.");
  if (!z.email().safeParse(email).success) return no("Enter your email address.");
  if (await allow(`reset:${email}`, new Headers(), 3, 3600) && await allow("reset-ip", await headers(), 10, 3600)) {
    const { setupUrl } = await a.requestReset(email);
    if (setupUrl) await sendEmail({ key: "password_reset", to: email, vars: { setup_url: `${baseUrl()}${setupUrl}` } });
  }
  return { ok: true, message: "If that address has an account, we've sent a link to it.", at: Date.now() };
}
export async function setPassword(_: ActionState, f: FormData): Promise<ActionState> {
  const a = authAdapter(), p = String(f.get("password") ?? ""), token = String(f.get("token") ?? "");
  if (!a) return no("Sign-in isn't set up on this website yet.");
  if (!token) return no("This link is incomplete. Ask for a new one.");
  if (p.length < 12) return no("Use at least 12 characters. Four unrelated words work well.");
  if (p !== String(f.get("again") ?? "")) return no("The two passwords don't match.");
  if (!(await allow("set-password", await headers(), 10, 900))) return no("Too many attempts. Please wait 15 minutes.");
  if (!(await a.setPassword(p, token))) return no("This link has expired. Ask for a new one.");
  redirect("/login?set=1");
}
