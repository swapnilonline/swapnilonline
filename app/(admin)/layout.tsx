import type { Metadata } from "next";
import Link from "next/link";
import { Bell } from "lucide-react";
import Shell from "@/components/admin/Shell";
import { Button } from "@/components/ui/button";
import { ADMIN_NAV } from "@/lib/admin-nav";
import { requireStaff } from "@/server/auth";
import { one } from "@/server/db";
import { outboundEnabled } from "@/server/integrations";
import { logout } from "../(auth)/login/actions";

/** Private pages are made for each request. Without this, a build with no database would save their sign-in redirect as a fixed page. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin" }, robots: { index: false, follow: false } };
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requireStaff();
  const n = (await one<Record<string, number>>(`select (select count(*)::int from notifications where read_at is null) as unread,
    (select count(*)::int from automation_jobs where status in ('awaiting_approval','failed')) as "/admin/automation", (select count(*)::int from appointments where status = 'requested') as "/admin/appointments",
    (select count(*)::int from support_tickets where status = 'open') as "/admin/tickets"`))!;
  const groups = ADMIN_NAV.map((g) => ({ ...g, items: g.items.filter((i) => s.permissions.has(i.need)).map(({ href, label, icon }) => ({ href, label, icon, badge: n[href] })) })).filter((g) => g.items.length);
  // The badge and its spoken label must say the same thing.
  const unread = n.unread > 99 ? "99+" : String(n.unread);
  return (
    <Shell title="Admin" groups={groups} footer={<Link className="tlink" href="/" target="_blank">View website</Link>}
      user={<>{!outboundEnabled() && <span className="rounded bg-warn-soft px-2 py-1 text-[13.5px] font-medium text-warn"><span className="max-sm:hidden">Messages are simulated, nothing is sent</span><span className="sm:hidden">Simulated</span></span>}<Link href="/admin/notifications" className="relative grid size-10 place-items-center rounded-md hover:bg-surface-2" aria-label={`Notifications, ${unread} unread`}><Bell size={19} className="text-ink" />{n.unread > 0 && <span aria-hidden="true" className="absolute right-0.5 top-0.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] font-bold leading-[18px] text-white">{unread}</span>}</Link><span className="max-md:hidden">{s.name}</span><form action={logout}><Button type="submit" variant="ghost" size="sm">Sign out</Button></form></>}>
      {children}
    </Shell>
  );
}
