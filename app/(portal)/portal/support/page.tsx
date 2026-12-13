import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Area, Field, Select, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, Tag } from "@/components/admin/ui";
import { dateTime } from "@/lib/format";
import { openTicket } from "../actions";
import { portal } from "../data";
export const metadata: Metadata = { title: "Support" };
export default async function Page() {
  const { companies, data: rows } = await portal((q) => q<{ id: string; ref: string; subject: string; status: string; updated_at: Date }>("select id, ref, subject, status, updated_at from support_tickets order by status = 'resolved', updated_at desc"));
  return <><Head title="Support" /><div className="grid items-start gap-5 lg:grid-cols-2"><Panel title="Your requests">{rows.length === 0 ? <Empty>Nothing yet.</Empty> : <ul className="divide-y divide-line">{rows.map((t) => <li key={t.id} className="flex justify-between gap-3 py-3"><span><Link className="tlink" href={`/portal/support/${t.id}`}>{t.subject}</Link><span className="block text-[14px] text-ink-soft">{t.ref}, {dateTime(t.updated_at)}</span></span><Tag s={t.status}>{{ open: "With us", waiting: "Waiting for you", resolved: "Resolved" }[t.status]}</Tag></li>)}</ul>}</Panel>
    {companies.length > 0 && <Panel title="Ask for help"><ActionForm action={openTicket} className="flex flex-col gap-4">{companies.length === 1 ? <input type="hidden" name="company" value={companies[0].id} /> : <Select label="Company" name="company" defaultValue={companies[0].id} options={companies.map((c) => ({ value: c.id, label: c.name }))} />}<Field label="In a few words" name="subject" /><Area label="What do you need?" name="body" rows={5} hint="For a website change, tell us the page and the new wording" /><div><Submit>Send</Submit></div></ActionForm></Panel>}</div></>;
}
