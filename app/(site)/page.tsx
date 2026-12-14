import { dbEnabled } from "@/server/db";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { INDUSTRIES, METHOD } from "@/content/platform/site-copy";
import { SYSTEMS } from "@/content/platform/services";
import { getArticles, getCaseStudies, getMilestones, getPackages, getPortfolio, getTestimonials } from "@/server/content";
import { getSetting } from "@/server/settings";
import { site } from "@/lib/site";
import { ArticleCard, Closing, Pricing, Quotes, Timeline } from "@/components/site/blocks";
import Problems from "@/components/home/Problems";
import AfterHours from "@/components/home/AfterHours";
import AssessmentPreview from "@/components/home/AssessmentPreview";

export const revalidate = 300;
export const metadata: Metadata = {
  title: { absolute: "Swapnil Shiwalay · Digital Business Strategist & AI Growth Consultant, Mumbai" },
  description: site.description, alternates: { canonical: "/" },
};

export default async function Home() {
  const [s, packages, articles, quotes, cases, milestones, portfolio] = await Promise.all([getSetting("site"), getPackages(), getArticles(), getTestimonials(), getCaseStudies(), getMilestones(), getPortfolio()]);
  const logos = portfolio.filter((p) => p.show_logo && p.logo_media_id);
  const [first, second] = s.hero_title.split(/(?<=\.)\s+(?=\S)/);

  return (
    <>
      <section className="relative lg:min-h-[660px]">
        <div className="wrap grid lg:grid-cols-2">
          <div className="flex flex-col justify-center py-14 sm:py-20 lg:py-16 lg:pr-10">
            <p className="text-[16px]"><span className="font-semibold text-ink">Swapnil Shiwalay</span><br />{s.hero_intro}</p>
            <h1 className="display-xl mt-7">{first}{second && <> <span className="block text-accent-text">{second}</span></>}</h1>
            <p className="lede mt-7 max-w-[34rem]">{s.hero_body}</p>
            <p className="mt-9 flex flex-wrap gap-3"><Link href={dbEnabled() ? "/website-audit" : "/assessment"} className="btn btn-primary">{s.hero_primary}</Link><Link href="/book" className="btn btn-ghost">{s.hero_secondary}</Link></p>
          </div>
        </div>
        <div className="relative aspect-[5/4] w-full overflow-hidden bg-[#08090b] sm:aspect-[16/9] lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-1/2">
          <Image src={s.hero_image} alt="Swapnil Shiwalay, Digital Business Strategist" fill priority sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover object-[50%_12%]" />
        </div>
      </section>
      <section aria-label="At a glance" className="border-y border-line bg-surface">
        <ul className="wrap grid grid-cols-2 lg:grid-cols-4">{s.trust.map((t, i) => <li key={t} className={`py-5 pr-4 font-display text-[16px] font-semibold leading-snug text-ink sm:py-6 sm:text-[18px] ${i % 2 ? "border-l border-line pl-5" : ""} ${i === 2 ? "lg:border-l lg:border-line lg:pl-5" : ""} ${i > 1 ? "max-lg:border-t max-lg:border-line" : ""}`}>{t}</li>)}</ul>
      </section>

      <section className="wrap section grid gap-12 lg:grid-cols-[1.1fr_1fr] lg:gap-20">
        <div>
          <h2 className="display-lg max-w-[15ch]">Experience That Connects Business and Technology.</h2>
          <p className="lede mt-6 max-w-[48ch]">Most digital problems in an established business are business problems first. Twenty years of building websites, stores and sales systems teaches you to tell the two apart.</p>
        </div>
        <div className="self-end">
          <h3 className="text-[16px] font-semibold tracking-normal">Where we work most</h3>
          <ul className="mt-3 divide-y divide-line border-y border-line">{INDUSTRIES.map((i) => <li key={i.slug}><Link href={`/industries/${i.slug}`} className="group flex items-center justify-between gap-5 py-4 no-underline"><span><span className="block text-[18px] font-semibold text-ink group-hover:underline group-hover:underline-offset-4">{i.name}</span><span className="text-[15.5px] text-body">{i.line}</span></span><ArrowRight size={19} aria-hidden="true" className="shrink-0 text-ink-soft" /></Link></li>)}</ul>
        </div>
        {logos.length > 0 && <ul className="flex flex-wrap items-center gap-x-12 gap-y-6 border-t border-line pt-10 lg:col-span-2" aria-label="Selected clients">{logos.map((l) => { const img = <Image src={`/media/${l.logo_media_id}`} alt={l.client_name} width={150} height={56} unoptimized className="h-11 w-auto object-contain" />; return <li key={l.slug}>{l.case_study_slug ? <Link href={`/results/${l.case_study_slug}`}>{img}</Link> : img}</li>; })}</ul>}
      </section>

      <section className="bg-surface"><div className="wrap section">
        <h2 className="display-lg max-w-[18ch]">Where Is Your Business Losing Opportunities?</h2>
        <p className="lede mb-10 mt-5 max-w-[56ch]">Open the one that sounds like your week.</p>
        <Problems />
      </div></section>

      <section className="on-dark"><div className="wrap section">
        <h2 className="display-lg max-w-[18ch]">Discover What&rsquo;s Holding Your Business Back.</h2>
        <p className="lede mb-12 mt-5 max-w-[56ch]">Answer a few questions about how you find and handle customers. Here is one of them.</p>
        <AssessmentPreview />
      </div></section>

      <section className="wrap section grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-20">
        <div className="relative aspect-[4/5] max-h-[640px] w-full overflow-hidden rounded-lg bg-[#08090b]"><Image src="/swapnil-portrait.jpg" alt="Portrait of Swapnil Shiwalay" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover object-[50%_20%]" /></div>
        <div>
          <h2 className="display-lg">Hello, I&rsquo;m Swapnil.</h2>
          <div className="lede mt-6 flex max-w-[54ch] flex-col gap-4">
            <p>For more than two decades, I have worked at the intersection of business, technology and human behaviour.</p>
            <p>I started my professional journey in 2002. Since then, I have seen businesses invest heavily in websites, advertising and technology while struggling to connect those investments to meaningful business outcomes.</p>
            <p>My work begins with understanding your business, your customers and the decisions that drive growth.</p>
          </div>
          <p className="mt-7 flex flex-wrap items-center gap-x-7 gap-y-3"><Link href="/about" className="btn btn-ghost">Read My Story</Link>{/^https:\/\//.test(s.intro_video_url) && <a href={s.intro_video_url} target="_blank" rel="noreferrer" className="tlink">Watch a short introduction</a>}</p>
          <div className="mt-12"><Timeline items={milestones.filter((m) => m.kind === "career").slice(0, 4)} /></div>
        </div>
      </section>

      <section className="border-t border-line bg-surface"><div className="wrap section">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] lg:items-end"><h2 className="display-lg max-w-[16ch]">One Strategy. Connected Business Systems.</h2><p className="lede max-w-[46ch]">You may need one of these, or four. The strategy decides which, and in what order.</p></div>
        <ol className="mt-12 grid border-l border-t border-line sm:grid-cols-2 lg:grid-cols-4">
          {SYSTEMS.map((x, i) => (
            <li key={x.title} className="group relative flex min-h-[250px] flex-col border-b border-r border-line p-6 transition-colors hover:bg-ground">
              <span className="text-[15px] tabular-nums text-ink-soft">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-4 text-[20px] font-semibold leading-snug tracking-[-0.015em] text-ink">{x.outcome}</p>
              <h3 className="mt-auto pt-6 text-[16px] tracking-normal"><Link href={x.href} className="text-accent-text no-underline after:absolute after:inset-0 group-hover:underline group-hover:underline-offset-4">{x.title}</Link></h3>
              <p className="mt-1 text-[14.5px]">{x.how}</p>
            </li>
          ))}
        </ol>
      </div></section>

      <section className="wrap section">
        <h2 className="display-lg max-w-[18ch]">Five stages, in this order.</h2>
        <p className="lede mt-5 max-w-[58ch]">Each stage ends with something you can hold, read or use. You can stop after any of them and keep what you have.</p>
        <ol className="mt-14 grid gap-y-10 lg:grid-cols-5">
          {METHOD.map((m, i) => (
            <li key={m.name} className="relative pl-10 lg:pl-0 lg:pr-7">
              <span aria-hidden="true" className={`absolute bg-line-strong/60 max-lg:left-[11px] max-lg:top-7 max-lg:h-[calc(100%+1.2rem)] max-lg:w-px lg:left-6 lg:right-0 lg:top-[11px] lg:h-px ${i === METHOD.length - 1 ? "hidden" : ""}`} />
              <span aria-hidden="true" className="relative grid size-6 place-items-center rounded-full bg-navy text-[13px] font-semibold text-white max-lg:absolute max-lg:left-0 max-lg:top-0.5">{i + 1}</span>
              <h3 className="text-[22px] lg:mt-5">{m.name}</h3><p className="mt-2 text-[16px]">{m.body}</p><p className="mt-3 text-[15px] font-medium text-teal">{m.output}</p>
            </li>
          ))}
        </ol>
      </section>

      {cases.length > 0 && <section className="border-t border-line bg-surface"><div className="wrap section">
        <h2 className="display-lg max-w-[20ch]">Business Challenges. Practical Solutions. Measurable Outcomes.</h2>
        <ul className="mt-12 grid gap-8 md:grid-cols-2">{cases.slice(0, 2).map((c) => <li key={c.slug} className="relative border-t-2 border-ink pt-6"><p className="text-ink-soft">{c.industry}</p><h3 className="display-md mt-2"><Link href={`/results/${c.slug}`} className="text-ink no-underline after:absolute after:inset-0">{c.title}</Link></h3><p className="mt-3">{c.challenge}</p></li>)}</ul>
      </div></section>}

      <section className="on-dark"><div className="wrap section">
        <div className="mb-12 grid gap-6 lg:grid-cols-2 lg:gap-16"><h2 className="display-lg max-w-[16ch]">What Happens to Your Leads After Office Hours?</h2>
          <div className="self-end"><p className="lede">Automation can reply, ask the right questions, book a time, update your CRM and remind your team. It hands over to a person whenever a person should decide.</p><Link href="/solutions/ai-marketing-sales-automation" className="btn btn-primary mt-6">Explore AI for My Business</Link></div></div>
        <AfterHours />
      </div></section>

      <section className="wrap section">
        <h2 className="display-lg max-w-[20ch]">Ongoing support, with the price on the page.</h2>
        <p className="lede mb-12 mt-5 max-w-[60ch]">These are starting packages. GST, advertising budgets, third-party software, API charges and extensive custom development are extra. <Link href="/pricing" className="tlink">See every limit and inclusion</Link></p>
        <Pricing packages={packages.filter((p) => p.kind === "retainer")} />
      </section>

      {quotes.length > 0 && <section className="border-t border-line bg-surface"><div className="wrap section"><h2 className="display-md mb-12">From people who have worked with Swapnil</h2><Quotes items={quotes.slice(0, 3)} /></div></section>}

      <section className="wrap section">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-5"><h2 className="display-lg">Practical reading for owners</h2><Link href="/insights" className="tlink">All insights</Link></div>
        <div className="grid gap-x-10 gap-y-12 lg:grid-cols-[1.5fr_1fr_1fr]">{articles.slice(0, 3).map((a, i) => <ArticleCard key={a.slug} a={a} large={i === 0} />)}</div>
      </section>

      <Closing />
    </>
  );
}
