import "server-only";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fieldErrors } from "@/lib/validation";
import { cleanTouch, type TouchIn } from "@/lib/events";
import { DbUnavailable } from "./db";
import { hashIp } from "./crypto";
import { logError } from "./log";
import { allow, clientIp } from "./ratelimit";

export const fail = (errors: Record<string, string>, status = 400) => NextResponse.json({ ok: false, errors }, { status });
export const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data }, { headers: { "cache-control": "no-store" } });

export type Ctx<T> = { data: T; first: TouchIn; last: TouchIn; ipHash: string; request: Request };

async function humanCheck(token: unknown, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: new URLSearchParams({ secret, response: token, remoteip: ip }), signal: AbortSignal.timeout(5000) });
    return !!(await r.json()).success;
  } catch { return true; } // an outage at the checker shouldn't block real customers; rate limits still apply
}

/** Shared guard for every public form: same origin, size, rate limit, bot trap, validation, then the handler. */
export function publicPost<S extends z.ZodType>(scope: string, schema: S, o: { limit: number; windowSec: number; captcha?: boolean }, fn: (c: Ctx<z.output<S>>) => Promise<Response>) {
  return async (request: Request): Promise<Response> => {
    const origin = request.headers.get("origin"), host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (origin) { try { if (new URL(origin).host !== host) return fail({ form: "Request refused" }, 403); } catch { return fail({ form: "Request refused" }, 403); } }
    if (Number(request.headers.get("content-length") ?? 0) > 40_000) return fail({ form: "That's too much text for this form" }, 413);
    let allowed: boolean;
    try { allowed = await allow(scope, request.headers, o.limit, o.windowSec); } catch (e) { console.error(`api:${scope}`, e instanceof Error ? e.message : e); return fail({ form: "This isn't available right now. Please write to contact@swapnilonline.com or use WhatsApp." }, 503); }
    if (!allowed) return fail({ form: "Too many attempts. Please wait a few minutes and try again." }, 429);
    let body: Record<string, unknown>;
    try { const t = await request.text(); if (t.length > 40_000) throw 0; body = JSON.parse(t); if (!body || typeof body !== "object" || Array.isArray(body)) throw 0; } catch { return fail({ form: "We couldn't read that request" }); }
    if (body.company_fax) return ok(); // bot trap: look successful, do nothing
    const ip = clientIp(request.headers);
    if (o.captcha && !(await humanCheck(body.captcha, ip))) return fail({ form: "Please complete the human check and try again." }, 403);
    const p = schema.safeParse(body);
    if (!p.success) return fail(fieldErrors(p.error), 422);
    try { return await fn({ data: p.data, first: cleanTouch(body.first), last: cleanTouch(body.last), ipHash: hashIp(ip), request }); } catch (e) {
      if (e instanceof DbUnavailable) return fail({ form: "This isn't available right now. Please write to contact@swapnilonline.com or use WhatsApp." }, 503);
      await logError(`api:${scope}`, e);
      return fail({ form: "Something went wrong on our side. Please try again, or write to contact@swapnilonline.com." }, 500);
    }
  };
}

const strip = (s: string) => s.replace(/<[^>]*>/g, "").replace(/[\u0000-\u0008\u000b-\u001f]/g, "").trim();
export const text = (max: number) => z.string().transform(strip).pipe(z.string().max(max, `Keep this under ${max} characters`));
export const req = (max: number, msg: string) => z.string({ message: msg }).transform(strip).pipe(z.string().min(2, msg).max(max, `Keep this under ${max} characters`));
export const email = z.string({ message: "Enter your email address" }).trim().toLowerCase().pipe(z.email("Enter a valid email address").max(200));
export const phoneOpt = z.string().optional().transform((s) => (s ?? "").replace(/[\s()-]/g, "")).pipe(z.string().regex(/^(\+?\d{10,15})?$/, "Enter a valid number with country code")).transform((s) => s || undefined);
export const opt = (values: [string, ...string[]]) => z.enum(values, { message: "Choose one" });
