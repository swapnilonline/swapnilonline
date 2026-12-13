"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Bot, UserRound } from "lucide-react";
import { DEMO_STEPS } from "@/content/platform/site-copy";
import { cn } from "@/lib/cn";

export default function AfterHours() {
  const [i, setI] = useState(0);
  const s = DEMO_STEPS[i];
  return (
    <div className="rounded-lg border border-line bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5 sm:px-7">
        <p className="text-[15px] font-semibold text-ink">One enquiry, from message to report</p>
        <p className="rounded bg-gold-soft px-2 py-0.5 text-[13px] font-semibold text-[#80602c]">Sample data</p>
      </div>
      <ol className="grid grid-cols-7 gap-1 px-5 pt-5 sm:px-7" aria-label="Steps">
        {DEMO_STEPS.map((d, n) => (
          <li key={d.stage}>
            <button type="button" onClick={() => setI(n)} aria-current={n === i ? "step" : undefined} aria-label={`Step ${n + 1}: ${d.stage}`} className="group w-full cursor-pointer py-2 text-left">
              <span className={cn("block h-1 rounded-full", n <= i ? "bg-teal" : "bg-line")} />
              <span className={cn("mt-2 hidden text-[13.5px] md:block", n === i ? "font-semibold text-ink" : "text-ink-soft group-hover:text-ink")}>{d.stage}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="grid min-h-[290px] gap-6 px-5 py-6 sm:px-7 md:grid-cols-[190px_1fr]" aria-live="polite">
        <div>
          <p className="font-display text-[26px] font-bold leading-tight tracking-tight text-ink">{s.time}</p>
          <p className="mt-2 flex items-center gap-2 text-[15px]">{s.human ? <UserRound size={17} aria-hidden="true" className="text-gold-ink" /> : <Bot size={17} aria-hidden="true" className="text-teal" />}{s.human ? "Done by a person" : "Automatic"}</p>
        </div>
        <div className="max-w-xl">
          <h3 className="text-[22px]">{s.title}</h3>
          <p className="mt-3 text-[18px] text-ink">{s.detail}</p>
          <p className="mt-4 border-t border-line pt-4 text-[15px]">{s.system}</p>
        </div>
      </div>
      <div className="flex items-center justify-between border-t border-line px-5 py-3.5 sm:px-7">
        <button type="button" className="btn btn-ghost min-h-11! px-4!" onClick={() => setI(i - 1)} disabled={i === 0}><ArrowLeft size={17} aria-hidden="true" /> Back</button>
        <p className="text-[14.5px]">{i + 1} of {DEMO_STEPS.length}</p>
        <button type="button" className="btn btn-ghost min-h-11! px-4!" onClick={() => setI(i === DEMO_STEPS.length - 1 ? 0 : i + 1)}>{i === DEMO_STEPS.length - 1 ? "Start again" : "Next"} <ArrowRight size={17} aria-hidden="true" /></button>
      </div>
    </div>
  );
}
