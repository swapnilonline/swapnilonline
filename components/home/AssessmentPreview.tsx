"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { health } from "@/lib/assessment/health";
import { Bars, Dial } from "@/components/site/Score";

const Q = health.sections.find((s) => s.id === "sales")!.questions.find((q) => q.id === "follow_up")!;
const ADVICE = health.advice.find((a) => a.question === "follow_up")!;
const SAMPLE = [["presence", 9], ["conversion", 6], ["acquisition", 7], ["sales", 4], ["leads", 5], ["automation", 3], ["analytics", 6], ["retention", 3]] as const;
const base = SAMPLE.reduce((n, [, v]) => n + v, 0) - 4;

/** The first question is real and is carried into the assessment. The rest of the card is a labelled sample. */
export default function AssessmentPreview() {
  const [pick, setPick] = useState<string | null>(null);
  const pts = Q.options!.find((o) => o.value === pick)?.points;
  const sales = pts === undefined ? 4 : 4 + pts;
  return (
    <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
      <fieldset>
        <legend className="text-[21px] font-semibold leading-snug text-ink">{Q.prompt}</legend>
        <div className="mt-5 flex flex-col gap-2.5">
          {Q.options!.map((o) => (
            <label key={o.value} className="flex min-h-13 cursor-pointer items-center gap-3 rounded-md border border-line bg-surface px-4 py-3 text-ink hover:border-line-strong has-checked:border-accent-text has-checked:bg-accent-soft">
              <input type="radio" name="preview" value={o.value} checked={pick === o.value} onChange={() => setPick(o.value)} className="size-4.5 accent-[var(--accent)]" />{o.label}
            </label>
          ))}
        </div>
        <div className="mt-6 min-h-[7.5rem]" aria-live="polite">
          {pick && <p>{pts === 7 ? "That puts you ahead of most. The other questions will show where the next gain is." : <><strong className="text-ink">{ADVICE.title}.</strong> {ADVICE.why}</>}</p>}
          <Link href={pick ? `/assessment?follow_up=${pick}` : "/assessment"} className="btn btn-primary mt-5">Check My Business Health <ArrowRight size={17} aria-hidden="true" /></Link>
          <p className="mt-3 text-[14.5px] text-ink-soft">About 4 minutes. You see your score before we ask for an email.</p>
        </div>
      </fieldset>
      <div className="rounded-lg border border-line bg-surface p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4"><p className="text-[15px] font-semibold text-ink">What your result looks like</p><p className="rounded bg-gold-soft px-2 py-0.5 text-[13px] font-semibold text-[#80602c]">Sample report</p></div>
        <div className="mt-6 grid items-center gap-8 sm:grid-cols-[auto_1fr]">
          <Dial value={base + sales} size={150} />
          <Bars items={SAMPLE.map(([id, v]) => { const c = health.categories.find((x) => x.id === id)!; return { id, label: c.label, score: id === "sales" ? sales : v, max: c.max }; }).slice(2, 7)} />
        </div>
        <ul className="mt-7 grid gap-x-6 gap-y-2 border-t border-line pt-5 text-[15px] sm:grid-cols-2">
          {["Your score and weak areas", "Marketing and sales priorities", "Automation opportunities", "A suggested 90-day roadmap"].map((x) => <li key={x}>{x}</li>)}
        </ul>
      </div>
    </div>
  );
}
