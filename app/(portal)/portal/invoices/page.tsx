import type { Metadata } from "next";
import { Empty, Head, Panel, Table, Tag, Td } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { dateIST, inrExact } from "@/lib/format";
import { portal } from "../data";
export const metadata: Metadata = { title: "Invoices" };
export default async function Page() {
  const { data: rows } = await portal((q) => q<{ id: string; ref: string; status: string; total: number; due_on: string | null; issued_on: string | null; payment_url: string | null; late: boolean }>("select id, ref, status, total, due_on, issued_on, payment_url, status = 'sent' and due_on < (now() at time zone 'Asia/Kolkata')::date as late from invoices order by created_at desc"));
  return <><Head title="Invoices" sub="Totals include GST." />{rows.length === 0 ? <Panel><Empty>No invoices yet.</Empty></Panel> : <Table caption="Invoices" min={560} head={["Invoice", { t: "Total", right: true }, "Status", "Due", ""]}>{rows.map((i) => <tr key={i.id}><Td><a className="tlink" href={`/api/reports/invoice/${i.id}`} target="_blank">{i.ref}</a>{i.issued_on && <span className="block text-[14px] text-ink-soft">{dateIST(i.issued_on)}</span>}</Td><Td right>{inrExact(i.total)}</Td><Td><Tag s={i.late ? "failed" : i.status}>{{ sent: i.late ? "Overdue" : "To pay", paid: "Paid", void: "Cancelled" }[i.status]}</Tag></Td><Td>{i.due_on ? dateIST(i.due_on) : ""}</Td><Td right>{i.status === "sent" && i.payment_url && <Button asChild size="sm"><a href={i.payment_url}>Pay now</a></Button>}</Td></tr>)}</Table>}</>;
}
