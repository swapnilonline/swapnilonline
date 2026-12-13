import "server-only";
import { scoreLead, type LeadScore } from "@/lib/lead-scoring";
import { NURTURE_STOP_STAGES } from "@/lib/sequence-rules";
import { CHALLENGES, QUALIFICATION, STAGES, label } from "@/lib/options";
import { json, one, query, setClause, tx, type Q } from "./db";
import { audit, notify, SYSTEM } from "./log";
import { normalise } from "./consent";
import { readSetting } from "./settings";
import { alertFounder } from "./messaging";
import { emitEvent } from "./integrations/providers";

export type Touch = { source?: string; medium?: string; campaign?: string; referrer?: string; landing?: string; at?: string };
export type LeadInput = {
  name?: string; business_name?: string; email?: string | null; phone?: string | null; job_title?: string; industry?: string; company_size?: string; turnover_range?: string;
  website?: string; location?: string; service_interest?: string[]; marketing_budget?: string; timeline?: string; is_decision_maker?: boolean; challenge?: string; desired_outcome?: string;
};
export type Lead = {
  id: string; ref: string; name: string; business_name: string; email: string | null; phone: string | null; job_title: string | null; industry: string | null; company_size: string | null;
  turnover_range: string | null; website: string | null; location: string | null; service_interest: string[]; marketing_budget: string | null; timeline: string | null; is_decision_maker: boolean | null;
  challenge: string | null; desired_outcome: string | null; source_id: string | null; entry_point: string; first_touch: Touch; last_touch: Touch; assessment_score: number | null;
  qualification_score: number; qualification_class: string; score_is_manual: boolean; assigned_to: string | null; deal_value: number | null; stage: string; stage_changed_at: Date;
  lost_reason: string | null; follow_up_at: Date | null; is_sample: boolean; created_at: Date; updated_at: Date; company_id: string | null; contact_id: string | null;
};

/** Maps a recorded visit to one of the lead sources used in reports. */
export function sourceOf(t: Touch): string {
  const s = (t.source ?? "").toLowerCase(), m = (t.medium ?? "").toLowerCase(), r = (t.referrer ?? "").toLowerCase();
  const paid = /cpc|ppc|paid|ads?$/.test(m);
  if (/google/.test(s) && paid) return "google_ads";
  if (/facebook|instagram|meta|^fb|^ig/.test(s) && paid) return "meta_ads";
  if (/email|newsletter/.test(m) || s === "newsletter") return "email";
  const x = s || r;
  if (!x) return "direct";
  if (/chatgpt|openai|perplexity|claude|gemini|copilot/.test(x)) return "ai_search";
  if (/google/.test(x)) return "google_organic";
  if (/bing|duckduckgo|yahoo|ecosia|brave/.test(x)) return "other_organic";
  if (/linkedin|lnkd/.test(x)) return "linkedin";
  if (/facebook|instagram|youtube|twitter|t\.co|x\.com|whatsapp|threads/.test(x)) return "social";
  if (m === "referral" || r) return "referral";
  return "other";
}

/** Answers that may change over time. A later form may refresh these, but never someone's name or contact details. */
const REFRESHABLE = ["industry", "company_size", "turnover_range", "marketing_budget", "timeline", "is_decision_maker", "challenge", "desired_outcome"] as const;
const FILL_ONLY = ["name", "business_name", "phone", "email", "job_title", "website", "location"] as const;

/**
 * Creates a lead or adds to the existing one. Email identifies a person; phone does when no email is known.
 * Public forms are untrusted, so contact details already on file are kept and differences are noted for review.
 */
