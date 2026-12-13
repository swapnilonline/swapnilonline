import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProposalDecision from "@/components/tools/ProposalDecision";
import { renderMarkdown } from "@/lib/markdown";
import { getSession } from "@/server/auth";
import { dbEnabled } from "@/server/db";
import { markViewed, PROPOSAL_SECTIONS, proposalByToken, type ProposalItem } from "@/server/proposals";
import { dateIST, inrExact } from "@/lib/format";

export const metadata: Metadata = { title: "Proposal", robots: { index: false, follow: false } };
const CLOSED: Record<string, string> = { accepted: "You have accepted this proposal. We'll be in touch about the next step.", declined: "This proposal was declined. Thank you for considering it.", negotiation: "We have your comments and will come back to you with a reply.", expired: "This proposal has expired. Get in touch if you'd like an updated one." };

function Items({ title, items, total, gst }: { title: string; items: ProposalItem[]; total: number; gst: number }) {
  return items.length === 0 ? null : <div className="overflow-x-auto"><table className="w-full text-left"><caption className="pb-3 text-left text-[19px] font-semibold text-ink">{title}</caption><thead className="text-[14.5px] text-ink-soft"><tr className="border-b border-line"><th className="py-2 pr-4 font-medium">Item</th><th className="py-2 pr-4 text-right font-medium">Quantity</th><th className="py-2 text-right font-medium">Amount</th></tr></thead><tbody>{items.map((i) => <tr key={i.id} className="border-b border-line"><td className="py-3 pr-4 text-ink">{i.description}</td><td className="py-3 pr-4 text-right tabular-nums">{i.quantity}</td><td className="py-3 text-right tabular-nums">{inrExact(i.quantity * i.unit_price)}</td></tr>)}</tbody><tfoot><tr><th className="py-3 text-left text-ink" colSpan={2}>Total before GST ({gst}%)</th><td className="py-3 text-right text-[19px] font-bold tabular-nums text-ink">{inrExact(total)}</td></tr></tfoot></table></div>;
}
export default async function Page({ params }: PageProps<"/proposal/[token]">) {
  const p = dbEnabled() ? await proposalByToken((await params).token) : null;
  if (!p) notFound();
  if (p.status === "sent" && !(await getSession())) await markViewed(p.id); // staff checking the link doesn't count as the client opening it
  const late = !!p.valid_until && String(p.valid_until) < new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }), open = ["sent", "viewed"].includes(p.status) && !late;
  return (
    <article className="wrap max-w-[920px]! pb-28 pt-12">
      <header className="border-b border-line pb-10"><p className="text-ink-soft">Proposal {p.ref}, prepared for {[p.lead_name, p.business_name].filter(Boolean).join(", ")}</p><h1 className="display-lg mt-4">{p.title}</h1><p className="mt-5 flex flex-wrap gap-x-8 gap-y-2">{p.valid_until && <span>Valid until {dateIST(p.valid_until)}</span>}<a className="tlink" href={`/api/reports/proposal/${p.token}`} target="_blank" rel="noreferrer">Download as PDF</a></p></header>
      {PROPOSAL_SECTIONS.map(([k, t]) => (p.content[k]?.trim() || k === "terms") && <section key={k} className="border-b border-line py-10"><h2 className="display-md mb-4">{t}</h2>{p.content[k]?.trim() && <div className="prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(p.content[k]) }} />}{k === "terms" && <div className="mt-6 flex flex-col gap-9"><Items title="One-time" items={p.items.filter((i) => i.kind === "one_time")} total={p.one_time_total} gst={p.gst_rate} /><Items title="Every month" items={p.items.filter((i) => i.kind === "monthly")} total={p.monthly_total} gst={p.gst_rate} /></div>}</section>)}
      <section className="pt-12">{open ? <ProposalDecision token={p.token} /> : <p role="status" className="lede">{late && !CLOSED[p.status] ? CLOSED.expired : CLOSED[p.status] ?? ""}</p>}</section>
    </article>
  );
}
