import { NextResponse } from "next/server";
import { safeEqual } from "@/server/crypto";
import { dbEnabled } from "@/server/db";
import { tick } from "@/server/automation";

export const maxDuration = 60;
async function run(r: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || !safeEqual(r.headers.get("authorization") ?? "", `Bearer ${secret}`)) return NextResponse.json({ ok: false }, { status: 401 });
  if (!dbEnabled()) return NextResponse.json({ ok: false, reason: "no database" }, { status: 503 });
  return NextResponse.json({ ok: true, ...(await tick()) });
}
export { run as GET, run as POST };
