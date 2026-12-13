import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPortfolio } from "@/server/content";
import { Closing, PageHead } from "@/components/site/blocks";

export const revalidate = 300;
export async function generateMetadata(): Promise<Metadata> {
  const any = (await getPortfolio()).length > 0;
  return { title: "Client Portfolio", description: "Selected projects, shown with each client's permission.", alternates: { canonical: "/portfolio" }, ...(any ? {} : { robots: { index: false } }) };
}
export default async function Page() {
  const items = await getPortfolio();
  return (
    <>
      <PageHead crumbs={[["Results", "/results"], ["Client portfolio"]]} title="Client portfolio" lede={items.length ? "Selected projects, shown with each client's permission." : "We are asking clients for permission before naming them here. On a call, Swapnil can show you relevant work privately."} />
      {items.length > 0 && <section className="wrap grid gap-x-10 gap-y-14 pb-24 md:grid-cols-2">{items.map((p) => <article key={p.slug}>{p.media_id && <Image src={`/media/${p.media_id}`} alt={`${p.title} project`} width={900} height={600} unoptimized className="aspect-[3/2] w-full rounded-lg border border-line object-cover" />}<p className="mt-4 text-ink-soft">{[p.industry, p.year].filter(Boolean).join(", ")}</p><h2 className="mt-1 text-[23px]">{p.title}</h2><p className="mt-2">{p.summary}</p>{p.case_study_slug && <Link className="tlink mt-2 inline-block" href={`/results/${p.case_study_slug}`}>Read the case study</Link>}</article>)}</section>}
      <Closing />
    </>
  );
}
