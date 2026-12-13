import "server-only";
import { requireClient } from "@/server/auth";
import { query, withUser, type Q } from "@/server/db";
export type Company = { id: string; name: string; status: string };
/** Everything a portal page reads goes through here, so row-level security decides which rows exist. */
export async function portal<T>(fn: (q: <R>(sql: string, params?: unknown[]) => Promise<R[]>, companies: Company[]) => Promise<T>) {
  const s = await requireClient();
  return withUser(s.userId, async (t: Q) => { const q = <R,>(sql: string, params: unknown[] = []) => query<R>(sql, params, t), companies = await q<Company>("select id, name, status from customers order by created_at"); return { session: s, companies, data: await fn(q, companies) }; });
}
