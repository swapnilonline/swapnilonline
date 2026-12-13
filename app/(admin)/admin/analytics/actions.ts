"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actor } from "@/server/auth";
import { query } from "@/server/db";
import { audit } from "@/server/log";
import { type ActionState, parse, staff } from "@/server/admin/action";
export async function saveSpend(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("billing.write", "spend.save", async (s) => { const d = parse(z.object({ source_id: z.string().min(1, "Choose a channel").max(40), month: z.string().regex(/^\d{4}-\d\d$/, "Choose a month"), amount: z.string().trim().min(1, "Enter an amount").transform(Number).pipe(z.number("Enter an amount").min(0).max(1e9)) }), f); await query("insert into marketing_spend (source_id, month, amount) values ($1,$2,$3) on conflict (source_id, month) do update set amount = excluded.amount", [d.source_id, `${d.month}-01`, d.amount]); await audit(actor(s), "spend.save", "marketing_spend", d.source_id, { month: d.month, amount: d.amount }); revalidatePath("/admin", "layout"); return "Saved"; });
}
