"use client";
import Link from "next/link";
import { useOptimistic, useRef, useState, useTransition } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/cn";
import { inr } from "@/lib/format";
import { label, STAGES } from "@/lib/options";
import { Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { dragStage } from "../leads/actions";

export type Card = { id: string; title: string; sub: string; stage: string; score: number; cls: string; value: number | null; days: number; sample: boolean };
/** Drag with a mouse, or use the Move menu on each card with a keyboard, touch or screen reader. Every move is saved in the lead's history. */
export default function Board({ cards, canEdit }: { cards: Card[]; canEdit: boolean }) {
  const [items, move] = useOptimistic(cards, (s, m: { id: string; stage: string }) => s.map((c) => (c.id === m.id ? { ...c, stage: m.stage } : c)));
  const [over, setOver] = useState(""), [said, setSaid] = useState(""), [lost, setLost] = useState<Card | null>(null), [reason, setReason] = useState(""), drag = useRef(""), [, start] = useTransition();
  function to(c: Card, stage: string, why?: string) {
    if (c.stage === stage) return;
    if (stage === "lost" && !why) { setReason(""); setLost(c); return; }
    start(async () => { move({ id: c.id, stage }); const r = await dragStage(c.id, stage, why); setSaid(r?.ok ? `${c.title} moved to ${label(STAGES, stage)}.` : `${c.title} wasn't moved. ${r?.message ?? ""}`); });
  }
  return (
    <>
      <p role="status" className="mb-3 min-h-6 text-[15px] text-ink-soft">{said}</p>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-5 sm:-mx-7 sm:px-7" tabIndex={0} role="region" aria-label="Pipeline">{STAGES.map((s) => { const list = items.filter((c) => c.stage === s.value), sum = list.reduce((a, c) => a + (c.value ?? 0), 0); return (
        <section key={s.value} aria-label={s.label} onDragOver={(e) => { if (canEdit) { e.preventDefault(); setOver(s.value); } }} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(""); }} onDrop={(e) => { e.preventDefault(); setOver(""); const c = items.find((x) => x.id === drag.current); if (c) to(c, s.value); }} className={cn("flex w-[262px] shrink-0 flex-col rounded-lg p-2.5", over === s.value ? "bg-accent-soft" : "bg-surface-2")}>
          <h2 className="flex items-baseline justify-between px-1 pb-2.5 text-[15px] tracking-normal">{s.label}<span className="font-body font-normal text-ink-soft">{list.length}</span></h2>{sum > 0 && <p className="-mt-2 px-1 pb-2 text-[13.5px] text-ink-soft">{inr(sum)}</p>}
          <ul className="flex min-h-24 flex-col gap-2">{list.map((c) => <li key={c.id} draggable={canEdit} onDragStart={(e) => { drag.current = c.id; e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", c.id); }} className={cn("rounded-md border border-line bg-surface p-3", canEdit && "cursor-grab active:cursor-grabbing")}>
            <div className="flex items-start gap-1.5"><Link draggable={false} href={`/admin/leads/${c.id}`} className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink no-underline hover:underline">{c.title}</Link>{canEdit && <GripVertical size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-line-strong" />}</div>
            <p className="text-[13.5px] text-ink-soft">{c.sub}</p><div className="mt-2 flex flex-wrap items-center gap-1.5 text-[13.5px]"><Tag s={c.cls}>{c.score}</Tag>{c.value ? <span className="text-ink">{inr(c.value)}</span> : null}<span className="text-ink-soft">{c.days === 0 ? "today" : `${c.days} ${c.days === 1 ? "day" : "days"} here`}</span>{c.sample && <span className="font-semibold text-warn">Sample</span>}</div>
            {canEdit && <select aria-label={`Move ${c.title}`} value={c.stage} onChange={(e) => to(c, e.target.value)} className="mt-2 w-full cursor-pointer rounded border border-line bg-surface px-2 py-1.5 text-[13.5px] text-body">{STAGES.map((o) => <option key={o.value} value={o.value}>{o.value === c.stage ? `In: ${o.label}` : `Move to ${o.label}`}</option>)}</select>}
          </li>)}</ul></section>); })}</div>
      <Dialog open={!!lost} onOpenChange={(v) => !v && setLost(null)}><DialogContent title={`Why was ${lost?.title ?? "this"} lost?`} description="A short, honest reason. It helps you see patterns later."><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (lost && reason.trim()) { const c = lost; setLost(null); to(c, "lost", reason.trim()); } }}><input className="field" aria-label="Reason" autoFocus required maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /><div className="flex gap-2"><Button type="submit" disabled={!reason.trim()}>Mark as lost</Button><Button variant="ghost" onClick={() => setLost(null)}>Cancel</Button></div></form></DialogContent></Dialog>
    </>
  );
}
