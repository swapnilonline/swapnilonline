import type { Metadata } from "next";
import ResourceForm from "@/components/tools/ResourceForm";
import { Closing, PageHead } from "@/components/site/blocks";
import { getResources } from "@/server/content";
export const revalidate = 300;
export const metadata: Metadata = { title: "Resources and Downloads", description: "Checklists and templates for business owners: a digital review checklist, questions to ask an agency, and a one-page AI policy.", alternates: { canonical: "/resources" } };
export default async function Page() {
  const r = await getResources();
  return <><PageHead crumbs={[["Resources"]]} title="Take these into your next meeting." lede="Short documents you can print, fill in and argue about." /><section className="border-t border-line bg-surface"><ul className="wrap divide-y divide-line">{r.map((x) => <li key={x.slug} className="grid gap-4 py-10 md:grid-cols-[1.2fr_1fr_auto] md:items-center md:gap-12"><div><p className="text-ink-soft">{x.kind[0].toUpperCase() + x.kind.slice(1)}</p><h2 className="mt-1 text-[24px]">{x.title}</h2><p className="mt-2">{x.description}</p></div><p className="text-[15.5px]"><span className="font-semibold text-ink">Inside: </span>{x.content.map((c) => c.title).join(", ")}</p><ResourceForm slug={x.slug} title={x.title} /></li>)}</ul></section><Closing /></>;
}