export async function upsertLead(input: LeadInput, ctx: { entry: string; first?: Touch; last?: Touch; sample?: boolean; detail?: string }): Promise<{ id: string; created: boolean }> {
  const i = { ...input, email: input.email ? normalise("email", input.email) : null, phone: input.phone ? `+${normalise("whatsapp", input.phone)}` : null };
  const out = await tx(async (t) => {
    // Serialises simultaneous submissions from the same person, such as a double click.
    await t.query("select pg_advisory_xact_lock(hashtext($1))", [i.email ?? i.phone ?? "manual"]);
    let found = i.email ? await one<Lead>("select * from leads where email = $1 and deleted_at is null", [i.email], t) : null;
    if (!found && i.phone) found = await one<Lead>("select * from leads where phone = $1 and deleted_at is null and (email is null or $2::text is null) order by created_at limit 1", [i.phone, i.email], t);

    if (found) {
      const patch: Record<string, unknown> = {};
      const differs: string[] = [];
      for (const k of FILL_ONLY) if (i[k]) { if (!found[k]) patch[k] = i[k]; else if (String(found[k]).toLowerCase() !== String(i[k]).toLowerCase()) differs.push(`${k.replace("_", " ")}: ${i[k]}`); }
      for (const k of REFRESHABLE) if (i[k] !== undefined && i[k] !== "") patch[k] = i[k];
      if (i.service_interest?.length) patch.service_interest = [...new Set([...found.service_interest, ...i.service_interest])];
      if (ctx.last && Object.keys(ctx.last).length) patch.last_touch = json(ctx.last);
      if (Object.keys(patch).length) { const s = setClause(patch, 2); await t.query(`update leads set ${s.sql} where id = $1`, [found.id, ...s.params]); }
      await t.query("insert into lead_activities (lead_id, type, summary, meta) values ($1,$2,$3,$4)", [found.id, ctx.entry, `Returned through ${ctx.entry.replace(/_/g, " ")}`, json({ ...(differs.length ? { differs } : {}), ...(ctx.detail ? { detail: ctx.detail } : {}) })]);
      return { id: found.id, created: false };
    }

    const company = i.business_name ? await one<{ id: string }>("insert into companies (name, industry, website, company_size, turnover_range, location) values ($1,$2,$3,$4,$5,$6) returning id", [i.business_name, i.industry ?? null, i.website ?? null, i.company_size ?? null, i.turnover_range ?? null, i.location ?? null], t) : null;
    const contact = await one<{ id: string }>("insert into contacts (company_id, name, email, phone, job_title) values ($1,$2,$3,$4,$5) returning id", [company?.id ?? null, i.name ?? "", i.email, i.phone, i.job_title ?? null], t);
    const row = {
      company_id: company?.id ?? null, contact_id: contact!.id, name: i.name ?? "", business_name: i.business_name ?? "", email: i.email, phone: i.phone, job_title: i.job_title ?? null,
      industry: i.industry ?? null, company_size: i.company_size ?? null, turnover_range: i.turnover_range ?? null, website: i.website ?? null, location: i.location ?? null,
      service_interest: i.service_interest ?? [], marketing_budget: i.marketing_budget ?? null, timeline: i.timeline ?? null, is_decision_maker: i.is_decision_maker ?? null,
      challenge: i.challenge ?? null, desired_outcome: i.desired_outcome ?? null, source_id: sourceOf(ctx.first ?? {}), entry_point: ctx.entry,
      first_touch: json(ctx.first ?? {}), last_touch: json(ctx.last ?? ctx.first ?? {}), is_sample: ctx.sample ?? false,
    };
    const keys = Object.keys(row);
    const lead = await one<{ id: string }>(`insert into leads (${keys.join(",")}) values (${keys.map((_, n) => `$${n + 1}`).join(",")}) returning id`, Object.values(row), t);
    await t.query("insert into lead_activities (lead_id, type, summary, meta) values ($1,$2,$3,$4)", [lead!.id, ctx.entry, `New lead from ${ctx.entry.replace(/_/g, " ")}`, json(ctx.detail ? { detail: ctx.detail } : {})]);
    return { id: lead!.id, created: true };
  });

  await rescoreLead(out.id);
  if (out.created && !ctx.sample) {
    const l = await getLead(out.id);
    await notify("lead", `New lead: ${l!.business_name || l!.name || l!.ref}`, label(CHALLENGES, l!.challenge) || ctx.entry.replace(/_/g, " "), `/admin/leads/${out.id}`);
    await alertFounder(`New lead: ${l!.business_name || l!.name || l!.ref}`, [`Qualification: ${l!.qualification_score}/100`, `Came from: ${ctx.entry.replace(/_/g, " ")}`], `/admin/leads/${out.id}`);
    await emitEvent("lead.created", { lead_id: out.id, entry: ctx.entry, score: l!.qualification_score });
  }
  return out;
}

export const getLead = (id: string, on?: Q) => one<Lead>("select * from leads where id = $1 and deleted_at is null", [id], on);

