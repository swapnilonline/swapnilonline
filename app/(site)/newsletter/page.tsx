import type { Metadata } from "next";
import NewsletterForm from "@/components/site/NewsletterForm";
import { ArticleCard, PageHead } from "@/components/site/blocks";
import { getArticles } from "@/server/content";
export const revalidate = 300;
export const metadata: Metadata = { title: "Newsletter for Business Owners", description: "One useful article a month on digital strategy, sales systems and practical AI for established Indian businesses.", alternates: { canonical: "/newsletter" } };
export default async function Page() {
  const a = (await getArticles()).slice(0, 2);
  return <><PageHead crumbs={[["Newsletter"]]} title="One useful article a month." lede="Written for owners and directors. Each one covers a single problem and something you can check in your own business that week."><div className="max-w-[520px]"><NewsletterForm /></div></PageHead><section className="wrap pb-28"><h2 className="display-md mb-8">Judge it by these first</h2><div className="grid gap-10 md:grid-cols-2">{a.map((x) => <ArticleCard key={x.slug} a={x} />)}</div></section></>;
}
