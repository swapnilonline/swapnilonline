import { NextResponse } from "next/server";
import { one } from "@/server/db";
import { settlePayment } from "@/server/billing";
import { logError } from "@/server/log";
import { verifyRazorpay } from "@/server/integrations/providers";

type Event = { event: string; payload: { payment_link?: { entity: { id: string } }; payment?: { entity: { id: string; amount: number; currency: string; method: string; status: string } } } };
export async function POST(r: Request) {
  const body = await r.text();
  if (!verifyRazorpay(r.headers, body)) return NextResponse.json({ ok: false }, { status: 401 });
  const e = JSON.parse(body) as Event, link = e.payload.payment_link?.entity, pay = e.payload.payment?.entity;
  if (e.event !== "payment_link.paid" || !link || !pay || pay.currency !== "INR") return NextResponse.json({ ok: true, ignored: true });
  try {
    // settlePayment is itself repeat-safe. The event is recorded only after it succeeds, so a failed attempt is retried.
    const result = await settlePayment({ linkId: link.id, providerPaymentId: pay.id, amount: pay.amount / 100, method: pay.method });
    await one("insert into webhook_events (provider, event_id, type) values ('razorpay',$1,$2) on conflict do nothing returning id", [r.headers.get("x-razorpay-event-id") ?? pay.id, e.event]);
    return NextResponse.json({ ok: true, result });
  } catch (err) { await logError("webhook:razorpay", err); return NextResponse.json({ ok: false }, { status: 500 }); }
}