/** Recalculates the qualification score. A score set by a person is never overwritten. */
export async function rescoreLead(id: string): Promise<LeadScore | null> {
  const l = await one<Lead & { has_assessment: boolean; has_audit: boolean; has_booking: boolean; touches: number; detail: string | null }>(
    `select l.*, exists(select 1 from assessments a where a.lead_id = l.id and a.status = 'completed') as has_assessment,
       exists(select 1 from website_audits w where w.lead_id = l.id) as has_audit,
       exists(select 1 from appointments p where p.lead_id = l.id and p.status in ('requested','confirmed','completed')) as has_booking,
       (select count(*)::int from lead_activities x where x.lead_id = l.id and x.type = l.entry_point) as touches,
       (select x.meta->>'detail' from lead_activities x where x.lead_id = l.id and x.meta ? 'detail' order by x.created_at desc limit 1) as detail
     from leads l where l.id = $1 and l.deleted_at is null`, [id]);
  if (!l || l.score_is_manual) return null;
  const s = scoreLead({ ...l, hasAssessment: l.has_assessment, hasAudit: l.has_audit, hasBooking: l.has_booking, touches: l.touches }, await readSetting("lead_scoring"));
  if (s.total === l.qualification_score && s.class === l.qualification_class) return s;
  await query("update leads set qualification_score = $2, qualification_class = $3 where id = $1", [id, s.total, s.class]);
  await query("insert into lead_scores (lead_id, total, breakdown, rules_version) values ($1,$2,$3,$4)", [id, s.total, json(s.breakdown), s.version]);
  if (s.class === "high_priority" && l.qualification_class !== "high_priority" && !l.is_sample) {
    await notify("hot_lead", `High-priority lead: ${l.business_name || l.name || l.ref}`, `Qualification ${s.total} out of 100`, `/admin/leads/${id}`);
    await alertFounder(`High-priority lead: ${l.business_name || l.name || l.ref}`, [`Qualification: ${s.total}/100`], `/admin/leads/${id}`);
    await emitEvent("lead.high_priority", { lead_id: id, score: s.total });
  }
  return s;
}

const ORDER = STAGES.map((s) => s.value);

/** Moves a lead and does what the move implies: history, nurture stop, opportunity open or close. */
export async function moveStage(id: string, stage: string, by: { id: string | null; label: string } = SYSTEM, opts: { reason?: string; onlyForward?: boolean } = {}): Promise<boolean> {
  if (!ORDER.includes(stage)) throw new Error("Unknown stage");
  const from = await tx(async (t) => {
    const l = await one<Lead>("select * from leads where id = $1 and deleted_at is null for update", [id], t);
    if (!l || l.stage === stage) return null;
    // Automatic moves only go forward, and never reopen a closed lead.
    if (opts.onlyForward && (["won", "lost"].includes(l.stage) || (l.stage !== "long_term_nurture" && ORDER.indexOf(stage) < ORDER.indexOf(l.stage)))) return null;
    await t.query("update leads set stage = $2, stage_changed_at = now(), lost_reason = case when $2 = 'lost' then $3 else null end where id = $1", [id, stage, opts.reason ?? null]);
    const summary = `${label(STAGES, l.stage)} → ${label(STAGES, stage)}`;
    await t.query("insert into lead_activities (lead_id, actor_id, type, summary, meta) values ($1,$2,'stage',$3,$4)", [id, by.id, summary, json({ from: l.stage, to: stage, by: by.label, reason: opts.reason ?? null })]);
    await audit(by, "lead.stage", "lead", id, { from: l.stage, to: stage }, t);
    if (["qualified", "consultation_booked", "consultation_completed", "proposal_sent", "negotiation"].includes(stage)) {
      await t.query("insert into opportunities (lead_id, name, value) select $1, $2, $3 where not exists (select 1 from opportunities where lead_id = $1 and status = 'open')", [id, l.business_name || l.name || l.ref, l.deal_value ?? 0]);
    }
    if (stage === "won" || stage === "lost") await t.query("update opportunities set status = $2, closed_at = now(), value = coalesce((select deal_value from leads where id = $1), value) where lead_id = $1 and status = 'open'", [id, stage]);
    return l.stage;
  });
  if (!from) return false;
  if (NURTURE_STOP_STAGES.includes(stage)) { const { stopSequences } = await import("./automation"); await stopSequences(id, label(STAGES, stage)); }
  await emitEvent("lead.stage", { lead_id: id, from, to: stage });
  return true;
}

export const className = (c: string) => label(QUALIFICATION, c);
