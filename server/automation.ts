import "server-only";
import { baseUrl } from "@/lib/site";
import { NURTURE_STOP_STAGES, outsideQuietHours, stepTime } from "@/lib/sequence-rules";
import type { Result } from "@/lib/assessment";
import { dateTime, timeIn } from "@/lib/format";
import { json, one, query } from "./db";
import { hasMarketingConsent, suppressionOf } from "./consent";
import { logError, notify } from "./log";
import { sendEmail, sendWhatsapp, type SendResult, type Vars } from "./messaging";
import { readSetting } from "./settings";
import type { Lead } from "./leads";

type Job = { id: string; kind: string; payload: Record<string, string>; lead_id: string | null; enrollment_id: string | null; attempts: number; run_at: Date };
const MAX_ATTEMPTS = 4;

export async function enqueue(kind: string, payload: Record<string, unknown>, o: { runAt?: Date; leadId?: string | null; enrollmentId?: string; dedupe?: string; status?: "queued" | "awaiting_approval" } = {}) {
  await query("insert into automation_jobs (kind, payload, lead_id, enrollment_id, run_at, dedupe_key, status) values ($1,$2,$3,$4,$5,$6,$7) on conflict (dedupe_key) do nothing",
    [kind, json(payload), o.leadId ?? null, o.enrollmentId ?? null, o.runAt ?? new Date(), o.dedupe ?? null, o.status ?? "queued"]);
}

/** Starts the nurture sequence that matches the lead's industry, if the lead agreed to marketing email. */
export async function enrol(leadId: string, now = new Date()): Promise<"enrolled" | "no_consent" | "already" | "stopped_stage" | "none"> {
  const l = await one<Lead>("select * from leads where id = $1 and deleted_at is null", [leadId]);
  if (!l?.email) return "none";
  if (NURTURE_STOP_STAGES.includes(l.stage)) return "stopped_stage";
  if (!(await hasMarketingConsent("email", l.email)) || (await suppressionOf("email", l.email))) return "no_consent";
  const seq = await one<{ id: string; requires_approval: boolean }>(
    "select id, requires_approval from email_sequences where active and ($1 = any(string_to_array(audience, ',')) or audience = '') order by (audience = '') limit 1", [l.industry ?? ""]);
  if (!seq) return "none";
  // One run of the series per person. Coming back through another form doesn't restart it.
  if (await one("select 1 from sequence_enrollments where lead_id = $1 and status in ('active','completed')", [leadId])) return "already";
  const e = await one<{ id: string }>("insert into sequence_enrollments (sequence_id, lead_id) values ($1,$2) on conflict (lead_id) where status = 'active' do nothing returning id", [seq.id, leadId]);
  if (!e) return "already";
  const rules = await readSetting("messaging");
  const steps = await query<{ id: string; day_offset: number; channel: string; template_key: string }>("select id, day_offset, channel, template_key from email_sequence_steps where sequence_id = $1 order by day_offset", [seq.id]);
  for (const s of steps) await enqueue("sequence_step", { template: s.template_key, channel: s.channel, day: s.day_offset }, {
    leadId, enrollmentId: e.id, runAt: stepTime(now, s.day_offset, rules), dedupe: `seq:${e.id}:${s.id}`, status: seq.requires_approval || rules.approve_marketing ? "awaiting_approval" : "queued",
  });
  await query("insert into lead_activities (lead_id, type, summary) values ($1,'nurture','Nurture series started')", [leadId]);
  return "enrolled";
}

export async function stopSequences(leadId: string, reason: string) {
  const rows = await query<{ id: string }>("update sequence_enrollments set status = 'stopped', stop_reason = $2 where lead_id = $1 and status = 'active' returning id", [leadId, reason]);
  if (!rows.length) return;
  await query("update automation_jobs set status = 'cancelled', result = $2 where enrollment_id = any($1) and status in ('queued','awaiting_approval')", [rows.map((r) => r.id), reason]);
  await query("insert into lead_activities (lead_id, type, summary) values ($1,'nurture',$2)", [leadId, `Nurture series stopped: ${reason}`]);
}

