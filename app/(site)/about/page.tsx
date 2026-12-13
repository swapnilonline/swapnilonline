import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { METHOD } from "@/content/platform/site-copy";
import { getCaseStudies, getMilestones, getPortfolio, getTestimonials } from "@/server/content";
import { Closing, Crumbs, Quotes, Timeline } from "@/components/site/blocks";
import { breadcrumbs, JsonLd } from "@/components/SiteJsonLd";

export const revalidate = 300;
export const metadata: Metadata = { title: "About Swapnil Shiwalay, Digital Business Strategist", description: "Swapnil Shiwalay started on the web in Pune in 2002 and has delivered more than 2,500 websites. Founder of Shiwalay Digital Pvt. Ltd., Mumbai.", alternates: { canonical: "/about" } };
const BELIEFS = [
  ["Clarity before investment.", "If the problem isn't agreed, a bigger budget only makes it more expensive. The first job is to name it in a sentence everyone in the room accepts."],
  ["Strategy before execution.", "Websites, campaigns and automation are tools. They earn their place once you know which customer they are for and what should happen next."],
  ["The numbers should be yours.", "Accounts, data and documents belong to your business. If we stop working together, everything keeps running."],
  ["Simple enough to survive.", "A system your team can run on a busy Monday is worth more than a clever one that needs an expert."],
];
export default async function Page() {
  const [milestones, quotes, portfolio, cases] = await Promise.all([getMilestones(), getTestimonials(), getPortfolio(), getCaseStudies()]);
  const of = (k: string) => milestones.filter((m) => m.kind === k), teaching = of("teaching"), speaking = of("speaking");
  return (
    <>
      <JsonLd data={breadcrumbs([["Home", "/"], ["About", "/about"]])} />
      <section className="wrap pb-16 pt-8"><Crumbs items={[["About Swapnil"]]} />
        <div className="mt-10 grid items-end gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div><h1 className="display-xl max-w-[13ch]">Hello, I&rsquo;m Swapnil.</h1><p className="lede mt-7 max-w-[54ch]">I help established businesses decide what to build, what to fix and what to leave alone online. I started in Pune in 2002. Since then I&rsquo;ve delivered more than 2,500 websites and founded Shiwalay Digital in Mumbai.</p><p className="mt-8 flex flex-wrap gap-3"><Link href="/book" className="btn btn-primary">Book a consultation</Link><Link href="/results" className="btn btn-ghost">See the evidence</Link></p></div>
          <Image src="/swapnil-portrait.jpg" alt="Swapnil Shiwalay, arms folded, studio portrait" width={1319} height={1193} priority sizes="(min-width:1024px) 42vw, 100vw" className="w-full rounded-lg object-cover" />
        </div></section>
      <section className="border-y border-line bg-surface"><div className="wrap section grid gap-12 lg:grid-cols-[1fr_1.4fr] lg:gap-20"><div><h2 className="display-md">The journey so far</h2><p className="mt-4 max-w-[40ch]">From early commercial websites to funnels, automation and AI. The tools have changed several times. What owners want from them hasn&rsquo;t changed much.</p></div><Timeline items={of("career")} /></div></section>
      <section className="on-dark"><div className="wrap section"><h2 className="display-lg max-w-[18ch]">What I&rsquo;ve come to believe.</h2><dl className="mt-12 grid gap-x-16 gap-y-12 md:grid-cols-2">{BELIEFS.map(([t, b]) => <div key={t}><dt className="serif-note text-[30px] text-ink">{t}</dt><dd className="mt-3 max-w-[50ch]">{b}</dd></div>)}</dl></div></section>
      <section className="wrap section grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div><h2 className="display-md">Founder-led, on purpose</h2><div className="measure mt-5 flex flex-col gap-4"><p>I take the first call, work on the strategy and stay involved in the decisions. Shiwalay Digital&rsquo;s team handles design, development and daily operations. You always know who is responsible for what.</p><p>This also limits how many businesses we can look after at once. If we aren&rsquo;t the right fit, or the timing is wrong, I&rsquo;ll tell you on the first call.</p></div></div>
        <div><h2 className="display-md">How the work runs</h2><ol className="mt-5 divide-y divide-line border-y border-line">{METHOD.map((m, i) => <li key={m.name} className="grid grid-cols-[36px_1fr] py-4"><span className="font-semibold text-accent-text">{i + 1}</span><span><strong className="text-ink">{m.name}.</strong> {m.body}</span></li>)}</ol></div>
      </section>
      <section className="border-y border-line bg-surface"><div className="wrap section grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div><h2 className="display-md">Where the experience comes from</h2><p className="mt-4 max-w-[52ch]">Websites, stores, funnels, advertising, CRM and automation for businesses in several industries. These are the ones we write about and plan for most.</p><ul className="mt-6 divide-y divide-line border-y border-line">{[["/industries/manufacturing", "Manufacturing and industrial supply"], ["/industries/healthcare-wellness", "Healthcare and wellness"], ["/industries/professional-services", "Professional services"], ["/solutions/ecommerce-development", "E-commerce"]].map(([h, l]) => <li key={h} className="py-3.5"><Link href={h} className="tlink text-[18px]">{l}</Link></li>)}</ul></div>
        <figure><Image src="/mithibai-wide.jpg" alt="Swapnil with a group of students in front of the SVKM and Mithibai College sign" width={1774} height={887} sizes="(min-width:1024px) 50vw, 100vw" className="w-full rounded-lg" /><figcaption className="mt-3 text-[15px] text-ink-soft">With students at SVKM&rsquo;s Mithibai College, Vile Parle, Mumbai.</figcaption>
          <h2 className="display-md mt-8">Teaching and mentoring</h2>{teaching.map((t) => <div key={t.title} className="mt-3"><h3 className="text-[18px]">{t.title}</h3><p className="mt-1">{t.body}</p></div>)}</figure>
      </div></section>
      {speaking.length > 0 && <section className="wrap section"><h2 className="display-md mb-6">Speaking</h2><ul className="divide-y divide-line border-y border-line">{speaking.map((s) => <li key={s.title} className="grid gap-1 py-5 sm:grid-cols-[120px_1fr]"><span className="text-ink-soft">{s.year_label}</span><span><strong className="text-ink">{s.title}</strong><br />{s.body}</span></li>)}</ul></section>}
      {(portfolio.length > 0 || cases.length > 0) && <section className="wrap section"><h2 className="display-md mb-6">Selected clients and projects</h2><ul className="grid gap-x-12 sm:grid-cols-2">{cases.slice(0, 4).map((c) => <li key={c.slug} className="border-t border-line py-4"><Link href={`/results/${c.slug}`} className="tlink">{c.title}</Link></li>)}{portfolio.slice(0, 8).map((p) => <li key={p.slug} className="border-t border-line py-4"><strong className="text-ink">{p.client_name || p.title}</strong><br />{p.summary}</li>)}</ul></section>}
      {quotes.length > 0 && <section className="wrap section"><h2 className="display-md mb-12">What clients have written</h2><Quotes items={quotes.slice(0, 3)} /></section>}
      <Closing />
    </>
  );
}
