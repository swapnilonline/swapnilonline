import "server-only";
import { GA_ID } from "@/lib/analytics-id";

/**
 * Nothing leaves this application for a real customer unless OUTBOUND_ENABLED=true.
 * Until then every email and WhatsApp message is written to the message log as "simulated".
 */
export const outboundEnabled = () => process.env.OUTBOUND_ENABLED === "true";

const has = (...k: string[]) => k.every((x) => !!process.env[x]);

export type IntegrationStatus = { id: string; name: string; purpose: string; state: "connected" | "configured_off" | "not_connected"; needs: string[]; fallback: string };

/** Reports configuration only. "connected" means the credentials are present, not that the provider has accepted them. */
export function integrationStatus(): IntegrationStatus[] {
  const row = (id: string, name: string, purpose: string, needs: string[], fallback: string, outbound = false): IntegrationStatus => ({
    id, name, purpose, needs, fallback,
    state: !has(...needs) ? "not_connected" : outbound && !outboundEnabled() ? "configured_off" : "connected",
  });
  return [
    row("database", "PostgreSQL (Supabase)", "Leads, content, customers and everything else", ["DATABASE_URL"], "Embedded database for local development. In production the site shows its built-in content and forms go to email."),
    row("auth", "Supabase Auth", "Admin and client sign-in", ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"], "Local accounts in development. No sign-in in production."),
    row("email", "ZeptoMail", "Reports, confirmations, invoices and sign-in links", ["ZEPTOMAIL_TOKEN", "EMAIL_FROM"], "Resend is used if it's connected. Otherwise messages are logged as simulated.", true),
    row("email_events", "ZeptoMail webhook", "Bounces and spam complaints", ["ZEPTOMAIL_WEBHOOK_SECRET"], "Bounces are not recorded."),
    row("marketing_email", "Resend", "Follow-up sequences, which ZeptoMail's terms don't allow", ["RESEND_API_KEY", "EMAIL_FROM"], "Follow-up email is logged as simulated.", true),
    row("marketing_email_events", "Resend webhook", "Delivery, bounce and complaint tracking", ["RESEND_WEBHOOK_SECRET"], "Bounces are not recorded."),
    row("whatsapp", "WhatsApp Cloud API", "Approved template messages to people who opted in", ["WHATSAPP_TOKEN", "WHATSAPP_PHONE_ID"], "Messages are logged as simulated.", true),
    row("whatsapp_events", "WhatsApp webhook", "Replies, STOP requests and delivery status", ["WHATSAPP_APP_SECRET", "WHATSAPP_VERIFY_TOKEN"], "STOP requests must be entered by hand."),
    row("calendar", "Google Calendar", "Busy times, events and Meet links", ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN"], "Availability comes from your settings. Calendar invites are attached to email."),
    row("payments", "Razorpay", "Consultation and invoice payments", ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"], "Local test payment page in development. In production, paid bookings become requests."),
    row("pagespeed", "PageSpeed Insights", "Measured speed, accessibility and SEO checks", ["PAGESPEED_API_KEY"], "Tried without a key, with a low shared limit. Shown as “Not assessed” when refused."),
    row("ai", "AI provider", "Assistant answers, report wording and proposal drafts", ["AI_PROVIDER", "AI_API_KEY", "AI_MODEL"], "The assistant quotes approved text. Reports and proposals use the standard wording."),
    row("cron", "Scheduled runner", "Sequences, reminders and monthly invoices", ["CRON_SECRET"], "Run jobs by hand from Automation."),
    row("n8n", "n8n or other automation", "Signed event feed for outside workflows", ["EVENTS_WEBHOOK_URL", "EVENTS_WEBHOOK_SECRET"], "No events are sent."),
    row("analytics", "Google Analytics 4", "Website analytics, after consent", GA_ID ? [] : ["NEXT_PUBLIC_GA_ID"], "Only first-party events are stored."),
  ];
}

export class IntegrationError extends Error {
  constructor(public provider: string, message: string, public status?: number) { super(`${provider}: ${message}`); }
}
export async function call<T>(provider: string, url: string, init: RequestInit & { timeoutMs?: number }): Promise<T> {
  const { timeoutMs = 10_000, ...rest } = init;
  let res: Response;
  try { res = await fetch(url, { ...rest, cache: "no-store", signal: AbortSignal.timeout(timeoutMs) }); } catch (e) {
    throw new IntegrationError(provider, e instanceof Error && e.name === "TimeoutError" ? "timed out" : "could not be reached");
  }
  const text = await res.text();
  if (!res.ok) throw new IntegrationError(provider, text.slice(0, 300) || res.statusText, res.status);
  return (text ? JSON.parse(text) : {}) as T;
}
