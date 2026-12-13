"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { actor } from "@/server/auth";
import { query } from "@/server/db";
import { audit } from "@/server/log";
import { approveProposal, draftWithAi, PROPOSAL_SECTIONS, saveProposal, sendProposal, type ProposalContent } from "@/server/proposals";
import { convertLead } from "@/server/customers";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";

const id = z.uuid(), done = (i: string) => { revalidatePath("/admin", "layout"); revalidatePath(`/admin/proposals/${i}`); };
export async function save(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.write", "proposal.save", async (s) => {
    const d = parse(z.object({ id, title: z.string().trim().min(3, "Give it a title").max(160), valid_until: z.iso.date("Choose a date"), gst_rate: z.coerce.number().min(0).max(50), items: z.string().transform((v, c) => { try { return JSON.parse(v); } catch { c.addIssue("Bad items"); return z.NEVER; } }).pipe(z.array(z.object({ description: z.string().trim().min(2, "Describe every item").max(300), kind: z.enum(["one_time", "monthly"]), quantity: z.coerce.number().positive("Quantity must be above zero").max(1000), unit_price: z.coerce.number().min(0).max(1e9), package_id: z.string().nullish().transform((x) => (x && /^[0-9a-f-]{36}$/.test(x) ? x : null)) })).max(40)) }), f);
    const content = Object.fromEntries(PROPOSAL_SECTIONS.map(([k]) => [k, String(f.get(`c_${k}`) ?? "").replace(/\r\n?/g, "\n").trim().slice(0, 8000)])) as ProposalContent;
    try { await saveProposal(d.id, { ...d, content }, actor(s)); } catch (e) { throw new Problem(e instanceof Error ? e.message : "Couldn't save"); }
    done(d.id); return "Saved as a draft";
  });
}
export async function aiDraft(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.write", "proposal.ai", async (s) => { const i = parse(z.object({ id }), f).id, r = await draftWithAi(i, actor(s)); if (!r.ok) throw new Problem(r.message); done(i); return r.message; });
}
export async function approve(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.approve", "proposal.approve", async (s) => { const i = parse(z.object({ id }), f).id; try { await approveProposal(i, actor(s)); } catch (e) { throw new Problem(e instanceof Error ? e.message : "Couldn't approve"); } done(i); return "Approved. It can now be sent."; });
}
export async function send(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.approve", "proposal.send", async (s) => { const i = parse(z.object({ id }), f).id; try { await sendProposal(i, actor(s)); } catch (e) { throw new Problem(e instanceof Error ? e.message : "Couldn't send"); } done(i); return "The proposal is now live at its private link."; });
}
export async function toCustomer(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "proposal.convert", async (s) => { const { lead } = parse(z.object({ lead: id }), f), c = await convertLead(lead, actor(s)); revalidatePath("/admin", "layout"); redirect(`/admin/customers/${c}`); });
}
export async function removeDraft(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.write", "proposal.delete", async (s) => { const i = parse(z.object({ id }), f).id; if (!(await query("delete from proposals where id = $1 and status = 'draft' returning id", [i])).length) throw new Problem("Only a draft can be deleted"); await audit(actor(s), "proposal.delete", "proposal", i); revalidatePath("/admin", "layout"); redirect("/admin/proposals"); });
}
