import type { Metadata } from "next";
import Assessment from "@/components/tools/Assessment";
import { PageHead } from "@/components/site/blocks";
import { DEFINITIONS, questionsOf } from "@/lib/assessment";

export const metadata: Metadata = { title: "Digital Business Health Assessment", description: "Answer 26 short questions about how your business finds and handles customers. Get a score out of 100, five priorities and a 90-day plan.", alternates: { canonical: "/assessment" } };
export default async function Page({ searchParams }: PageProps<"/assessment">) {
  const f = (await searchParams).follow_up, valid = questionsOf(DEFINITIONS.health).find((q) => q.id === "follow_up")?.options?.some((o) => o.value === f);
  return <><PageHead className="pb-6! sm:pb-8!" crumbs={[["Free tools", "/free-tools"], ["Business health assessment"]]} title="How healthy is your digital business?" lede="About four minutes. Rough figures are fine, and “I don't know” is a useful answer." /><Assessment kind="health" preset={valid ? { follow_up: f as string } : undefined} /></>;
}
