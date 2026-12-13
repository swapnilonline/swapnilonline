import type { Metadata } from "next";
import Link from "next/link";
import { getArticles } from "@/server/content";
import { TOOLS_NAV } from "@/lib/nav";
import { ArticleCard, Closing, PageHead } from "@/components/site/blocks";

export const revalidate = 300;
export const metadata: Metadata = { title: "Insights for Business Owners", description: "Practical articles on lead generation, website conversion, AI in sales, marketing ROI and digital transformation for established Indian businesses.", alternates: { canonical: "/insights" } };
export default async function Page() {
  const articles = await getArticles(), [lead, ...rest] = articles, topics = [...new Set(articles.map((a) => a.category_name).filter(Boolean))];
  return (
    <>
      <PageHead crumbs={[["Insights"]]} title="Written for the person who signs the cheque." lede="Plain explanations, worked examples and things you can check this week without buying anything.">{topics.length > 0 && <p className="text-[15.5px]"><span className="text-ink-soft">Topics: </span>{topics.join(", ")}</p>}</PageHead>
      <section className="wrap pb-24">{lead && <ArticleCard a={lead} large />}<div className="mt-16 grid gap-x-10 gap-y-14 md:grid-cols-2">{rest.map((a) => <ArticleCard key={a.slug} a={a} />)}</div></section>
      <section className="border-t border-line bg-surface"><div className="wrap section grid gap-10 lg:grid-cols-[1fr_1.6fr]"><h2 className="display-md max-w-[14ch]">Would you rather try something?</h2><ul className="grid gap-x-10 sm:grid-cols-2">{TOOLS_NAV.map((t) => <li key={t.href} className="border-t border-line py-4"><Link href={t.href} className="tlink text-[18px]">{t.label}</Link><p className="mt-1">{t.hint}</p></li>)}</ul></div></section>
      <Closing />
    </>
  );
}
