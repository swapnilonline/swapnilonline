import type { Metadata } from "next";
import Link from "next/link";
import { Empty, Head, Panel, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { typeTitle, type BookingType } from "@/server/booking";
import { dateTime } from "@/lib/format";
import { portal } from "../data";
export const metadata: Metadata = { title: "Meetings" };
export default async function Page() {
  const { data: rows } = await portal((q) => q<{ id: string; type: BookingType; status: string; starts_at: Date | null; ends_at: Date | null; meeting_url: string | null }>("select id, type, status, starts_at, ends_at, meeting_url from appointments where starts_at is not null order by starts_at desc"));
  return <><Head title="Meetings"><Button asChild variant="outline"><Link href="/book">Book a meeting</Link></Button></Head><Panel className="max-w-3xl">{rows.length === 0 ? <Empty>Your meetings will be listed here.</Empty> : <ul className="divide-y divide-line">{rows.map((m) => <li key={m.id} className="flex items-start justify-between gap-4 py-3"><span className="text-ink">{dateTime(m.starts_at!)}<span className="block text-body">{typeTitle(m.type)}</span>{m.meeting_url && m.status === "confirmed" && new Date(m.ends_at!) > new Date() && <a className="tlink" href={m.meeting_url} target="_blank" rel="noreferrer">Join</a>}</span><Tag s={m.status} /></li>)}</ul>}</Panel></>;
}
