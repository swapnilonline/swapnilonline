import type { Metadata } from "next";
import { Head } from "@/components/admin/ui";
import { INDUSTRIES, label } from "@/lib/options";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import Board, { type Card } from "./Board";
export const metadata: Metadata = { title: "Pipeline" };
export default async function Page() {
  const s = await requireStaff("crm.read");
  // Closed leads older than 60 days leave the board but stay in the lead list.
  const rows = await query<{ id: string; name: string; business_name: string; ref: string; industry: string | null; stage: string; qualification_score: number; qualification_class: string; deal_value: number | null; days: number; is_sample: boolean }>("select id, name, business_name, ref, industry, stage, qualification_score, qualification_class, deal_value, greatest(0, floor(extract(epoch from now() - stage_changed_at) / 86400))::int as days, is_sample from leads where deleted_at is null and (stage not in ('won','lost') or stage_changed_at > now() - interval '60 days') order by qualification_score desc, created_at desc limit 400");
  const cards: Card[] = rows.map((l) => ({ id: l.id, title: l.business_name || l.name || l.ref, sub: [l.business_name && l.name, label(INDUSTRIES, l.industry)].filter(Boolean).join(", "), stage: l.stage, score: l.qualification_score, cls: l.qualification_class, value: l.deal_value, days: l.days, sample: l.is_sample }));
  return <><Head title="Pipeline" sub="Drag a card, or use its menu, to move it. Won and lost leads stay here for 60 days." /><Board cards={cards} canEdit={s.permissions.has("crm.write")} /></>;
}