export async function leadVars(l: Lead): Promise<Vars & { hasResult: 1 | 0 }> {
  const a = await one<{ token: string; result: Pick<Result, "total" | "band" | "opportunities"> }>(
    "select a.token, jsonb_build_object('total', r.total, 'band', r.band, 'opportunities', r.opportunities) as result from assessments a join assessment_results r on r.assessment_id = a.id where a.lead_id = $1 and a.kind = 'health' order by a.completed_at desc limit 1", [l.id]);
  const o = a?.result.opportunities ?? [];
  const b = baseUrl();
  return {
    hasResult: a ? 1 : 0, first_name: l.name.split(" ")[0], business_name: l.business_name, industry: l.industry, score: a?.result.total, band: a?.result.band,
    top_priority: o[0]?.title, top_action: o[0]?.first, second_priority: o[1]?.title, second_action: o[1]?.first,
    report_url: a ? `${b}/assessment/result/${a.token}` : `${b}/assessment`, booking_url: `${b}/book`, calculator_url: `${b}/revenue-calculator`, checklist_url: `${b}/resources`,
    article_url: l.industry && ["manufacturing", "industrial_supply", "export"].includes(l.industry) ? `${b}/insights/manufacturing-b2b-leads` : `${b}/insights/ai-improve-sales-follow-ups`,
  };
}

type Outcome = { status: "done" | "skipped"; result: string } | { status: "later"; at: Date; result: string };
const fromSend = (r: SendResult): Outcome => {
  if (r.status === "failed") throw new Error(r.reason);
  if (r.status === "deferred") return { status: "later", at: r.until!, result: r.reason! };
  return r.status === "suppressed" ? { status: "skipped", result: r.reason! } : { status: "done", result: r.status };
};

const handlers: Record<string, (j: Job, now: Date) => Promise<Outcome>> = {
  async sequence_step(j, now) {
    const e = await one<{ status: string }>("select status from sequence_enrollments where id = $1", [j.enrollment_id]);
    const l = await one<Lead>("select * from leads where id = $1 and deleted_at is null", [j.lead_id]);
    if (!l || e?.status !== "active") return { status: "skipped", result: "series is no longer active" };
    if (NURTURE_STOP_STAGES.includes(l.stage)) { await stopSequences(l.id, "stage changed"); return { status: "skipped", result: "stage changed" }; }
    const rules = await readSetting("messaging");
    const ok = outsideQuietHours(now, rules);
    if (ok.getTime() !== now.getTime()) return { status: "later", at: ok, result: "quiet hours" };
    const vars = await leadVars(l);
    if (j.payload.template === "nurture_recommendations" && !vars.hasResult) return finish(j, { status: "skipped", result: "no assessment to base recommendations on" });
    const r = j.payload.channel === "whatsapp"
      ? (l.phone ? await sendWhatsapp({ key: j.payload.template, to: l.phone, vars, leadId: l.id }) : ({ status: "suppressed", reason: "no phone number" } as SendResult))
      : await sendEmail({ key: j.payload.template, to: l.email!, vars, leadId: l.id, dedupe: `job:${j.id}` });
    const out = fromSend(r);
    if (out.status === "done") await query("insert into lead_activities (lead_id, type, summary) values ($1,'email',$2)", [l.id, `Day ${j.payload.day} message ${out.result}`]);
    return out.status === "later" ? out : finish(j, out);
  },

  async booking_reminder(j) {
    const a = await one<{ id: string; token: string; starts_at: Date; status: string; type: string; visitor_timezone: string; meeting_url: string | null; lead_id: string }>("select * from appointments where id = $1", [j.payload.appointment]);
    if (!a || a.status !== "confirmed" || new Date(a.starts_at).toISOString() !== j.payload.starts) return { status: "skipped", result: "meeting moved or cancelled" };
    const l = await one<Lead>("select * from leads where id = $1 and deleted_at is null", [a.lead_id]);
    if (!l?.email) return { status: "skipped", result: "no email" };
    const vars = { first_name: l.name.split(" ")[0], meeting_time: dateTime(a.starts_at, a.visitor_timezone), meeting_clock: timeIn(a.starts_at, a.visitor_timezone), meeting_link: a.meeting_url, manage_url: `${baseUrl()}/book/manage/${a.token}` };
    const out = fromSend(await sendEmail({ key: j.payload.template, to: l.email, vars, leadId: l.id, dedupe: `job:${j.id}` }));
    if (l.phone && j.payload.template === "reminder_1h") await sendWhatsapp({ key: "wa_reminder", to: l.phone, vars, leadId: l.id });
    return out;
  },

  async post_meeting(j) {
    const a = await one<{ status: string; lead_id: string; starts_at: Date }>("select status, lead_id, starts_at from appointments where id = $1", [j.payload.appointment]);
    // Waits for the founder to mark the meeting completed, so nobody is thanked for a call they missed.
    if (a?.status === "confirmed") {
      if (Date.now() - new Date(a.starts_at).getTime() > 3 * 86400_000) return { status: "skipped", result: "outcome never recorded" };
      return { status: "later", at: new Date(Date.now() + 3 * 3600_000), result: "waiting for the meeting outcome" };
    }
    if (a?.status !== "completed") return { status: "skipped", result: "meeting didn't take place" };
    const l = await one<Lead>("select * from leads where id = $1 and deleted_at is null", [a.lead_id]);
    return l?.email ? fromSend(await sendEmail({ key: "post_meeting", to: l.email, vars: { first_name: l.name.split(" ")[0] }, leadId: l.id, dedupe: `job:${j.id}` })) : { status: "skipped", result: "no email" };
  },
};

