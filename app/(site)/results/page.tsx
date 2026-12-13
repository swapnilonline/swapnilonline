import type { Metadata } from "next";
import Link from "next/link";
import { getCaseStudies, getPortfolio, getTestimonials } from "@/server/content";
import { Closing, PageHead, Quotes } from "@/components/site/blocks";

export const revalidate = 300;
export const metadata: Metadata = { title: "Results and Case Studies", description: "Case studies published only after the client has agreed and every figure has been checked, with reviews you can verify at the source.", alternates: { canonical: "/results" } };
export default async function Page() {
  const [cases, quotes, portfolio] = await Promise.all([getCaseStudies(), getTestimonials(), getPortfolio()]);
  return (
    <>
      <PageHead crumbs={[["Results"]]} title="Evidence, before opinion." lede="A case study appears here only when the client has agreed to it and each figure has a source, a period and a definition." />
      {cases.length > 0 ? <section className="border-t border-line bg-surface"><ul className="wrap divide-y divide-line">{cases.map((c) => <li key={c.slug} className="group relative grid gap-4 py-10 md:grid-cols-[1.3fr_1fr] md:gap-14"><div><p className="text-ink-soft">{[c.client_name, c.industry].filter(Boolean).join(", ")}</p><h2 className="display-md mt-2"><Link href={`/results/${c.slug}`} className="text-ink no-underline after:absolute after:inset-0 group-hover:text-accent-text">{c.title}</Link></h2><p className="mt-3 max-w-[56ch]">{c.challenge}</p></div>{c.metrics[0] && <p className="self-center"><span className="block font-display text-[42px] font-bold leading-none tracking-tight text-teal">{c.metrics[0].value}</span><span className="mt-2 block">{c.metrics[0].label}</span></p>}</li>)}</ul></section> : (
        <section className="border-y border-line bg-surface"><div className="wrap section grid gap-10 lg:grid-cols-2 lg:gap-20">
          <div><h2 className="display-md max-w-[18ch]">Case studies are being checked with clients.</h2><p className="lede mt-5 max-w-[50ch]">We would rather show you nothing than a number we can&rsquo;t stand behind. If you want to see work like yours today, ask on a call and Swapnil will walk you through it.</p><Link href="/book" className="btn btn-primary mt-7">Ask for a walkthrough</Link></div>
          <div><h3 className="text-[19px]">Each one will show you</h3><ul className="mt-3 divide-y divide-line border-y border-line">{["The situation before we started, and what the client wanted", "What we did, and what others did", "The period measured and how each figure is defined", "Before and after, from the client's own records", "What didn't work the first time"].map((x) => <li key={x} className="py-3.5">{x}</li>)}</ul></div>
        </div></section>)}
      {quotes.length > 0 && <section className="wrap section"><h2 className="display-md mb-3">Reviews you can check</h2><p className="mb-12">These are quoted word for word, with a link to the original.</p><Quotes items={quotes.slice(0, 9)} /></section>}
      {portfolio.length > 0 && <section className="wrap pb-24"><Link href="/portfolio" className="tlink">See the client portfolio</Link></section>}
      <Closing />
    </>
  );
}
