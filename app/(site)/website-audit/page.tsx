import type { Metadata } from "next";
import AuditStart from "@/components/tools/AuditStart";
import { Closing, PageHead } from "@/components/site/blocks";
import { AREAS } from "@/lib/audit-checks";
import { dbEnabled } from "@/server/db";
import Link from "next/link";

export const metadata: Metadata = { title: "Free Website Audit", description: "Check your website's speed, mobile experience, accessibility and search basics. Measured checks and manual judgement are kept separate, and gaps are marked as not assessed.", alternates: { canonical: "/website-audit" } };
export default function Page() {
  // The check saves its result, so it needs the database.
  const open = dbEnabled();
  return (
    <>
      <PageHead crumbs={[["Free tools", "/free-tools"], ["Free website audit"]]} title="Find out what your website is doing to your enquiries." lede={open ? "Enter your address. You'll see the result in under a minute, before we ask for anything else." : "The automatic check isn't open yet. Until it is, ask Swapnil to look at your website on a free call, or start with the business health assessment."}>{open ? <AuditStart /> : <p className="flex flex-wrap gap-3"><Link href="/assessment" className="btn btn-primary">Check my business health</Link><Link href="/book" className="btn btn-ghost">Book a free call</Link></p>}</PageHead>
      <section className="border-t border-line bg-surface"><div className="wrap section grid gap-12 lg:grid-cols-2 lg:gap-20">
        <div><h2 className="display-md">What we check</h2><ul className="mt-6 divide-y divide-line border-y border-line">{AREAS.map((a) => <li key={a.id} className="py-3.5 text-ink">{a.label}</li>)}</ul></div>
        <div><h2 className="display-md">What we won&rsquo;t pretend</h2><div className="mt-6 flex flex-col gap-4"><p>Speed, accessibility and search scores come from Google PageSpeed Insights. If Google can&rsquo;t test your page, you&rsquo;ll see &ldquo;Not assessed&rdquo; and no score.</p><p>Software can tell whether a page has a heading. It can&rsquo;t tell whether the heading would convince a buyer. Those checks are marked for manual review, and you can ask Swapnil to do them.</p><p>We don&rsquo;t invent one overall grade to make the result look worse than it is.</p></div></div>
      </div></section>
      <Closing title="Prefer a person to look?" body="Book a free 20-minute call and Swapnil will go through your website with you." secondary={{ href: "/assessment", label: "Check my business health" }} />
    </>
  );
}
