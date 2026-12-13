"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actor } from "@/server/auth";
import { createInvoice, recordManualPayment, sendInvoice, totals } from "@/server/billing";
import { json, one, query } from "@/server/db";
import { audit } from "@/server/log";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";
const id = z.uuid(), done = () => revalidatePath("/admin", "layout");
const say = (e: unknown) => new Problem(e instanceof Error ? e.message : "That didn't work");
export async function newInvoice(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "invoice.new", async (s) => { const i = await createInvoice({ customerId: parse(z.object({ customer: id }), f).customer, items: [] }); await audit(actor(s), "invoice.create", "invoice", i.id); done(); redirect(`/admin/payments/${i.id}`); });
}
export async function saveInvoice(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "invoice.save", async (s) => {
    const d = parse(z.object({ id, gst_rate: z.coerce.number("Enter a rate").min(0).max(50), due_on: z.union([z.literal(""), z.iso.date()]).transform((x) => x || null), items: z.string().transform((v, c) => { try { return JSON.parse(v); } catch { c.addIssue("Bad items"); return z.NEVER; } }).pipe(z.array(z.object({ description: z.string().trim().min(2, "Describe every item").max(300), quantity: z.coerce.number().positive("Quantity must be above zero").max(1000), unit_price: z.coerce.number().min(0).max(1e9) })).min(1, "Add at least one item").max(40)) }), f), t = totals(d.items, d.gst_rate);
    if (!(await query("update invoices set items=$2, gst_rate=$3, subtotal=$4, gst_amount=$5, total=$6, due_on=$7 where id=$1 and status='draft' returning id", [d.id, json(d.items), d.gst_rate, t.subtotal, t.gst_amount, t.total, d.due_on])).length) throw new Problem("Only a draft can be edited. Void this one and make another.");
    await audit(actor(s), "invoice.update", "invoice", d.id, { total: t.total }); done(); return "Saved";
  });
}
export async function issueInvoice(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "invoice.send", async (s) => {
    const i = parse(z.object({ id }), f).id, r = await one<{ total: number }>("select total from invoices where id = $1", [i]);
    if (!r || r.total <= 0) throw new Problem("Add items with a price before sending");
    try { await sendInvoice(i, actor(s)); } catch (e) { throw say(e); } done(); return "Sent. It's also in the client's portal.";
  });
}
export async function markPaid(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "invoice.paid", async (s) => { const d = parse(z.object({ id, reference: z.string().trim().min(2, "Enter the transfer or cheque reference").max(120) }), f); try { await recordManualPayment(d.id, d.reference, actor(s)); } catch (e) { throw say(e); } done(); return "Marked as paid"; });
}
export async function voidInvoice(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "invoice.void", async (s) => {
    const i = parse(z.object({ id }), f).id;
    if (!(await query("update invoices set status = 'void' where id = $1 and status in ('draft','sent') returning id", [i])).length) throw new Problem("A paid invoice can't be voided");
    const open = await query("update payments set status = 'expired' where invoice_id = $1 and status = 'created' returning provider", [i]) as { provider: string }[];
    await audit(actor(s), "invoice.void", "invoice", i); done(); return open.some((p) => p.provider === "razorpay") ? "Voided. Cancel the payment link in Razorpay too, or it can still be paid." : "Voided";
  });
}
