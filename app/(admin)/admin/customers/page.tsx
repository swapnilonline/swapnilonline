import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST, inr } from "@/lib/format";
export const metadata: Metadata = { title: "Customers" };
export default async function Page({ searchParams }: PageProps<"/admin/customers">) {
  const s = await requireStaff("customers.read"), st = q1((await searchParams).status), money = s.permissions.has("billing.read");
  const rows = await query<{ id: string; name: string; email: string | null; status: string; is_sample: boolean; created_at: Date; mrr: number; due: number; submitted: Date | null; tickets: number }>("select c.id, c.name, c.email, c.status, c.is_sample, c.created_at, coalesce((select sum(monthly_amount) from subscriptions where customer_id = c.id and status = 'active'),0) as mrr, coalesce((select sum(total) from invoices where customer_id = c.id and status = 'sent'),0) as due, (select submitted_at from onboarding_submissions where customer_id = c.id) as submitted, (select count(*)::int from support_tickets where customer_id = c.id and status <> 'resolved') as tickets from customers c where $1 = '' or c.status = $1 order by c.created_at desc", [st]);
  return <><Head title="Customers" sub="A lead becomes a customer when you convert it, usually after a proposal is accepted." /><Tabs base="/admin/customers" param="status" current={st} items={[["", "All"], ["onboarding", "Onboarding"], ["active", "Active"], ["paused", "Paused"], ["churned", "Churned"]]} />
    {rows.length === 0 ? <Panel><Empty>No customers here yet.</Empty></Panel> : <Table caption="Customers" head={["Customer", "Status", "Onboarding form", ...(money ? [{ t: "Monthly", right: true }, { t: "Owed", right: true }] : []), { t: "Open tickets", right: true }, "Since"]}>{rows.map((c) => <tr key={c.id}><Td><Link href={`/admin/customers/${c.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{c.name}</Link><Sample on={c.is_sample} /><span className="block text-[14px] text-ink-soft">{c.email}</span></Td><Td><Tag s={c.status} /></Td><Td>{c.submitted ? "Received" : "Waiting"}</Td>{money && <><Td right>{inr(c.mrr)}</Td><Td right>{inr(c.due)}</Td></>}<Td right>{c.tickets}</Td><Td>{dateIST(c.created_at)}</Td></tr>)}</Table>}</>;
}
