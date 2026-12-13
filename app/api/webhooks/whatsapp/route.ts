import { NextResponse } from "next/server";
import { one, query } from "@/server/db";
import { safeEqual } from "@/server/crypto";
import { normalise, optOut } from "@/server/consent";
import { notify } from "@/server/log";
import { verifyMeta } from "@/server/integrations/providers";

export function GET(r: Request) {
  const q = new URL(r.url).searchParams, t = process.env.WHATSAPP_VERIFY_TOKEN;
  return t && q.get("hub.mode") === "subscribe" && safeEqual(q.get("hub.verify_token") ?? "", t) ? new Response(q.get("hub.challenge") ?? "") : new Response("Forbidden", { status: 403 });
}
type Value = { messages?: { id: string; from: string; type: string; text?: { body: string }; button?: { text: string } }[]; statuses?: { id: string; status: string }[] };
export async function POST(r: Request) {
  const body = await r.text();
  if (!verifyMeta(r.headers, body)) return NextResponse.json({ ok: false }, { status: 401 });
  const values = ((JSON.parse(body) as { entry?: { changes?: { value: Value }[] }[] }).entry ?? []).flatMap((e) => (e.changes ?? []).map((c) => c.value));
  for (const v of values) {
    for (const s of v.statuses ?? []) {
      const status = { delivered: "delivered", read: "opened", failed: "failed" }[s.status];
      if (status) await query("update message_logs set status = $2 where provider_id = $1 and status in ('sent','delivered')", [s.id, status]);
    }
    for (const m of v.messages ?? []) {
      if (!(await one("insert into webhook_events (provider, event_id, type) values ('whatsapp',$1,'message') on conflict do nothing returning id", [m.id]))) continue;
      const said = (m.text?.body ?? m.button?.text ?? `[${m.type}]`).slice(0, 2000), from = normalise("whatsapp", m.from);
      const lead = await one<{ id: string; name: string; business_name: string }>("select id, name, business_name from leads where regexp_replace(phone, '\\D', '', 'g') = $1 and deleted_at is null limit 1", [from]);
      await query("insert into message_logs (channel, direction, address, lead_id, body, status, provider_id) values ('whatsapp','in',$1,$2,$3,'received',$4)", [from, lead?.id ?? null, said, m.id]);
      if (/^\s*(stop|unsubscribe|opt ?out|remove me|band karo|बंद)\b/i.test(said)) await optOut("whatsapp", from, "unsubscribed", "WhatsApp reply");
      else if (lead) { await query("insert into lead_activities (lead_id, type, summary) values ($1,'whatsapp','Replied on WhatsApp')", [lead.id]); await notify("message", `WhatsApp reply from ${lead.business_name || lead.name}`, said.slice(0, 120), `/admin/leads/${lead.id}`); }
    }
  }
  return NextResponse.json({ ok: true });
}
