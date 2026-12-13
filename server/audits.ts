import "server-only";
import { checkHtml, MANUAL_CHECKS, type Check } from "@/lib/audit-checks";
import { call, IntegrationError } from "./integrations";
import { json, one, query } from "./db";
import { token } from "./crypto";
import { logError } from "./log";
import { fetchPublicPage, parsePublicUrl, UnsafeUrl } from "./safe-fetch";

type Metric = { value: number; display: string } | null;
export type Measurements = {
  pagespeed: { available: boolean; reason?: string; scores: Record<"performance" | "accessibility" | "seo" | "best-practices", number | null>; metrics: { lcp: Metric; cls: Metric; tbt: Metric; fcp: Metric } } | null;
  page: { status: number; ms: number; bytes: number } | null;
};
export type Audit = { id: string; token: string; lead_id: string | null; url: string; final_url: string | null; status: "running" | "completed" | "failed"; measurements: Measurements; observations: Check[]; manual_review: Record<string, { status: Check["status"]; detail: string }>; error: string | null; created_at: Date; completed_at: Date | null };

type Psi = { lighthouseResult?: { runtimeError?: { message: string }; categories: Record<string, { score: number | null }>; audits: Record<string, { numericValue?: number; displayValue?: string }> } };

async function pagespeed(url: string): Promise<NonNullable<Measurements["pagespeed"]>> {
  const empty = { scores: { performance: null, accessibility: null, seo: null, "best-practices": null }, metrics: { lcp: null, cls: null, tbt: null, fcp: null } };
  const q = new URLSearchParams({ url, strategy: "mobile" });
  for (const c of ["performance", "accessibility", "seo", "best-practices"]) q.append("category", c);
  if (process.env.PAGESPEED_API_KEY) q.set("key", process.env.PAGESPEED_API_KEY);
  try {
    const r = await call<Psi>("PageSpeed", `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q}`, { timeoutMs: 55_000 });
    const l = r.lighthouseResult;
    if (!l || l.runtimeError) return { available: false, reason: "Google couldn't load the page for testing", ...empty };
    const s = (k: string) => { const v = l.categories[k]?.score; return typeof v === "number" ? Math.round(v * 100) : null; };
    const m = (k: string): Metric => { const a = l.audits[k]; return typeof a?.numericValue === "number" ? { value: a.numericValue, display: a.displayValue ?? String(a.numericValue) } : null; };
    return { available: true, scores: { performance: s("performance"), accessibility: s("accessibility"), seo: s("seo"), "best-practices": s("best-practices") }, metrics: { lcp: m("largest-contentful-paint"), cls: m("cumulative-layout-shift"), tbt: m("total-blocking-time"), fcp: m("first-contentful-paint") } };
  } catch (e) {
    const limited = e instanceof IntegrationError && e.status === 429;
    if (!limited) await logError("pagespeed", e instanceof IntegrationError ? new Error(`status ${e.status ?? "none"}`) : e);
    return { available: false, reason: limited ? "The testing service is at its limit right now" : "The testing service didn't answer", ...empty };
  }
}

export async function startAudit(rawUrl: string, leadId: string | null = null): Promise<{ id: string; token: string; url: string }> {
  const u = parsePublicUrl(rawUrl);
  return (await one<{ id: string; token: string; url: string }>("insert into website_audits (token, lead_id, url, manual_review) values ($1,$2,$3,'{}') returning id, token, url", [token(), leadId, u.href]))!;
}

export async function performAudit(url: string): Promise<{ final_url: string; measurements: Measurements; observations: Check[] }> {
  const page = await fetchPublicPage(parsePublicUrl(url));
  if (page.status >= 400) throw new UnsafeUrl(`The website answered with an error (${page.status})`);
  if (!/html/i.test(String(page.headers["content-type"] ?? "text/html"))) throw new UnsafeUrl("That address isn't a web page");
  // Only a page we have already confirmed is public is handed to Google.
  const psi = await pagespeed(page.url);
  return { final_url: page.url, measurements: { pagespeed: psi, page: { status: page.status, ms: page.ms, bytes: Buffer.byteLength(page.body) } }, observations: [...checkHtml(page.body, page.url), ...MANUAL_CHECKS] };
}

export async function runAudit(id: string): Promise<Audit> {
  const a = (await one<Audit>("select * from website_audits where id = $1", [id]))!;
  if (a.status !== "running") return a;
  try {
    const r = await performAudit(a.url);
    return (await one<Audit>("update website_audits set status='completed', final_url=$2, measurements=$3, observations=$4, completed_at=now() where id=$1 returning *", [id, r.final_url, json(r.measurements), json(r.observations)]))!;
  } catch (e) {
    const msg = e instanceof UnsafeUrl || (e instanceof Error && /^The website/.test(e.message)) ? e.message : "We couldn't load that website. It may be blocking automated visits";
    if (!(e instanceof UnsafeUrl)) await logError("audit", e);
    return (await one<Audit>("update website_audits set status='failed', error=$2, completed_at=now() where id=$1 returning *", [id, msg]))!;
  }
}

export const auditByToken = (t: string) => one<Audit>("select * from website_audits where token = $1", [t]);
export const mergedChecks = (a: Pick<Audit, "observations" | "manual_review">): Check[] => a.observations.map((c) => (a.manual_review[c.id] ? { ...c, ...a.manual_review[c.id] } : c));
export const attachAudit = (tok: string, leadId: string) => query("update website_audits set lead_id = $2 where token = $1 and lead_id is null", [tok, leadId]);
