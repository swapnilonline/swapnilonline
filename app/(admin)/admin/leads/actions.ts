"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { BUDGET, CHALLENGES, COMPANY_SIZE, INDUSTRIES, SERVICE_INTEREST, STAGES, TIMELINE, TURNOVER, values } from "@/lib/options";
import { classify } from "@/lib/lead-scoring";
import { actor } from "@/server/auth";
import { json, one, query, setClause, tx } from "@/server/db";
import { audit } from "@/server/log";
import { getLead, moveStage, rescoreLead, upsertLead } from "@/server/leads";
import { convertLead } from "@/server/customers";
import { createProposal } from "@/server/proposals";
import { enrol, stopSequences } from "@/server/automation";
import { normalise } from "@/server/consent";
import { readSetting } from "@/server/settings";
import { zonedToUtc } from "@/lib/slots";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";

const id = z.uuid(), txt = (n: number) => z.string().trim().max(n).optional().transform((s) => s || null), pick = (v: [string, ...string[]]) => z.union([z.enum(v), z.literal("")]).optional().transform((s) => s || null);
const person = {
  name: z.string().trim().max(80).default(""), business_name: z.string().trim().max(120).default(""), email: z.union([z.literal(""), z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"))]).optional().transform((s) => s || null),
  phone: z.string().trim().regex(/^(\+?[\d\s()-]{10,20})?$/, "Enter a valid number").optional().transform((s) => (s ? `+${normalise("whatsapp", s)}` : null)), job_title: txt(80), location: txt(120), website: txt(200),
  industry: pick(values(INDUSTRIES)), company_size: pick(values(COMPANY_SIZE)), turnover_range: pick(values(TURNOVER)), marketing_budget: pick(values(BUDGET)), timeline: pick(values(TIMELINE)), challenge: pick(values(CHALLENGES)),
};
const refresh = (i?: string) => { revalidatePath("/admin", "layout"); if (i) revalidatePath(`/admin/leads/${i}`); };

export async function addLead(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.add", async (s) => {
    const d = parse(z.object({ ...person, source_id: z.string().max(40).optional(), note: z.string().trim().max(2000).optional() }), f);
    if (!d.name && !d.business_name) throw new Problem("Enter a name or a business name", { name: "Enter a name or a business name" });
    const { source_id, note, ...lead } = d, r = await upsertLead(Object.fromEntries(Object.entries(lead).filter(([, v]) => v !== null)), { entry: "manual", detail: note });
    if (r.created && source_id) await query("update leads set source_id = $2 where id = $1", [r.id, source_id]);
    await audit(actor(s), r.created ? "lead.create" : "lead.merge", "lead", r.id);
    refresh(); redirect(`/admin/leads/${r.id}${r.created ? "" : "?merged=1"}`);
  });
}
export async function updateLead(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.update", async (s) => {
    const { id: i, decision, deal_value, ...d } = parse(z.object({ id, ...person, decision: z.enum(["", "yes", "no"]).optional(), deal_value: z.union([z.literal(""), z.coerce.number("Enter an amount").min(0).max(1e10)]).optional(), desired_outcome: txt(500), assigned_to: z.union([z.literal(""), id]).optional().transform((x) => x || null) }), f);
    const set = setClause({ ...d, service_interest: f.getAll("service_interest").map(String).filter((x) => values(SERVICE_INTEREST).includes(x)), is_decision_maker: decision ? decision === "yes" : null, deal_value: deal_value === "" || deal_value === undefined ? null : deal_value }, 2);
    if (!(await query(`update leads set ${set.sql} where id = $1 and deleted_at is null returning id`, [i, ...set.params])).length) throw new Problem("This lead no longer exists");
    await rescoreLead(i); await audit(actor(s), "lead.update", "lead", i); refresh(i);
    return "Saved";
  });
}
export async function setStage(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.stage", async (s) => {
    const d = parse(z.object({ id, stage: z.enum(values(STAGES)), reason: z.string().trim().max(300).optional() }), f);
    if (d.stage === "lost" && !d.reason) throw new Problem("Write down why, so the pattern is visible later", { reason: "Add a short reason" });
    await moveStage(d.id, d.stage, actor(s), { reason: d.reason }); refresh(d.id);
    return "Moved";
  });
}
/** Called by the pipeline board. */
export async function dragStage(leadId: string, stage: string, reason?: string): Promise<ActionState> {
  const f = new FormData(); f.set("id", leadId); f.set("stage", stage); if (reason) f.set("reason", reason);
  return setStage(null, f);
}
export async function addNote(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.note", async (s) => {
    const d = parse(z.object({ id, body: z.string().trim().min(2, "Write something first").max(5000), kind: z.enum(["note", "meeting", "requirement", "negotiation"]) }), f);
    await query("insert into lead_notes (lead_id, author_id, body, kind) values ($1,$2,$3,$4)", [d.id, s.userId, d.body, d.kind]); refresh(d.id);
    return "Note added";
  });
}
export async function setFollowUp(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.follow_up", async () => {
    const d = parse(z.object({ id, date: z.union([z.literal(""), z.iso.date()]), time: z.union([z.literal(""), z.string().regex(/^\d\d:\d\d$/)]).optional() }), f);
    await query("update leads set follow_up_at = $2 where id = $1", [d.id, d.date ? zonedToUtc(d.date, d.time || "10:00", "Asia/Kolkata") : null]); refresh(d.id);
    return d.date ? "Follow-up set" : "Follow-up cleared";
  });
}
export async function setScore(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.score", async (s) => {
    const d = parse(z.object({ id, score: z.union([z.literal(""), z.coerce.number("Enter 0 to 100").int().min(0, "Enter 0 to 100").max(100, "Enter 0 to 100")]), reason: z.string().trim().max(300).optional(), mode: z.enum(["manual", "auto"]) }), f);
    if (d.mode === "auto") { await query("update leads set score_is_manual = false, qualification_score = 0 where id = $1", [d.id]); await rescoreLead(d.id); refresh(d.id); return "Back to automatic scoring"; }
    if (d.score === "" || !d.reason) throw new Problem("Enter a score and a reason", { ...(d.score === "" ? { score: "Enter 0 to 100" } : {}), ...(d.reason ? {} : { reason: "Say why" }) });
    const c = classify(d.score, (await readSetting("lead_scoring")).bands);
    await tx(async (t) => {
      await t.query("update leads set qualification_score = $2, qualification_class = $3, score_is_manual = true where id = $1", [d.id, d.score, c]);
      await t.query("insert into lead_scores (lead_id, total, breakdown, rules_version, is_manual, reason, created_by) values ($1,$2,$3,'manual',true,$4,$5)", [d.id, d.score, json({}), d.reason, s.userId]);
      await audit(actor(s), "lead.score", "lead", d.id, { score: d.score, reason: d.reason }, t);
    });
    refresh(d.id); return "Score set by you. Automatic scoring won't change it.";
  });
}
export async function leadSequence(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "lead.sequence", async () => {
    const d = parse(z.object({ id, do: z.enum(["start", "stop"]) }), f);
    if (d.do === "stop") { await stopSequences(d.id, "stopped by the team"); refresh(d.id); return "Sequence stopped"; }
    const r = await enrol(d.id); refresh(d.id);
    if (r !== "enrolled") throw new Problem({ no_consent: "This person hasn't agreed to marketing email, so no sequence can start.", already: "A sequence has already run for this person.", stopped_stage: "This lead has moved past the nurture stage.", none: "No active sequence fits this lead." }[r]);
    return "Sequence started";
  });
}
export async function newProposal(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("proposals.write", "proposal.create", async (s) => { const p = await createProposal(parse(z.object({ id }), f).id, actor(s)); refresh(); redirect(`/admin/proposals/${p}`); });
}
export async function makeCustomer(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("customers.write", "customer.convert", async (s) => { const c = await convertLead(parse(z.object({ id }), f).id, actor(s)); refresh(); redirect(`/admin/customers/${c}`); });
}
/** Hides the lead everywhere. Use a privacy request to erase someone's data for good. */
export async function archiveLead(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "lead.archive", async (s) => {
    const { id: i } = parse(z.object({ id }), f);
    if (!(await getLead(i))) throw new Problem("This lead no longer exists");
    if (await one("select 1 from customers where lead_id = $1", [i])) throw new Problem("This lead is a customer, so it can't be archived.");
    await stopSequences(i, "archived"); await query("update leads set deleted_at = now() where id = $1", [i]); await audit(actor(s), "lead.archive", "lead", i); refresh(); redirect("/admin/leads");
  });
}
export async function addTask(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "task.add", async (s) => {
    const d = parse(z.object({ title: z.string().trim().min(2, "Name the task").max(200), due_on: z.union([z.literal(""), z.iso.date()]).optional(), lead_id: id.optional() }), f);
    await query("insert into tasks (title, due_on, lead_id, created_by) values ($1,$2,$3,$4)", [d.title, d.due_on || null, d.lead_id ?? null, s.userId]); refresh(d.lead_id);
    return "Task added";
  });
}
export async function finishTask(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("crm.write", "task.done", async () => { await query("update tasks set done_at = now() where id = $1", [parse(z.object({ id }), f).id]); refresh(); return "Done"; });
}
