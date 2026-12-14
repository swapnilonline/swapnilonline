import "server-only";
import { hmac, safeEqual } from "../crypto";
import { createHmac } from "node:crypto";
import { zeptoConfigured, zeptoRequest, zeptoUrl } from "@/lib/zeptomail";
import { call, outboundEnabled } from "./index";

// ───────────── Email ─────────────
export type Attachment = { filename: string; content: Buffer };
type Category = "marketing" | "transactional";
/** ZeptoMail first for receipts and confirmations. Its terms forbid promotional email, so marketing only ever uses Resend. */
export function emailProvider(category: Category): "zeptomail" | "resend" | null {
  if (!outboundEnabled() || !process.env.EMAIL_FROM) return null;
  if (category === "transactional" && zeptoConfigured()) return "zeptomail";
  return process.env.RESEND_API_KEY ? "resend" : null;
}
type Outgoing = { to: string; subject: string; html: string; text: string; replyTo?: string; headers?: Record<string, string>; attachments?: Attachment[]; idempotencyKey?: string };
export async function emailSend(category: Category, m: Outgoing): Promise<string> {
  const p = emailProvider(category);
  if (!p) throw new Error("No email provider is connected for this kind of message");
  if (p === "resend") return resendSend(m);
  const r = await call<{ request_id?: string }>("ZeptoMail", zeptoUrl(), zeptoRequest({ ...m, reference: m.idempotencyKey }));
  if (!r.request_id) throw new Error("ZeptoMail: the answer had no request number");
  return r.request_id;
}
/** ZeptoMail signs webhooks with the agent's authentication key: `ts=…;s=…;s-algorithm=HmacSHA256`. */
export function verifyZepto(h: Headers, body: string, secret = process.env.ZEPTOMAIL_WEBHOOK_SECRET): boolean {
  const parts = Object.fromEntries((h.get("producer-signature") ?? "").split(";").map((x) => { const i = x.indexOf("="); return [x.slice(0, i).trim(), x.slice(i + 1).trim()]; }));
  if (!secret || !parts.s || parts["s-algorithm"] !== "HmacSHA256" || !(Math.abs(Date.now() - Number(parts.ts)) <= 300_000)) return false;
  let sent: string;
  try { sent = decodeURIComponent(parts.s); } catch { return false; }
  return safeEqual(sent, createHmac("sha256", secret).update(body).digest("base64"));
}
async function resendSend(m: Outgoing): Promise<string> {
  const r = await call<{ id: string }>("Resend", "https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json", ...(m.idempotencyKey ? { "Idempotency-Key": m.idempotencyKey } : {}) },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, html: m.html, text: m.text, reply_to: m.replyTo ?? process.env.EMAIL_REPLY_TO, headers: m.headers,
      attachments: m.attachments?.map((a) => ({ filename: a.filename, content: a.content.toString("base64") })),
    }),
  });
  return r.id;
}
/** Resend signs webhooks with the Svix scheme. */
export function verifySvix(h: Headers, body: string, secret = process.env.RESEND_WEBHOOK_SECRET): boolean {
  const id = h.get("svix-id"), ts = h.get("svix-timestamp"), sigs = h.get("svix-signature");
  if (!secret || !id || !ts || !sigs || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const expected = createHmac("sha256", Buffer.from(secret.replace(/^whsec_/, ""), "base64")).update(`${id}.${ts}.${body}`).digest("base64");
  return sigs.split(" ").some((s) => safeEqual(s.replace(/^v1,/, ""), expected));
}

// ───────────── WhatsApp Cloud API ─────────────
export const whatsappReady = () => outboundEnabled() && !!process.env.WHATSAPP_TOKEN && !!process.env.WHATSAPP_PHONE_ID;
export async function whatsappSend(m: { to: string; template: string; language: string; params: string[] }): Promise<string> {
  const v = process.env.WHATSAPP_API_VERSION || "v23.0";
  const r = await call<{ messages: { id: string }[] }>("WhatsApp", `https://graph.facebook.com/${v}/${process.env.WHATSAPP_PHONE_ID}/messages`, {
    method: "POST", headers: { authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({
      messaging_product: "whatsapp", to: m.to.replace(/\D/g, ""), type: "template",
      template: { name: m.template, language: { code: m.language }, components: m.params.length ? [{ type: "body", parameters: m.params.map((text) => ({ type: "text", text })) }] : [] },
    }),
  });
  return r.messages[0].id;
}
export const verifyMeta = (h: Headers, body: string, secret = process.env.WHATSAPP_APP_SECRET) =>
  !!secret && safeEqual(h.get("x-hub-signature-256") ?? "", `sha256=${hmac(body, secret)}`);

// ───────────── Razorpay ─────────────
export const razorpayReady = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET);
/** Live keys stay unusable until PAYMENTS_LIVE=true, so nobody is charged by accident. */
export const razorpayUsable = () => razorpayReady() && (process.env.RAZORPAY_KEY_ID!.startsWith("rzp_test_") || process.env.PAYMENTS_LIVE === "true");
export async function razorpayLink(p: { amount: number; description: string; reference: string; name: string; email?: string | null; phone?: string | null; callbackUrl: string; expiresAt?: Date }): Promise<{ id: string; url: string }> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const r = await call<{ id: string; short_url: string }>("Razorpay", "https://api.razorpay.com/v1/payment_links", {
    method: "POST", headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
    body: JSON.stringify({
      amount: Math.round(p.amount * 100), currency: "INR", description: p.description.slice(0, 250), reference_id: p.reference,
      customer: { name: p.name, ...(p.email ? { email: p.email } : {}), ...(p.phone ? { contact: p.phone } : {}) },
      notify: { sms: false, email: false }, callback_url: p.callbackUrl, callback_method: "get",
      ...(p.expiresAt ? { expire_by: Math.max(Math.floor(p.expiresAt.getTime() / 1000), Math.floor(Date.now() / 1000) + 16 * 60) } : {}),
    }),
  });
  return { id: r.id, url: r.short_url };
}
export const verifyRazorpay = (h: Headers, body: string, secret = process.env.RAZORPAY_WEBHOOK_SECRET) =>
  !!secret && safeEqual(h.get("x-razorpay-signature") ?? "", hmac(body, secret));