async function finish(j: Job, out: Outcome): Promise<Outcome> {
  const left = await one<{ n: number }>("select count(*)::int as n from automation_jobs where enrollment_id = $1 and id <> $2 and status in ('queued','awaiting_approval','running')", [j.enrollment_id, j.id]);
  if (!left?.n) await query("update sequence_enrollments set status = 'completed' where id = $1 and status = 'active'", [j.enrollment_id]);
  return out;
}

/** Runs everything that is due. Safe to call from several places at once: each job is claimed by one worker. */
export async function runDue(limit = 50, now = new Date()): Promise<{ done: number; skipped: number; later: number; failed: number }> {
  const tally = { done: 0, skipped: 0, later: 0, failed: 0 };
  // Jobs left "running" by a crashed worker go back to the queue.
  await query("update automation_jobs set status = 'queued' where status = 'running' and locked_at < now() - interval '10 minutes'");
  for (let n = 0; n < limit; n++) {
    const j = await one<Job>(
      `update automation_jobs set status = 'running', locked_at = now(), attempts = attempts + 1
       where id = (select id from automation_jobs where status = 'queued' and run_at <= $1 order by run_at limit 1 for update skip locked) returning *`, [now]);
    if (!j) break;
    try {
      const h = handlers[j.kind];
      if (!h) throw new Error(`No handler for ${j.kind}`);
      const out = await h(j, now);
      if (out.status === "later") { await query("update automation_jobs set status = 'queued', run_at = $2, result = $3, attempts = attempts - 1 where id = $1", [j.id, out.at, out.result]); tally.later++; }
      else { await query("update automation_jobs set status = $2, result = $3, last_error = null where id = $1", [j.id, out.status, out.result]); tally[out.status]++; }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const dead = j.attempts >= MAX_ATTEMPTS;
      await query("update automation_jobs set status = $2, last_error = $3, run_at = $4 where id = $1", [j.id, dead ? "failed" : "queued", msg.slice(0, 500), dead ? j.run_at : new Date(now.getTime() + 2 ** j.attempts * 5 * 60_000)]);
      await logError("automation", e, { job: j.id, kind: j.kind });
      if (dead) { tally.failed++; if (j.enrollment_id) await finish(j, { status: "skipped", result: "failed" }); await notify("automation", "An automation failed", `${j.kind.replace(/_/g, " ")}: ${msg.slice(0, 120)}`, "/admin/automation?status=failed"); } else tally.later++;
    }
  }
  return tally;
}

/** Everything the scheduler does in one pass. */
export async function tick(now = new Date()) {
  const { expireHolds } = await import("./booking");
  const { generateInvoices } = await import("./billing");
  const jobs = await runDue(100, now);
  const released = await expireHolds(now);
  const invoices = await generateInvoices(now);
  const expired = await query("update proposals set status = 'expired' where status in ('sent','viewed') and valid_until < (now() at time zone 'Asia/Kolkata')::date returning id");
  await query("delete from rate_limits where window_start < now() - interval '2 days'");
  // Unfinished assessments with no contact details have no purpose after 30 days.
  await query("delete from assessments where status = 'started' and lead_id is null and created_at < now() - interval '30 days'");
  await query("delete from assistant_conversations where updated_at < now() - interval '90 days'");
  return { ...jobs, holdsReleased: released, invoicesDrafted: invoices, proposalsExpired: expired.length };
}
