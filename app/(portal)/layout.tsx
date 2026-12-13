import type { Metadata } from "next";
import Shell from "@/components/admin/Shell";
import { Button } from "@/components/ui/button";
import { requireClient } from "@/server/auth";
import { logout } from "../(auth)/login/actions";

/** Private pages are made for each request. Without this, a build with no database would save their sign-in redirect as a fixed page. */
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: { default: "Your project", template: "%s · Client portal" }, robots: { index: false, follow: false } };
const NAV = [{ title: "", items: [{ href: "/portal", label: "Overview", icon: "home" }, { href: "/portal/projects", label: "Progress and tasks", icon: "list" }, { href: "/portal/onboarding", label: "Onboarding form", icon: "clipboard" }, { href: "/portal/documents", label: "Documents and reports", icon: "doc" }, { href: "/portal/meetings", label: "Meetings", icon: "calendar" }, { href: "/portal/support", label: "Support", icon: "ticket" }] }, { title: "Billing", items: [{ href: "/portal/invoices", label: "Invoices", icon: "receipt" }, { href: "/portal/subscription", label: "Subscription", icon: "card" }] }];
export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await requireClient();
  return <Shell title="Client portal" groups={NAV} user={<><span className="max-md:hidden">{s.name}</span><form action={logout}><Button type="submit" variant="ghost" size="sm">Sign out</Button></form></>}>{children}</Shell>;
}
