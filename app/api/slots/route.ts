import { listSlots } from "@/server/booking";
import { dbEnabled } from "@/server/db";
import { fail, ok } from "@/server/http";
import { allow } from "@/server/ratelimit";

export async function GET(r: Request) {
  const type = new URL(r.url).searchParams.get("type");
  if (type !== "discovery" && type !== "strategy") return fail({ form: "Unknown meeting type" });
  if (!dbEnabled()) return fail({ form: "Online booking isn't available right now" }, 503);
  if (!(await allow("slots", r.headers, 60, 60))) return fail({ form: "Please wait a moment" }, 429);
  try { return ok({ slots: (await listSlots(type)).map((s) => s.start.toISOString()) }); } catch (e) { return fail({ form: e instanceof Error ? e.message : "Unavailable" }, 503); }
}
