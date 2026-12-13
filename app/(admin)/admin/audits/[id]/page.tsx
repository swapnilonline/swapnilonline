import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import AuditWait from "@/components/tools/AuditWait";
import { ActionForm, Area, Select, Submit } from "@/components/admin/forms";
import { Head, Panel, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/server/auth";
import { mergedChecks, type Audit } from "@/server/audits";
import { one } from "@/server/db";
import { MANUAL_CHECKS } from "@/lib/audit-checks";
import { dateTime } from "@/lib/format";
import { saveReview } from "../actions";
export const metadata: Metadata = { title: "Website audit" };
export default async function Page({ params }: PageProps<"/admin/audits/[id]">) {
  const s = await requireStaff("crm.read"), { id } = await params, a = /^[0-9a-f-]{36}$/.test(id) ? await one<Audit>("select * from website_audits where id = $1", [id]) : null;
  if (!a) notFound();
  const p = a.measurements?.pagespeed, checks = a.status === "completed" ? mergedChecks(a).filter((c) => c.method !== "manual") : [];
  return (
    <><Head back={["/admin/audits", "Website audits"]} title={a.url.replace(/^https?:\/\/|\/$/g, "")} sub={`Run ${dateTime(a.created_at)}`}>{a.lead_id && <Link className="tlink" href={`/admin/leads/${a.lead_id}`}>Open lead</Link>}{a.status === "completed" && <><Button asChild variant="outline"><a href={`/website-audit/${a.token}`} target="_blank">Visitor&rsquo;s view</a></Button><Button asChild variant="outline"><a href={`/api/reports/audit/${a.token}`} target="_blank">PDF</a></Button></>}</Head>
      {a.status === "running" && <Panel><AuditWait token={a.token} /></Panel>}{a.status === "failed" && <Panel><p>{a.error}.</p></Panel>}
      {a.status === "completed" && <div className="grid items-start gap-5 xl:grid-cols-2">
        <div className="flex flex-col gap-5"><Panel title="Google PageSpeed Insights, mobile">{p?.available ? <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">{Object.entries({ Performance: p.scores.performance, Accessibility: p.scores.accessibility, SEO: p.scores.seo, "Best practices": p.scores["best-practices"] }).map(([k, v]) => <div key={k}><dt className="text-[14px]">{k}</dt><dd className="font-display text-[26px] font-bold text-ink">{v ?? "Not assessed"}</dd></div>)}</dl> : <p>Not assessed. {p?.reason}.</p>}</Panel>
          <Panel title="Automated checks"><ul className="divide-y divide-line">{checks.map((c) => <li key={c.id} className="flex items-start justify-between gap-4 py-2.5"><span className="min-w-0"><strong className="text-ink">{c.label}</strong><span className="block [overflow-wrap:anywhere]">{c.detail}</span></span><Tag s={{ good: "done", attention: "pending", problem: "failed", not_assessed: "draft" }[c.status]!}>{{ good: "Good", attention: "Attention", problem: "Problem", not_assessed: "Not assessed" }[c.status]}</Tag></li>)}</ul></Panel></div>
        <Panel title="Your review"><p className="mb-5">Leave a check on &ldquo;Not assessed&rdquo; if you haven&rsquo;t looked at it.</p><ActionForm action={saveReview} className="flex flex-col gap-6"><input type="hidden" name="id" value={a.id} />{MANUAL_CHECKS.map((c) => { const r = a.manual_review[c.id]; return <fieldset key={c.id} className="flex flex-col gap-2 border-t border-line pt-4" disabled={!s.permissions.has("crm.write")}><Select label={c.label} name={`s_${c.id}`} defaultValue={r?.status ?? "not_assessed"} options={[{ value: "not_assessed", label: "Not assessed" }, { value: "good", label: "Good" }, { value: "attention", label: "Needs attention" }, { value: "problem", label: "Problem" }]} /><Area label="What you saw" name={`d_${c.id}`} optional rows={2} defaultValue={r?.detail ?? ""} maxLength={600} /></fieldset>; })}<div><Submit>Save review</Submit></div></ActionForm></Panel>
      </div>}</>
  );
}
