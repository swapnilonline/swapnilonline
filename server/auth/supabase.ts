import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { baseUrl } from "@/lib/site";
import { SESSION_COOKIE } from "@/lib/session-cookie";
import type { AuthAdapter } from "./types";

export const supabaseConfigured = () => !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

const client = cache(async () => {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => jar.getAll(),
      // Server Components cannot write cookies; proxy.ts refreshes the session instead.
      setAll: (list) => { try { list.forEach(({ name, value, options }) => jar.set(name, value, { ...options, ...SESSION_COOKIE })); } catch {} },
    },
  });
});

/** Privileged client. Server only: the service role key must never reach the browser. */
export function supabaseAdmin() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const supabaseAuth: AuthAdapter = {
  async identity() {
    const s = await client();
    const { data } = await s.auth.getUser(); // checked with the auth server, not just decoded from the cookie
    if (!data.user) return null;
    const { data: level } = await s.auth.mfa.getAuthenticatorAssuranceLevel();
    return {
      userId: data.user.id,
      aal: level?.currentLevel === "aal2" ? 2 : 1,
      mfaEnrolled: !!data.user.factors?.some((f) => f.status === "verified"),
    };
  },
  async signIn(email, password) {
    const { data, error } = await (await client()).auth.signInWithPassword({ email, password });
    return error || !data.user ? { ok: false } : { ok: true, userId: data.user.id };
  },
  async signOut() { await (await client()).auth.signOut(); },
  async startMfa() {
    const s = await client();
    const { data: list } = await s.auth.mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status === "unverified") await s.auth.mfa.unenroll({ factorId: f.id });
    const { data, error } = await s.auth.mfa.enroll({ factorType: "totp", friendlyName: `Authenticator ${Date.now()}` });
    if (error) throw error;
    return { secret: data.totp.secret, uri: data.totp.uri, factorId: data.id };
  },
  async verifyMfa(code, factorId) {
    const s = await client();
    const id = factorId ?? (await s.auth.mfa.listFactors()).data?.totp[0]?.id;
    if (!id) return false;
    const { error } = await s.auth.mfa.challengeAndVerify({ factorId: id, code });
    return !error;
  },
  async invite(email) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "invite", email, options: { redirectTo: `${baseUrl()}/login/set-password` } });
    if (error || !data.user) throw error ?? new Error("Invite failed");
    return { userId: data.user.id, setupUrl: `/login/set-password?token_hash=${data.properties.hashed_token}&type=invite` };
  },
  async setPassword(password, setupToken) {
    const s = await client();
    if (setupToken) {
      const [type, hash] = setupToken.split(":");
      const { data, error } = await s.auth.verifyOtp({ type: type === "invite" ? "invite" : "recovery", token_hash: hash });
      if (error || !data.user) return false;
      // The one-time link has proved who this is. Supabase won't let someone with two-step sign-in change a password before
      // their code, so the server sets it. The code is still needed to reach anything.
      return !(await supabaseAdmin().auth.admin.updateUserById(data.user.id, { password })).error;
    }
    const { error } = await s.auth.updateUser({ password });
    return !error;
  },
  async requestReset(email) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "recovery", email });
    return { setupUrl: error ? null : `/login/set-password?token_hash=${data.properties.hashed_token}&type=recovery` };
  },
  async revokeAll(userId) {
    // A ban ends refresh immediately; users.status = 'disabled' blocks the app at once in any case.
    await supabaseAdmin().auth.admin.updateUserById(userId, { ban_duration: "876000h" });
  },
};
