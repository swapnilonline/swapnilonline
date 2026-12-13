import { NextResponse } from "next/server";
import { one, query } from "@/server/db";
import { optOut } from "@/server/consent";
import { verifySvix } from "@/server/integrations/providers";

type Event = { type: string; data: { email_id: string; to: string[]; bounce?: { type?: string } } };
const STATUS: Record<string, string> = { "email.delivered": "delivered", "email.opened": "opened", "email.bounced": "bounced", "email.complained": "complained", "email.failed": "failed" };
const RANK = ["sent", "delivered", "opened", "failed", "bounced", "complained"];
export async function POST(r: Request) {
  const body = await r.text();
  if (!verifySvix(r.headers, body)) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await one("insert into webhook_events (provider, event_id, type) values ('resend',$1,$2) on conflict do nothing returning id", [r.headers.get("svix-id"), "email"]))) return NextResponse.json({ ok: true, duplicate: true });
  const e = JSON.parse(body) as Event, s = STATUS[e.type];
  // Events can arrive out of order, so a status only ever moves forward.
  if (s) await query("update message_logs set status = $2 where provider_id = $1 and status = any($3)", [e.data.email_id, s, RANK.slice(0, RANK.indexOf(s))]);
  if (s === "complained" || (s === "bounced" && !/transient|soft/i.test(e.data.bounce?.type ?? ""))) for (const to of e.data.to) await optOut("email", to, s as "bounced" | "complained", "provider");
  return NextResponse.json({ ok: true });
}
