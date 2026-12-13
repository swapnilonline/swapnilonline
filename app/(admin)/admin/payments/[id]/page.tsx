import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Field, Rows, Submit } from "@/components/admin/forms";
import { Facts, Head, Panel, Sample, Table, Tag, Td } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/server/auth";
import { one } from "@/server/db";
import { getSetting } from "@/server/settings";
import type { Invoice } from "@/server/billing";
import { dateIST, dateTime, inrExact } from "@/lib/format";
import { issueInvoice, markPaid, saveInvoice, voidInvoice } from "../actions";
export const metadata: Metadata = { title: "Invoice" };
export default async function Page({ params }: PageProps<"/admin/payments/[id]">) {
  const s = await requireStaff("billing.read"), { id } = await params, w = s.permissions.has("billing.write");
  const i = /^[0-9a-f-]{36}$/.test(id) ? await one<Invoice & { customer: string; email: string | null; is_sample: boolean }>("select i.*, c.name as customer, c.email, c.is_sample from invoices i join customers c on c.id = i.customer_id where i.id = $1", [id]) : null;
  if (!i) notFound();
  const draft = i.status === "draft" && w, noGstin = i.gst_rate > 0 && !(await getSetting("site")).gstin;
  return <><Head back={["/admin/payments", "Payments"]} title={i.ref} sub={<><Link className="tlink" href={`/admin/customers/${i.customer_id}`}>{i.customer}</Link><Sample on={i.is_sample} /></>}><Tag s={i.status} /><Button asChild variant="outline"><a href={`/api/reports/invoice/${i.id}`} target="_blank">PDF</a></Button></Head>
    <div className="grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]"><Panel title="Items">{draft ? <ActionForm action={saveInvoice} className="flex flex-col gap-5"><input type="hidden" name="id" value={id} /><Rows key={JSON.stringify(i.items)} name="items" label="Lines" add="Add a line" hint="Prices are in rupees, before GST" value={i.items as never} blank={{ description: "", quantity: 1, unit_price: 0 }} columns={[{ key: "description", label: "Description", width: "3 1 260px" }, { key: "quantity", label: "Quantity", type: "number", width: "0 1 80px" }, { key: "unit_price", label: "Price", type: "number", width: "1 1 120px" }]} /><div className="grid gap-4 sm:grid-cols-2"><Field label="GST %" name="gst_rate" inputMode="decimal" defaultValue={i.gst_rate} /><Field label="Due on" name="due_on" type="date" optional hint="Empty means the standard term from the day you send it" defaultValue={i.due_on ?? ""} /></div><div><Submit variant="outline">Save draft</Submit></div></ActionForm> : <Table caption="Invoice lines" min={420} head={["Description", { t: "Quantity", right: true }, { t: "Price", right: true }]}>{i.items.map((x, n) => <tr key={n}><Td>{x.description}</Td><Td right>{x.quantity}</Td><Td right>{inrExact(x.unit_price)}</Td></tr>)}</Table>}
      <div className="mt-5"><Facts cols="grid-cols-3" items={[["Before GST", inrExact(i.subtotal)], [`GST ${i.gst_rate}%`, inrExact(i.gst_amount)], ["Total", <strong key="t">{inrExact(i.total)}</strong>]]} /></div></Panel>
      <div className="flex flex-col gap-5"><Panel title="Next step">
        {noGstin && <p className="mb-4 rounded-md bg-warn-soft p-3 text-[15px] text-warn">This invoice charges GST, but your GSTIN isn&rsquo;t in <Link href="/admin/settings/site" className="underline">Settings</Link> yet. Add it before sending.</p>}{draft && <ActionForm action={issueInvoice}><input type="hidden" name="id" value={id} /><p className="mb-3">{i.email ? `Goes to ${i.email} and appears in their portal. Save your changes first.` : "There's no email on file, so it will only appear in their portal."}</p><Submit confirm={`Send ${inrExact(i.total)} to ${i.customer}?`}>Send invoice</Submit></ActionForm>}
        {i.status === "sent" && <>{i.payment_url && <p className="mb-4 [overflow-wrap:anywhere]">Payment link: <a className="tlink" href={i.payment_url} target="_blank" rel="noreferrer">{i.payment_url}</a></p>}{w && <ActionForm action={markPaid} className="flex flex-col gap-3"><input type="hidden" name="id" value={id} /><Field label="Bank transfer or cheque reference" name="reference" /><div><Submit confirm="Have you seen the money arrive?">Mark as paid</Submit></div></ActionForm>}</>}
        {i.status === "paid" && <p>Paid {dateTime(i.paid_at!)}.</p>}{i.status === "void" && <p>This invoice was voided.</p>}</Panel>
        <Panel title="Dates"><Facts items={[["Created", dateIST(i.created_at)], ["Issued", i.issued_on && dateIST(i.issued_on)], ["Due", i.due_on && dateIST(i.due_on)], ["For the month from", i.period && dateIST(i.period)]]} /></Panel>
        {w && ["draft", "sent"].includes(i.status) && <ActionForm action={voidInvoice}><input type="hidden" name="id" value={id} /><Submit variant="danger" size="sm" confirm="Void this invoice?">Void invoice</Submit></ActionForm>}</div></div></>;
}
