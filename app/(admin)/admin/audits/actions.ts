"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actor } from "@/server/auth";
import { runAudit, startAudit } from "@/server/audits";
import { json, query } from "@/server/db";
import { audit } from "@/server/log";
import { UnsafeUrl } from "@/server/safe-fetch";
import { MANUAL_CHECKS } from "@/lib/audit-checks";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";

export async function newAudit(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "audit.new", async () => {
    const { url } = parse(z.object({ url: z.string().trim().min(4, "Enter a website address").max(300) }), f);
    let a; try { a = await startAudit(url); } catch (e) { if (e instanceof UnsafeUrl) throw new Problem(e.message, { url: e.message }); throw e; }
    after(() => runAudit(a.id)); redirect(`/admin/audits/${a.id}`);
  });
}
export async function saveReview(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "audit.review", async (s) => {
    const { id } = parse(z.object({ id: z.uuid() }), f), review: Record<string, { status: string; detail: string }> = {};
    for (const c of MANUAL_CHECKS) {
      const status = String(f.get(`s_${c.id}`) ?? ""), detail = String(f.get(`d_${c.id}`) ?? "").trim().slice(0, 600);
      if (!["good", "attention", "problem"].includes(status)) continue;
      if (!detail) throw new Problem(`Write a sentence for “${c.label}”`, { [`d_${c.id}`]: "Say what you saw" });
      review[c.id] = { status, detail };
    }
    await query("update website_audits set manual_review = $2 where id = $1", [id, json(review)]); await audit(actor(s), "audit.review", "website_audit", id); revalidatePath(`/admin/audits/${id}`);
    return "Saved. The visitor's page and the PDF now show your review.";
  });
}
