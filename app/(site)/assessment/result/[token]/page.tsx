import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { assessmentByToken } from "@/server/assessments";
import { dbEnabled } from "@/server/db";
import { getServices } from "@/server/content";
import { DEFINITIONS } from "@/lib/assessment";
import { Closing, Crumbs } from "@/components/site/blocks";
import ResultView from "@/components/tools/ResultView";
import ReportForm from "@/components/tools/ReportForm";

export const metadata: Metadata = { title: "Your result", robots: { index: false, follow: false } };
export default async function Page({ params }: PageProps<"/assessment/result/[token]">) {
  const a = dbEnabled() ? await assessmentByToken((await params).token) : null, r = a?.result;
  if (!a || !r) notFound();
  const owned = !!a.lead_id, services = (await getServices()).filter((s) => r.services.includes(s.slug));
  return (
    <>
      <div className="wrap pb-20 pt-8"><Crumbs items={[["Free tools", "/free-tools"], [DEFINITIONS[a.kind].name]]} /><div className="mt-12"><ResultView result={r} name={a.answers.business_name} intro={owned ? a.narrative?.intro : undefined} visible={owned ? 5 : 2} /></div></div>
      {owned ? (
        <section className="border-y border-line bg-surface"><div className="wrap section grid gap-12 lg:grid-cols-[1fr_1.6fr]">
          <div><h2 className="display-md">Your 90-day roadmap</h2><p className="mt-4">The PDF adds the priority matrix and your first 30 days.</p><a className="btn btn-primary mt-6" href={`/api/reports/assessment/${a.token}`} target="_blank" rel="noreferrer">Open the PDF report</a></div>
          <ol className="flex flex-col gap-8">{r.roadmap90.map((p) => <li key={p.period} className="border-t-2 border-ink pt-4"><p className="text-ink-soft">{p.period}</p><h3 className="mt-1 text-[20px]">{p.focus}</h3><ul className="mt-2 list-disc pl-5">{p.steps.map((s) => <li key={s} className="mt-1">{s}</li>)}</ul></li>)}</ol>
        </div></section>
      ) : (
        <section className="on-dark" id="report"><div className="wrap section grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-20">
          <div><h2 className="display-lg max-w-[14ch]">Get the full report.</h2><ul className="mt-6 flex flex-col gap-2.5 text-[18px]">{[`All ${r.opportunities.length} priorities with the reason for each`, "A priority matrix: effect against effort", "Your first 30 days, step by step", "A suggested 90-day roadmap"].map((x) => <li key={x} className="border-t border-line pt-2.5">{x}</li>)}</ul></div>
          <ReportForm kind="assessment" token={a.token} />
        </div></section>)}
      {services.length > 0 && <section className="wrap section"><h2 className="display-md mb-6">If you want help with these</h2><ul className="divide-y divide-line border-y border-line">{services.map((s) => <li key={s.slug} className="grid gap-1 py-5 md:grid-cols-[1fr_1.5fr] md:gap-10"><Link href={`/solutions/${s.slug}`} className="tlink text-[18px]">{s.title}</Link><span>{s.outcome}</span></li>)}</ul></section>}
      <Closing title="Talk through your result." body="Bring the score to a free 20-minute call. You'll leave with a view on what to do first, whether or not we work together." secondary={{ href: "/website-audit", label: "Audit my website too" }} />
    </>
  );
}
