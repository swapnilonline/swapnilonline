import { NextResponse } from "next/server";
import { one } from "@/server/db";
import { verifySig } from "@/server/crypto";
import { optOut } from "@/server/consent";

/** Used by the button on our page and by the one-click unsubscribe in mail apps. Opening a link never unsubscribes by itself. */
export async function POST(request: Request) {
  const u = new URL(request.url), l = u.searchParams.get("l") ?? "", s = u.searchParams.get("s") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(l) || !verifySig("unsubscribe", l, s)) return NextResponse.json({ ok: false }, { status: 400 });
  const lead = await one<{ email: string | null }>("select email from leads where id = $1", [l]);
  if (lead?.email) await optOut("email", lead.email, "unsubscribed", "unsubscribe link");
  return NextResponse.json({ ok: true });
}
