import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Pager, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST } from "@/lib/format";
import { CHALLENGES, INDUSTRIES, label, STAGES } from "@/lib/options";
import AddLead from "./AddLead";

export const metadata: Metadata = { title: "Leads" };
const SIZE = 40;
export default async function Page({ searchParams }: PageProps<"/admin/leads">) {
  const s = await requireStaff("crm.read"), q = await searchParams, cls = q1(q.class), stage = q1(q.stage), source = q1(q.source), find = q1(q.q).slice(0, 80), page = Math.max(1, Number(q1(q.page)) || 1);
  const where = "deleted_at is null and ($1 = '' or qualification_class = $1) and ($2 = '' or stage = $2) and ($3 = '' or source_id = $3) and ($4 = '' or concat_ws(' ', name, business_name, email, phone, ref) ilike '%' || $4 || '%')", p = [cls, stage, source, find.replace(/[%_\\]/g, "\\$&")];
  const [rows, counts, sources] = await Promise.all([
    query<{ id: string; ref: string; name: string; business_name: string; industry: string | null; challenge: string | null; qualification_score: number; qualification_class: string; stage: string; source: string | null; created_at: Date; is_sample: boolean; assessment_score: number | null }>(`select l.id, l.ref, l.name, l.business_name, l.industry, l.challenge, l.qualification_score, l.qualification_class, l.stage, l.assessment_score, l.created_at, l.is_sample, (select name from lead_sources where id = l.source_id) as source from leads l where ${where} order by created_at desc limit ${SIZE} offset ${(page - 1) * SIZE}`, p),
    query<{ c: string; n: number }>("select qualification_class as c, count(*)::int as n from leads where deleted_at is null group by 1"), query<{ id: string; name: string }>("select id, name from lead_sources order by name"),
  ]);
  const [{ n: total }] = await query<{ n: number }>(`select count(*)::int as n from leads where ${where}`, p), of = (c: string) => counts.find((x) => x.c === c)?.n ?? 0, keep = { class: cls, stage, source, q: find };
  return (
    <>
      <Head title="Leads" sub={`${counts.reduce((a, b) => a + b.n, 0)} in total`}><Button asChild variant="outline"><a href="/api/admin/leads.csv">Download CSV</a></Button>{s.permissions.has("crm.write") && <AddLead sources={sources.map((x) => ({ value: x.id, label: x.name }))} />}</Head>
      <Tabs base="/admin/leads" param="class" current={cls} keep={{ stage, source, q: find }} items={[["", "All"], ["high_priority", "High priority", of("high_priority")], ["qualified", "Qualified", of("qualified")], ["nurture", "Nurture", of("nurture")], ["educational", "Educational", of("educational")]]} />
      <form className="mb-4 grid gap-2 sm:grid-cols-[1fr_190px_190px_auto]"><input type="hidden" name="class" value={cls} /><input className="field" type="search" name="q" defaultValue={find} placeholder="Name, business, email or phone" aria-label="Search leads" /><select className="field" name="stage" defaultValue={stage} aria-label="Stage"><option value="">Every stage</option>{STAGES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select><select className="field" name="source" defaultValue={source} aria-label="Source"><option value="">Every source</option>{sources.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select><Button type="submit" variant="outline">Filter</Button></form>
      {rows.length === 0 ? <Panel><Empty>{find || cls || stage || source ? "No leads match these filters." : "No leads yet. They appear here when someone uses a form, an assessment or the booking page."}</Empty></Panel> : (
        <Table caption="Leads" head={["Business", "Main challenge", { t: "Qualification", right: true }, { t: "Health score", right: true }, "Stage", "Source", "Added"]}>{rows.map((l) => <tr key={l.id} className="hover:bg-surface-2/50"><Td><Link href={`/admin/leads/${l.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{l.business_name || l.name || l.ref}</Link><Sample on={l.is_sample} /><span className="block text-[14px] text-ink-soft">{[l.business_name && l.name, label(INDUSTRIES, l.industry)].filter(Boolean).join(", ")}</span></Td><Td>{label(CHALLENGES, l.challenge) || "Not given"}</Td><Td right><strong className="text-ink">{l.qualification_score}</strong><span className="mt-1 block"><Tag s={l.qualification_class} /></span></Td><Td right>{l.assessment_score ?? "None"}</Td><Td>{label(STAGES, l.stage)}</Td><Td>{l.source ?? "Unknown"}</Td><Td className="whitespace-nowrap">{dateIST(l.created_at)}</Td></tr>)}</Table>)}
      <Pager base="/admin/leads" page={page} total={total} size={SIZE} keep={keep} />
    </>
  );
}
