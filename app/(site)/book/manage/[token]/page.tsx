import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ManageBooking from "@/components/tools/ManageBooking";
import { PageHead } from "@/components/site/blocks";
import { typeTitle, type Appointment } from "@/server/booking";
import { dbEnabled, one } from "@/server/db";
import { dateIST, IST, timeIn } from "@/lib/format";

export const metadata: Metadata = { title: "Your meeting", robots: { index: false, follow: false } };
export default async function Page({ params, searchParams }: PageProps<"/book/manage/[token]">) {
  const a = dbEnabled() ? await one<Appointment & { pay_url: string | null }>("select a.*, (select url from payments where appointment_id = a.id and status = 'created' order by created_at desc limit 1) as pay_url from appointments a where token = $1", [(await params).token]) : null;
  if (!a) notFound();
  const fresh = (await searchParams).new === "1", future = !!a.starts_at && a.starts_at > new Date(), held = a.status === "pending_payment" && !!a.hold_expires_at && a.hold_expires_at > new Date();
  const title = a.status === "confirmed" ? (future ? (fresh ? "You're booked." : "Your meeting") : "This meeting has taken place.") : a.status === "requested" ? "We have your request." : held ? "Your time is held." : a.status === "pending_payment" ? "The hold on this time has ended." : a.status === "cancelled" ? "This meeting is cancelled." : "This meeting has taken place.";
  const when = a.starts_at && `${a.starts_at.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: a.visitor_timezone })}, ${timeIn(a.starts_at, a.visitor_timezone)}`;
  return (
    <>
      <PageHead crumbs={[["Book a consultation", "/book"], ["Your meeting"]]} title={title} />
      <div className="wrap flex max-w-[860px]! flex-col gap-9 pb-28 ml-0!">
        {a.starts_at && a.status !== "cancelled" && <dl className="divide-y divide-line border-y border-line">{[["Meeting", typeTitle(a.type)], ["When", `${when}${a.visitor_timezone !== IST ? ` (${a.visitor_timezone.replace(/_/g, " ")}). In India: ${dateIST(a.starts_at)}, ${timeIn(a.starts_at, IST)}` : " IST"}`], ["Where", a.status !== "confirmed" ? "The link is sent after payment" : a.meeting_url ? <a key="l" className="tlink" href={a.meeting_url} rel="noreferrer">{a.meeting_url}</a> : "We'll email the video link before the meeting"]].map(([k, v]) => <div key={k as string} className="grid gap-1 py-4 sm:grid-cols-[140px_1fr]"><dt className="text-ink-soft">{k}</dt><dd className="text-[18px] text-ink [overflow-wrap:anywhere]">{v}</dd></div>)}</dl>}
        {a.status === "requested" && <p className="lede">We&rsquo;ll reply by email to agree a time.</p>}
        {held && a.pay_url && <div><p>We&rsquo;re holding this time until {timeIn(a.hold_expires_at!, IST)} IST. Pay to confirm it.</p><a href={a.pay_url} className="btn btn-primary mt-4">Continue to payment</a></div>}
        {a.status === "confirmed" && future && a.type !== "corporate" && <ManageBooking token={a.token} type={a.type} />}
        {(a.status === "cancelled" || (a.status === "pending_payment" && !held)) && <p><Link href="/book" className="btn btn-primary">Choose another time</Link></p>}
        {a.status === "confirmed" && future && !a.answers.company_does && <p>Reply to the confirmation email with anything you&rsquo;d like us to read first.</p>}
      </div>
    </>
  );
}
