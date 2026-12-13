"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { CALC_DEFAULTS, CALC_LIMITS, calculate, sanitise, type CalcInput } from "@/lib/calculator";
import { inr, inrShort, num, pct } from "@/lib/format";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { track } from "@/lib/client/track";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { Slider } from "@/components/ui/misc";
import { CheckField, Honeypot, TextField } from "@/components/ui/form";
import Captcha from "@/components/site/Captcha";

const FIELDS: { k: keyof CalcInput; label: string; hint: string; unit: "n" | "%" | "₹" }[] = [
  { k: "leads", label: "Enquiries a month", hint: "From every channel together", unit: "n" },
  { k: "currentRate", label: "Enquiries that become customers today", hint: "Out of 100 enquiries, how many buy?", unit: "%" },
  { k: "saleValue", label: "Average sale value", hint: "What one new customer pays", unit: "₹" },
  { k: "margin", label: "Average gross margin", hint: "What's left after the direct cost of the sale", unit: "%" },
  { k: "desiredRate", label: "Conversion rate you want to test", hint: "Your own assumption. Try a small change first", unit: "%" },
  { k: "followUp", label: "Enquiries that get a follow-up", hint: "Shown as context. It doesn't change the money figures", unit: "%" },
];
// Wide ranges feel stuck at one end on a straight scale, so money and volume sliders move in proportion.
const CURVED = new Set<keyof CalcInput>(["leads", "saleValue"]), CURVE = 3;
const toPos = (k: keyof CalcInput, v: number) => { const { max } = CALC_LIMITS[k], p = Math.min(1, v / max); return (CURVED.has(k) ? p ** (1 / CURVE) : p) * 1000; };
const fromPos = (k: keyof CalcInput, p: number) => { const { max, step } = CALC_LIMITS[k], v = (CURVED.has(k) ? (p / 1000) ** CURVE : p / 1000) * max; return Math.round(v / step) * step; };

function Pair({ label, now, next, format }: { label: string; now: number; next: number; format: (n: number) => string }) {
  const max = Math.max(now, next, 1);
  return (
    <figure><figcaption className="text-[16px] font-semibold text-ink">{label}</figcaption>
      <dl className="mt-3 grid grid-cols-[92px_1fr] items-center gap-x-3 gap-y-2.5 text-[15px]">
        {([["Today", now, "bg-line-strong"], ["If it changed", next, "bg-teal"]] as const).map(([l, v, c]) => <div key={l} className="contents"><dt>{l}</dt><dd className="flex items-center gap-3"><span aria-hidden="true" className={`h-6 min-w-[3px] rounded-r-[3px] transition-[width] duration-200 ${c}`} style={{ width: `${(v / max) * 68}%` }} /><span className="whitespace-nowrap font-semibold tabular-nums text-ink">{format(v)}</span></dd></div>)}
      </dl></figure>
  );
}

