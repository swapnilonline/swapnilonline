import "server-only";
import { rateLimit as memoryLimit } from "@/lib/ratelimit";
import { dbEnabled, one } from "./db";
import { hashIp } from "./crypto";

export function clientIp(h: Headers): string {
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
}

/** Fixed window, shared between server instances through the database. Returns true when the call is allowed. */
export async function allow(scope: string, h: Headers, limit: number, windowSec: number, extra = ""): Promise<boolean> {
  const key = `${scope}:${extra || hashIp(clientIp(h))}`;
  if (!memoryLimit(key, limit, windowSec * 1000)) return false;
  if (!dbEnabled()) return true;
  try {
    const r = await one<{ hits: number }>(
      `insert into rate_limits as r (key, window_start, hits) values ($1, now(), 1)
       on conflict (key) do update set
         hits = case when r.window_start < now() - make_interval(secs => $2) then 1 else r.hits + 1 end,
         window_start = case when r.window_start < now() - make_interval(secs => $2) then now() else r.window_start end
       returning hits`, [key, windowSec]);
    return (r?.hits ?? 1) <= limit;
  } catch { return true; }
}
