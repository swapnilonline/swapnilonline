import { NextResponse } from "next/server";
import { one } from "@/server/db";
import { recordDelivery } from "@/server/messaging";
import { optOut } from "@/server/consent";
import { verifySvix } from "@/server/integrations/providers";

type Event = { type: string; data: { email_id: string; to: string[]; bounce?: { type?: string } } };
const STATUS: Record<string, string> = { "email.delivered": "delivered", "email.opened": "opened", "email.bounced": "bounced", "email.complained": "complained", "email.failed": "failed" };
export async function POST(r: Request) {
  const body = await r.text();
  if (!verifySvix(r.headers, body)) return NextResponse.json({ ok: false }, { status: 401 });
  if (!(await one("insert into webhook_events (provider, event_id, type) values ('resend',$1,$2) on conflict do nothing returning id", [r.headers.get("svix-id"), "email"]))) return NextResponse.json({ ok: true, duplicate: true });
  const e = JSON.parse(body) as Event, s = STATUS[e.type];
  if (s) await recordDelivery(e.data.email_id, s);
  if (s === "complained" || (s === "bounced" && !/transient|soft/i.test(e.data.bounce?.type ?? ""))) for (const to of e.data.to) await optOut("email", to, s as "bounced" | "complained", "provider");
  return NextResponse.json({ ok: true });
}
