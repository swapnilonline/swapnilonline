import { NextResponse } from "next/server";
import { isLocalDb, one } from "@/server/db";
import { verifySig } from "@/server/crypto";
import { settlePayment } from "@/server/billing";
import { baseUrl } from "@/lib/site";

/** Local stand-in for a payment provider. It doesn't exist once a real database is configured. */
export async function POST(r: Request) {
  if (!isLocalDb()) return new Response("Not found", { status: 404 });
  const f = await r.formData(), id = String(f.get("id")), s = String(f.get("s"));
  if (!verifySig("pay", id, s)) return new Response("Forbidden", { status: 403 });
  const p = await one<{ amount: number; appt: string | null }>("select p.amount, a.token as appt from payments p left join appointments a on a.id = p.appointment_id where p.id = $1 and p.provider = 'simulated'", [id]);
  if (!p) return new Response("Not found", { status: 404 });
  await settlePayment({ paymentId: id, providerPaymentId: `test:${id}`, amount: p.amount, method: "local test" });
  return NextResponse.redirect(`${baseUrl()}${p.appt ? `/book/manage/${p.appt}?new=1` : `/pay/test/${id}?s=${s}`}`, 303);
}
