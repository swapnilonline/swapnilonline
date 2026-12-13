import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Pager, Panel, q1, Sample, Table, Tabs, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateTime } from "@/lib/format";
export const metadata: Metadata = { title: "Assessments" };
export default async function Page({ searchParams }: PageProps<"/admin/assessments">) {
  await requireStaff("crm.read"); const q = await searchParams, kind = q1(q.kind), page = Math.max(1, Number(q1(q.page)) || 1);
  const [rows, [c]] = await Promise.all([
    query<{ id: string; token: string; kind: string; lead_id: string | null; lead: string | null; business: string | null; total: number | null; band: string | null; status: string; created_at: Date; is_sample: boolean }>("select a.id, a.token, a.kind, a.lead_id, a.status, a.created_at, a.is_sample, coalesce(nullif(l.business_name,''), l.name) as lead, (select value #>> '{}' from assessment_answers x where x.assessment_id = a.id and x.question_id = 'business_name') as business, r.total, r.band from assessments a left join assessment_results r on r.assessment_id = a.id left join leads l on l.id = a.lead_id where a.status = 'completed' and ($1 = '' or a.kind = $1) order by a.created_at desc limit 40 offset $2", [kind, (page - 1) * 40]),
    query<{ done: number; open: number; claimed: number; h: number; ai: number }>("select count(*) filter (where status = 'completed' and ($1 = '' or kind = $1))::int as done, count(*) filter (where status = 'started')::int as open, count(*) filter (where lead_id is not null)::int as claimed, count(*) filter (where status = 'completed' and kind = 'health')::int as h, count(*) filter (where status = 'completed' and kind = 'ai_readiness')::int as ai from assessments", [kind]),
  ]);
  return <><Head title="Assessments" sub={`${c.h + c.ai} completed, ${c.claimed} asked for the report`} /><Tabs base="/admin/assessments" param="kind" current={kind} items={[["", "All"], ["health", "Business health", c.h], ["ai_readiness", "AI readiness", c.ai]]} />
    {rows.length === 0 ? <Panel><Empty>No completed assessments yet.</Empty></Panel> : <Table caption="Assessments" head={["Business", "Assessment", { t: "Score", right: true }, "Band", "Lead", "Completed", ""]}>{rows.map((a) => <tr key={a.id}><Td className="text-ink">{a.lead ?? a.business ?? "Anonymous"}<Sample on={a.is_sample} /></Td><Td>{a.kind === "health" ? "Business health" : "AI readiness"}</Td><Td right><strong className="text-ink">{a.total}</strong></Td><Td>{a.band}</Td><Td>{a.lead_id ? <Link className="tlink" href={`/admin/leads/${a.lead_id}`}>Open lead</Link> : "No contact details"}</Td><Td className="whitespace-nowrap">{dateTime(a.created_at)}</Td><Td><a className="tlink" href={`/api/reports/assessment/${a.token}`} target="_blank">PDF</a></Td></tr>)}</Table>}<Pager base="/admin/assessments" page={page} total={c.done} size={40} keep={{ kind }} /></>;
}
