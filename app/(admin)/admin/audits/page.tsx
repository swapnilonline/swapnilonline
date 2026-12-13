import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, Sample, Table, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import type { Measurements } from "@/server/audits";
import { dateTime } from "@/lib/format";
import { newAudit } from "./actions";
export const metadata: Metadata = { title: "Website audits" };
export default async function Page() {
  const s = await requireStaff("crm.read"), rows = await query<{ id: string; url: string; status: string; error: string | null; created_at: Date; is_sample: boolean; lead_id: string | null; lead: string | null; measurements: Measurements; reviewed: boolean }>("select a.id, a.url, a.status, a.error, a.created_at, a.is_sample, a.lead_id, a.measurements, a.manual_review <> '{}'::jsonb as reviewed, coalesce(nullif(l.business_name,''), l.name) as lead from website_audits a left join leads l on l.id = a.lead_id order by a.created_at desc limit 100");
  return <><Head title="Website audits" sub="Automated checks, with room for your own judgement on the rest." />{s.permissions.has("crm.write") && <Panel className="mb-5"><ActionForm action={newAudit}><div className="flex items-end gap-3 max-sm:flex-col max-sm:items-stretch"><Field className="flex-1" label="Check a website" name="url" placeholder="company.com" /><Submit>Run audit</Submit></div></ActionForm></Panel>}
    {rows.length === 0 ? <Panel><Empty>No audits yet.</Empty></Panel> : <Table caption="Website audits" head={["Website", "Status", { t: "Performance", right: true }, "Manual review", "Lead", "Run"]}>{rows.map((a) => <tr key={a.id}><Td><Link href={`/admin/audits/${a.id}`} className="font-semibold text-ink underline-offset-4 hover:underline [overflow-wrap:anywhere]">{a.url.replace(/^https?:\/\/|\/$/g, "")}</Link><Sample on={a.is_sample} />{a.error && <span className="block text-[14px] text-ink-soft">{a.error}</span>}</Td><Td><Tag s={a.status} /></Td><Td right>{a.measurements?.pagespeed?.scores.performance ?? "Not assessed"}</Td><Td>{a.reviewed ? "Started" : "Not started"}</Td><Td>{a.lead_id ? <Link className="tlink" href={`/admin/leads/${a.lead_id}`}>{a.lead}</Link> : "None"}</Td><Td className="whitespace-nowrap">{dateTime(a.created_at)}</Td></tr>)}</Table>}</>;
}
