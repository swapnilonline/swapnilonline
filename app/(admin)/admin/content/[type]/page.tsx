import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { Empty, Head, Panel, q1, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { CONTENT } from "@/server/admin/content-types";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST } from "@/lib/format";
export async function generateMetadata({ params }: PageProps<"/admin/content/[type]">): Promise<Metadata> { const { type } = await params; return { title: Object.hasOwn(CONTENT, type) ? CONTENT[type].title : "Content" }; }
export default async function Page({ params, searchParams }: PageProps<"/admin/content/[type]">) {
  await requireStaff("content.write"); const { type } = await params, t = Object.hasOwn(CONTENT, type) ? CONTENT[type] : null; if (!t) notFound();
  const st = q1((await searchParams).status), rows = await query<{ id: string; title: string; sub: string; status: string; updated_at: Date }>(`select id, ${t.titleKey} as title, ${t.sub} as sub, status, updated_at from ${t.table} where $1 = '' or status = $1 order by ${t.order} limit 300`, [st]);
  return <><Head title={t.title} sub={t.intro}><Button asChild><Link href={`/admin/content/${type}/new`}><Plus /> New {t.one}</Link></Button></Head><Tabs base={`/admin/content/${type}`} param="status" current={st} items={[["", "All"], ["published", "Live"], ["draft", "Drafts"]]} />
    {rows.length === 0 ? <Panel><Empty>Nothing here yet.</Empty></Panel> : <Table caption={t.title} min={520} head={["Title", "Details", "Status", "Changed"]}>{rows.map((r) => <tr key={r.id}><Td><Link href={`/admin/content/${type}/${r.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{r.title}</Link></Td><Td>{r.sub}</Td><Td><Tag s={r.status}>{r.status === "published" ? "Live" : "Draft"}</Tag></Td><Td className="whitespace-nowrap">{dateIST(r.updated_at)}</Td></tr>)}</Table>}</>;
}
