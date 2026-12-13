import "server-only";
import { baseUrl } from "@/lib/site";
import { dateIST, inrExact, ymd } from "@/lib/format";
import { isLocalDb, json, one, query, tx } from "./db";
import { sign } from "./crypto";
import { logError, notify, SYSTEM, audit } from "./log";
import { sendEmail } from "./messaging";
import { emitEvent, razorpayLink, razorpayUsable } from "./integrations/providers";
import { readSetting } from "./settings";

export type InvoiceItem = { description: string; quantity: number; unit_price: number };
export type Invoice = {
  id: string; ref: string; customer_id: string; subscription_id: string | null; proposal_id: string | null; period: string | null; status: "draft" | "sent" | "paid" | "void"; issued_on: string | null; due_on: string | null;
  items: InvoiceItem[]; subtotal: number; gst_rate: number; gst_amount: number; total: number; payment_url: string | null; paid_at: Date | null; created_at: Date;
};

const paise = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export function totals(items: InvoiceItem[], gstRate: number) {
  const subtotal = paise(items.reduce((n, i) => n + paise(i.quantity * i.unit_price), 0));
  const gst_amount = paise((subtotal * gstRate) / 100);
  return { subtotal, gst_amount, total: paise(subtotal + gst_amount) };
}
/** Same day next month, or the last day when the month is shorter. The anchor keeps the 31st from drifting to the 28th. */
export function addMonth(date: string, anchorDay = Number(date.slice(8, 10))): string {
  const [y, m] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(anchorDay, last))).toISOString().slice(0, 10);
}

export async function createInvoice(p: { customerId: string; items: InvoiceItem[]; subscriptionId?: string; proposalId?: string; period?: string }): Promise<Invoice> {
  const { gst_rate } = await readSetting("billing");
  const t = totals(p.items, gst_rate);
  if (!p.items.length || t.total <= 0) throw new Error("An invoice needs at least one item with a price");
  return (await one<Invoice>("insert into invoices (customer_id, subscription_id, proposal_id, period, items, subtotal, gst_rate, gst_amount, total) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning *",
    [p.customerId, p.subscriptionId ?? null, p.proposalId ?? null, p.period ?? null, json(p.items), t.subtotal, gst_rate, t.gst_amount, t.total]))!;
}

/** Drafts one invoice per subscription per month. Drafts are never sent without a person pressing send. */
export async function generateInvoices(now = new Date()): Promise<number> {
  const today = ymd(now);
  const subs = await query<{ id: string; customer_id: string; name: string; monthly_amount: number; next_invoice_on: string; started_on: string }>("select * from subscriptions where status = 'active' and next_invoice_on <= $1 and monthly_amount > 0", [today]);
  let n = 0;
  for (const s of subs) {
    let due = s.next_invoice_on;
    for (let guard = 0; due <= today && guard < 12; guard++) {
      const exists = await one("select 1 from invoices where subscription_id = $1 and period = $2 and status <> 'void'", [s.id, due]);
      if (!exists) { await createInvoice({ customerId: s.customer_id, subscriptionId: s.id, period: due, items: [{ description: `${s.name}, month from ${dateIST(due)}`, quantity: 1, unit_price: s.monthly_amount }] }); n++; }
      due = addMonth(due, Number(s.started_on.slice(8, 10)));
    }
    await query("update subscriptions set next_invoice_on = $2 where id = $1", [s.id, due]);
  }
  if (n) await notify("billing", `${n} subscription ${n === 1 ? "invoice is" : "invoices are"} ready to review`, "Check and send from Payments.", "/admin/payments");
  return n;
}

