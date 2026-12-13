import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateIST } from "@/lib/format";
export const metadata: Metadata = { title: "Projects" };
export default async function Page({ searchParams }: PageProps<"/admin/projects">) {
  await requireStaff("customers.read"); const st = q1((await searchParams).status) || "active";
  const rows = await query<{ id: string; name: string; status: string; due_on: string | null; customer_id: string; customer: string; is_sample: boolean; done: number; total: number; late: number; next: string | null }>("select p.id, p.name, p.status, p.due_on, c.id as customer_id, c.name as customer, c.is_sample, count(t.id) filter (where t.status = 'done')::int as done, count(t.id)::int as total, count(t.id) filter (where t.status <> 'done' and t.due_on < (now() at time zone 'Asia/Kolkata')::date)::int as late, (select title from project_milestones where project_id = p.id and completed_at is null order by position limit 1) as next from projects p join customers c on c.id = p.customer_id left join project_tasks t on t.project_id = p.id where $1 = 'all' or p.status = $1 group by p.id, c.id order by p.due_on nulls last, p.created_at desc", [st]);
  return <><Head title="Projects" sub="Add a project from the customer's page." /><Tabs base="/admin/projects" param="status" current={st} items={[["active", "Active"], ["planned", "Planned"], ["on_hold", "On hold"], ["completed", "Completed"], ["all", "All"]]} />
    {rows.length === 0 ? <Panel><Empty>No projects here.</Empty></Panel> : <Table caption="Projects" head={["Project", "Customer", "Next milestone", { t: "Tasks done", right: true }, "Due", "Status"]}>{rows.map((p) => <tr key={p.id}><Td><Link href={`/admin/projects/${p.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{p.name}</Link></Td><Td><Link className="tlink" href={`/admin/customers/${p.customer_id}`}>{p.customer}</Link><Sample on={p.is_sample} /></Td><Td>{p.next ?? "All reached"}</Td><Td right>{p.done} of {p.total}{p.late > 0 && <span className="block text-danger">{p.late} late</span>}</Td><Td>{p.due_on ? dateIST(p.due_on) : "Not set"}</Td><Td><Tag s={p.status} /></Td></tr>)}</Table>}</>;
}
