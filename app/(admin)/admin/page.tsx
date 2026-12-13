import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Columns, HBars, Meter } from "@/components/admin/charts";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, q1, Sample, Table, Tabs, Tag, Td } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { breakdown, overview } from "@/server/analytics";
import { query } from "@/server/db";
import { getSetting } from "@/server/settings";
import { period, PERIODS, sampleMode } from "@/server/admin/period";
import { dateIST, dateTime, inr, num, pct } from "@/lib/format";
import { typeTitle, type BookingType } from "@/server/booking";
import { addTask, finishTask } from "./leads/actions";

export const metadata: Metadata = { title: "Overview" };
type Item = { id: string; title: string; sub: string; href: string; sample?: boolean };
const List = ({ items, empty }: { items: Item[]; empty: string }) => items.length === 0 ? <Empty>{empty}</Empty> : <ul className="divide-y divide-line">{items.map((i) => <li key={i.id} className="py-2.5 first:pt-0 last:pb-0"><Link href={i.href} className="font-semibold text-ink underline-offset-4 hover:underline">{i.title}</Link><Sample on={!!i.sample} /><span className="block text-[14.5px] text-ink-soft">{i.sub}</span></li>)}</ul>;

export default async function Page({ searchParams }: PageProps<"/admin">) {
  const s = await requireStaff(), q = await searchParams;
  if (!s.permissions.has("analytics.read")) redirect(s.permissions.has("content.write") ? "/admin/content/articles" : "/admin/leads");
  const p = period(q1(q.period)), sm = await sampleMode(q1(q.sample)), range = { ...p, sample: sm.on }, money = s.permissions.has("billing.read");
  const day = "(now() at time zone 'Asia/Kolkata')::date", ist = (c: string) => `(${c} at time zone 'Asia/Kolkata')::date`;
  const [o, sources, goals, weeks, mix, tasks, follow, hot, proposals, appts, renewals, fails] = await Promise.all([
    overview(range), breakdown("source", range), getSetting("goals"),
    query<{ w: string; n: number }>(`select g::date as w, (select count(*)::int from leads l where l.deleted_at is null and (l.is_sample = false or $1) and ${ist("l.created_at")} >= g::date and ${ist("l.created_at")} < g::date + 7) as n from generate_series(date_trunc('week', ${day}::timestamp) - interval '11 weeks', date_trunc('week', ${day}::timestamp), interval '7 days') g`, [sm.on]),
    query<{ category: string; amount: number; n: number }>("select s.category, sum(s.monthly_amount) as amount, count(*)::int as n from subscriptions s join customers c on c.id = s.customer_id where s.status = 'active' and (c.is_sample = false or $1) group by 1", [sm.on]),
    query<{ id: string; title: string; due_on: string | null }>("select id, title, due_on from tasks where done_at is null order by due_on nulls last, created_at limit 12"),
    query<{ id: string; name: string; at: Date; is_sample: boolean }>(`select id, coalesce(nullif(business_name,''), nullif(name,''), ref) as name, follow_up_at as at, is_sample from leads where deleted_at is null and stage not in ('won','lost') and ${ist("follow_up_at")} <= ${day} and (is_sample = false or $1) order by follow_up_at limit 8`, [sm.on]),
    query<{ id: string; name: string; score: number; is_sample: boolean }>("select id, coalesce(nullif(business_name,''), nullif(name,''), ref) as name, qualification_score as score, is_sample from leads where deleted_at is null and qualification_class = 'high_priority' and stage in ('new','assessment_completed','contact_attempted','qualified') and (is_sample = false or $1) order by qualification_score desc, created_at desc limit 8", [sm.on]),
    query<{ id: string; title: string; ref: string; status: string; sent_at: Date | null; is_sample: boolean }>("select p.id, p.title, p.ref, p.status, p.sent_at, l.is_sample from proposals p join leads l on l.id = p.lead_id where ((p.status in ('sent','viewed') and p.sent_at < now() - interval '5 days') or p.status in ('draft','negotiation')) and (l.is_sample = false or $1) order by p.status = 'draft', p.sent_at nulls last limit 8", [sm.on]),
    query<{ id: string; type: BookingType; starts_at: Date; name: string; is_sample: boolean }>("select a.id, a.type, a.starts_at, coalesce(nullif(l.business_name,''), l.name, 'Unknown') as name, a.is_sample from appointments a left join leads l on l.id = a.lead_id where a.status = 'confirmed' and a.starts_at > now() - interval '1 hour' and (a.is_sample = false or $1) order by a.starts_at limit 6", [sm.on]),
    money ? query<{ id: string; customer_id: string; customer: string; name: string; renews_on: string; is_sample: boolean }>(`select s.id, c.id as customer_id, c.name as customer, s.name, s.renews_on, c.is_sample from subscriptions s join customers c on c.id = s.customer_id where s.status = 'active' and s.renews_on between ${day} and ${day} + 30 and (c.is_sample = false or $1) order by s.renews_on limit 6`, [sm.on]) : [],
    query<{ status: string; n: number }>("select status, count(*)::int as n from automation_jobs where status in ('failed','awaiting_approval') group by 1"),
  ]);
  const approvals = fails.find((f) => f.status === "awaiting_approval")?.n ?? 0, failed = fails.find((f) => f.status === "failed")?.n ?? 0;
  const tiles: [string, string, string?][] = [
    ["New leads", num(o.new_leads)], ["Qualified leads", num(o.qualified_leads)], ["Visitors", num(o.visitors), "Only people who allowed counting"], ["Assessments completed", num(o.assessments)],
    ["Consultations booked", num(o.booked)], ["Consultations attended", num(o.attended)], ["Proposals sent", num(o.proposals_sent)], ["Customers acquired", num(o.customers)],
    ["Leads that became customers", o.conversion === null ? "No data" : pct(o.conversion)], ["Average deal value", o.avg_deal ? inr(o.avg_deal) : "No data"],
    ...(money ? [["Revenue collected", inr(o.collected)], ["Outstanding invoices", inr(o.outstanding), "All dates"], ["Cost to win a customer", o.cac === null ? "No data" : inr(o.cac), o.cac === null ? "Enter spend in Analytics" : undefined]] as [string, string, string?][] : []),
  ];
  return (
    <>
      <Head title="Overview" sub={dateIST(new Date(), { weekday: "long", day: "numeric", month: "long" })} />
      {q.denied && <p role="alert" className="mb-5 rounded-md bg-warn-soft p-4 text-warn">Your role doesn&rsquo;t include that section. Ask the owner if you need it.</p>}
      {sm.has && <p className="mb-5 flex flex-wrap items-center gap-x-3 rounded-md border border-dashed border-warn p-3.5 text-warn"><strong>{sm.on ? "These figures include sample data." : "Sample data is hidden."}</strong><Link className="tlink" href={`/admin?period=${p.key}&sample=${sm.on ? 0 : 1}`}>{sm.on ? "Show real records only" : "Include sample data"}</Link></p>}
      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        {money && <Panel title="Monthly recurring revenue">
          <p className="flex flex-wrap items-baseline gap-x-3"><span className="font-display text-[44px] font-bold leading-tight tracking-tight text-ink">{inr(o.mrr)}</span>{goals.mrr_target > 0 ? <span>of {inr(goals.mrr_target)} target{goals.mrr_target > o.mrr ? `, ${inr(goals.mrr_target - o.mrr)} to go` : ", reached"}</span> : <span>No target yet. <Link className="underline" href="/admin/settings/goals">Set one</Link></span>}</p>
          {goals.mrr_target > 0 && <div className="mt-3"><Meter value={o.mrr} target={goals.mrr_target} label="Progress towards the monthly recurring revenue target" /></div>}
          <p className="mt-2 text-[14.5px] text-ink-soft">{inr(o.arr)} over a year at this rate. Counted from active subscriptions only.</p>
          <div className="mt-5"><Table caption="Target and actual by service" min={420} head={["Service", { t: "Target", right: true }, { t: "Now", right: true }]}>{goals.composition.map((g) => { const m = mix.find((x) => x.category === g.category); return <tr key={g.label}><Td className="text-ink">{g.label}</Td><Td right>{g.count} × {inr(g.amount)}</Td><Td right>{m ? `${m.n} for ${inr(m.amount)}` : "None"}</Td></tr>; })}</Table></div>
        </Panel>}
        <Panel title="Today">
          <ActionForm action={addTask} clear quiet className="mb-4 flex items-end gap-2 max-sm:flex-col max-sm:items-stretch"><Field label="Add a task" name="title" className="flex-1" /><Field label="Due" name="due_on" type="date" optional className="sm:w-40" /><Submit>Add</Submit></ActionForm>
          {tasks.length === 0 ? <Empty>No open tasks.</Empty> : <ul className="divide-y divide-line">{tasks.map((t) => <li key={t.id} className="flex items-center justify-between gap-3 py-2"><span><span className="text-ink">{t.title}</span>{t.due_on && <span className="block text-[14px] text-ink-soft">Due {dateIST(t.due_on)}</span>}</span><ActionForm action={finishTask} quiet><input type="hidden" name="id" value={t.id} /><Submit variant="ghost" size="sm">Done</Submit></ActionForm></li>)}</ul>}
          {(approvals > 0 || failed > 0) && <p className="mt-4 border-t border-line pt-4">{approvals > 0 && <Link className="tlink block" href="/admin/automation?status=awaiting_approval">{approvals} {approvals === 1 ? "message needs" : "messages need"} your approval</Link>}{failed > 0 && <Link className="tlink block text-danger!" href="/admin/automation?status=failed">{failed} automation {failed === 1 ? "failure" : "failures"}</Link>}</p>}
        </Panel>
      </div>
      <div className="mt-9"><Tabs base="/admin" param="period" current={p.key} items={PERIODS} keep={{ sample: q1(q.sample) }} />
        <div className="overflow-hidden rounded-lg border border-line bg-surface"><dl className="-mb-px -mr-px grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4">{tiles.map(([k, v, n]) => <div key={k} className="border-b border-r border-line p-4"><dt className="text-[14.5px]">{k}</dt><dd className="mt-1 font-display text-[25px] font-bold tracking-tight text-ink">{v}</dd>{n && <dd className="text-[13px] text-ink-soft">{n}</dd>}</div>)}</dl></div></div>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="New leads each week">{weeks.every((w) => !w.n) ? <Empty>No leads in the last 12 weeks.</Empty> : <Columns unit="leads" data={weeks.map((w) => ({ label: dateIST(w.w, { day: "numeric", month: "short" }), full: `Week of ${dateIST(w.w)}`, value: w.n }))} />}</Panel>
        <Panel title="Where leads came from" action={<Link href="/admin/analytics" className="tlink text-[15px]">Full report</Link>}>{sources.length === 0 ? <Empty>No leads in this period.</Empty> : <HBars total={o.new_leads} items={sources.slice(0, 7).map((x) => ({ label: x.label, value: x.leads, note: `${x.qualified} qualified` }))} />}</Panel>
      </div>
      <div className="mt-5 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="Follow up today"><List empty="Nobody is waiting for a follow-up." items={follow.map((x) => ({ id: x.id, title: x.name, sub: `Due ${dateTime(x.at)}`, href: `/admin/leads/${x.id}`, sample: x.is_sample }))} /></Panel>
        <Panel title="Hot leads"><List empty="No high-priority leads waiting." items={hot.map((x) => ({ id: x.id, title: x.name, sub: `Qualification ${x.score} of 100`, href: `/admin/leads/${x.id}`, sample: x.is_sample }))} /></Panel>
        <Panel title="Upcoming appointments"><List empty="Nothing booked." items={appts.map((x) => ({ id: x.id, title: x.name, sub: `${typeTitle(x.type)}, ${dateTime(x.starts_at)}`, href: "/admin/appointments", sample: x.is_sample }))} /></Panel>
        <Panel title="Proposals that need you">{proposals.length === 0 ? <Empty>No proposals waiting.</Empty> : <ul className="divide-y divide-line">{proposals.map((x) => <li key={x.id} className="flex items-start justify-between gap-3 py-2.5"><span><Link href={`/admin/proposals/${x.id}`} className="font-semibold text-ink underline-offset-4 hover:underline">{x.title}</Link><Sample on={x.is_sample} />{x.sent_at && <span className="block text-[14.5px] text-ink-soft">Sent {dateIST(x.sent_at)}, no decision yet</span>}</span><Tag s={x.status} /></li>)}</ul>}</Panel>
        {money && <Panel title="Renewals in the next 30 days"><List empty="No renewals due." items={renewals.map((x) => ({ id: x.id, title: x.customer, sub: `${x.name}, renews ${dateIST(x.renews_on)}`, href: `/admin/customers/${x.customer_id}`, sample: x.is_sample }))} /></Panel>}
      </div>
    </>
  );
}
