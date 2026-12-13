import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CircleAlert, CircleCheck, CircleHelp, CircleX } from "lucide-react";
import { auditByToken, mergedChecks } from "@/server/audits";
import { dbEnabled } from "@/server/db";
import { AREAS } from "@/lib/audit-checks";
import { dateTime } from "@/lib/format";
import { Closing, Crumbs } from "@/components/site/blocks";
import AuditStart from "@/components/tools/AuditStart";
import AuditWait from "@/components/tools/AuditWait";
import ReportForm from "@/components/tools/ReportForm";

export const metadata: Metadata = { title: "Website audit result", robots: { index: false, follow: false } };
const S = { good: ["Good", CircleCheck, "text-teal"], attention: ["Needs attention", CircleAlert, "text-warn"], problem: ["Problem", CircleX, "text-danger"], not_assessed: ["Not assessed", CircleHelp, "text-ink-soft"] } as const;
const grade = (n: number) => (n >= 90 ? "Good" : n >= 50 ? "Needs work" : "Poor");

export default async function Page({ params }: PageProps<"/website-audit/[token]">) {
  const a = dbEnabled() ? await auditByToken((await params).token) : null;
  if (!a) notFound();
  const host = new URL(a.final_url ?? a.url).hostname, p = a.measurements?.pagespeed, checks = a.status === "completed" ? mergedChecks(a) : [], count = (s: string) => checks.filter((c) => c.status === s).length;
  return (
    <>
      <div className="wrap pb-16 pt-8"><Crumbs items={[["Free tools", "/free-tools"], ["Website audit", "/website-audit"], [host]]} />
        <h1 className="display-lg mt-10 break-words">{host}</h1>
        {a.status === "running" && <div className="mt-8"><AuditWait token={a.token} /></div>}
        {a.status === "failed" && <div className="mt-6 max-w-[62ch]"><p className="lede">We couldn&rsquo;t complete this audit. {a.error}.</p><p className="mb-8 mt-3">That isn&rsquo;t a bad mark for your website. Check the address, or try again in a few minutes.</p><AuditStart /></div>}
        {a.status === "completed" && <><p className="lede mt-4 max-w-[60ch]">{count("problem") === 0 && count("attention") === 0 ? "The automated checks found nothing that needs fixing." : `The automated checks found ${[count("problem") && `${count("problem")} ${count("problem") === 1 ? "problem" : "problems"}`, count("attention") && `${count("attention")} ${count("attention") === 1 ? "thing" : "things"} to improve`].filter(Boolean).join(" and ")}.`}</p><p className="mt-3 text-[15px] text-ink-soft">Checked {dateTime(a.completed_at ?? a.created_at)} IST</p></>}
      </div>
      {a.status === "completed" && <>
        <section className="border-y border-line bg-surface"><div className="wrap py-14">
          <h2 className="display-md">Measured by Google</h2><p className="mt-2 max-w-[65ch]">{p?.available ? "PageSpeed Insights, on a simulated mid-range phone. Results vary a little between runs." : `Not assessed. ${p?.reason ?? "The testing service didn't answer"}. The other checks below still apply.`}</p>
          {p?.available && <><dl className="mt-9 grid grid-cols-2 gap-x-6 gap-y-9 lg:grid-cols-4">{([["Performance", p.scores.performance], ["Accessibility", p.scores.accessibility], ["SEO", p.scores.seo], ["Best practices", p.scores["best-practices"]]] as const).map(([k, v]) => <div key={k} className="border-t-2 border-ink pt-4"><dt>{k}</dt><dd className="mt-1 font-display text-[42px] font-bold leading-none tracking-tight text-ink">{v ?? "–"}{v !== null && <span className="ml-2 font-body text-[15px] font-medium tracking-normal text-ink-soft">of 100. {grade(v)}</span>}</dd>{v === null && <p className="mt-1 text-[15px] text-ink-soft">Not assessed</p>}</div>)}</dl>
            <dl className="mt-10 grid gap-x-6 gap-y-4 border-t border-line pt-6 sm:grid-cols-3">{([["Main content appears after", p.metrics.lcp], ["Time blocked by scripts", p.metrics.tbt], ["Layout movement while loading", p.metrics.cls]] as const).map(([k, m]) => <div key={k}><dt className="text-[15px] text-ink-soft">{k}</dt><dd className="text-[19px] font-semibold text-ink">{m?.display ?? "Not assessed"}</dd></div>)}</dl></>}
        </div></section>
        <section className="wrap section flex flex-col gap-14">{AREAS.map((ar) => { const list = checks.filter((c) => c.area === ar.id); return list.length === 0 ? null : (
          <div key={ar.id} className="grid gap-5 lg:grid-cols-[260px_1fr] lg:gap-14"><h2 className="text-[22px]">{ar.label}</h2>
            <ul className="divide-y divide-line border-y border-line">{list.map((c) => { const [t, Icon, cls] = S[c.status]; return <li key={c.id} className="grid gap-x-5 gap-y-1 py-5 sm:grid-cols-[172px_1fr]"><p className={`flex items-center gap-2 text-[15px] font-semibold ${cls}`}><Icon size={18} aria-hidden="true" />{t}</p><div><h3 className="text-[17.5px] tracking-normal">{c.label}</h3><p className="mt-1 [overflow-wrap:anywhere]">{c.detail}</p><p className="mt-1.5 text-[14px] text-ink-soft">{c.method === "manual" ? "Needs a person to review" : "Automated check"}</p></div></li>; })}</ul></div>); })}
        </section>
        <section className="on-dark"><div className="wrap section grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">{a.lead_id ? <><h2 className="display-lg max-w-[14ch]">Your report is ready.</h2><p className="self-center"><a className="btn btn-primary" href={`/api/reports/audit/${a.token}`} target="_blank" rel="noreferrer">Open the PDF report</a></p></> : <><div><h2 className="display-lg max-w-[14ch]">Keep a copy for your team.</h2><p className="lede mt-5">We&rsquo;ll email this audit as a PDF that you can hand to whoever looks after the website.</p></div><ReportForm kind="audit" token={a.token} /></>}</div></section>
      </>}
      <Closing title="Want the manual review as well?" body="On a free 20-minute call, Swapnil will look at the parts software can't judge: your message, your offer and the path to an enquiry." secondary={{ href: "/solutions/website-design-development", label: "How we improve websites" }} />
    </>
  );
}
