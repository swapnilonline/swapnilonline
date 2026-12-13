"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { EMAIL_TEMPLATES } from "@/content/platform/messaging";
import { actor } from "@/server/auth";
import { tick } from "@/server/automation";
import { normalise, optOut, recordConsent } from "@/server/consent";
import { one, query, tx } from "@/server/db";
import { audit } from "@/server/log";
import { sendEmail } from "@/server/messaging";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";
const id = z.uuid(), done = () => revalidatePath("/admin", "layout");
export async function decideJob(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "job.decide", async (s) => {
    const d = parse(z.object({ id, do: z.enum(["approve", "cancel", "retry"]) }), f);
    const sql = { approve: "update automation_jobs set status = 'queued', run_at = greatest(run_at, now()) where id = $1 and status = 'awaiting_approval' returning id", cancel: "update automation_jobs set status = 'cancelled', result = 'cancelled by the team' where id = $1 and status in ('queued','awaiting_approval') returning id", retry: "update automation_jobs set status = 'queued', attempts = 0, run_at = now() where id = $1 and status = 'failed' returning id" }[d.do];
    if (!(await one(sql, [d.id]))) throw new Problem("This has already been handled"); await audit(actor(s), `job.${d.do}`, "automation_job", d.id); done();
    return { approve: "Approved", cancel: "Cancelled", retry: "Queued again" }[d.do];
  });
}
export async function approveAll(_: ActionState): Promise<ActionState> {
  return staff("automation.write", "job.approve_all", async (s) => { const r = await query("update automation_jobs set status = 'queued', run_at = greatest(run_at, now()) where status = 'awaiting_approval' returning id"); await audit(actor(s), "job.approve_all", "automation_job", null, { count: r.length }); done(); return `${r.length} approved`; });
}
export async function runNow(_: ActionState): Promise<ActionState> {
  return staff("automation.write", "run_now", async (s) => { const r = await tick(); await audit(actor(s), "automation.run", "automation", null, r); done(); return `Finished: ${r.done} done, ${r.skipped} skipped, ${r.later} moved to later, ${r.failed} failed, ${r.invoicesDrafted} invoices drafted.`; });
}
export async function saveSequence(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "sequence.save", async (s) => {
    const d = parse(z.object({ id, name: z.string().trim().min(2, "Name it").max(80), active: z.string().optional(), requires_approval: z.string().optional(), steps: z.string().transform((v, c) => { try { return JSON.parse(v); } catch { c.addIssue("Bad steps"); return z.NEVER; } }).pipe(z.array(z.object({ day_offset: z.coerce.number().int("Use whole days").min(0).max(365), channel: z.enum(["email", "whatsapp"]), template_key: z.string().min(1) })).min(1, "Keep at least one step").max(20)) }), f);
    if (new Set(d.steps.map((x) => `${x.day_offset}${x.channel}`)).size !== d.steps.length) throw new Problem("Two steps on the same day use the same channel", { steps: "One message per channel per day" });
    const known = new Map((await query<{ key: string; category: string; ch: string }>("select key, category, 'email' as ch from email_templates union all select key, category, 'whatsapp' from whatsapp_templates")).map((t) => [`${t.ch}:${t.key}`, t.category]));
    for (const x of d.steps) { const c = known.get(`${x.channel}:${x.template_key}`); if (!c) throw new Problem(`Choose ${x.channel === "email" ? "an email" : "a WhatsApp"} template for day ${x.day_offset}`, { steps: "The template doesn't match the channel" }); }
    await tx(async (t) => {
      await t.query("update email_sequences set name=$2, active=$3, requires_approval=$4 where id=$1", [d.id, d.name, d.active === "on", d.requires_approval === "on"]); await t.query("delete from email_sequence_steps where sequence_id = $1", [d.id]);
      for (const [n, x] of [...d.steps].sort((a, b) => a.day_offset - b.day_offset).entries()) await t.query("insert into email_sequence_steps (sequence_id, day_offset, channel, template_key, position) values ($1,$2,$3,$4,$5)", [d.id, x.day_offset, x.channel, x.template_key, n + 1]);
      await audit(actor(s), "sequence.update", "email_sequence", d.id, { steps: d.steps.length }, t);
    });
    done(); return "Saved. People already in this sequence keep their current schedule.";
  });
}
export async function blockAddress(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "suppress", async (s) => { const d = parse(z.object({ channel: z.enum(["email", "whatsapp"]), address: z.string().trim().min(5, "Enter an address").max(200) }), f); if (d.channel === "email" && !z.email().safeParse(d.address).success) throw new Problem("Enter a valid email address", { address: "Enter a valid email address" }); await optOut(d.channel, d.address, "manual", "admin"); await audit(actor(s), "suppression.add", "suppression", null, { channel: d.channel }); done(); return "Blocked. No marketing will go there."; });
}
export async function recordOptIn(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "consent.add", async (s) => {
    const d = parse(z.object({ channel: z.enum(["email", "whatsapp"]), address: z.string().trim().min(5, "Enter an address").max(200), wording: z.string().trim().min(10, "Describe what they agreed to, and how").max(400) }), f);
    const a = normalise(d.channel, d.address), block = await one<{ reason: string }>("select reason from suppressions where channel = $1 and address = $2", [d.channel, a]);
    if (block) throw new Problem(`This address is blocked (${block.reason}). They need to opt in again themselves, through a form on the website.`);
    const l = await one<{ id: string }>(`select id from leads where ${d.channel === "email" ? "email" : "phone"} in ($1, '+' || $1) and deleted_at is null limit 1`, [a]);
    await recordConsent({ leadId: l?.id, channel: d.channel, address: a, status: "granted", source: "recorded by the team", wording: d.wording }); await audit(actor(s), "consent.record", "consent", l?.id ?? null, { channel: d.channel }); done(); return "Consent recorded";
  });
}
export async function saveEmailTemplate(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "template.save", async (s) => {
    const d = parse(z.object({ key: z.string().max(60), subject: z.string().trim().min(3, "Write a subject").max(160), body: z.string().trim().min(20, "Write the message").max(10000), reset: z.string().optional() }), f), def = EMAIL_TEMPLATES.find((t) => t.key === d.key);
    const cur = await one<{ name: string; category: string }>("select name, category from email_templates where key = $1", [d.key]) ?? def; if (!cur) throw new Problem("Unknown template");
    const v = d.reset && def ? def : d;
    await query("insert into email_templates (key, name, category, subject, body) values ($1,$2,$3,$4,$5) on conflict (key) do update set subject = excluded.subject, body = excluded.body", [d.key, cur.name, cur.category, v.subject, v.body]); await audit(actor(s), "template.update", "email_template", d.key); done(); return d.reset ? "The original text is back" : "Saved";
  });
}
/** A preview goes only to the signed-in person, never to an address typed into a form. */
export async function testEmail(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "template.test", async (s) => {
    const { key } = parse(z.object({ key: z.string().max(60) }), f), { SAMPLE_VARS } = await import("@/lib/template-vars"), t = await one<{ category: string }>("select category from email_templates where key = $1", [key]);
    if (t?.category === "marketing") throw new Problem("Marketing templates can't be test-sent, because every one needs a person's consent. Use the preview.");
    const r = await sendEmail({ key, to: s.email, vars: SAMPLE_VARS }); done(); return r.status === "sent" ? `Sent to ${s.email}` : r.status === "simulated" ? "Outbound email is off, so this was only logged." : `Not sent: ${r.reason}`;
  });
}
export async function saveWhatsapp(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("automation.write", "wa_template.save", async (s) => { const d = parse(z.object({ id, name: z.string().trim().min(2).max(80), provider_name: z.string().trim().regex(/^[a-z0-9_]*$/, "Lower-case letters, numbers and underscores only").max(100), language: z.string().trim().regex(/^[a-z]{2}(_[A-Z]{2})?$/, "For example en or en_US"), category: z.enum(["marketing", "utility"]), body: z.string().trim().min(10, "Write the message").max(1024, "WhatsApp allows 1,024 characters"), approval: z.enum(["not_submitted", "pending", "approved", "rejected"]) }), f); await query("update whatsapp_templates set name=$2, provider_name=$3, language=$4, category=$5, body=$6, approval=$7 where id=$1", [d.id, d.name, d.provider_name, d.language, d.category, d.body, d.approval]); await audit(actor(s), "wa_template.update", "whatsapp_template", d.id); done(); return "Saved"; });
}
