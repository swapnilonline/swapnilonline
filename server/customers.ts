import "server-only";
import { ymd } from "@/lib/format";
import { one, query, tx } from "./db";
import { authAdapter } from "./auth";
import { audit } from "./log";
import { baseUrl } from "@/lib/site";
import { addMonth, createInvoice } from "./billing";
import { getLead, moveStage } from "./leads";
import { sendEmail } from "./messaging";
import { emitEvent } from "./integrations/providers";
import type { Proposal, ProposalItem } from "./proposals";

type By = { id: string | null; label: string };
export type Customer = { id: string; company_id: string | null; lead_id: string | null; name: string; email: string | null; phone: string | null; gstin: string | null; billing_address: string | null; status: string; is_sample: boolean; created_at: Date };

const ONBOARDING_TASKS = ["Complete the onboarding form", "Upload your logo and brand guidelines", "Invite us to Google Analytics and Search Console", "Invite us to your advertising accounts, if you use them", "Name the person who approves content"];
const MILESTONES = ["Onboarding complete", "Discovery findings shared", "Plan approved", "First delivery live", "First monthly review"];

/** Turns a won lead into a customer, with a project, subscriptions and a draft first invoice from the accepted proposal. Safe to repeat. */
export async function convertLead(leadId: string, by: By): Promise<string> {
  const l = await getLead(leadId);
  if (!l) throw new Error("Lead not found");
  const existing = await one<{ id: string }>("select id from customers where lead_id = $1", [leadId]);
  if (existing) return existing.id;
  const p = await one<Proposal>("select * from proposals where lead_id = $1 and status = 'accepted' order by decided_at desc limit 1", [leadId]);
  const items = p ? await query<ProposalItem & { category: string | null }>("select i.*, k.category from proposal_items i left join pricing_packages k on k.id = i.package_id where proposal_id = $1 order by i.position", [p.id]) : [];
  const today = ymd(new Date());
  const id = await tx(async (t) => {
    const c = (await one<{ id: string }>("insert into customers (company_id, lead_id, name, email, phone, is_sample) values ($1,$2,$3,$4,$5,$6) returning id", [l.company_id, l.id, l.business_name || l.name, l.email, l.phone, l.is_sample], t))!;
    const pr = (await one<{ id: string }>("insert into projects (customer_id, name, status, starts_on) values ($1,$2,'active',$3) returning id", [c.id, p?.title.replace(/^Digital growth proposal for /, "Digital growth: ") ?? `Digital growth: ${l.business_name || l.name}`, today], t))!;
    for (const x of ONBOARDING_TASKS) await t.query("insert into project_tasks (project_id, title, owner) values ($1,$2,'client')", [pr.id, x]);
    for (const [n, x] of MILESTONES.entries()) await t.query("insert into project_milestones (project_id, title, position) values ($1,$2,$3)", [pr.id, x, n]);
    for (const i of items.filter((x) => x.kind === "monthly")) await t.query(
      "insert into subscriptions (customer_id, package_id, name, category, monthly_amount, started_on, next_invoice_on, renews_on) values ($1,$2,$3,$4,$5,$6,$7,$6::date + interval '1 year')",
      [c.id, i.package_id ?? null, i.description, i.category ?? "consulting", i.quantity * i.unit_price, today, addMonth(today)]);
    await audit(by, "customer.create", "customer", c.id, { lead: leadId }, t);
    return c.id;
  });
  if (items.length) {
    const subs = await query<{ id: string }>("select id from subscriptions where customer_id = $1", [id]);
    // First invoice: half of the one-time work plus the first month.
    const lines = [
      ...items.filter((i) => i.kind === "one_time").map((i) => ({ description: `${i.description} (50% to start)`, quantity: i.quantity, unit_price: i.unit_price / 2 })),
      ...items.filter((i) => i.kind === "monthly").map((i) => ({ description: `${i.description}, first month`, quantity: i.quantity, unit_price: i.unit_price })),
    ];
    if (lines.some((x) => x.unit_price > 0)) await createInvoice({ customerId: id, proposalId: p!.id, items: lines, ...(subs.length === 1 ? { subscriptionId: subs[0].id, period: today } : {}) });
  }
  await moveStage(leadId, "won", by);
  const { track } = await import("./analytics");
  await track({ name: "customer_onboarded", leadId });
  await emitEvent("customer.created", { customer_id: id, lead_id: leadId });
  return id;
}

/** Creates a portal login for a customer contact. They choose their own password. */
export async function inviteClient(customerId: string, email: string, name: string, by: By): Promise<{ setupUrl: string | null }> {
  const a = authAdapter();
  if (!a) throw new Error("Sign-in isn't configured");
  const e = email.trim().toLowerCase();
  const u = await one<{ id: string; role_id: string }>("select id, role_id from users where email = $1", [e]);
  if (u && u.role_id !== "client") throw new Error("That email belongs to a team member");
  let setupUrl: string | null = null;
  let userId = u?.id;
  if (!userId) {
    const inv = await a.invite(e);
    userId = inv.userId; setupUrl = inv.setupUrl;
    await query("insert into users (id, email, full_name, role_id, status) values ($1,$2,$3,'client','active')", [userId, e, name]);
  } else setupUrl = (await a.requestReset(e)).setupUrl;
  await query("insert into customer_users (customer_id, user_id) values ($1,$2) on conflict do nothing", [customerId, userId]);
  await audit(by, "customer.invite", "customer", customerId, { user: userId });
  if (setupUrl) await sendEmail({ key: "portal_invite", to: e, customerId, vars: { first_name: name.split(" ")[0], setup_url: `${baseUrl()}${setupUrl}` } });
  return { setupUrl };
}
