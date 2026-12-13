import { NextResponse } from "next/server";
import { dbEnabled, query } from "@/server/db";

export async function GET() {
  if (!dbEnabled()) return NextResponse.json({ ok: true, database: "not configured" });
  if (process.env.NODE_ENV === "production" && !process.env.LOCAL_DB && (process.env.APP_SECRET ?? "").length < 32) return NextResponse.json({ ok: false, database: "configured", problem: "APP_SECRET is missing or shorter than 32 characters" }, { status: 503 });
  try { await query("select 1"); return NextResponse.json({ ok: true, database: "ok" }); } catch { return NextResponse.json({ ok: false, database: "unreachable" }, { status: 503 }); }
}
