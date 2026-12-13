/**
 * Sample records for trying the admin and the portal. Every one has is_sample = true, an invented "Example" name and an
 * address ending in .test, which can never receive email. The admin labels them and leaves them out of real figures.
 */
import { query, one } from "@/server/db";
import { upsertLead, moveStage } from "@/server/leads";
import { completeAssessment, startAssessment } from "@/server/assessments";
import { createBooking } from "@/server/booking";
import { approveProposal, createProposal, sendProposal } from "@/server/proposals";
import { convertLead } from "@/server/customers";
import { recordManualPayment, sendInvoice } from "@/server/billing";
import { track } from "@/server/analytics";
import { DEFINITIONS, questionsOf } from "@/lib/assessment";
import { SYSTEM } from "@/server/log";
import { CHALLENGES } from "@/lib/options";

const DAY = 86400_000, ago = (days: number) => new Date(Date.now() - days * DAY);
// Repeatable, so two people looking at sample data see the same thing.
let seed = 7; const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648), pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)];
const NAMES = ["Asha", "Bharat", "Chitra", "Dev", "Esha", "Farid", "Gita", "Harish", "Indira", "Jatin", "Kavya", "Laxman", "Meera", "Nikhil", "Omana", "Pranav", "Rekha", "Sameer", "Tara", "Uday", "Vidya", "Waman", "Yash", "Zoya"];
const FIRMS: [string, string][] = [["Pumps", "manufacturing"], ["Castings", "manufacturing"], ["Packaging", "manufacturing"], ["Valves", "industrial_supply"], ["Bearings", "industrial_supply"], ["Spices Export", "export"], ["Textiles Export", "export"], ["Clinic", "healthcare"], ["Wellness", "healthcare"], ["Advisers", "professional_services"], ["Architects", "professional_services"], ["Home Store", "ecommerce"]];
const TOUCH = [{ source: "google", medium: "organic", landing: "/insights/manufacturing-b2b-leads" }, { source: "google", medium: "organic", landing: "/" }, { source: "google", medium: "cpc", campaign: "sample-consulting", landing: "/solutions/lead-generation-sales-funnels" }, { source: "linkedin", medium: "social", landing: "/about" }, { source: "", medium: "", landing: "/" }, { source: "chatgpt.com", medium: "referral", landing: "/pricing" }];

export async function removeSample() {
  // Browser tests use the same addresses, which can't belong to a real person, so they are cleared with the samples.
  await query("update leads set is_sample = true where email like '%@sample.test'");
  await query("update customers set is_sample = true where lead_id in (select id from leads where is_sample)");
  for (const t of ["appointments", "assessments", "website_audits"]) await query(`update ${t} set is_sample = true where lead_id in (select id from leads where is_sample)`);
  await query("update payments set is_sample = true where invoice_id in (select i.id from invoices i join customers c on c.id = i.customer_id where c.is_sample)");
  for (const s of ["delete from payments where is_sample", "delete from invoices where customer_id in (select id from customers where is_sample)", "delete from documents where customer_id in (select id from customers where is_sample)", "delete from customers where is_sample", "delete from appointments where is_sample", "delete from assessments where is_sample", "delete from website_audits where is_sample", "delete from analytics_events where is_sample",
    "delete from message_logs where lead_id in (select id from leads where is_sample) or address like '%@sample.test'", "create temp table if not exists _c as select contact_id, company_id from leads where is_sample", "delete from leads where is_sample", "delete from contacts where id in (select contact_id from _c)", "delete from companies where id in (select company_id from _c)", "drop table _c"]) await query(s);
}

