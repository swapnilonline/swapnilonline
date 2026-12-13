import type { Metadata } from "next";
import Link from "next/link";
import { INDUSTRIES } from "@/content/platform/site-copy";
import { Closing, PageHead } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Industries", description: "Digital strategy for manufacturing and industrial supply, healthcare and wellness, and professional services in India.", alternates: { canonical: "/industries" } };
export default function Page() {
  return (
    <>
      <PageHead crumbs={[["Industries"]]} title="How customers buy changes what you should build." lede="A purchase manager, a patient and a client looking for an adviser all search, compare and decide differently. These are the fields where we have the most to say." />
      <section className="border-t border-line bg-surface"><ul className="wrap divide-y divide-line">{INDUSTRIES.map((i) => <li key={i.slug} className="group relative grid gap-3 py-10 md:grid-cols-[1fr_1.5fr] md:gap-14"><h2 className="display-md"><Link href={`/industries/${i.slug}`} className="text-ink no-underline after:absolute after:inset-0 group-hover:text-accent-text">{i.name}</Link></h2><div><p className="text-[20px] font-semibold text-ink">{i.line}</p><p className="mt-2">{i.intro}</p></div></li>)}</ul></section>
      <section className="wrap section"><h2 className="display-md">In another field?</h2><p className="lede mt-4 max-w-[60ch]">We also work with e-commerce, real estate, education and family-owned businesses of many kinds. The method is the same: understand how your customers decide, then build around that.</p></section>
      <Closing />
    </>
  );
}
