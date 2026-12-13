"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { INDUSTRIES, SERVICE_INTEREST } from "@/lib/options";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { CheckField, Honeypot, SelectField, TextArea, TextField } from "@/components/ui/form";
import Captcha from "@/components/site/Captcha";

export default function ContactForm() {
  const router = useRouter(), { send, errors, state } = useSubmit<{ next: string }>("/api/enquiry", (d) => router.push(d.next));
  return (
    <form noValidate className="grid gap-5 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); void send({ ...formValues(e.currentTarget), kind: "contact" }, e.currentTarget); }}>
      <TextArea className="sm:col-span-2" label="What would you like to talk about?" name="message" rows={5} maxLength={2000} error={errors.message} />
      <TextField label="Your name" name="name" autoComplete="name" error={errors.name} /><TextField label="Business name" name="business_name" autoComplete="organization" optional error={errors.business_name} />
      <TextField label="Work email" name="email" type="email" autoComplete="email" error={errors.email} /><TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" optional placeholder="+91" error={errors.phone} />
      <SelectField label="Industry" name="industry" optional options={INDUSTRIES} error={errors.industry} /><SelectField label="Interested in" name="service" optional options={SERVICE_INTEREST} error={errors.service} />
      <div className="flex flex-col gap-3 sm:col-span-2"><CheckField name="whatsapp_consent">{CONSENT_TEXT.whatsapp}</CheckField><CheckField name="email_consent">{CONSENT_TEXT.email}</CheckField></div>
      <div className="sm:col-span-2"><Honeypot /><Captcha /><button className="btn btn-primary" disabled={state !== "idle"}>{state !== "idle" ? "Sending…" : "Send my message"}</button>{errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}<p className="mt-3 text-[14.5px] text-ink-soft">We use these details to reply to you. Read the <Link href="/privacy" className="tlink">privacy notice</Link>.</p></div>
    </form>
  );
}
