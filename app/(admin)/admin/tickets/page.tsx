import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateTime } from "@/lib/format";
export const metadata: Metadata = { title: "Support tickets" };
export default async function Page({ searchParams }: PageProps<"/admin/tickets">) {
  await requireStaff("customers.read"); const st = q1((await searchParams).status) || "open";
  const rows = await query<{ id: string; ref: string; subject: string; status: string; customer: string; updated_at: Date; is_sample: boolean }>("select t.id, t.ref, t.subject, t.status, t.updated_at, c.name as customer, c.is_sample from support_tickets t join customers c on c.id = t.customer_id where $1 = 'all' or t.status = $1 order by t.updated_at desc limit 200", [st]);
  return <><Head title="Support tickets" /><Tabs base="/admin/tickets" param="status" current={st} items={[["open", "Open"], ["waiting", "Waiting for the client"], ["resolved", "Resolved"], ["all", "All"]]} />{rows.length === 0 ? <Panel><Empty>No tickets here.</Empty></Panel> : <Table caption="Tickets" head={["Ticket", "Customer", "Status", "Last change"]}>{rows.map((t) => <tr key={t.id}><Td><Link href={`/admin/tickets/${t.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{t.subject}</Link><span className="block text-[14px] text-ink-soft">{t.ref}</span></Td><Td>{t.customer}<Sample on={t.is_sample} /></Td><Td><Tag s={t.status} /></Td><Td>{dateTime(t.updated_at)}</Td></tr>)}</Table>}</>;
}
