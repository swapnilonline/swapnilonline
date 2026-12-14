import "server-only";
import { baseUrl } from "@/lib/site";
import { renderMarkdown } from "@/lib/markdown";
import { EMAIL_TEMPLATES, WHATSAPP_TEMPLATES } from "@/content/platform/messaging";
import { frequencyDelay } from "@/lib/sequence-rules";
import { dbEnabled, isLocalDb, one, query } from "./db";
import { sign } from "./crypto";
import { hasMarketingConsent, normalise, suppressionOf } from "./consent";
import { emailProvider, emailSend, whatsappReady, whatsappSend, type Attachment } from "./integrations/providers";
import { logError } from "./log";
import { readSetting } from "./settings";

export type Vars = Record<string, string | number | null | undefined>;

/** Visitor-supplied values must not be able to add links or formatting to an email we sign. */
const tidy = (k: string, v: string) => (/_url$|_link$/.test(k) ? v : v.replace(/[[\]()*_`<>|#\\]/g, "").replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim().slice(0, 160));

export function fill(template: string, vars: Vars): string {
  return template.replace(/\{\{\s*([a-z0-9_]+)\s*(?:\|([^}]*))?\}\}/g, (_m, k: string, fallback = "") => {
    const v = vars[k];
    return v === null || v === undefined || v === "" ? fallback : tidy(k, String(v));
  });
}

export function renderEmail(subject: string, body: string, vars: Vars, unsubscribeUrl?: string): { subject: string; html: string; text: string } {
  const md = fill(body, vars);
  // A line that starts with a bold label, such as **When:**, gets its own paragraph.
  const inner = renderMarkdown(md.replace(/\n(?=\*\*[^*\n]+:\*\*)/g, "\n\n"))
    .replace(/<p>/g, '<p style="margin:0 0 16px">').replace(/<a /g, '<a style="color:#2457E6" ')
    .replace(/<(ul|ol)>/g, '<$1 style="margin:0 0 16px;padding-left:22px">').replace(/<li>/g, '<li style="margin:0 0 6px">');
  const footer = `Swapnil Shiwalay, Shiwalay Digital Pvt. Ltd., Mumbai, India${unsubscribeUrl ? `<br>You're receiving this because you asked to hear from me. <a style="color:#667085" href="${unsubscribeUrl}">Unsubscribe</a>` : ""}`;
  return {
    subject: fill(subject, vars).replace(/[\r\n]+/g, " "),
    html: `<!doctype html><html lang="en"><body style="margin:0;background:#F8F8F5;padding:24px 12px"><div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #E5E7EB;border-radius:8px;padding:32px 28px;font:16px/1.6 Inter,Helvetica,Arial,sans-serif;color:#344054"><img src="${baseUrl()}/logo.png" alt="SwapnilOnline" width="169" height="24" style="display:block;border:0;margin:0 0 26px;font:bold 18px Helvetica,Arial,sans-serif;color:#010d3c">${inner}</div><p style="max-width:560px;margin:16px auto 0;font:12px/1.6 Helvetica,Arial,sans-serif;color:#667085">${footer}</p></body></html>`,
    text: md.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1: $2").replace(/\*\*/g, "") + `\n\n--\nShiwalay Digital Pvt. Ltd., Mumbai${unsubscribeUrl ? `\nUnsubscribe: ${unsubscribeUrl}` : ""}`,
  };
}

/** Carries an opaque lead id, never the address, so it is safe in logs and browser history. */
export const unsubscribeUrl = (leadId: string) => `${baseUrl()}/unsubscribe?l=${leadId}&s=${sign("unsubscribe", leadId)}`;

/** These carry a one-time link. Anyone who can read the message log could otherwise use it, so production never stores it. */
const PRIVATE_LINKS = ["password_reset", "portal_invite", "team_invite", "verify_request"];
export type SendResult = { status: "sent" | "simulated" | "suppressed" | "failed" | "deferred"; reason?: string; until?: Date };
type EmailInput = { key: string; to: string; vars?: Vars; leadId?: string | null; customerId?: string | null; attachments?: Attachment[]; dedupe?: string; override?: { subject: string; body: string } };

export async function emailTemplate(key: string) {
  const t = dbEnabled() ? await one<{ subject: string; body: string; category: "marketing" | "transactional" }>("select subject, body, category from email_templates where key = $1", [key]) : null;
  return t ?? EMAIL_TEMPLATES.find((x) => x.key === key) ?? null;
}

/**
 * The only way an email leaves the platform. Marketing needs a granted consent, respects the frequency limit and carries
 * an unsubscribe link. Both kinds respect the suppression list, except that an unsubscribe doesn't block a receipt
 * or a confirmation the person asked for.
 */
export async function sendEmail(m: EmailInput): Promise<SendResult> {
  const t = await emailTemplate(m.key);
  if (!t) throw new Error(`Unknown email template: ${m.key}`);
  const to = normalise("email", m.to);
  const marketing = t.category === "marketing";
  const blocked = await suppressionOf("email", to);
  if (marketing && !m.leadId) throw new Error("Marketing email needs a lead, for consent and unsubscribe");
  const out = renderEmail(m.override?.subject ?? t.subject, m.override?.body ?? t.body, { booking_url: `${baseUrl()}/book`, ...m.vars }, marketing ? unsubscribeUrl(m.leadId!) : undefined);
  const log = (status: string, extra: { id?: string; error?: string } = {}) => query(
    "insert into message_logs (channel, category, address, lead_id, customer_id, template_key, subject, body, status, provider_id, error) values ('email',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)",
    [t.category, to, m.leadId ?? null, m.customerId ?? null, m.key, out.subject, PRIVATE_LINKS.includes(m.key) && !isLocalDb() ? out.text.replace(/https?:\/\/\S+/g, "[private link, not stored]") : out.text, status, extra.id ?? null, extra.error ?? null]);

  if (blocked && (marketing || blocked !== "unsubscribed")) { await log("suppressed", { error: blocked }); return { status: "suppressed", reason: blocked }; }
  if (marketing) {
    const rules = await readSetting("messaging");
    if (!rules.marketing_enabled) { await log("suppressed", { error: "marketing is switched off" }); return { status: "suppressed", reason: "marketing is switched off" }; }
    if (!(await hasMarketingConsent("email", to))) { await log("suppressed", { error: "no consent" }); return { status: "suppressed", reason: "no consent" }; }
    const recent = await query<{ created_at: Date }>("select created_at from message_logs where address = $1 and category = 'marketing' and status not in ('suppressed','failed') and created_at > now() - interval '7 days'", [to]);
    const until = frequencyDelay(recent.map((r) => new Date(r.created_at)), new Date(), rules);
    if (until) return { status: "deferred", reason: "frequency limit", until };
  }
  if (!emailProvider(t.category)) {
    await log("simulated", marketing && emailProvider("transactional") ? { error: "Not sent. ZeptoMail doesn't allow marketing email, and no other service is connected." } : {});
    return { status: "simulated" };
  }
  try {
    const url = m.leadId ? unsubscribeUrl(m.leadId) : "";
    const id = await emailSend(t.category, {
      to, ...out, attachments: m.attachments, idempotencyKey: m.dedupe,
      headers: marketing ? { "List-Unsubscribe": `<${url.replace("/unsubscribe?", "/api/unsubscribe?")}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } : undefined,
    });
    await log("sent", { id });
    return { status: "sent" };
  } catch (e) {
    await log("failed", { error: e instanceof Error ? e.message.slice(0, 300) : "failed" });
    await logError("email", e, { template: m.key });
    return { status: "failed", reason: e instanceof Error ? e.message : "failed" };
  }
}

const RANK = ["sent", "delivered", "opened", "failed", "bounced", "complained"];
/** Delivery news can arrive out of order, so a status only ever moves forward. Returns the addresses we sent that message to. */
export async function recordDelivery(providerId: string, status: string): Promise<string[]> {
  await query("update message_logs set status = $2 where provider_id = $1 and status = any($3)", [providerId, status, RANK.slice(0, RANK.indexOf(status))]);
  return (await query<{ address: string }>("select distinct address from message_logs where provider_id = $1 and channel = 'email'", [providerId])).map((r) => r.address);
}

/** WhatsApp always needs an opt-in, and only approved templates can start a conversation. */
export async function sendWhatsapp(m: { key: string; to: string; vars: Vars; leadId?: string | null }): Promise<SendResult> {
  const t = (await one<{ provider_name: string; language: string; category: string; body: string; approval: string }>("select provider_name, language, category, body, approval from whatsapp_templates where key = $1", [m.key]))
    ?? WHATSAPP_TEMPLATES.map((w) => ({ ...w, language: "en", approval: "not_submitted" })).find((w) => w.key === m.key);
  if (!t) throw new Error(`Unknown WhatsApp template: ${m.key}`);
  const to = normalise("whatsapp", m.to);
  const marketing = t.category === "marketing";
  const body = fill(t.body, m.vars);
  const log = (status: string, extra: { id?: string; error?: string } = {}) => query(
    "insert into message_logs (channel, category, address, lead_id, template_key, body, status, provider_id, error) values ('whatsapp',$1,$2,$3,$4,$5,$6,$7,$8)",
    [marketing ? "marketing" : "transactional", to, m.leadId ?? null, m.key, body, status, extra.id ?? null, extra.error ?? null]);
  const stop = async (reason: string): Promise<SendResult> => { await log("suppressed", { error: reason }); return { status: "suppressed", reason }; };

  const blocked = await suppressionOf("whatsapp", to);
  if (blocked) return stop(blocked);
  if (!(await hasMarketingConsent("whatsapp", to))) return stop("no WhatsApp opt-in");
  if (marketing && !(await readSetting("messaging")).whatsapp_marketing_enabled) return stop("WhatsApp marketing is switched off");
  if (!whatsappReady()) { await log("simulated"); return { status: "simulated" }; }
  if (t.approval !== "approved") return stop("template isn't approved by WhatsApp yet");
  try {
    const params = [...t.body.matchAll(/\{\{\s*([a-z0-9_]+)\s*(?:\|([^}]*))?\}\}/g)].map((x) => fill(x[0], m.vars) || "-");
    await log("sent", { id: await whatsappSend({ to, template: t.provider_name, language: t.language, params }) });
    return { status: "sent" };
  } catch (e) {
    await log("failed", { error: e instanceof Error ? e.message.slice(0, 300) : "failed" });
    await logError("whatsapp", e, { template: m.key });
    return { status: "failed", reason: e instanceof Error ? e.message : "failed" };
  }
}

/** Short internal alert to the founder. Goes to LEAD_TO_EMAIL and only when outbound is on. */
export async function alertFounder(subject: string, lines: string[], href: string) {
  const to = process.env.LEAD_TO_EMAIL;
  if (!to || !emailProvider("transactional")) return;
  const body = `${lines.map((l) => `- ${tidy("x", l)}`).join("\n")}\n\n[Open in the admin](${baseUrl()}${href})`;
  await emailSend("transactional", { to, ...renderEmail(subject, body, {}) }).catch((e) => logError("founder-alert", e));
}
