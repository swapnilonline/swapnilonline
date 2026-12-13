import type { Metadata } from "next";
import Link from "next/link";
import { PageHead, Closing } from "@/components/site/blocks";
export const metadata: Metadata = { title: "Free Tools for Business Owners", description: "Four free diagnostics: business health assessment, website audit, opportunity calculator and AI readiness assessment.", alternates: { canonical: "/free-tools" } };
const T = [
  ["/assessment", "Business health assessment", "About 4 minutes", "You'd like to know where to start. Gives a score out of 100, five priorities and a 90-day plan.", "Start the assessment"],
  ["/website-audit", "Free website audit", "Under a minute", "You suspect the website is holding you back. Measures speed, mobile, accessibility and search basics.", "Check my website"],
  ["/revenue-calculator", "Business opportunity calculator", "As long as you like", "You want to see what a better conversion rate could mean, using your own figures.", "Open the calculator"],
  ["/ai-readiness", "AI readiness assessment", "About 2 minutes", "Everyone says you should use AI and you want to know whether the business is ready.", "Check my readiness"],
];
export default function Page() {
  return <><PageHead crumbs={[["Free tools"]]} title="Find out first. Decide later." lede="Each tool shows its result before asking for your details, and says plainly what it can't tell you." /><section className="border-t border-line bg-surface"><ul className="wrap divide-y divide-line">{T.map(([h, t, m, b, l]) => <li key={h} className="grid gap-4 py-10 md:grid-cols-[1fr_1.3fr_auto] md:items-center md:gap-12"><div><h2 className="display-md">{t}</h2><p className="mt-1 text-ink-soft">{m}</p></div><p>{b}</p><Link href={h} className="btn btn-ghost">{l}</Link></li>)}</ul></section><Closing /></>;
}