export async function addSample(): Promise<string> {
  const leads: string[] = [];
  for (const [n, name] of NAMES.entries()) {
    const [kind, industry] = FIRMS[n % FIRMS.length], t = pick(TOUCH), days = Math.round(80 * (1 - n / NAMES.length) ** 0.8 + rnd() * 3), strong = n % 3 === 0;
    const { id } = await upsertLead({ name: `${name} Example`, business_name: `Example ${kind} ${n + 1}`, email: `${name.toLowerCase()}@sample.test`, industry, job_title: pick(["Managing director", "Director", "Marketing head", "Owner"]), location: pick(["Mumbai", "Pune", "Nashik", "Ahmedabad", "Surat"]), turnover_range: pick(["10_50cr", "10_50cr", "50_100cr", "1_10cr"]), marketing_budget: strong ? "50k_1l" : pick(["lt_25k", "25_50k", "none"]), timeline: strong ? "now" : pick(["quarter", "half", "exploring"]), is_decision_maker: strong || rnd() > 0.4, challenge: pick(CHALLENGES).value, service_interest: [pick(["lead-generation-sales-funnels", "ai-marketing-sales-automation", "website-design-development", "digital-business-consulting"])] }, { entry: pick(["assessment", "contact", "website_audit", "booking"]), first: t as never, sample: true, detail: "Sample enquiry, written for testing the admin." });
    await query("update leads set created_at = $2, stage_changed_at = $2 where id = $1", [id, ago(days)]); await query("update lead_activities set created_at = $2 where lead_id = $1", [id, ago(days)]); leads.push(id);
    if (n % 2 === 0) {
      const tok = await startAssessment("health", {}, {}), raw = Object.fromEntries(questionsOf(DEFINITIONS.health).map((q) => [q.id, q.options?.length ? pick(q.options).value : "Example"]));
      const done = await completeAssessment(tok, raw); if (done.ok) { await query("update assessments set is_sample = true, lead_id = $2, created_at = $3, completed_at = $3 where token = $1", [tok, id, ago(days)]); await query("update leads set assessment_score = $2 where id = $1", [id, done.result.total]); } else await query("delete from assessments where token = $1", [tok]);
    }
  }
  const stage = (i: number, s: string, d = 3) => moveStage(leads[i], s, SYSTEM, { reason: s === "lost" ? "Sample: chose another supplier" : undefined }).then(() => query("update leads set stage_changed_at = $2 where id = $1", [leads[i], ago(d)]));
  for (const [i, s, d] of [[4, "contact_attempted", 9], [7, "contact_attempted", 4], [9, "qualified", 6], [10, "qualified", 2], [13, "assessment_completed", 5], [5, "lost", 20], [8, "lost", 12]] as const) await stage(i, s, d);
  await query("update leads set follow_up_at = now() - interval '2 hours' where id = any($1)", [[leads[4], leads[9]]]);

  // Appointments: two ahead, two behind, one request.
  const { listSlots } = await import("@/server/booking"), slots = await listSlots("discovery"), answers = { company_does: "Sample: makes industrial parts", challenge: "Sample: enquiries aren't followed up", result: "Sample: a clear process" };
  for (const [i, at] of [[12, slots[3]], [15, slots[14]]] as const) if (at) await createBooking({ type: "discovery", leadId: leads[i], startsAt: at.start, timezone: "Asia/Kolkata", answers, sample: true });
  await createBooking({ type: "corporate", leadId: leads[18], timezone: "Asia/Kolkata", answers, sample: true });
  for (const [i, d, s] of [[1, 30, "completed"], [2, 22, "completed"], [3, 15, "completed"], [6, 9, "no_show"]] as const) await query("insert into appointments (token, lead_id, type, status, starts_at, ends_at, answers, is_sample, created_at) values ('sample-' || gen_random_uuid(), $1, 'discovery', $2, $3, $3::timestamptz + interval '20 minutes', $4, true, $3::timestamptz - interval '3 days')", [leads[i], s, ago(d), JSON.stringify(answers)]);

  // Proposals: three accepted and turned into customers, one waiting, one draft.
  const packs = await query<{ id: string; slug: string; name: string; price: number; setup_fee: number }>("select id, slug, name, price, setup_fee from pricing_packages"), customers: string[] = [];
  for (const [i, slug, what, d] of [[0, "growth", "accepted", 40], [1, "essential", "accepted", 25], [2, "", "accepted", 18], [3, "growth", "sent", 8], [11, "essential", "draft", 1]] as const) {
    const pid = await createProposal(leads[i], SYSTEM), p = packs.find((x) => x.slug === slug) ?? packs.find((x) => x.slug.startsWith("care") || x.slug.endsWith("care"))!;
    await query("delete from proposal_items where proposal_id = $1", [pid]); const items = [...(p.setup_fee ? [[`${p.name}: setup`, "one_time", p.setup_fee]] : []), [`${p.name} plan`, "monthly", p.price]] as [string, string, number][];
    for (const [n, x] of items.entries()) await query("insert into proposal_items (proposal_id, description, kind, quantity, unit_price, package_id, position) values ($1,$2,$3,1,$4,$5,$6)", [pid, x[0], x[1], x[2], x[1] === "monthly" ? p.id : null, n]);
    await query("update proposals set content = (select jsonb_object_agg(key, regexp_replace(value, '\\[[^\\]]*\\]', 'Sample text', 'g')) from jsonb_each_text(content)), one_time_total = $2, monthly_total = $3, created_at = $4 where id = $1", [pid, p.setup_fee, p.price, ago(d + 2)]);
    if (what === "draft") continue;
    await approveProposal(pid, SYSTEM); await sendProposal(pid, SYSTEM); await query("update proposals set sent_at = $2 where id = $1", [pid, ago(d)]);
    if (what !== "accepted") continue;
    await query("update proposals set status = 'accepted', decided_at = $2, decided_by = 'Sample client' where id = $1", [pid, ago(d - 3)]);
    const c = await convertLead(leads[i], SYSTEM); customers.push(c); await query("update customers set created_at = $2, status = $3 where id = $1", [c, ago(d - 4), i === 2 ? "onboarding" : "active"]); await query("update opportunities set closed_at = $2 where lead_id = $1 and status = 'won'", [leads[i], ago(d - 4)]);
  }
  for (const [n, c] of customers.entries()) {
    const inv = await one<{ id: string }>("select id from invoices where customer_id = $1 and status = 'draft' limit 1", [c]); if (!inv || n === 2) continue;
    await sendInvoice(inv.id, SYSTEM); if (n === 0) { await recordManualPayment(inv.id, "Sample transfer", SYSTEM); await query("update payments set paid_at = now() - interval '2 days' where invoice_id = $1 and status = 'paid'", [inv.id]); }
    await query("update project_milestones set completed_at = now() - interval '9 days' where project_id in (select id from projects where customer_id = $1) and position < $2", [c, 3 - n]);
    await query("insert into project_tasks (project_id, title, owner, status, is_internal) select id, x.t, 'team', x.s, x.i from projects, (values ('Review the last twenty enquiries','done',false),('Draft the first landing page','doing',false),('Sample internal note: check hosting cost','todo',true)) x(t,s,i) where customer_id = $1", [c]);
    await query("update subscriptions set renews_on = (now() at time zone 'Asia/Kolkata')::date + 20 where customer_id = $1", [c]);
    const t = (await one<{ id: string }>("insert into support_tickets (customer_id, subject) values ($1,'Sample: change the phone number on the contact page') returning id", [c]))!; await query("insert into ticket_messages (ticket_id, author_label, body) values ($1,'Sample client','Please change the number to the new one we sent.')", [t.id]);
  }
  // The local test clients each see one sample company.
  for (const [n, e] of ["client-a@example.test", "client-b@example.test"].entries()) if (customers[n]) await query("insert into customer_users (customer_id, user_id) select $1, id from users where email = $2 on conflict do nothing", [customers[n], e]);

  for (let d = 83; d >= 0; d--) for (let v = 0, n = 4 + Math.round(rnd() * 8); v < n; v++) {
    const visitorId = crypto.randomUUID(), at = new Date(ago(d).getTime() - rnd() * 8 * 3600_000), f = pick(TOUCH) as never, e = (name: Parameters<typeof track>[0]["name"], path: string) => track({ name, path, visitorId, first: f, last: f, sample: true, at });
    await e("page_view", "/"); if (rnd() > 0.55) await e("service_view", "/solutions/lead-generation-sales-funnels"); if (rnd() > 0.75) { await e("assessment_started", "/assessment"); if (rnd() > 0.45) await e("assessment_completed", "/assessment"); } if (rnd() > 0.88) await e("calculator_used", "/revenue-calculator"); if (rnd() > 0.92) await e("consultation_started", "/book");
  }
  // Sample work shouldn't fill the real notification list, audit trail or message queue.
  await query("delete from notifications where href in (select '/admin/leads/' || id from leads where is_sample) or href in (select '/admin/customers/' || id from customers where is_sample)");
  await query("update automation_jobs set status = 'cancelled', result = 'sample data' where lead_id in (select id from leads where is_sample) and status in ('queued','awaiting_approval')");
  return `Added ${leads.length} sample leads and ${customers.length} sample customers. The admin marks each one as a sample.`;
}
