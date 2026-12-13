import "server-only";
import { dbEnabled, json, query, type Q } from "./db";

/** Records who changed what. Call it inside the same transaction as the change when there is one. */
export async function audit(
  actor: { id: string | null; label: string },
  action: string, entity: string, entityId: string | null, meta: Record<string, unknown> = {}, on?: Q,
) {
  await query("insert into audit_logs (actor_id, actor_label, action, entity, entity_id, meta) values ($1,$2,$3,$4,$5,$6)", [actor.id, actor.label, action, entity, entityId, json(meta)], on);
}
export const SYSTEM = { id: null, label: "system" };

/** Server errors go to the console and, when possible, to the admin. Never include personal data in `meta`. */
export async function logError(scope: string, e: unknown, meta: Record<string, unknown> = {}) {
  const message = e instanceof Error ? e.message : String(e);
  console.error(`[${scope}]`, message, meta);
  if (!dbEnabled()) return;
  await query("insert into error_logs (scope, message, meta) values ($1,$2,$3)", [scope, message.slice(0, 1000), json(meta)]).catch(() => {});
}

export async function notify(type: string, title: string, body = "", href: string | null = null, on?: Q) {
  await query("insert into notifications (type, title, body, href) values ($1,$2,$3,$4)", [type, title, body, href], on);
}
