import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Area, Check, Select, Submit } from "@/components/admin/forms";
import { Head, Panel, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { one, query } from "@/server/db";
import { dateTime } from "@/lib/format";
import { replyTicket } from "../../customers/actions";
export const metadata: Metadata = { title: "Ticket" };
export default async function Page({ params }: PageProps<"/admin/tickets/[id]">) {
  const s = await requireStaff("customers.read"), { id } = await params;
  const t = /^[0-9a-f-]{36}$/.test(id) ? await one<{ ref: string; subject: string; status: string; customer_id: string; customer: string }>("select t.*, c.name as customer from support_tickets t join customers c on c.id = t.customer_id where t.id = $1", [id]) : null;
  if (!t) notFound();
  const msgs = await query<{ id: string; author_label: string; body: string; is_internal: boolean; created_at: Date }>("select * from ticket_messages where ticket_id = $1 order by created_at", [id]);
  return <><Head back={["/admin/tickets", "Support tickets"]} title={t.subject} sub={<>{t.ref}, <Link className="tlink" href={`/admin/customers/${t.customer_id}`}>{t.customer}</Link></>}><Tag s={t.status} /></Head>
    <div className="max-w-3xl"><ol className="flex flex-col gap-3">{msgs.map((m) => <li key={m.id} className={`rounded-lg border p-4 ${m.is_internal ? "border-dashed border-warn bg-warn-soft/40" : "border-line bg-surface"}`}><p className="text-[14px] text-ink-soft"><strong className="text-ink">{m.author_label}</strong>, {dateTime(m.created_at)}{m.is_internal && ", team only"}</p><p className="mt-1 whitespace-pre-line text-ink [overflow-wrap:anywhere]">{m.body}</p></li>)}</ol>
      {s.permissions.has("customers.write") && <Panel className="mt-5"><ActionForm action={replyTicket} clear className="flex flex-col gap-4"><input type="hidden" name="id" value={id} /><Area label="Reply" name="body" optional rows={5} /><Select label="Then set the ticket to" name="status" defaultValue="waiting" options={[{ value: "waiting", label: "Waiting for the client" }, { value: "open", label: "Open" }, { value: "resolved", label: "Resolved" }]} /><Check name="internal">Internal note, the client won&rsquo;t see it</Check><div><Submit>Post</Submit></div></ActionForm></Panel>}</div></>;
}
