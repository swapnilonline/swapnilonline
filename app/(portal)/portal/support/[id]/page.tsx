import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Area, Submit } from "@/components/admin/forms";
import { Head, Panel, Tag } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";
import { replyToTicket } from "../../actions";
import { portal } from "../../data";
export const metadata: Metadata = { title: "Support request" };
export default async function Page({ params }: PageProps<"/portal/support/[id]">) {
  const { id } = await params; if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: d } = await portal(async (q) => ({ t: (await q<{ ref: string; subject: string; status: string }>("select ref, subject, status from support_tickets where id = $1", [id]))[0], msgs: await q<{ id: string; author_label: string; body: string; created_at: Date }>("select id, author_label, body, created_at from ticket_messages where ticket_id = $1 order by created_at", [id]) }));
  if (!d.t) notFound();
  return <><Head back={["/portal/support", "Support"]} title={d.t.subject} sub={d.t.ref}><Tag s={d.t.status}>{{ open: "With us", waiting: "Waiting for you", resolved: "Resolved" }[d.t.status]}</Tag></Head><div className="max-w-3xl"><ol className="flex flex-col gap-3">{d.msgs.map((m) => <li key={m.id} className="rounded-lg border border-line bg-surface p-4"><p className="text-[14px] text-ink-soft"><strong className="text-ink">{m.author_label}</strong>, {dateTime(m.created_at)}</p><p className="mt-1 whitespace-pre-line text-ink [overflow-wrap:anywhere]">{m.body}</p></li>)}</ol><Panel className="mt-5"><ActionForm action={replyToTicket} clear className="flex flex-col gap-4"><input type="hidden" name="id" value={id} /><Area label={d.t.status === "resolved" ? "Still not right? Reply to open it again" : "Reply"} name="body" rows={4} /><div><Submit>Send</Submit></div></ActionForm></Panel></div></>;
}
