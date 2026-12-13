import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Facts, Head, Panel, Tag } from "@/components/admin/ui";
import { dateIST, inr } from "@/lib/format";
import { portal } from "../data";
export const metadata: Metadata = { title: "Subscription" };
export default async function Page() {
  const { data: rows } = await portal((q) => q<{ id: string; name: string; monthly_amount: number; status: string; started_on: string; renews_on: string | null; cancelled_on: string | null }>("select id, name, monthly_amount, status, started_on, renews_on, cancelled_on from subscriptions order by status, started_on"));
  return <><Head title="Subscription" /><div className="grid max-w-3xl gap-5">{rows.length === 0 && <Panel><Empty>You don&rsquo;t have a monthly plan.</Empty></Panel>}{rows.map((s) => <Panel key={s.id} title={s.name} action={<Tag s={s.status} />}><Facts cols="sm:grid-cols-3" items={[["Each month, before GST", inr(s.monthly_amount)], ["Started", dateIST(s.started_on)], s.status === "cancelled" ? ["Ended", s.cancelled_on && dateIST(s.cancelled_on)] : ["Renews", s.renews_on && dateIST(s.renews_on)]]} /></Panel>)}{rows.length > 0 && <p>To change or pause a plan, <Link className="tlink" href="/portal/support">send a request</Link>.</p>}</div></>;
}
