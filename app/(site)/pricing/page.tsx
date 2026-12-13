import type { Metadata } from "next";
import Link from "next/link";
import { ADDITIONAL, type Package } from "@/content/platform/packages";
import { FAQS } from "@/content/platform/site-copy";
import { getPackages } from "@/server/content";
import { inr } from "@/lib/format";
import { JsonLd } from "@/components/SiteJsonLd";
import { Closing, PageHead, Pricing } from "@/components/site/blocks";
import { Faqs } from "@/components/ui/misc";

export const revalidate = 300;
export const metadata: Metadata = { title: "Engagement Models and Pricing", description: "Monthly consulting plans from ₹25,000, website care from ₹2,500, with scope limits, support hours and extra costs listed for every plan.", alternates: { canonical: "/pricing" } };

function Compare({ items, caption }: { items: Package[]; caption: string }) {
  const rows: [string, (p: Package) => React.ReactNode][] = [
    ["Monthly fee", (p) => <strong className="text-ink">{inr(p.price)}</strong>], ["One-time setup", (p) => (p.setup_fee ? inr(p.setup_fee) : "None")],
    ["Limits", (p) => <ul className="flex flex-col gap-1.5">{p.limits.map((l) => <li key={l}>{l}</li>)}</ul>], ["Support", (p) => p.support], ["Not included", (p) => <ul className="flex flex-col gap-1.5">{p.excludes.map((l) => <li key={l}>{l}</li>)}</ul>],
  ];
  return <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={caption}><table className="w-full min-w-[760px] table-fixed text-left text-[15.5px]"><caption className="sr-only">{caption}</caption><thead><tr className="border-b-2 border-ink"><th className="w-[17%] py-3"><span className="sr-only">Detail</span></th>{items.map((p) => <th key={p.slug} scope="col" className="py-3 pr-6 font-display text-[19px] font-bold text-ink">{p.name}</th>)}</tr></thead><tbody>{rows.map(([k, f]) => <tr key={k} className="border-b border-line align-top"><th scope="row" className="py-4 pr-4 font-semibold text-ink">{k}</th>{items.map((p) => <td key={p.slug} className="py-4 pr-6">{f(p)}</td>)}</tr>)}</tbody></table></div>;
}
export default async function Page() {
  const all = await getPackages(), plans = all.filter((p) => p.kind === "retainer"), care = all.filter((p) => p.kind === "care"), consult = all.find((p) => p.kind === "consultation");
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <PageHead crumbs={[["Pricing"]]} title="Clear prices, including what isn't in them." lede="These are starting packages for established businesses. After a first conversation you get a written scope with a fixed figure." />
      <section className="wrap pb-20"><Pricing packages={plans} /><p className="mt-6 max-w-[80ch] text-[15.5px]">GST, advertising budgets, third-party software, API charges and extensive custom development are additional. We tell you the expected amount before you commit to any of them.</p></section>
      <section className="border-y border-line bg-surface"><div className="wrap section"><h2 className="display-md mb-8">The detail behind each plan</h2><Compare items={plans} caption="Consulting plan details" /></div></section>
      {consult && <section className="wrap section grid items-center gap-10 lg:grid-cols-[1.4fr_1fr]"><div><h2 className="display-md">{consult.name}</h2><p className="lede mt-3 max-w-[52ch]">{consult.tagline} Useful when you have a decision to make and want a second opinion before a longer commitment.</p><ul className="mt-5 list-disc pl-5">{consult.includes.map((x) => <li key={x} className="mt-1.5">{x}</li>)}</ul></div><div className="border-t-2 border-ink pt-6"><p className="font-display text-[42px] font-bold leading-none tracking-tight text-ink">{inr(consult.price)}</p><p className="mt-2">for 60 minutes</p><Link href="/book?type=strategy" className="btn btn-primary mt-6">Choose a time</Link></div></section>}
      <section className="border-y border-line bg-surface" id="care"><div className="wrap section"><h2 className="display-md">Website care</h2><p className="lede mb-8 mt-3 max-w-[56ch]">For businesses that need their website looked after and nothing more.</p><Compare items={care} caption="Website care plan details" /><h3 className="mb-4 mt-12 text-[20px]">What each care plan covers</h3><div className="grid gap-8 md:grid-cols-3">{care.map((p) => <div key={p.slug}><h4 className="text-[17px]">{p.name}</h4><ul className="mt-2 flex flex-col gap-1.5">{p.includes.map((x) => <li key={x}>{x}</li>)}</ul></div>)}</div></div></section>
      <section className="wrap section"><h2 className="display-md mb-8">Projects and one-off work</h2><ul className="divide-y divide-line border-y border-line">{ADDITIONAL.map((a) => <li key={a.title} className="grid gap-1 py-4 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center sm:gap-8"><span className="text-[18px] font-semibold text-ink">{a.title}</span><span>{a.body}</span><Link href={a.href} className="tlink">Details<span className="sr-only"> of {a.title}</span></Link></li>)}</ul></section>
      <section className="wrap max-w-[920px]! pb-28"><h2 className="display-md mb-8">Before you ask</h2><Faqs items={FAQS} /></section>
      <Closing title="Which plan fits?" body="Tell me where the business is today. If the smaller plan is enough, I'll say so." secondary={{ href: "/assessment", label: "Check my business health first" }} />
    </>
  );
}
