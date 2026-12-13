import { actor, staffCan } from "@/server/auth";
import { query } from "@/server/db";
import { audit } from "@/server/log";

const COLS = ["ref", "created_at", "name", "business_name", "email", "phone", "industry", "turnover_range", "website", "location", "marketing_budget", "timeline", "is_decision_maker", "challenge", "source_id", "entry_point", "stage", "assessment_score", "qualification_score", "qualification_class", "deal_value", "is_sample"];
/** A cell that starts like a formula would run when opened in Excel, so it gets a leading apostrophe. */
const cell = (v: unknown) => { const s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v); return `"${(/^[=+\-@\t\r]/.test(s) && !/^\+?\d+$/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
export async function GET() {
  const s = await staffCan("crm.read");
  if (!s) return new Response("Not found", { status: 404 });
  const rows = await query<Record<string, unknown>>(`select ${COLS.join(",")} from leads where deleted_at is null order by created_at desc`);
  await audit(actor(s), "lead.export", "lead", null, { rows: rows.length });
  return new Response(`﻿${[COLS.map(cell), ...rows.map((r) => COLS.map((c) => cell(r[c])))].map((r) => r.join(",")).join("\r\n")}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="leads.csv"', "cache-control": "no-store" } });
}
