import type { Metadata } from "next";
import Link from "next/link";
import { Head } from "@/components/admin/ui";
import { CONTENT } from "@/server/admin/content-types";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
export const metadata: Metadata = { title: "Website content" };
export default async function Page() {
  await requireStaff("content.write");
  const n = await Promise.all(Object.values(CONTENT).map((t) => query<{ live: number; draft: number }>(`select count(*) filter (where status = 'published')::int as live, count(*) filter (where status = 'draft')::int as draft from ${t.table}`)));
  return <><Head title="Website content" sub="Homepage text, contact details and social links are in Settings." /><ul className="divide-y divide-line rounded-lg border border-line bg-surface">{Object.entries(CONTENT).map(([k, t], i) => <li key={k}><Link href={`/admin/content/${k}`} className="flex items-center justify-between gap-5 p-4 text-body no-underline hover:bg-surface-2/60"><span><strong className="text-ink">{t.title}</strong><span className="block text-[15px]">{t.intro}</span></span><span className="shrink-0 text-right text-[15px]">{n[i][0].live} live<span className="block text-ink-soft">{n[i][0].draft} {n[i][0].draft === 1 ? "draft" : "drafts"}</span></span></Link></li>)}</ul></>;
}
