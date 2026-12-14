import { NextResponse } from "next/server";
import { one } from "@/server/db";
import { optOut } from "@/server/consent";
import { sha256 } from "@/server/crypto";
import { recordDelivery } from "@/server/messaging";
import { verifyZepto } from "@/server/integrations/providers";

const list = (x: unknown): Record<string, unknown>[] => (Array.isArray(x) ? x : x ? [x] : []) as Record<string, unknown>[];
/** Event names are written differently in different parts of Zoho's documentation, so only the letters are compared. */
function kind(names: unknown[]): "complained" | "hard" | "soft" | "opened" | "delivered" | null {
  const n = names.flat().map((x) => String(x ?? "").toLowerCase().replace(/[^a-z]/g, "")).join(" ");
  if (/fbl|feedback|complain/.test(n)) return "complained";
  if (/hardbounce/.test(n)) return "hard";
  if (/softbounce/.test(n)) return "soft";
  if (/open|click/.test(n)) return "opened";
  return /deliver/.test(n) ? "delivered" : null;
}
export async function POST(r: Request) {
  const body = await r.text();
  if (!verifyZepto(r.headers, body)) return NextResponse.json({ ok: false }, { status: 401 });
  let e: Record<string, unknown>;
  try { e = JSON.parse(body) as Record<string, unknown>; } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  if (!(await one("insert into webhook_events (provider, event_id, type) values ('zeptomail',$1,'email') on conflict do nothing returning id", [String(e.webhook_request_id ?? sha256(body))]))) return NextResponse.json({ ok: true, duplicate: true });
  for (const m of list(e.event_message)) {
    const k = kind([e.event_name, ...list(m.event_data).map((d) => d.object)]), id = String(m.request_id ?? e.request_id ?? "");
    if (!k || !id) continue;
    // Only addresses in our own log are ever blocked, whatever the message claims.
    const sentTo = await recordDelivery(id, k === "hard" || k === "soft" ? "bounced" : k);
    if (k === "hard" || k === "complained") for (const to of sentTo) await optOut("email", to, k === "hard" ? "bounced" : "complained", "provider");
  }
  return NextResponse.json({ ok: true });
}
