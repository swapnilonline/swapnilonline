import "server-only";
import { label, CHALLENGES, INDUSTRIES } from "@/lib/options";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { sendLeadEmail } from "@/lib/email";
import { forward } from "@/lib/webhook";
import { recordConsent } from "./consent";
import { dbEnabled } from "./db";
import { enrol } from "./automation";
import { logError } from "./log";
import { track } from "./analytics";
import { upsertLead, type LeadInput, type Touch } from "./leads";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Without a database, a submission goes to the founder by email, the lead sheet, or both. Returns false when nothing could receive it. */
async function emailOnly(entry: string, i: LeadInput, detail?: string): Promise<boolean> {
  const rows = Object.entries({ Name: i.name, Business: i.business_name, Email: i.email, Phone: i.phone, Industry: label(INDUSTRIES, i.industry), Challenge: label(CHALLENGES, i.challenge), Website: i.website, Message: detail }).filter(([, v]) => v) as [string, string][];
  const notes = rows.filter(([k]) => !["Name", "Email", "Phone"].includes(k)).map(([k, v]) => `${k}: ${v}`).join("\n");
  const [r, sheet] = await Promise.all([sendLeadEmail({ subject: `Website enquiry: ${i.business_name || i.name || "new lead"}`, html: rows.map(([k, v]) => `<p><strong>${k}:</strong> ${esc(v)}</p>`).join(""), text: rows.map(([k, v]) => `${k}: ${v}`).join("\n") }, i.email ?? undefined),
    // The existing Apps Script files this under "applications", which has a column for notes.
    process.env.LEAD_WEBHOOK_URL ? forward({ type: "application", data: { name: i.name, whatsapp: i.phone ?? "", email: i.email ?? "", skill: i.business_name ?? "", notes, segment: `website: ${entry.replace(/_/g, " ")}` } }) : { ok: false }]);
  return (r.ok && !r.skipped) || sheet.ok;
}

/** Lead, consent, nurture and event in one place, so every form behaves the same. */
export async function takeLead(p: { entry: string; lead: LeadInput; detail?: string; first: Touch; last: Touch; ipHash: string; emailConsent?: boolean; whatsappConsent?: boolean; nurture?: boolean }): Promise<{ id: string | null; delivered: boolean }> {
  if (!dbEnabled()) return { id: null, delivered: await emailOnly(p.entry, p.lead, p.detail) };
  const { id, created } = await upsertLead(p.lead, { entry: p.entry, first: p.first, last: p.last, detail: p.detail });
  if (p.emailConsent && p.lead.email) await recordConsent({ leadId: id, channel: "email", address: p.lead.email, status: "granted", source: p.entry, ipHash: p.ipHash, wording: p.entry === "newsletter" ? CONSENT_TEXT.newsletter : undefined });
  if (p.whatsappConsent && p.lead.phone) await recordConsent({ leadId: id, channel: "whatsapp", address: p.lead.phone, status: "granted", source: p.entry, ipHash: p.ipHash });
  if (p.nurture !== false && p.emailConsent) await enrol(id).catch((e) => logError("enrol", e));
  if (created) await track({ name: "lead_created", props: { entry: p.entry }, leadId: id, first: p.first, last: p.last });
  return { id, delivered: true };
}