// ───────────── Google Calendar ─────────────
export const calendarReady = () => !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET && process.env.GOOGLE_REFRESH_TOKEN);
const calId = () => encodeURIComponent(process.env.GOOGLE_CALENDAR_ID || "primary");
let googleToken: { value: string; until: number } | null = null;
async function google<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!googleToken || googleToken.until < Date.now()) {
    const r = await call<{ access_token: string; expires_in: number }>("Google", "https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: process.env.GOOGLE_CLIENT_ID!, client_secret: process.env.GOOGLE_CLIENT_SECRET!, refresh_token: process.env.GOOGLE_REFRESH_TOKEN!, grant_type: "refresh_token" }),
    });
    googleToken = { value: r.access_token, until: Date.now() + (r.expires_in - 60) * 1000 };
  }
  return call<T>("Google Calendar", `https://www.googleapis.com/calendar/v3${path}`, { ...init, headers: { authorization: `Bearer ${googleToken.value}`, "content-type": "application/json" } });
}
export async function calendarBusy(from: Date, to: Date): Promise<{ start: Date; end: Date }[]> {
  const id = process.env.GOOGLE_CALENDAR_ID || "primary";
  const r = await google<{ calendars: Record<string, { busy: { start: string; end: string }[] }> }>("/freeBusy", { method: "POST", body: JSON.stringify({ timeMin: from, timeMax: to, items: [{ id }] }) });
  return (Object.values(r.calendars)[0]?.busy ?? []).map((b) => ({ start: new Date(b.start), end: new Date(b.end) }));
}
/** Guests are invited by our own confirmation email, so Google never contacts them (sendUpdates=none). */
export async function calendarCreate(e: { summary: string; description: string; start: Date; end: Date; requestId: string }): Promise<{ id: string; meetUrl: string | null }> {
  const r = await google<{ id: string; hangoutLink?: string }>(`/calendars/${calId()}/events?conferenceDataVersion=1&sendUpdates=none`, {
    method: "POST",
    body: JSON.stringify({ summary: e.summary, description: e.description, start: { dateTime: e.start }, end: { dateTime: e.end }, conferenceData: { createRequest: { requestId: e.requestId, conferenceSolutionKey: { type: "hangoutsMeet" } } } }),
  });
  return { id: r.id, meetUrl: r.hangoutLink ?? null };
}
export const calendarMove = (id: string, start: Date, end: Date) => google(`/calendars/${calId()}/events/${id}?sendUpdates=none`, { method: "PATCH", body: JSON.stringify({ start: { dateTime: start }, end: { dateTime: end } }) });
export const calendarDelete = (id: string) => google(`/calendars/${calId()}/events/${id}?sendUpdates=none`, { method: "DELETE" });

// ───────────── AI (interchangeable) ─────────────
export const aiReady = () => !!(process.env.AI_PROVIDER && process.env.AI_API_KEY && process.env.AI_MODEL);
export async function aiText(p: { system: string; messages: { role: "user" | "assistant"; content: string }[]; maxTokens?: number }): Promise<string> {
  const max = p.maxTokens ?? 700;
  if (process.env.AI_PROVIDER === "anthropic") {
    const r = await call<{ content: { type: string; text?: string }[] }>("Anthropic", "https://api.anthropic.com/v1/messages", {
      method: "POST", timeoutMs: 30_000, headers: { "x-api-key": process.env.AI_API_KEY!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: process.env.AI_MODEL, max_tokens: max, system: p.system, messages: p.messages }),
    });
    return r.content.filter((c) => c.type === "text").map((c) => c.text).join("").trim();
  }
  // OpenAI and any service with the same chat completions interface (set AI_BASE_URL).
  const base = (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "");
  const r = await call<{ choices: { message: { content: string } }[] }>("AI provider", `${base}/chat/completions`, {
    method: "POST", timeoutMs: 30_000, headers: { authorization: `Bearer ${process.env.AI_API_KEY}`, "content-type": "application/json" },
    body: JSON.stringify({ model: process.env.AI_MODEL, max_completion_tokens: max, messages: [{ role: "system", content: p.system }, ...p.messages] }),
  });
  return (r.choices[0]?.message.content ?? "").trim();
}

// ───────────── Outside workflows (n8n) ─────────────
/** Sends ids and status only, never contact details. The receiver can verify the signature and timestamp. */
export async function emitEvent(type: string, data: Record<string, string | number | null>) {
  const url = process.env.EVENTS_WEBHOOK_URL, secret = process.env.EVENTS_WEBHOOK_SECRET;
  if (!url || !secret) return;
  const body = JSON.stringify({ type, at: new Date().toISOString(), data });
  const ts = String(Math.floor(Date.now() / 1000));
  await call("Events webhook", url, { method: "POST", timeoutMs: 5000, headers: { "content-type": "application/json", "x-so-timestamp": ts, "x-so-signature": hmac(`${ts}.${body}`, secret) }, body }).catch((e) => console.error(e.message));
}