export async function sendInvoice(id: string, by: { id: string | null; label: string }): Promise<Invoice> {
  const { due_days } = await readSetting("billing");
  const inv = await one<Invoice & { customer_name: string; email: string | null; phone: string | null; is_sample: boolean }>("select i.*, c.name as customer_name, c.email, c.phone, c.is_sample from invoices i join customers c on c.id = i.customer_id where i.id = $1", [id]);
  if (!inv || !["draft", "sent"].includes(inv.status)) throw new Error("This invoice can't be sent");
  if (inv.gst_rate > 0 && !(await readSetting("site")).gstin && !isLocalDb()) throw new Error("This invoice charges GST, but your GSTIN isn't in Settings yet. Add it there, or set GST to 0.");
  let url = inv.payment_url;
  if (!url) {
    const simulated = !razorpayUsable();
    if (!simulated || isLocalDb()) {
      const pay = (await one<{ id: string }>("insert into payments (purpose, invoice_id, customer_id, provider, amount, is_sample) values ('invoice',$1,$2,$3,$4,$5) returning id", [inv.id, inv.customer_id, simulated ? "simulated" : "razorpay", inv.total, inv.is_sample]))!;
      if (simulated) url = `${baseUrl()}/pay/test/${pay.id}?s=${sign("pay", pay.id)}`;
      else {
        const link = await razorpayLink({ amount: inv.total, description: `Invoice ${inv.ref}`, reference: pay.id, name: inv.customer_name, email: inv.email, phone: inv.phone, callbackUrl: `${baseUrl()}/portal/invoices` });
        url = link.url;
        await query("update payments set provider_link_id = $2 where id = $1", [pay.id, link.id]);
      }
      await query("update payments set url = $2 where id = $1", [pay.id, url]);
    }
  }
  const out = (await one<Invoice>("update invoices set status = 'sent', payment_url = $2, issued_on = coalesce(issued_on, $3::date), due_on = coalesce(due_on, $3::date + $4::int) where id = $1 returning *", [id, url, ymd(new Date()), due_days]))!;
  await audit(by, "invoice.send", "invoice", id, { ref: inv.ref });
  if (inv.email) await sendEmail({ key: "invoice_sent", to: inv.email, customerId: inv.customer_id, vars: { first_name: inv.customer_name, invoice_ref: inv.ref, amount: inrExact(inv.total), due_on: dateIST(out.due_on!), payment_url: url ?? `${baseUrl()}/portal/invoices` } });
  return out;
}

/**
 * Records a payment exactly once. Callers must already have verified it: a signed Razorpay webhook,
 * the local test page, or a person marking a bank transfer.
 */
export async function settlePayment(p: { paymentId?: string; linkId?: string; providerPaymentId: string; amount: number; method?: string }): Promise<"paid" | "duplicate" | "mismatch" | "unknown"> {
  type Pay = { id: string; purpose: string; amount: number; status: string; appointment_id: string | null; invoice_id: string | null; lead_id: string | null };
  const r = await tx(async (t) => {
    const pay = await one<Pay>(`select * from payments where ${p.paymentId ? "id" : "provider_link_id"} = $1 for update`, [p.paymentId ?? p.linkId], t);
    if (!pay) return { state: "unknown" as const };
    if (pay.status === "paid") return { state: "duplicate" as const };
    if (Math.abs(pay.amount - p.amount) > 0.009) return { state: "mismatch" as const, pay };
    await t.query("update payments set status = 'paid', provider_payment_id = $2, method = $3, paid_at = now() where id = $1", [pay.id, p.providerPaymentId, p.method ?? null]);
    if (pay.invoice_id) await t.query("update invoices set status = 'paid', paid_at = now() where id = $1 and status <> 'void'", [pay.invoice_id]);
    return { state: "paid" as const, pay };
  });
  if (r.state === "mismatch") { await logError("payments", new Error("Amount doesn't match"), { payment: r.pay!.id }); await notify("billing", "Payment amount doesn't match", "Check this payment by hand before confirming anything.", "/admin/payments"); }
  if (r.state === "paid") {
    const { track } = await import("./analytics");
    await track({ name: "payment_success", props: { purpose: r.pay!.purpose }, leadId: r.pay!.lead_id });
    await notify("billing", `Payment received: ${inrExact(p.amount)}`, r.pay!.purpose, "/admin/payments");
    await emitEvent("payment.success", { payment_id: r.pay!.id, purpose: r.pay!.purpose });
    if (r.pay!.appointment_id) { const { confirm } = await import("./booking"); await confirm(r.pay!.appointment_id); }
  }
  return r.state;
}

/** For bank transfers and cheques. */
export async function recordManualPayment(invoiceId: string, reference: string, by: { id: string | null; label: string }) {
  const inv = await one<Invoice & { is_sample: boolean }>("select i.*, c.is_sample from invoices i join customers c on c.id = i.customer_id where i.id = $1 and i.status = 'sent'", [invoiceId]);
  if (!inv) throw new Error("Only a sent invoice can be marked as paid");
  const pay = (await one<{ id: string }>("insert into payments (purpose, invoice_id, customer_id, provider, amount, is_sample) values ('invoice',$1,$2,'manual',$3,$4) returning id", [inv.id, inv.customer_id, inv.total, inv.is_sample]))!;
  await settlePayment({ paymentId: pay.id, providerPaymentId: `manual:${pay.id}`, amount: inv.total, method: reference || "bank transfer" });
  await query("update payments set status = 'expired' where invoice_id = $1 and status = 'created'", [inv.id]);
  await audit(by ?? SYSTEM, "invoice.mark_paid", "invoice", invoiceId, { reference });
}
