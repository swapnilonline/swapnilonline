"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NavigationMenu as N } from "radix-ui";
import { ChevronDown, Menu } from "lucide-react";
import { cn } from "@/lib/cn";
import { INDUSTRY_NAV, SOLUTIONS_NAV, TOOLS_NAV } from "@/lib/nav";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("flex flex-col leading-none", className)}>
      <span className="font-display text-[20px] font-bold tracking-[-0.03em] text-ink">Swapnil Shiwalay</span>
      <span className="mt-1 text-[12.5px] text-ink-soft">Digital Business Strategist</span>
    </span>
  );
}

const top = "flex h-11 items-center gap-1 rounded-md px-3 text-[15px] font-medium text-ink no-underline hover:bg-surface-2";
function Item({ href, label, hint, on }: { href: string; label: string; hint?: string; on: boolean }) {
  return (
    <N.Link asChild active={on}>
      <Link href={href} className="block rounded-md px-3 py-2.5 no-underline hover:bg-surface-2">
        <span className="block text-[15px] font-semibold text-ink">{label}</span>
        {hint && <span className="block text-[14px] text-ink-soft">{hint}</span>}
      </Link>
    </N.Link>
  );
}

export default function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const on = (h: string) => path === h || path.startsWith(`${h}/`);
  const close = () => setOpen(false);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground/95 backdrop-blur-sm">
      <div className="wrap flex h-[72px] items-center justify-between gap-6">
        <Link href="/" className="no-underline"><Wordmark /><span className="sr-only">, home</span></Link>

        <N.Root aria-label="Primary" className="relative hidden lg:block" delayDuration={120}>
          <N.List className="flex items-center gap-1">
            <N.Item><N.Link asChild active={on("/about")}><Link href="/about" className={top}>About</Link></N.Link></N.Item>
            <N.Item>
              <N.Trigger className={cn(top, "group cursor-pointer")}>Solutions <ChevronDown size={16} aria-hidden="true" className="transition-transform group-data-[state=open]:rotate-180" /></N.Trigger>
              <N.Content className="absolute left-1/2 top-full w-[880px] -translate-x-[46%] pt-3">
                <div className="grid grid-cols-[1fr_1fr_1fr_auto] gap-2 rounded-lg border border-line bg-surface p-5 shadow-xl shadow-navy/10">
                  {SOLUTIONS_NAV.map((g) => (
                    <div key={g.title}><p className="px-3 pb-1 text-[14px] text-ink-soft">{g.title}</p>{g.items.map((i) => <Item key={i.href} {...i} on={on(i.href)} />)}</div>
                  ))}
                  <div className="border-l border-line pl-3"><p className="px-3 pb-1 text-[14px] text-ink-soft">Industries</p>{INDUSTRY_NAV.map((i) => <Item key={i.href} {...i} on={on(i.href)} />)}<Item href="/pricing" label="Pricing" on={on("/pricing")} /></div>
                </div>
              </N.Content>
            </N.Item>
            <N.Item><N.Link asChild active={on("/results")}><Link href="/results" className={top}>Results</Link></N.Link></N.Item>
            <N.Item><N.Link asChild active={on("/insights")}><Link href="/insights" className={top}>Insights</Link></N.Link></N.Item>
            <N.Item>
              <N.Trigger className={cn(top, "group cursor-pointer")}>Free tools <ChevronDown size={16} aria-hidden="true" className="transition-transform group-data-[state=open]:rotate-180" /></N.Trigger>
              <N.Content className="absolute right-0 top-full w-[340px] pt-3"><div className="rounded-lg border border-line bg-surface p-3 shadow-xl shadow-navy/10">{TOOLS_NAV.map((i) => <Item key={i.href} {...i} on={on(i.href)} />)}<Item href="/resources" label="Guides and checklists" on={on("/resources")} /></div></N.Content>
            </N.Item>
          </N.List>
        </N.Root>

        <div className="flex items-center gap-2">
          <Link href="/book" className="btn btn-primary hidden min-h-11! px-4! py-0! text-[15px]! sm:inline-flex">Book a consultation</Link>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger className="grid size-11 place-items-center rounded-md hover:bg-surface-2 lg:hidden" aria-label="Open menu"><Menu size={24} /></DialogTrigger>
            <DialogContent title="Menu" side="right">
              <nav aria-label="Mobile" className="flex flex-col gap-6 pb-6">
                <ul className="flex flex-col">{[["/about", "About"], ["/results", "Results"], ["/insights", "Insights"], ["/pricing", "Pricing"], ["/contact", "Contact"]].map(([h, l]) => <li key={h}><Link href={h} onClick={close} className="block py-2.5 text-[19px] font-semibold text-ink no-underline">{l}</Link></li>)}</ul>
                {[{ t: "Solutions", l: SOLUTIONS_NAV.flatMap((g) => [...g.items] as { href: string; label: string }[]) }, { t: "Industries", l: [...INDUSTRY_NAV] }, { t: "Free tools", l: [...TOOLS_NAV] }].map((g) => (
                  <div key={g.t}><p className="text-[14px] text-ink-soft">{g.t}</p><ul>{g.l.map((i) => <li key={i.href}><Link href={i.href} onClick={close} className="block py-2 text-[16px] text-ink no-underline">{i.label}</Link></li>)}</ul></div>
                ))}
                <Link href="/book" onClick={close} className="btn btn-primary">Book a consultation</Link>
                <Link href="/login" onClick={close} className="tlink text-[15px]">Client login</Link>
              </nav>
            </DialogContent>
          </Dialog>
        </div>
      </div>
    </header>
  );
}
