import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { dbEnabled, isLocalDb, one, query } from "../db";
import { localAuth } from "./local";
import { supabaseAuth, supabaseConfigured } from "./supabase";
import type { AuthAdapter, Permission, Role, Session } from "./types";

export type { Permission, Role, Session } from "./types";

export function authAdapter(): AuthAdapter | null {
  if (supabaseConfigured()) return supabaseAuth;
  return isLocalDb() ? localAuth : null; // production without Supabase has no sign-in at all
}

/** The current user with a fresh role and permissions from the database, or null. Cached per request. */
export const getSession = cache(async (): Promise<Session | null> => {
  const a = authAdapter();
  if (!a || !dbEnabled()) return null;
  const id = await a.identity();
  if (!id) return null;
  const u = await one<{ email: string; full_name: string; role_id: Role; mfa_required: boolean; perms: string[] }>(
    `select u.email, u.full_name, u.role_id, u.mfa_required,
       coalesce((select array_agg(permission_id) from role_permissions where role_id = u.role_id), '{}') as perms
     from users u where u.id = $1 and u.status = 'active'`, [id.userId]);
  if (!u) return null;
  return {
    userId: id.userId, email: u.email, name: u.full_name || u.email, role: u.role_id, aal: id.aal,
    // Staff can see customer data, so a second factor is compulsory for them everywhere except the local test database.
    mfaRequired: u.mfa_required || id.mfaEnrolled || (u.role_id !== "client" && !isLocalDb()), mfaEnrolled: id.mfaEnrolled, permissions: new Set(u.perms),
  };
});

/** For admin pages and actions. Sends the visitor to sign in, or to the second factor, when needed. */
export async function requireStaff(permission?: Permission): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login?next=/admin");
  if (s.role === "client") redirect("/portal");
  if (s.mfaRequired && s.aal < 2) redirect("/login/verify");
  if (permission && !s.permissions.has(permission)) redirect("/admin?denied=1");
  return s;
}

export async function requireClient(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login?next=/portal");
  if (s.role !== "client") redirect("/admin");
  if (s.mfaRequired && s.aal < 2) redirect("/login/verify");
  return s;
}

/** For route handlers, which answer with a status instead of a redirect. */
export async function staffCan(permission: Permission): Promise<Session | null> {
  const s = await getSession();
  return s && s.role !== "client" && !(s.mfaRequired && s.aal < 2) && s.permissions.has(permission) ? s : null;
}

export const actor = (s: Session) => ({ id: s.userId, label: s.name });

export async function markLogin(userId: string) {
  await query("update users set last_login_at = now(), status = 'active' where id = $1", [userId]);
}
