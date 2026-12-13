import type { Metadata } from "next";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { ActionForm, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { dateTime } from "@/lib/format";
import type { ActionState } from "@/server/admin/action";
export const metadata: Metadata = { title: "Notifications" };
async function readAll(): Promise<ActionState> { "use server"; await requireStaff(); await query("update notifications set read_at = now() where read_at is null"); revalidatePath("/admin", "layout"); return { ok: true, message: "All read", at: Date.now() }; }
export default async function Page() {
  await requireStaff(); const rows = await query<{ id: string; title: string; body: string; href: string | null; read_at: Date | null; created_at: Date }>("select * from notifications order by created_at desc limit 100");
  return <><Head title="Notifications">{rows.some((r) => !r.read_at) && <ActionForm action={readAll} quiet><Submit variant="outline">Mark all as read</Submit></ActionForm>}</Head><Panel>{rows.length === 0 ? <Empty>Nothing yet.</Empty> : <ul className="divide-y divide-line">{rows.map((r) => <li key={r.id} className="flex gap-3 py-3"><span className={`mt-2 size-2 shrink-0 rounded-full ${r.read_at ? "bg-transparent" : "bg-accent"}`}>{!r.read_at && <span className="sr-only">Unread</span>}</span><span>{r.href ? <Link href={r.href} className="font-semibold text-ink underline-offset-4 hover:underline">{r.title}</Link> : <strong className="text-ink">{r.title}</strong>}{r.body && <span className="block">{r.body}</span>}<span className="block text-[14px] text-ink-soft">{dateTime(r.created_at)}</span></span></li>)}</ul>}</Panel></>;
}
