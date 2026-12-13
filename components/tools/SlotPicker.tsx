"use client";

import { useEffect, useMemo, useState } from "react";
import { cn } from "@/lib/cn";
import { IST, timeIn } from "@/lib/format";

const dayKey = (d: Date, tz: string) => d.toLocaleDateString("en-CA", { timeZone: tz });
// Browsers may report India under its older name.
const visitorZone = () => { try { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return !z || z === "Asia/Calcutta" ? IST : z; } catch { return IST; } };

/** Live times from the server. India time is the default; a visitor elsewhere can switch to their own. */
export default function SlotPicker({ type, value, onChange, error, refresh = 0 }: { type: "discovery" | "strategy"; value: string; onChange: (iso: string, tz: string) => void; error?: string; refresh?: number }) {
  const [slots, setSlots] = useState<Date[] | null>(null), [bad, setBad] = useState("");
  const [tz, setTz] = useState(IST), [own, setOwn] = useState(IST), [day, setDay] = useState(""), [week, setWeek] = useState(0);
  useEffect(() => {
    let on = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the visitor's time zone is known only in the browser
    setOwn(visitorZone()); setSlots(null); setBad("");
    fetch(`/api/slots?type=${type}`).then((r) => r.json()).then((d) => { if (!on) return; if (d.ok) setSlots(d.slots.map((s: string) => new Date(s))); else setBad(d.errors.form); }).catch(() => on && setBad("We couldn't load the available times."));
    return () => { on = false; };
  }, [type, refresh]);
  const days = useMemo(() => { const m = new Map<string, Date[]>(); for (const s of slots ?? []) { const k = dayKey(s, tz); m.set(k, [...(m.get(k) ?? []), s]); } return [...m]; }, [slots, tz]);
  const page = days.slice(week * 6, week * 6 + 6), open = days.find(([k]) => k === day) ?? page[0];

  if (bad) return <p role="alert" className="rounded-md border border-line bg-surface p-5">{bad} You can write to <a className="tlink" href="mailto:contact@swapnilonline.com">contact@swapnilonline.com</a> instead.</p>;
  if (!slots) return <div role="status" className="grid gap-3" aria-label="Loading available times"><div className="h-[76px] animate-pulse rounded-md bg-surface-2" /><div className="h-28 animate-pulse rounded-md bg-surface-2" /></div>;
  if (!days.length) return <p className="rounded-md border border-line bg-surface p-5">There are no open times in the next few weeks. Write to <a className="tlink" href="mailto:contact@swapnilonline.com">contact@swapnilonline.com</a> and we&rsquo;ll find one.</p>;
  return (
    <fieldset>
      <legend className="text-[15px] font-semibold text-ink">Choose a time</legend>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[15px]">
        <p>{tz === IST ? "Shown in India time (IST)." : `Shown in your time (${tz.replace(/_/g, " ")}).`} {own !== IST && <button type="button" className="tlink" onClick={() => setTz(tz === IST ? own : IST)}>{tz === IST ? "Show in my time" : "Show in India time"}</button>}</p>
        <p className="flex gap-4"><button type="button" className="tlink disabled:opacity-40" disabled={week === 0} onClick={() => { setWeek(week - 1); setDay(""); }}>Earlier</button><button type="button" className="tlink disabled:opacity-40" disabled={(week + 1) * 6 >= days.length} onClick={() => { setWeek(week + 1); setDay(""); }}>Later</button></p>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">{page.map(([k, s]) => { const on = open?.[0] === k; return <button type="button" key={k} aria-pressed={on} onClick={() => setDay(k)} className={cn("flex cursor-pointer flex-col items-center rounded-md border bg-surface py-2.5 text-[14px]", on ? "border-accent bg-accent-soft text-ink" : "border-line-strong/50 hover:border-accent")}><span>{s[0].toLocaleDateString("en-IN", { weekday: "short", timeZone: tz })}</span><span className="font-display text-[22px] font-bold leading-tight text-ink">{s[0].toLocaleDateString("en-IN", { day: "numeric", timeZone: tz })}</span><span>{s[0].toLocaleDateString("en-IN", { month: "short", timeZone: tz })}</span></button>; })}</div>
      <div role="radiogroup" aria-label="Times" className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-5">{open?.[1].map((s) => { const iso = s.toISOString(), on = value === iso; return <label key={iso} className={cn("flex min-h-11 cursor-pointer items-center justify-center rounded-md border text-[15px] font-medium tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent", on ? "border-accent bg-accent text-white" : "border-line-strong/50 bg-surface text-ink hover:border-accent")}><input type="radio" name="slot" value={iso} className="sr-only" checked={on} onChange={() => onChange(iso, tz)} />{timeIn(s, tz)}</label>; })}</div>
      {error && <p role="alert" className="mt-3 font-medium text-danger">{error}</p>}
    </fieldset>
  );
}
