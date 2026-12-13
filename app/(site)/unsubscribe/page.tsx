import type { Metadata } from "next";
import { PageHead } from "@/components/site/blocks";
import Unsubscribe from "@/components/tools/Unsubscribe";
export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false } };
export default async function Page({ searchParams }: PageProps<"/unsubscribe">) {
  const q = await searchParams, l = String(q.l ?? ""), s = String(q.s ?? "");
  return <PageHead crumbs={[["Unsubscribe"]]} title="Stop marketing emails?" lede={l && s ? "This takes effect straight away." : "This link is incomplete. Please use the link at the bottom of one of our emails."}>{l && s && <Unsubscribe l={l} s={s} />}</PageHead>;
}
