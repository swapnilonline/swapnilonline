"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { BUDGET, TIMELINE } from "@/lib/options";
import { IST, inr } from "@/lib/format";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { track } from "@/lib/client/track";
import { CheckField, Honeypot, SelectField, TextArea, TextField } from "@/components/ui/form";
import Captcha from "@/components/site/Captcha";
import SlotPicker from "./SlotPicker";

export type Kind = "discovery" | "strategy" | "corporate";
export default function BookingForm({ initial, plan, fee, minutes, payable, slotsOn }: { initial: Kind; plan?: string; fee: number; minutes: { discovery: number; strategy: number }; payable: boolean; slotsOn: boolean }) {
  const [type, setType] = useState<Kind>(initial), [slot, setSlot] = useState({ iso: "", tz: IST }), [tries, setTries] = useState(0), began = useRef(false), router = useRouter();
  const { send, errors, setErrors, state } = useSubmit<{ next: string; external?: boolean }>("/api/bookings", (d) => { if (d.external) window.location.href = d.next; else router.push(d.next); });
  const pick = type !== "corporate" && slotsOn && !(type === "strategy" && !payable), busy = state !== "idle";
  // A time someone else took has to disappear from the list.
  useEffect(() => { if (errors.starts_at && slot.iso) { setSlot({ iso: "", tz: slot.tz }); setTries((n) => n + 1); } }, [errors.starts_at]); // eslint-disable-line react-hooks/exhaustive-deps, react-hooks/set-state-in-effect
  const KINDS: { v: Kind; t: string; m: string; b: string }[] = [
    { v: "discovery", t: "Discovery call", m: `${minutes.discovery} minutes, free`, b: "A first conversation to see whether this is worth your time." },
    { v: "strategy", t: "Digital strategy consultation", m: `${minutes.strategy} minutes, ${inr(fee)}`, b: "A working session on one decision, with written notes afterwards." },
    { v: "corporate", t: "Corporate consultation", m: "By arrangement", b: "For leadership teams, several stakeholders or a site visit." },
  ];
  return (
    <form className="flex flex-col gap-11" noValidate onFocus={() => { if (!began.current) { began.current = true; track("consultation_started", { type }); } }} onSubmit={(e) => {
      e.preventDefault(); const f = e.currentTarget;
      if (pick && !slot.iso) { setErrors({ starts_at: "Choose a time" }); f.querySelector<HTMLElement>("fieldset input[name=slot]")?.focus(); return; }
      const v = formValues(f); delete v.slot;
      void send({ ...v, type, plan, timezone: slot.tz, starts_at: pick ? slot.iso : undefined }, f);
    }}>
      <fieldset><legend className="text-[15px] font-semibold text-ink">What kind of conversation?</legend>
        <div className="mt-3 grid gap-3 md:grid-cols-3">{KINDS.map((k) => <label key={k.v} className={cn("cursor-pointer rounded-md border bg-surface p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent", type === k.v ? "border-accent bg-accent-soft" : "border-line-strong/50 hover:border-accent")}><input type="radio" name="type" value={k.v} checked={type === k.v} onChange={() => { setType(k.v); setSlot({ ...slot, iso: "" }); setErrors({}); }} className="sr-only" /><span className="block font-semibold text-ink">{k.t}</span><span className="block text-[15px] text-ink">{k.m}</span><span className="mt-1.5 block text-[14.5px] leading-snug">{k.b}</span></label>)}</div></fieldset>
      {pick ? <SlotPicker type={type as "discovery"} value={slot.iso} onChange={(iso, tz) => setSlot({ iso, tz })} error={errors.starts_at} refresh={tries} /> : <p className="rounded-md border border-line bg-surface p-5">{type === "corporate" ? "Tell us about the company below and we'll reply by email to arrange a date with everyone who should be there." : "Send the details below and we'll reply by email to agree a time" + (type === "strategy" ? ` and payment (${inr(fee)}).` : ".")}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <h2 className="text-[23px] sm:col-span-2">Six questions, so we can start prepared</h2>
        <TextArea className="sm:col-span-2" label="What does your company do?" name="company_does" rows={2} maxLength={500} error={errors.company_does} />
        <TextArea label="What is your biggest business challenge?" name="challenge_text" rows={4} maxLength={800} error={errors.challenge_text} />
        <TextArea label="What result are you trying to achieve?" name="result_text" rows={4} maxLength={800} error={errors.result_text} />
        <SelectField label="Current monthly marketing budget" name="marketing_budget" options={BUDGET} error={errors.marketing_budget} />
        <SelectField label="When are you planning to start?" name="timeline" options={TIMELINE} error={errors.timeline} />
        <SelectField label="Are you the decision maker?" name="decision_maker" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Someone else decides, or we decide together" }]} error={errors.decision_maker} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <h2 className="text-[23px] sm:col-span-2">Your details</h2>
        <TextField label="Your name" name="name" autoComplete="name" error={errors.name} /><TextField label="Business name" name="business_name" autoComplete="organization" error={errors.business_name} />
        <TextField label="Work email" name="email" type="email" autoComplete="email" hint="The invitation goes here" error={errors.email} /><TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" optional placeholder="+91" error={errors.phone} />
        <div className="flex flex-col gap-3 sm:col-span-2"><CheckField name="whatsapp_consent">{CONSENT_TEXT.whatsapp}</CheckField><CheckField name="email_consent">{CONSENT_TEXT.email}</CheckField></div>
      </div>
      <div><Honeypot /><Captcha />
        <button className="btn btn-primary" disabled={busy}>{busy ? "Booking…" : type === "discovery" && pick ? "Book my free call" : type === "strategy" && pick ? `Continue to payment, ${inr(fee)}` : "Send my request"}</button>
        {errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}
        <p className="mt-3 max-w-[60ch] text-[14.5px] text-ink-soft">We use your answers to prepare for the meeting. You can move or cancel it from the link in the confirmation email. Read the <Link href="/privacy" className="tlink">privacy notice</Link>.</p></div>
    </form>
  );
}
