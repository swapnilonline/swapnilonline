import type { Metadata } from "next";
import Link from "next/link";
import { getServices } from "@/server/content";
import { Closing, PageHead } from "@/components/site/blocks";

export const revalidate = 300;
export const metadata: Metadata = { title: "Solutions: Strategy, Websites, Leads, CRM and AI", description: "Seven ways we help established businesses: digital strategy, websites, e-commerce, lead generation, AI and automation, CRM and analytics, and website care.", alternates: { canonical: "/solutions" } };
export default async function Page() {
  const services = await getServices();
  return (
    <>
      <PageHead crumbs={[["Solutions"]]} title="What would you like to be different a year from now?" lede="Each solution below begins with an outcome. The technology comes after we agree on that." />
      <section className="border-t border-line bg-surface"><ul className="wrap divide-y divide-line">
        {services.map((s) => (
          <li key={s.slug} className="group relative grid gap-3 py-9 md:grid-cols-[1.1fr_1.4fr] md:gap-14">
            <div><h2 className="display-md"><Link href={`/solutions/${s.slug}`} className="text-ink no-underline after:absolute after:inset-0 group-hover:text-accent-text">{s.outcome}</Link></h2><p className="mt-2 text-ink-soft">{s.title}</p></div>
            <p className="lede">{s.summary}</p>
          </li>
        ))}
      </ul></section>
      <Closing />
    </>
  );
}
