import "server-only";
import { unstable_rethrow } from "next/navigation";
import type { z } from "zod";
import { fieldErrors } from "@/lib/validation";
import { requireClient, requireStaff, type Permission, type Session } from "../auth";
import { logError } from "../log";
import { UploadError } from "../storage";

export type ActionState = { ok: boolean; message: string; errors?: Record<string, string>; at: number } | null;
/** A problem worth showing to the person, in their words. Anything else is logged and shown as a general message. */
export class Problem extends Error { constructor(message: string, public errors?: Record<string, string>) { super(message); } }

async function guarded(session: () => Promise<Session>, scope: string, fn: (s: Session) => Promise<string>): Promise<ActionState> {
  const s = await session();
  try { return { ok: true, message: await fn(s), at: Date.now() }; } catch (e) {
    unstable_rethrow(e); // redirects and not-found travel as errors
    if (e instanceof Problem) return { ok: false, message: e.message, errors: e.errors, at: Date.now() };
    if (e instanceof UploadError) return { ok: false, message: e.message, at: Date.now() };
    const code = (e as { code?: string }).code;
    if (code === "23505") return { ok: false, message: "Something with that name or address already exists.", at: Date.now() };
    await logError(`admin:${scope}`, e);
    return { ok: false, message: "That didn't work. The error has been logged.", at: Date.now() };
  }
}
/** Every admin action passes through here, so none can forget the permission check. */
export const staff = (permission: Permission, scope: string, fn: (s: Session) => Promise<string>) => guarded(() => requireStaff(permission), scope, fn);
export const client = (scope: string, fn: (s: Session) => Promise<string>) => guarded(requireClient, scope, fn);

export function parse<S extends z.ZodType>(schema: S, f: FormData | Record<string, unknown>): z.output<S> {
  // Browsers send text boxes with Windows line endings. Storing plain ones keeps lists and paragraphs intact everywhere.
  const p = schema.safeParse(f instanceof FormData ? Object.fromEntries([...f].filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, typeof v === "string" ? v.replace(/\r\n?/g, "\n") : v])) : f);
  if (!p.success) { const errors = fieldErrors(p.error); throw new Problem(Object.values(errors)[0] ?? "Please check the form", errors); }
  return p.data;
}
