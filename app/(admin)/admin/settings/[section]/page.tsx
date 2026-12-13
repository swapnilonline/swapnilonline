import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Head } from "@/components/admin/ui";
import { cn } from "@/lib/cn";
import { requireStaff } from "@/server/auth";
import { AssistantSettings, BookingSettings, GoalSettings, MessagingSettings, ScoringSettings, SiteSettings } from "./forms";
import { AuditLog, ErrorLog, Integrations, Privacy, Team } from "./system";
const SECTIONS = { site: "Website", booking: "Booking", messaging: "Messaging rules", scoring: "Lead scoring", goals: "Goals and billing", assistant: "AI assistant", team: "Team", integrations: "Integrations", privacy: "Privacy", history: "Change history", errors: "Errors" };
type S = keyof typeof SECTIONS;
export async function generateMetadata({ params }: PageProps<"/admin/settings/[section]">): Promise<Metadata> { const { section } = await params; return { title: Object.hasOwn(SECTIONS, section) ? `Settings: ${SECTIONS[section as S]}` : "Settings" }; }
export default async function Page({ params, searchParams }: PageProps<"/admin/settings/[section]">) {
  const s = await requireStaff("settings.write"), { section } = await params, q = await searchParams; if (!Object.hasOwn(SECTIONS, section)) notFound();
  const body = { site: <SiteSettings />, booking: <BookingSettings />, messaging: <MessagingSettings />, scoring: <ScoringSettings />, goals: <GoalSettings />, assistant: <AssistantSettings />, team: <Team me={s.userId} owner={s.role === "owner"} />, integrations: <Integrations />, privacy: <Privacy />, history: <AuditLog page={Number(q.page) || 1} />, errors: <ErrorLog /> }[section as S];
  return <><Head title="Settings" /><div className="grid items-start gap-6 lg:grid-cols-[190px_minmax(0,1fr)]"><nav aria-label="Settings" className="flex gap-1 overflow-x-auto lg:flex-col">{Object.entries(SECTIONS).map(([k, l]) => <Link key={k} href={`/admin/settings/${k}`} aria-current={k === section ? "page" : undefined} className={cn("whitespace-nowrap rounded-md px-3 py-2 text-[15px] no-underline", k === section ? "bg-accent-soft font-semibold text-accent-text" : "text-body hover:bg-surface-2")}>{l}</Link>)}</nav><div className="flex min-w-0 max-w-4xl flex-col gap-5">{body}</div></div></>;
}
