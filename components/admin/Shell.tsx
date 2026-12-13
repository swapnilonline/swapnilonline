"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Award, BarChart3, Building2, CalendarDays, ClipboardList, FileText, Folder, Gauge, Grid2x2, Image as ImageIcon, IndianRupee, Kanban, Layers, Mail, Menu, MessageCircle, PenLine, Quote, Repeat, Search, Settings, Ticket, Users, Zap, Home, ListChecks, File, Receipt, CreditCard } from "lucide-react";
import { cn } from "@/lib/cn";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

const ICONS = { gauge: Gauge, users: Users, kanban: Kanban, calendar: CalendarDays, clipboard: ClipboardList, search: Search, file: FileText, building: Building2, folder: Folder, ticket: Ticket, repeat: Repeat, rupee: IndianRupee, zap: Zap, mail: Mail, message: MessageCircle, pen: PenLine, award: Award, grid: Grid2x2, quote: Quote, layers: Layers, image: ImageIcon, chart: BarChart3, settings: Settings, home: Home, list: ListChecks, doc: File, receipt: Receipt, card: CreditCard } as Record<string, typeof Gauge>;
type Group = { title: string; items: { href: string; label: string; icon: string; badge?: number }[] };

function Nav({ groups, onGo }: { groups: Group[]; onGo?: () => void }) {
  const path = usePathname(), all = groups.flatMap((g) => g.items.map((i) => i.href)), best = all.filter((h) => path === h || path.startsWith(`${h}/`)).sort((a, b) => b.length - a.length)[0];
  return <nav aria-label="Sections" className="flex flex-col gap-5">{groups.map((g) => <div key={g.title}>{g.title && <h2 className="mb-1 px-3 text-[13px] font-medium tracking-normal text-ink-soft">{g.title}</h2>}<ul>{g.items.map((i) => { const I = ICONS[i.icon], on = i.href === best; return <li key={i.href}><Link href={i.href} onClick={onGo} aria-current={on ? "page" : undefined} className={cn("flex min-h-9 items-center gap-2.5 rounded-md px-3 py-1.5 text-[15px] no-underline", on ? "bg-accent-soft font-semibold text-accent-text" : "text-body hover:bg-surface-2 hover:text-ink")}><I size={17} aria-hidden="true" className="shrink-0" /><span className="flex-1">{i.label}</span>{!!i.badge && <span className="rounded-full bg-accent px-1.5 text-[12px] font-semibold leading-5 text-white">{i.badge}<span className="sr-only"> waiting</span></span>}</Link></li>; })}</ul></div>)}</nav>;
}
export default function Shell({ groups, title, user, footer, children }: { groups: Group[]; title: string; user: React.ReactNode; footer?: React.ReactNode; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-line bg-surface px-3 py-5 lg:flex"><Link href={groups[0].items[0].href} className="mb-6 px-3 no-underline"><span className="block font-display text-[17px] font-bold text-ink">Swapnil Shiwalay</span><span className="text-[13.5px] text-ink-soft">{title}</span></Link><Nav groups={groups} /><div className="mt-auto px-3 pt-8 text-[14px]">{footer}</div></aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-4 border-b border-line bg-ground/95 px-4 sm:px-7">
          <Dialog open={open} onOpenChange={setOpen}><DialogTrigger className="-ml-2 grid size-11 cursor-pointer place-items-center lg:hidden" aria-label="Open sections"><Menu size={22} /></DialogTrigger><DialogContent title={title} side="left"><Nav groups={groups} onGo={() => setOpen(false)} /><div className="pt-4 text-[14px]">{footer}</div></DialogContent></Dialog>
          <div className="ml-auto flex items-center gap-4 text-[15px]">{user}</div>
        </header>
        <main id="main" className="px-4 pb-24 pt-7 text-[15.5px] sm:px-7">{children}</main>
      </div>
    </div>
  );
}
