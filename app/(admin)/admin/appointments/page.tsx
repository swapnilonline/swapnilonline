import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Area, Field, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, q1, Sample, Tabs, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { typeTitle, type Appointment } from "@/server/booking";
import { BUDGET, label, TIMELINE } from "@/lib/options";
import { dateTime, inr, timeIn } from "@/lib/format";
import { addBlock, cancelAppt, finish, removeBlock, scheduleRequest } from "./actions";

export const metadata: Metadata = { title: "Appointments" };
const WHERE: Record<string, string> = { upcoming: "a.status in ('confirmed','pending_payment') and a.ends_at > now()", requests: "a.status = 'requested'", close: "a.status = 'confirmed' and a.ends_at <= now()", past: "a.status in ('completed','no_show','cancelled')" };
export default async function Page({ searchParams }: PageProps<"/admin/appointments">) {
  const s = await requireStaff("crm.read"), t = q1((await searchParams).tab), tab = t in WHERE ? t : "upcoming", w = s.permissions.has("crm.write");
  const [rows, counts, blocks] = await Promise.all([
    query<Appointment & { lname: string; bname: string; email: string | null; budget: string | null; timeline: string | null; decider: boolean | null; score: number | null; paid: boolean }>(`select a.*, l.name as lname, l.business_name as bname, l.email, l.marketing_budget as budget, l.timeline, l.is_decision_maker as decider, l.qualification_score as score, exists(select 1 from payments p where p.appointment_id = a.id and p.status = 'paid') as paid from appointments a left join leads l on l.id = a.lead_id where ${WHERE[tab]} order by a.starts_at ${tab === "past" ? "desc" : "asc"} nulls first limit 60`),
    query<Record<string, number>>(`select ${Object.entries(WHERE).map(([k, v]) => `(select count(*)::int from appointments a where ${v}) as ${k}`).join(", ")}`), query<{ id: string; starts_at: Date; ends_at: Date; reason: string }>("select * from availability_blocks where ends_at > now() order by starts_at"),
  ]);
  return (
    <>
      <Head title="Appointments" sub="All times are India time." />
      <Tabs base="/admin/appointments" param="tab" current={tab} items={[["upcoming", "Upcoming", counts[0].upcoming], ["requests", "Requests", counts[0].requests], ["close", "Needs an outcome", counts[0].close], ["past", "Past", counts[0].past]]} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.7fr_1fr]">
        <div className="flex flex-col gap-4">{rows.length === 0 && <Panel><Empty>{{ upcoming: "No meetings booked.", requests: "No requests waiting.", close: "Every past meeting has an outcome.", past: "Nothing here yet." }[tab]}</Empty></Panel>}
          {rows.map((a) => <Panel key={a.id}><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-[18px] tracking-normal">{a.lead_id ? <Link href={`/admin/leads/${a.lead_id}`} className="text-ink underline-offset-4 hover:underline">{a.bname || a.lname}</Link> : "Unknown visitor"}<Sample on={a.is_sample} /></h2><p>{typeTitle(a.type)}{a.fee > 0 && `, ${inr(a.fee)}${a.paid ? " paid" : " not paid"}`}</p><p className="font-semibold text-ink">{a.starts_at ? `${dateTime(a.starts_at)} to ${timeIn(a.ends_at!)}` : "Time to be agreed"}</p></div><Tag s={a.status} /></div>
            <dl className="mt-4 grid gap-x-6 gap-y-3 border-t border-line pt-4 sm:grid-cols-2">{[["Company", a.answers.company_does], ["Challenge", a.answers.challenge], ["Wanted result", a.answers.result], ["Budget", label(BUDGET, a.budget)], ["Wants to start", label(TIMELINE, a.timeline)], ["Decision maker", a.decider === null ? "" : a.decider ? "Yes" : "No"], ["Email", a.email]].filter(([, v]) => v).map(([k, v]) => <div key={k as string}><dt className="text-[13.5px] text-ink-soft">{k}</dt><dd className="text-ink [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>
            {a.outcome && <p className="mt-4 whitespace-pre-line border-t border-line pt-4">{a.outcome}</p>}
            <div className="mt-4 flex flex-wrap gap-3">{a.meeting_url && a.status === "confirmed" && <a className="tlink self-center" href={a.meeting_url} target="_blank" rel="noreferrer">Open the meeting link</a>}</div>
            {w && a.status === "confirmed" && <details open={tab === "close"} className="mt-2"><summary className="cursor-pointer font-semibold text-accent-text">Record the outcome</summary><ActionForm action={finish} className="mt-3"><input type="hidden" name="id" value={a.id} /><Area label="Meeting notes" name="outcome" optional rows={4} /><div className="mt-3 flex flex-wrap gap-2"><Submit name="result" value="completed">It took place</Submit><Submit variant="outline" name="result" value="no_show">They didn&rsquo;t come</Submit></div></ActionForm></details>}
            {w && a.status === "requested" && <ActionForm action={scheduleRequest} className="mt-2 grid gap-3 border-t border-line pt-4 sm:grid-cols-4"><input type="hidden" name="id" value={a.id} /><Field label="Date" name="date" type="date" /><Field label="Time" name="time" type="time" /><Field label="Minutes" name="minutes" inputMode="numeric" defaultValue={60} /><Field label="Video link" name="meeting_url" optional className="sm:col-span-4" /><div className="sm:col-span-4"><Submit>Confirm this time</Submit></div></ActionForm>}
            {w && ["requested", "confirmed", "pending_payment"].includes(a.status) && tab !== "close" && <ActionForm action={cancelAppt} className="mt-3"><input type="hidden" name="id" value={a.id} /><Submit variant="ghost" size="sm" confirm="Cancel this meeting and tell the visitor?">Cancel meeting</Submit></ActionForm>}
          </Panel>)}</div>
        <Panel title="Time off">{blocks.length === 0 ? <p className="text-ink-soft">No time blocked. Weekly hours are in Settings, Booking.</p> : <ul className="divide-y divide-line">{blocks.map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-2"><span className="text-ink">{dateTime(b.starts_at)} to {dateTime(b.ends_at)}{b.reason && <span className="block text-[14px] text-ink-soft">{b.reason}</span>}</span>{w && <ActionForm action={removeBlock}><input type="hidden" name="id" value={b.id} /><Submit variant="ghost" size="sm">Remove</Submit></ActionForm>}</li>)}</ul>}
          {w && <ActionForm action={addBlock} clear className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5"><Field label="From" name="from_date" type="date" /><Field label="Time" name="from_time" type="time" defaultValue="09:00" /><Field label="To" name="to_date" type="date" /><Field label="Time" name="to_time" type="time" defaultValue="19:00" /><Field className="col-span-2" label="Reason, only you see it" name="reason" optional /><div className="col-span-2"><Submit variant="outline">Block this time</Submit></div></ActionForm>}</Panel>
      </div>
    </>
  );
}
