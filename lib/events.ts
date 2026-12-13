/** The only analytics events accepted, and the only properties each may carry. No personal data, ever. */
export const EVENTS = {
  page_view: [], service_view: ["service"], case_study_view: ["case_study"], audit_started: [], audit_completed: ["ok"],
  assessment_started: ["kind"], assessment_completed: ["kind", "band"], calculator_used: [], report_downloaded: ["kind"],
  lead_created: ["entry"], consultation_started: ["type"], consultation_booked: ["type"], whatsapp_clicked: ["place"],
  proposal_created: [], proposal_accepted: [], payment_success: ["purpose"], customer_onboarded: [],
} as const satisfies Record<string, readonly string[]>;
export type EventName = keyof typeof EVENTS;
/** Events a browser may report. The rest are recorded by the server, where they actually happen. */
export const CLIENT_EVENTS: EventName[] = ["page_view", "service_view", "case_study_view", "audit_started", "assessment_started", "calculator_used", "report_downloaded", "consultation_started", "whatsapp_clicked"];

export function cleanProps(name: EventName, props: Record<string, unknown> = {}): Record<string, string | number | boolean> {
  const out: Record<string, string | number | boolean> = {};
  for (const k of EVENTS[name] as readonly string[]) {
    const v = props[k];
    if (typeof v === "boolean" || typeof v === "number") out[k] = v;
    else if (typeof v === "string" && /^[\w .&,:/-]{1,80}$/.test(v)) out[k] = v;
  }
  return out;
}

export type TouchIn = { source?: string; medium?: string; campaign?: string; referrer?: string; landing?: string; at?: string };
/** Keeps UTM values, the referring domain and the landing path. Drops query strings, which can hold personal data. */
export function cleanTouch(t: unknown): TouchIn {
  if (!t || typeof t !== "object") return {};
  const o = t as Record<string, unknown>, out: TouchIn = {};
  for (const k of ["source", "medium", "campaign"] as const) if (typeof o[k] === "string" && !/@|\d{8,}/.test(o[k] as string)) out[k] = (o[k] as string).replace(/[^\w .+-]/g, "").slice(0, 80) || undefined;
  if (typeof o.referrer === "string" && /^[a-z0-9.-]{3,100}$/i.test(o.referrer)) out.referrer = o.referrer.toLowerCase();
  if (typeof o.landing === "string" && o.landing.startsWith("/")) out.landing = o.landing.split(/[?#]/)[0].slice(0, 200);
  if (typeof o.at === "string" && !Number.isNaN(Date.parse(o.at))) out.at = new Date(o.at).toISOString();
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v));
}
