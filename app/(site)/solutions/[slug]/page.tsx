import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check } from "lucide-react";
import { defaultServiceSlugs, getArticles, getPackages, getServices } from "@/server/content";
import { site } from "@/lib/site";
import { inr } from "@/lib/format";
import { breadcrumbs, JsonLd, ORG_ID } from "@/components/SiteJsonLd";
import { ArticleCard, Closing, PageHead } from "@/components/site/blocks";
import { Faqs } from "@/components/ui/misc";
import Track from "@/components/site/Track";

export const revalidate = 300;
export const generateStaticParams = () => defaultServiceSlugs().map((slug) => ({ slug }));
const TOOL: Record<string, { href: string; label: string }> = {
  "website-design-development": { href: "/website-audit", label: "Audit my website" }, "website-care-managed-services": { href: "/website-audit", label: "Audit my website" },
  "ai-marketing-sales-automation": { href: "/ai-readiness", label: "Check my AI readiness" }, "lead-generation-sales-funnels": { href: "/revenue-calculator", label: "Calculate the opportunity" },
};
const RELATED: Record<string, string[]> = { "website-design-development": ["website-conversion"], "lead-generation-sales-funnels": ["manufacturing-marketing", "website-conversion"], "ai-marketing-sales-automation": ["ai-automation"], "business-intelligence-analytics": ["marketing-analytics"], "digital-business-consulting": ["digital-transformation", "marketing-analytics"], "ecommerce-development": ["marketing-analytics"], "website-care-managed-services": ["website-conversion"] };

export async function generateMetadata({ params }: PageProps<"/solutions/[slug]">): Promise<Metadata> {
  const { slug } = await params, f = (await getServices()).find((x) => x.slug === slug);
  return f ? { title: f.content.seoTitle || f.title, description: f.content.seoDescription || f.summary, alternates: { canonical: `/solutions/${slug}` } } : {};
}

export default async function Page({ params }: PageProps<"/solutions/[slug]">) {
  const { slug } = await params;
  const [services, packages, articles] = await Promise.all([getServices(), getPackages(), getArticles()]);
  const s = services.find((x) => x.slug === slug);
  if (!s) notFound();
  const c = s.content, care = slug === "website-care-managed-services" ? packages.filter((p) => p.kind === "care") : [];
  const reading = articles.filter((a) => RELATED[slug]?.includes(a.category)).slice(0, 2);
  return (
    <>
      <Track name="service_view" props={{ service: slug }} />
      <JsonLd data={[breadcrumbs([["Home", "/"], ["Solutions", "/solutions"], [s.title, `/solutions/${slug}`]]), { "@context": "https://schema.org", "@type": "Service", name: s.title, description: s.summary, url: `${site.url}/solutions/${slug}`, provider: { "@id": ORG_ID }, areaServed: { "@type": "Country", name: "India" } }]} />
      <PageHead crumbs={[["Solutions", "/solutions"], [s.title]]} title={s.outcome} lede={s.summary}>
        <p className="flex flex-wrap gap-3"><Link href="/book" className="btn btn-primary">Talk about this with Swapnil</Link><Link href={TOOL[slug]?.href ?? "/assessment"} className="btn btn-ghost">{TOOL[slug]?.label ?? "Check my business health"}</Link></p>
      </PageHead>
      <section className="on-dark"><div className="wrap section grid gap-10 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <h2 className="display-md max-w-[16ch]">Does any of this sound like your company?</h2>
        <ul className="divide-y divide-line border-y border-line">{c.situation.map((x) => <li key={x} className="serif-note py-5 text-[25px] text-ink">{x}</li>)}</ul>
      </div></section>
      <section className="wrap section grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start"><h2 className="display-md">How we approach it</h2><p className="lede mt-4">{c.approach}</p></div>
        <div>
          <h2 className="display-md mb-6">What you get</h2>
          <dl className="divide-y divide-line border-y border-line">{c.deliverables.map((d) => <div key={d.title} id={/AI sales agents/i.test(d.title) ? "ai-sales-agents" : undefined} className="grid scroll-mt-28 gap-1 py-5 sm:grid-cols-[1fr_1.6fr] sm:gap-8"><dt className="text-[18px] font-semibold text-ink">{d.title}</dt><dd>{d.body}</dd></div>)}</dl>
        </div>
      </section>
      <section className="border-y border-line bg-surface"><div className="wrap section grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-4">
        <div><h2 className="text-[19px]">How we&rsquo;ll know it worked</h2><ul className="mt-3 flex flex-col gap-2">{c.measures.map((m) => <li key={m} className="flex gap-2.5"><Check size={18} aria-hidden="true" className="mt-1 shrink-0 text-teal" />{m}</li>)}</ul></div>
        <div><h2 className="text-[19px]">How long it takes</h2><p className="mt-3">{c.timeline}</p></div>
        <div><h2 className="text-[19px]">What it costs</h2><p className="mt-3">{c.investment}</p><Link href="/pricing" className="tlink mt-2 inline-block">See pricing</Link></div>
        <div><h2 className="text-[19px]">What isn&rsquo;t included</h2><ul className="mt-3 flex flex-col gap-2">{["GST", ...c.excluded].map((m) => <li key={m}>{m}</li>)}</ul></div>
      </div></section>
      {care.length > 0 && <section className="wrap section"><h2 className="display-md mb-8">Monthly care plans</h2><div className="grid gap-5 md:grid-cols-3">{care.map((p) => <div key={p.slug} className="rounded-lg border border-line bg-surface p-6"><h3 className="text-[20px]">{p.name}</h3><p className="mt-2 text-ink"><span className="font-display text-[30px] font-bold tracking-tight">{inr(p.price)}</span> <span className="text-ink-soft">a month</span></p><ul className="mt-4 flex flex-col gap-2 text-[15.5px]">{p.includes.map((x) => <li key={x} className="flex gap-2.5"><Check size={17} aria-hidden="true" className="mt-1 shrink-0 text-teal" />{x}</li>)}</ul></div>)}</div></section>}
      <section className="wrap section max-w-[920px]!"><h2 className="display-md mb-8">Questions owners ask</h2><Faqs items={c.faqs} /></section>
      {reading.length > 0 && <section className="wrap pb-24"><h2 className="display-md mb-8">Read before you decide</h2><div className="grid gap-10 md:grid-cols-2">{reading.map((a) => <ArticleCard key={a.slug} a={a} />)}</div></section>}
      <Closing />
    </>
  );
}
