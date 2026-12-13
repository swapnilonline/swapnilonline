import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getCaseStudies, getServices } from "@/server/content";
import { breadcrumbs, JsonLd } from "@/components/SiteJsonLd";
import { Closing, PageHead } from "@/components/site/blocks";
import Track from "@/components/site/Track";

export const revalidate = 300;
const find = async (slug: string) => (await getCaseStudies()).find((c) => c.slug === slug);
export async function generateMetadata({ params }: PageProps<"/results/[slug]">): Promise<Metadata> {
  const { slug } = await params, c = await find(slug);
  return c ? { title: c.title, description: c.challenge.slice(0, 160), alternates: { canonical: `/results/${slug}` } } : {};
}
export default async function Page({ params }: PageProps<"/results/[slug]">) {
  const { slug } = await params, c = await find(slug);
  if (!c) notFound();
  const services = (await getServices()).filter((s) => c.service_slugs.includes(s.slug));
  return (
    <>
      <Track name="case_study_view" props={{ case_study: slug }} />
      <JsonLd data={breadcrumbs([["Home", "/"], ["Results", "/results"], [c.title, `/results/${slug}`]])} />
      <PageHead crumbs={[["Results", "/results"], [c.title]]} title={c.title} lede={c.challenge}><dl className="flex flex-wrap gap-x-12 gap-y-4">{[["Client", c.client_name], ["Industry", c.industry], ["Duration", c.duration]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-[14.5px] text-ink-soft">{k}</dt><dd className="font-semibold text-ink">{v}</dd></div>)}</dl></PageHead>
      {c.metrics.length > 0 && <section className="on-dark"><dl className="wrap grid gap-10 py-16 sm:grid-cols-2 lg:grid-cols-4">{c.metrics.map((m) => <div key={m.label} className="flex flex-col-reverse justify-end"><dt className="mt-2">{m.label}</dt><dd className="font-display text-[44px] font-bold leading-none tracking-tight text-ink">{m.value}</dd></div>)}</dl></section>}
      <div className="wrap section grid gap-14 lg:grid-cols-[1.6fr_1fr] lg:gap-20">
        <div className="flex flex-col gap-12">
          {c.objectives.length > 0 && <section><h2 className="display-md">Objectives</h2><ul className="mt-4 list-disc pl-5">{c.objectives.map((o) => <li key={o} className="mt-2">{o}</li>)}</ul></section>}
          {c.insight && <section><h2 className="display-md">The insight</h2><p className="serif-note mt-4 text-[28px] text-ink">{c.insight}</p></section>}
          {c.implementation.length > 0 && <section><h2 className="display-md">What we did</h2><ol className="mt-4 list-decimal pl-5">{c.implementation.map((o) => <li key={o} className="mt-2">{o}</li>)}</ol></section>}
          {c.before_after.length > 0 && <section><h2 className="display-md mb-4">Before and after</h2><div className="overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b border-line text-[14.5px] text-ink-soft"><th className="py-3 pr-4 font-medium">Measure</th><th className="py-3 pr-4 font-medium">Before</th><th className="py-3 font-medium">After</th></tr></thead><tbody>{c.before_after.map((b) => <tr key={b.label} className="border-b border-line"><th scope="row" className="py-3 pr-4 font-semibold text-ink">{b.label}</th><td className="py-3 pr-4">{b.before}</td><td className="py-3">{b.after}</td></tr>)}</tbody></table></div></section>}
          {c.media.length > 0 && <section className="grid gap-6">{c.media.map((m) => <Image key={m.id} src={`/media/${m.id}`} alt={m.alt} width={1200} height={760} unoptimized className="h-auto w-full rounded-lg border border-line" />)}</section>}
          {c.testimonial && <figure><blockquote className="serif-note text-[30px] text-ink">&ldquo;{c.testimonial.body}&rdquo;</blockquote><figcaption className="mt-4 font-semibold text-ink">{c.testimonial.author}</figcaption></figure>}
        </div>
        {services.length > 0 && <aside><h2 className="text-[19px]">Related services</h2><ul className="mt-3 divide-y divide-line border-y border-line">{services.map((s) => <li key={s.slug} className="py-3"><Link className="tlink" href={`/solutions/${s.slug}`}>{s.title}</Link></li>)}</ul></aside>}
      </div>
      <Closing />
    </>
  );
}
