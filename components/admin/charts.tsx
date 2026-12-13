"use client";
import { useState } from "react";

/** Columns over time, one series. Hover or focus shows the exact value, and a table carries the same numbers. */
export function Columns({ data, unit, height = 170 }: { data: { label: string; value: number; full?: string }[]; unit: string; height?: number }) {
  const [on, setOn] = useState<number | null>(null), max = Math.max(1, ...data.map((d) => d.value)), top = max <= 4 ? max : Math.ceil(max / 2) * 2;
  return (
    <figure>
      <div className="relative" style={{ height }} onMouseLeave={() => setOn(null)}>
        {[0, 0.5, 1].map((t) => <span key={t} aria-hidden="true" className="absolute inset-x-0 border-t border-line text-[12px] leading-none text-ink-soft" style={{ bottom: `${t * 86}%` }}><span className="absolute -top-3.5 left-0">{t === 0 || top * t % 1 ? "" : top * t}</span></span>)}
        <div className="absolute inset-x-0 bottom-0 flex h-[86%] items-end gap-[2px] pl-7">{data.map((d, i) => <button type="button" key={d.label + i} aria-label={`${d.full ?? d.label}: ${d.value} ${unit}`} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} className="group relative flex h-full flex-1 items-end justify-center"><span className={`block w-full max-w-9 rounded-t-[4px] ${on === i ? "bg-accent-strong" : "bg-accent"}`} style={{ height: `${(d.value / top) * 100}%`, minHeight: d.value ? 3 : 0 }} />{on === i && <span role="presentation" className="pointer-events-none absolute -top-2 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md bg-navy px-2.5 py-1.5 text-[13px] text-white"><strong>{d.value}</strong> {unit}<span className="block opacity-80">{d.full ?? d.label}</span></span>}</button>)}</div>
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-[2px] pl-7 text-[12px] text-ink-soft">{data.map((d, i) => <span key={i} className="relative h-4 flex-1">{i % (data.length > 8 ? 3 : 1) === 0 && <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{d.label}</span>}</span>)}</div>
    </figure>
  );
}
export function HBars({ items, format, total }: { items: { label: string; value: number; note?: string }[]; format?: "number"; total?: number }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return <ul className="flex flex-col gap-3" data-format={format}>{items.map((i) => <li key={i.label} title={total ? `${Math.round((i.value / total) * 100)}% of ${total}` : undefined}><div className="flex justify-between gap-4 text-[14.5px]"><span className="text-ink">{i.label}</span><span className="tabular-nums">{i.value}{i.note && <span className="text-ink-soft"> ({i.note})</span>}</span></div><div aria-hidden="true" className="mt-1 h-2 rounded-r-[4px] bg-accent" style={{ width: i.value ? `${Math.max(1, (i.value / max) * 100)}%` : 0 }} /></li>)}</ul>;
}
export function Meter({ value, target, label }: { value: number; target: number; label: string }) {
  const p = target ? Math.min(100, (value / target) * 100) : 0;
  return <div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={target} aria-valuenow={Math.min(value, target)} className="h-2.5 overflow-hidden rounded-[4px] bg-teal-soft"><div className="h-full rounded-r-[4px] bg-teal" style={{ width: `${p}%` }} /></div>;
}
