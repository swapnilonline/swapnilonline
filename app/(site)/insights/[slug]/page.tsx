import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { defaultArticleSlugs, getArticles, toArticle } from "@/server/content";
import { site } from "@/lib/site";
import { dateIST } from "@/lib/format";
import { breadcrumbs, JsonLd, ORG_ID, PERSON_ID } from "@/components/SiteJsonLd";
import { ArticleCard, AuthorCard, Closing, Crumbs } from "@/components/site/blocks";

export const revalidate = 300;
export const generateStaticParams = () => defaultArticleSlugs().map((slug) => ({ slug }));
const MAGNET = {
  assessment: { t: "How healthy is your own system?", b: "Answer 26 short questions and get a score, five priorities and a 90-day plan.", h: "/assessment", l: "Check my business health" },
  calculator: { t: "Try it with your own numbers", b: "Six sliders, plain arithmetic, every assumption visible.", h: "/revenue-calculator", l: "Open the calculator" },
  audit: { t: "Check your own website", b: "Speed, mobile, accessibility and page basics, with honest gaps marked.", h: "/website-audit", l: "Run a free audit" },
  ai_readiness: { t: "Is your business ready for AI?", b: "Nine questions, two minutes, and a clear first step.", h: "/ai-readiness", l: "Check my AI readiness" }, none: null,
};
export async function generateMetadata({ params }: PageProps<"/insights/[slug]">): Promise<Metadata> {
  const { slug } = await params, a = (await getArticles()).find((x) => x.slug === slug);
  return a ? { title: a.title, description: a.description, keywords: a.keywords, alternates: { canonical: `/insights/${slug}` }, openGraph: { type: "article", title: a.title, description: a.description, publishedTime: a.published_on, authors: [`${site.url}/about`] } } : {};
}
export default async function Page({ params }: PageProps<"/insights/[slug]">) {
  const { slug } = await params, all = await getArticles(), row = all.find((x) => x.slug === slug);
  if (!row) notFound();
  const a = toArticle(row), m = MAGNET[a.lead_magnet], related = [...a.related.map((s) => all.find((x) => x.slug === s)), ...all.filter((x) => x.category === a.category)].filter((x, i, l) => x && x.slug !== slug && l.indexOf(x) === i).slice(0, 2) as typeof all;
  return (
    <>
      <JsonLd data={[
        { "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description, datePublished: a.published_on, dateModified: a.updated_at ? new Date(a.updated_at).toISOString() : a.published_on, mainEntityOfPage: `${site.url}/insights/${slug}`, image: `${site.url}/insights/${slug}/opengraph-image`, author: { "@id": PERSON_ID }, publisher: { "@id": ORG_ID }, inLanguage: "en-IN", articleSection: a.category_name },
        breadcrumbs([["Home", "/"], ["Insights", "/insights"], [a.title, `/insights/${slug}`]]),
        ...(a.faq.length ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: a.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }] : []),
      ]} />
      <article className="wrap pb-20 pt-8">
        <Crumbs items={[["Insights", "/insights"], [a.title]]} />
        <header className="mt-10 max-w-[860px] sm:mt-14"><p className="text-ink-soft">{a.category_name}</p><h1 className="display-lg mt-3">{a.title}</h1><p className="lede mt-5 max-w-[60ch]">{a.description}</p><p className="mt-6 text-[15.5px]">By <Link href="/about" className="tlink">Swapnil Shiwalay</Link>, {dateIST(a.published_on, { day: "numeric", month: "long", year: "numeric" })}. {a.minutes} minute read.</p></header>
        <div className="mt-12 grid gap-12 border-t border-line pt-12 lg:grid-cols-[minmax(0,1fr)_290px] lg:gap-20">
          <div className="min-w-0"><div className="prose" dangerouslySetInnerHTML={{ __html: a.html }} /><div className="mt-14 max-w-[68ch]"><AuthorCard /></div></div>
          <aside className="flex flex-col gap-10 lg:sticky lg:top-28 lg:self-start">
            <nav aria-label="In this article" className="max-lg:hidden"><h2 className="text-[16px] tracking-normal">In this article</h2><ul className="mt-3 flex flex-col gap-2 text-[15px]">{a.headings.map((h) => <li key={h.id}><a href={`#${h.id}`} className="text-body no-underline hover:text-ink hover:underline">{h.text}</a></li>)}</ul></nav>
            {m && <div className="border-t-2 border-accent pt-5"><h2 className="text-[20px]">{m.t}</h2><p className="mt-2">{m.b}</p><Link href={m.h} className="btn btn-primary mt-5">{m.l}</Link></div>}
          </aside>
        </div>
        {related.length > 0 && <section className="mt-20"><h2 className="display-md mb-8">Read next</h2><div className="grid gap-10 md:grid-cols-2">{related.map((r) => <ArticleCard key={r.slug} a={r} />)}</div></section>}
      </article>
      <Closing />
    </>
  );
}
