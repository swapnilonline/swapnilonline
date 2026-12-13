import "server-only";
import { cleanProps, type EventName, type TouchIn } from "@/lib/events";
import { dbEnabled, json, query } from "./db";

export async function track(e: { name: EventName; visitorId?: string | null; path?: string | null; first?: TouchIn; last?: TouchIn; props?: Record<string, unknown>; leadId?: string | null; sample?: boolean; at?: Date }) {
  if (!dbEnabled()) return;
  await query("insert into analytics_events (name, visitor_id, path, first_touch, last_touch, props, lead_id, is_sample, created_at) values ($1,$2,$3,$4,$5,$6,$7,$8,coalesce($9, now()))",
    [e.name, e.visitorId ?? null, e.path?.split(/[?#]/)[0].slice(0, 200) ?? null, json(e.first ?? {}), json(e.last ?? {}), json(cleanProps(e.name, e.props)), e.leadId ?? null, e.sample ?? false, e.at ?? null])
    .catch((err) => console.error("[analytics]", err instanceof Error ? err.message : err));
}

export type Overview = Awaited<ReturnType<typeof overview>>;

/** Every figure comes from stored records. Sample rows are left out unless asked for, and the page then says so. */
export async function overview(o: { from: Date; to: Date; sample: boolean }) {
  const p = [o.from, o.to, o.sample];
  const [row] = await query<Record<string, number>>(`
    with l as (select * from leads where deleted_at is null and created_at >= $1 and created_at < $2 and (is_sample = false or $3)),
         a as (select * from appointments where (is_sample = false or $3)),
         c as (select * from customers where created_at >= $1 and created_at < $2 and (is_sample = false or $3)),
         s as (select s.* from subscriptions s join customers c on c.id = s.customer_id where s.status = 'active' and (c.is_sample = false or $3))
    select
      (select count(distinct visitor_id)::int from analytics_events where name = 'page_view' and created_at >= $1 and created_at < $2 and (is_sample = false or $3)) as visitors,
      (select count(*)::int from l) as new_leads,
      (select count(*)::int from l where qualification_class in ('qualified','high_priority')) as qualified_leads,
      (select count(*)::int from assessments where status = 'completed' and completed_at >= $1 and completed_at < $2 and (is_sample = false or $3)) as assessments,
      (select count(*)::int from a where status not in ('pending_payment','cancelled') and created_at >= $1 and created_at < $2) as booked,
      (select count(*)::int from a where status = 'completed' and starts_at >= $1 and starts_at < $2) as attended,
      (select count(*)::int from proposals p join leads x on x.id = p.lead_id where p.sent_at >= $1 and p.sent_at < $2 and (x.is_sample = false or $3)) as proposals_sent,
      (select count(*)::int from c) as customers,
      (select coalesce(avg(o.value), 0) from opportunities o join leads x on x.id = o.lead_id where o.status = 'won' and o.closed_at >= $1 and o.closed_at < $2 and (x.is_sample = false or $3)) as avg_deal,
      (select coalesce(sum(monthly_amount), 0) from s) as mrr,
      (select coalesce(sum(i.total), 0) from invoices i join customers c2 on c2.id = i.customer_id where i.status = 'sent' and (c2.is_sample = false or $3)) as outstanding,
      (select coalesce(sum(amount), 0) from payments where status = 'paid' and paid_at >= $1 and paid_at < $2 and (is_sample = false or $3)) as collected,
      (select coalesce(sum(amount), 0) from marketing_spend where month >= date_trunc('month', $1::timestamptz)::date and month < $2::timestamptz::date) as spend`, p);
  return {
    ...(row as Record<"visitors" | "new_leads" | "qualified_leads" | "assessments" | "booked" | "attended" | "proposals_sent" | "customers" | "avg_deal" | "mrr" | "outstanding" | "collected" | "spend", number>),
    arr: row.mrr * 12,
    conversion: row.new_leads ? (row.customers / row.new_leads) * 100 : null,
    cac: row.customers && row.spend ? row.spend / row.customers : null,
  };
}

const DIMENSIONS = {
  source: "coalesce(ls.name, 'Unknown')", industry: "coalesce(l.industry, 'Not given')", campaign: "coalesce(l.first_touch->>'campaign', 'None')", landing: "coalesce(l.first_touch->>'landing', 'Unknown')",
  service: "coalesce(svc, 'Not given')", qualification: "l.qualification_class",
} as const;
export type Dimension = keyof typeof DIMENSIONS;
export async function breakdown(by: Dimension, o: { from: Date; to: Date; sample: boolean }) {
  const join = by === "service" ? "left join lateral unnest(l.service_interest) svc on true" : "";
  return query<{ label: string; leads: number; qualified: number; customers: number; revenue: number }>(
    `select ${DIMENSIONS[by]} as label, count(distinct l.id)::int as leads, (count(distinct l.id) filter (where l.qualification_class in ('qualified','high_priority')))::int as qualified,
       count(distinct c.id)::int as customers, coalesce(sum(distinct_paid.amount), 0) as revenue
     from leads l left join lead_sources ls on ls.id = l.source_id ${join}
     left join customers c on c.lead_id = l.id
     left join lateral (select sum(p.amount) as amount from payments p where p.status = 'paid' and (p.lead_id = l.id or p.customer_id = c.id)) distinct_paid on true
     where l.deleted_at is null and l.created_at >= $1 and l.created_at < $2 and (l.is_sample = false or $3)
     group by 1 order by 2 desc, 1 limit 12`, [o.from, o.to, o.sample]);
}

export async function eventCounts(o: { from: Date; to: Date; sample: boolean }) {
  return query<{ name: string; n: number; visitors: number }>("select name, count(*)::int as n, count(distinct visitor_id)::int as visitors from analytics_events where created_at >= $1 and created_at < $2 and (is_sample = false or $3) group by name order by 2 desc", [o.from, o.to, o.sample]);
}
