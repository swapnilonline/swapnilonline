"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BarChart3, Bot, ContactRound, Eye, MousePointerClick, PhoneMissed, Plus } from "lucide-react";
import { CHALLENGES } from "@/content/platform/site-copy";
import { cn } from "@/lib/cn";

const ICONS = { visitors: MousePointerClick, followups: PhoneMissed, costs: BarChart3, scattered: ContactRound, competitors: Eye, ai: Bot };

export default function Problems({ startOpen = true }: { startOpen?: boolean }) {
  const [open, setOpen] = useState<string | null>(startOpen ? CHALLENGES[0].id : null);
  return (
    <ul className="border-t border-line-strong/50">
      {CHALLENGES.map((c) => {
        const I = ICONS[c.id], on = open === c.id;
        return (
          <li key={c.id} id={c.id} className="scroll-mt-24 border-b border-line-strong/50">
            <h3>
              <button type="button" aria-expanded={on} aria-controls={`${c.id}-panel`} onClick={() => setOpen(on ? null : c.id)} className="group flex w-full cursor-pointer items-center gap-4 py-5 text-left sm:gap-6 sm:py-6">
                <I size={24} strokeWidth={1.75} aria-hidden="true" className={cn("shrink-0", on ? "text-accent-text" : "text-ink-soft")} />
                <span className="flex-1 text-[clamp(1.15rem,1rem+0.8vw,1.6rem)] font-semibold leading-snug tracking-[-0.02em] group-hover:text-accent-text">{c.title}</span>
                <Plus size={22} aria-hidden="true" className={cn("shrink-0 text-ink-soft transition-transform", on && "rotate-45")} />
              </button>
            </h3>
            <div id={`${c.id}-panel`} hidden={!on} className="pb-8 sm:pl-12">
              <div className="grid gap-x-10 gap-y-6 md:grid-cols-3">
                <div><h4 className="mb-1.5 text-[15px] font-semibold tracking-normal">You may recognise this</h4><p>{c.situation}</p></div>
                <div><h4 className="mb-1.5 text-[15px] font-semibold tracking-normal">What it can cost</h4><p>{c.impact}</p></div>
                <div><h4 className="mb-1.5 text-[15px] font-semibold tracking-normal">A first step you can take today</h4><p>{c.step}</p></div>
              </div>
              <p className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-3">
                <Link href={c.cta.href} className="btn btn-primary">{c.cta.label} <ArrowRight size={17} aria-hidden="true" /></Link>
                <Link href={c.solution.href} className="tlink">How we help: {c.solution.label.toLowerCase().replace(/\bai\b/, "AI").replace(/\bcrm\b/, "CRM")}</Link>
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
