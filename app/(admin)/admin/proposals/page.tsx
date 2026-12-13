import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST, inr } from "@/lib/format";
export const metadata: Metadata = { title: "Proposals" };
export default async function Page({ searchParams }: PageProps<"/admin/proposals">) {
  await requireStaff("crm.read"); const st = q1((await searchParams).status);
  const rows = await query<{ id: string; ref: string; title: string; status: string; one_time_total: number; monthly_total: number; valid_until: string | null; sent_at: Date | null; lead_id: string; lead: string; is_sample: boolean }>("select p.id, p.ref, p.title, p.status, p.one_time_total, p.monthly_total, p.valid_until, p.sent_at, p.lead_id, coalesce(nullif(l.business_name,''), l.name) as lead, l.is_sample from proposals p join leads l on l.id = p.lead_id where $1 = '' or p.status = $1 order by p.created_at desc limit 200", [st]);
  return <><Head title="Proposals" sub="Start one from a lead. Nothing reaches a client until it has been approved and sent." /><Tabs base="/admin/proposals" param="status" current={st} items={[["", "All"], ["draft", "Draft"], ["approved", "Approved"], ["sent", "Sent"], ["viewed", "Viewed"], ["negotiation", "Negotiation"], ["accepted", "Accepted"], ["declined", "Declined"], ["expired", "Expired"]]} />
    {rows.length === 0 ? <Panel><Empty>No proposals here.</Empty></Panel> : <Table caption="Proposals" head={["Proposal", "For", { t: "One-time", right: true }, { t: "Monthly", right: true }, "Status", "Sent", "Valid until"]}>{rows.map((p) => <tr key={p.id}><Td><Link href={`/admin/proposals/${p.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{p.title}</Link><span className="block text-[14px] text-ink-soft">{p.ref}</span></Td><Td><Link className="tlink" href={`/admin/leads/${p.lead_id}`}>{p.lead}</Link><Sample on={p.is_sample} /></Td><Td right>{inr(p.one_time_total)}</Td><Td right>{inr(p.monthly_total)}</Td><Td><Tag s={p.status} /></Td><Td>{p.sent_at ? dateIST(p.sent_at) : "Not sent"}</Td><Td>{p.valid_until ? dateIST(p.valid_until) : "Open"}</Td></tr>)}</Table>}</>;
}
