"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actor } from "@/server/auth";
import { one, query } from "@/server/db";
import { audit } from "@/server/log";
import { ymd } from "@/lib/format";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";
const id = z.uuid(), amount = z.string().trim().min(1, "Enter an amount").transform(Number).pipe(z.number("Enter an amount").min(0).max(1e8));
export async function addSubscription(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "subscription.add", async (s) => {
    const d = parse(z.object({ customer: id, name: z.string().trim().min(2, "Name it").max(160), package_id: z.union([z.literal(""), id]).optional().transform((x) => x || null), category: z.enum(["consulting", "automation", "care", "other"]), monthly_amount: amount, started_on: z.union([z.literal(""), z.iso.date()]).transform((x) => x || ymd(new Date())) }), f);
    const r = (await one<{ id: string }>("insert into subscriptions (customer_id, package_id, name, category, monthly_amount, started_on, next_invoice_on, renews_on) values ($1,$2,$3,$4,$5,$6,$6,$6::date + interval '1 year') returning id", [d.customer, d.package_id, d.name, d.category, d.monthly_amount, d.started_on]))!;
    await audit(actor(s), "subscription.create", "subscription", r.id, { amount: d.monthly_amount }); revalidatePath("/admin", "layout"); return "Added. The first invoice will be drafted on the start date.";
  });
}
export async function changeSubscription(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "subscription.change", async (s) => {
    const d = parse(z.object({ id, monthly_amount: amount, status: z.enum(["active", "paused", "cancelled"]), renews_on: z.union([z.literal(""), z.iso.date()]).transform((x) => x || null), next_invoice_on: z.union([z.literal(""), z.iso.date()]).transform((x) => x || null) }), f);
    if (d.status === "active" && !d.next_invoice_on) throw new Problem("An active subscription needs a next invoice date", { next_invoice_on: "Choose a date" });
    await query("update subscriptions set monthly_amount=$2, status=$3, renews_on=$4, next_invoice_on=$5, cancelled_on = case when $3 = 'cancelled' then coalesce(cancelled_on, (now() at time zone 'Asia/Kolkata')::date) end where id=$1", [d.id, d.monthly_amount, d.status, d.renews_on, d.next_invoice_on]);
    await audit(actor(s), "subscription.update", "subscription", d.id, { amount: d.monthly_amount, status: d.status }); revalidatePath("/admin", "layout"); return "Saved";
  });
}