export default function Calculator() {
  const [v, setV] = useState<CalcInput>(CALC_DEFAULTS);
  const [ask, setAsk] = useState(false), [done, setDone] = useState(false);
  const used = useRef(false), id = useId();
  const r = calculate(v), up = r.incrementalRevenue >= 0;
  const { send, errors, sending } = useSubmit("/api/enquiry", () => setDone(true));
  const change = (k: keyof CalcInput, n: number) => { if (!used.current) { used.current = true; track("calculator_used"); } setV((o) => sanitise({ ...o, [k]: Number.isFinite(n) ? n : 0 })); };
  const summary = `${num(v.leads)} enquiries a month, ${pct(v.currentRate)} converting now, testing ${pct(v.desiredRate)}. Sale value ${inr(v.saleValue)}, margin ${pct(v.margin)}, ${pct(v.followUp)} followed up. Hypothetical change: ${inr(r.incrementalRevenue)} a month.`;
  return (
    <div className="wrap pb-24">
      <div className="grid gap-12 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <form aria-label="Your figures" className="flex flex-col gap-7" onSubmit={(e) => e.preventDefault()}>
          {FIELDS.map((f) => (
            <div key={f.k}>
              <div className="flex items-end justify-between gap-5"><label htmlFor={id + f.k} className="text-[16px] font-semibold leading-snug text-ink">{f.label}<span className="block text-[14.5px] font-normal text-ink-soft">{f.hint}</span></label>
                <span className="relative shrink-0">{f.unit === "₹" && <span aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-soft">₹</span>}<input id={id + f.k} inputMode="decimal" className={`field w-[132px]! text-right tabular-nums ${f.unit === "%" ? "pr-8!" : ""}`} value={f.unit === "%" ? v[f.k] : num(v[f.k])} onChange={(e) => change(f.k, Number(e.target.value.replace(/[^\d.]/g, "")))} />{f.unit === "%" && <span aria-hidden="true" className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft">%</span>}</span></div>
              <div className="mt-2"><Slider label={f.label} min={0} max={1000} step={1} value={[toPos(f.k, v[f.k])]} aria-valuetext={f.unit === "₹" ? inr(v[f.k]) : f.unit === "%" ? pct(v[f.k]) : num(v[f.k])} onValueChange={([p]) => change(f.k, fromPos(f.k, p))} /></div>
            </div>))}
          <button type="button" className="tlink self-start" onClick={() => setV(CALC_DEFAULTS)}>Reset to the example</button>
        </form>
        <div className="lg:sticky lg:top-24 lg:self-start">
          <div className="on-dark rounded-lg p-7 sm:p-9">
            <p className="inline-block rounded bg-gold-soft px-2 py-0.5 text-[13.5px] font-semibold text-[#6b4f22]">Hypothetical, from your figures</p>
            <p className="mt-4 text-[17px]">If {pct(v.desiredRate)} of enquiries bought, and nothing else changed, monthly sales would be</p>
            <p aria-live="polite" className="mt-1 font-display text-[clamp(2.2rem,1.4rem+3.4vw,3.6rem)] font-bold leading-tight tracking-[-0.035em] text-ink">{inrShort(Math.abs(r.incrementalRevenue))} <span className="text-[0.45em] font-semibold tracking-normal">{up ? "higher" : "lower"}</span></p>
            <div className="mt-7 grid gap-7"><Pair label="Customers a month" now={r.currentCustomers} next={r.potentialCustomers} format={(n) => num(n, 1)} /><Pair label="Revenue a month" now={r.currentRevenue} next={r.potentialRevenue} format={inrShort} /></div>
            <dl className="mt-8 grid grid-cols-2 gap-5 border-t border-line pt-6 text-[15px]">{[["Change in gross profit a month", inrShort(r.incrementalProfit)], ["Change in revenue over 12 months", inrShort(r.annualRevenue)]].map(([k, x]) => <div key={k}><dt>{k}</dt><dd className="mt-1 font-display text-[25px] font-bold tracking-tight text-ink">{x}</dd></div>)}</dl>
            {r.unfollowed > 0 && <p className="mt-6 border-t border-line pt-5">About <strong className="text-ink">{num(Math.round(r.unfollowed))} enquiries a month</strong> get no follow-up, going by your figure. That&rsquo;s the first place to look.</p>}
            <button type="button" className="btn btn-primary mt-7 w-full" onClick={() => setAsk(true)} aria-expanded={ask}>Discuss These Opportunities With Swapnil <ArrowRight size={17} aria-hidden="true" /></button>
          </div>
        </div>
      </div>
      {ask && <section className="mt-14 border-t border-line pt-12 lg:max-w-[760px]" aria-label="Discuss your figures">
        {done ? <p role="status" className="text-[19px] text-ink">Thank you. Swapnil has your figures and will reply by email. You can also <Link className="tlink" href="/book">choose a time now</Link>.</p> : (
          <form className="grid gap-5 sm:grid-cols-2" noValidate onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void send({ ...formValues(f), kind: "calculator", summary }, f); }}>
            <h2 className="display-md sm:col-span-2">Where should the reply go?</h2>
            <TextField label="Your name" name="name" autoComplete="name" autoFocus error={errors.name} /><TextField label="Business name" name="business_name" autoComplete="organization" optional error={errors.business_name} />
            <TextField label="Work email" name="email" type="email" autoComplete="email" error={errors.email} /><TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" optional placeholder="+91" error={errors.phone} />
            <CheckField name="email_consent" className="sm:col-span-2">{CONSENT_TEXT.email}</CheckField>
            <Honeypot /><div className="sm:col-span-2"><Captcha /><button className="btn btn-primary" disabled={sending}>{sending ? "Sending…" : "Send my figures"}</button>{errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}</div>
          </form>)}
      </section>}
      <section className="mt-20 grid gap-10 border-t border-line pt-12 lg:grid-cols-[1fr_1.6fr]"><h2 className="display-md">How this is worked out</h2>
        <div className="measure flex flex-col gap-4"><p>Customers are enquiries multiplied by the conversion rate. Revenue is customers multiplied by the sale value. Gross profit is the change in revenue multiplied by your margin. The yearly figure is one month multiplied by twelve.</p><p>It leaves out what the improvement would cost, how long it would take, repeat purchases, seasons and your capacity to serve more customers. The conversion rate you test is your own assumption. This isn&rsquo;t a forecast, a claim that you are losing this amount, or a promise of results.</p></div></section>
    </div>
  );
}
