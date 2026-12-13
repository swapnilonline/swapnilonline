import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, Select, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, q1, Sample, Tabs, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST, inr } from "@/lib/format";
import { changeSubscription } from "./actions";
export const metadata: Metadata = { title: "Subscriptions" };
export default async function Page({ searchParams }: PageProps<"/admin/subscriptions">) {
  const s = await requireStaff("billing.read"), st = q1((await searchParams).status) || "active";
  const rows = await query<{ id: string; name: string; category: string; monthly_amount: number; status: string; started_on: string; renews_on: string | null; next_invoice_on: string | null; customer_id: string; customer: string; is_sample: boolean }>("select s.*, c.name as customer, c.is_sample from subscriptions s join customers c on c.id = s.customer_id where $1 = 'all' or s.status = $1 order by s.next_invoice_on nulls last", [st]);
  const real = rows.filter((r) => !r.is_sample && r.status === "active").reduce((a, r) => a + r.monthly_amount, 0);
  return <><Head title="Subscriptions" sub={`${inr(real)} a month from active subscriptions, before GST. Add one from the customer's page.`} /><Tabs base="/admin/subscriptions" param="status" current={st} items={[["active", "Active"], ["paused", "Paused"], ["cancelled", "Cancelled"], ["all", "All"]]} />
    {rows.length === 0 ? <Panel><Empty>No subscriptions here.</Empty></Panel> : <ul className="flex flex-col gap-3">{rows.map((r) => <li key={r.id} className="rounded-lg border border-line bg-surface p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><strong className="text-ink">{r.name}</strong><Sample on={r.is_sample} /><p><Link className="tlink" href={`/admin/customers/${r.customer_id}`}>{r.customer}</Link>, since {dateIST(r.started_on)}</p></div><div className="text-right"><p className="font-display text-[20px] font-bold text-ink">{inr(r.monthly_amount)}<span className="font-body text-[14px] font-normal text-body"> a month</span></p><Tag s={r.status} /></div></div><p className="mt-1 text-[14.5px] text-ink-soft">{r.next_invoice_on && r.status === "active" && `Next invoice ${dateIST(r.next_invoice_on)}. `}{r.renews_on && `Renews ${dateIST(r.renews_on)}.`}</p>
      {s.permissions.has("billing.write") && <details className="mt-2"><summary className="cursor-pointer font-semibold text-accent-text">Change</summary><ActionForm action={changeSubscription} className="mt-3 grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-5"><input type="hidden" name="id" value={r.id} /><Field label="Monthly amount, ₹" name="monthly_amount" inputMode="decimal" defaultValue={r.monthly_amount} /><Select label="Status" name="status" defaultValue={r.status} options={[{ value: "active", label: "Active" }, { value: "paused", label: "Paused" }, { value: "cancelled", label: "Cancelled" }]} /><Field label="Next invoice" name="next_invoice_on" type="date" defaultValue={r.next_invoice_on ?? ""} /><Field label="Renews" name="renews_on" type="date" optional defaultValue={r.renews_on ?? ""} /><Submit>Save</Submit></ActionForm></details>}</li>)}</ul>}</>;
}
