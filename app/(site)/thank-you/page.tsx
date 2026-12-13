import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/site/blocks";
import { getArticles } from "@/server/content";
export const metadata: Metadata = { title: "Thank you", robots: { index: false } };
export default async function Page({ searchParams }: PageProps<"/thank-you">) {
  const request = (await searchParams).for === "request", a = (await getArticles()).slice(0, 2);
  return (
    <div className="wrap pb-28 pt-20"><h1 className="display-lg max-w-[18ch]">{request ? "Your request has reached us." : "Thank you. Your message has reached us."}</h1><p className="lede mt-5 max-w-[56ch]">{request ? "We'll reply by email to agree a time." : "Swapnil will reply by email. If it's easier to talk, you can choose a time now."}</p>
      <p className="mt-8 flex flex-wrap gap-3">{!request && <Link href="/book" className="btn btn-primary">Choose a time</Link>}<Link href="/assessment" className="btn btn-ghost">Check my business health</Link></p>
      <h2 className="display-md mb-8 mt-20">While you wait</h2><div className="grid gap-10 md:grid-cols-2">{a.map((x) => <ArticleCard key={x.slug} a={x} />)}</div></div>
  );
}
