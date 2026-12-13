import "server-only";
import { normalise, optOut } from "./consent";
import { one, query, tx } from "./db";
import { audit } from "./log";
type By = { id: string | null; label: string };

const leadIds = async (email: string) => (await query<{ id: string }>("select id from leads where email = $1", [normalise("email", email)])).map((r) => r.id);

/** Everything held about one email address, for an access request. */
export async function exportPerson(email: string) {
  const e = normalise("email", email), ids = await leadIds(e), by = (sql: string) => query(sql, [ids]);
  return {
    generated_at: new Date().toISOString(), email: e,
    contact: await by("select ref, name, business_name, email, phone, job_title, location, website, industry, turnover_range, company_size, marketing_budget, timeline, is_decision_maker, challenge, desired_outcome, service_interest, first_touch, last_touch, created_at from leads where id = any($1)"),
    consents: await query("select channel, purpose, status, wording, source, created_at from consents where address = $1 order by created_at", [e]),
    assessments: await by("select a.kind, a.completed_at, r.total, r.band, (select jsonb_object_agg(question_id, value) from assessment_answers where assessment_id = a.id) as answers from assessments a left join assessment_results r on r.assessment_id = a.id where a.lead_id = any($1)"),
    website_audits: await by("select url, status, created_at from website_audits where lead_id = any($1)"),
    appointments: await by("select type, status, starts_at, answers from appointments where lead_id = any($1)"),
    proposals: await by("select ref, title, status, one_time_total, monthly_total, sent_at from proposals where lead_id = any($1) and status not in ('draft','approved')"),
    messages: await query("select channel, category, subject, status, created_at from message_logs where address = $1 or lead_id = any($2) order by created_at", [e, ids]),
    customer_records: await query("select c.name, c.email, c.phone, c.gstin, c.billing_address, c.created_at from customers c where c.email = $1 or c.lead_id = any($2)", [e, ids]),
  };
}

/**
 * Erases an enquirer for good. Customers are refused: invoices and contracts have to be kept for tax, so a person decides
 * what can go. The address stays on the block list, because that is the only way to honour "don't contact me" afterwards.
 */
export async function eraseLeads(where: { email?: string; id?: string }, by: By): Promise<{ erased: number; isCustomer: boolean }> {
  const ids = where.id ? [where.id] : await leadIds(where.email!);
  const people = await query<{ id: string; email: string | null; phone: string | null; company_id: string | null; contact_id: string | null }>("select id, email, phone, company_id, contact_id from leads where id = any($1)", [ids]);
  if (await one("select 1 from customers where lead_id = any($1) or email = $2", [ids, where.email ? normalise("email", where.email) : people[0]?.email ?? null])) return { erased: 0, isCustomer: true };
  const addresses = [...people.flatMap((p) => [p.email, p.phone && normalise("whatsapp", p.phone)]), where.email && normalise("email", where.email)].filter(Boolean) as string[];
  await tx(async (t) => {
    await t.query("delete from assessments where lead_id = any($1)", [ids]);
    await t.query("delete from website_audits where lead_id = any($1)", [ids]);
    await t.query("delete from assistant_conversations where lead_id = any($1)", [ids]);
    await t.query("delete from downloads where lead_id = any($1)", [ids]);
    await t.query("update appointments set answers = '{}', outcome = null where lead_id = any($1)", [ids]);
    await t.query("update appointments set status = 'cancelled' where lead_id = any($1) and status in ('requested','pending_payment','confirmed')", [ids]);
    await t.query("delete from message_logs where lead_id = any($1) or address = any($2)", [ids, addresses]);
    await t.query("delete from consents where lead_id = any($1) or address = any($2)", [ids, addresses]);
    await t.query("delete from notifications where href = any($1)", [ids.map((i) => `/admin/leads/${i}`)]);
    await t.query("delete from leads where id = any($1)", [ids]);
    await t.query("delete from contacts c where c.id = any($1) and not exists (select 1 from leads where contact_id = c.id)", [people.map((p) => p.contact_id).filter(Boolean)]);
    await t.query("delete from companies c where c.id = any($1) and not exists (select 1 from leads where company_id = c.id) and not exists (select 1 from customers where company_id = c.id)", [people.map((p) => p.company_id).filter(Boolean)]);
    await audit(by, "privacy.erase", "lead", null, { count: ids.length }, t);
  });
  for (const a of new Set(people.map((p) => p.email).filter(Boolean) as string[])) await optOut("email", a, "deleted", "erasure");
  return { erased: ids.length, isCustomer: false };
}

/** Enquiries past the 24 months stated in the privacy policy. Somebody reviews them; nothing is deleted silently. */
export const RETENTION_MONTHS = 24;
export const dueForReview = () => query<{ id: string; ref: string; name: string; last: Date }>(
  `select l.id, l.ref, coalesce(nullif(l.business_name,''), nullif(l.name,''), l.ref) as name, greatest(l.created_at, coalesce((select max(created_at) from lead_activities where lead_id = l.id), l.created_at)) as last
   from leads l where not exists (select 1 from customers where lead_id = l.id)
   and greatest(l.created_at, coalesce((select max(created_at) from lead_activities where lead_id = l.id), l.created_at)) < now() - make_interval(months => ${RETENTION_MONTHS}) order by 4 limit 200`);
