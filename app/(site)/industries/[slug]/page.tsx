import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { INDUSTRIES } from "@/content/platform/site-copy";
import { getArticles, getCaseStudies } from "@/server/content";
import { breadcrumbs, JsonLd } from "@/components/SiteJsonLd";
import { ArticleCard, Closing, PageHead } from "@/components/site/blocks";

export const revalidate = 300;
export const dynamicParams = false;
export const generateStaticParams = () => INDUSTRIES.map((i) => ({ slug: i.slug }));
export async function generateMetadata({ params }: PageProps<"/industries/[slug]">): Promise<Metadata> {
  const { slug } = await params, i = INDUSTRIES.find((x) => x.slug === slug);
  return i ? { title: i.seoTitle, description: i.seoDescription, alternates: { canonical: `/industries/${slug}` } } : {};
}
export default async function Page({ params }: PageProps<"/industries/[slug]">) {
  const { slug } = await params, i = INDUSTRIES.find((x) => x.slug === slug);
  if (!i) notFound();
  const [articles, cases] = await Promise.all([getArticles(), getCaseStudies()]);
  const a = articles.find((x) => x.slug === i.article), related = cases.filter((c) => c.industry.toLowerCase().includes(i.name.split(" ")[0].toLowerCase()));
  return (
    <>
      <JsonLd data={breadcrumbs([["Home", "/"], ["Industries", "/industries"], [i.name, `/industries/${slug}`]])} />
      <PageHead crumbs={[["Industries", "/industries"], [i.name]]} title={i.line} lede={i.intro}><p className="flex flex-wrap gap-3"><Link href="/assessment" className="btn btn-primary">Check my business health</Link><Link href="/book" className="btn btn-ghost">Book a consultation</Link></p></PageHead>
      <section className="on-dark"><div className="wrap section grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20"><h2 className="display-md max-w-[16ch]">What owners in this field tell us</h2><ul className="divide-y divide-line border-y border-line">{i.situations.map((x) => <li key={x} className="serif-note py-5 text-[25px] text-ink">{x}.</li>)}</ul></div></section>
      <section className="wrap section"><h2 className="display-md mb-10">What we build</h2><dl className="grid gap-x-14 gap-y-10 md:grid-cols-2">{i.work.map((w) => <div key={w.title} className="border-t-2 border-ink pt-5"><dt className="text-[21px] font-semibold leading-snug tracking-tight text-ink">{w.title}</dt><dd className="mt-2 max-w-[52ch]">{w.body}</dd></div>)}</dl></section>
      {related.length > 0 && <section className="wrap pb-20"><h2 className="display-md mb-6">Related work</h2><ul>{related.map((c) => <li key={c.slug}><Link className="tlink" href={`/results/${c.slug}`}>{c.title}</Link></li>)}</ul></section>}
      {a && <section className="wrap max-w-[760px]! pb-24 ml-0!"><h2 className="display-md mb-8">Worth reading first</h2><ArticleCard a={a} /></section>}
      <Closing />
    </>
  );
}
