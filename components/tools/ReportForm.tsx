"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { track } from "@/lib/client/track";
import { CheckField, Honeypot, SelectField, TextField } from "@/components/ui/form";
import Link from "next/link";
import { CONSENT_TEXT } from "@/lib/consent-text";

/** Email in exchange for the full report. Marketing consent is a separate, optional choice, and so is WhatsApp. */
export default function ReportForm({ kind, token }: { kind: "assessment" | "audit"; token: string }) {
  const [pdf, setPdf] = useState<{ pdf: string; emailed: boolean } | null>(null);
  const { send, errors, sending } = useSubmit<{ pdf: string; emailed: boolean }>(`/api/${kind}`, setPdf);
  if (pdf) return (
    <div role="status" className="flex flex-col items-start gap-4"><h2 className="display-md">Your report is ready.</h2><p>{pdf.emailed ? "We have also sent it to your email address." : "Open it here and save a copy."}</p>
      <p className="flex flex-wrap gap-3"><a href={pdf.pdf} target="_blank" rel="noreferrer" className="btn btn-primary" onClick={() => track("report_downloaded", { kind })}><Download size={17} aria-hidden="true" /> Open the PDF</a><Link href="/book" className="btn btn-ghost">Discuss it with Swapnil</Link></p></div>);
  return (
    <form className="grid gap-5 sm:grid-cols-2" noValidate onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void send({ ...formValues(f), step: "report", token }, f); }}>
      <TextField label="Your name" name="name" autoComplete="name" error={errors.name} />
      <TextField label="Work email" name="email" type="email" autoComplete="email" error={errors.email} />
      {kind === "assessment" ? <><TextField label="Your role" name="job" autoComplete="organization-title" optional error={errors.job} /><SelectField label="Do you decide on spending like this?" name="decision" optional placeholder="Prefer not to say" options={[{ value: "yes", label: "Yes" }, { value: "no", label: "Someone else does" }]} error={errors.decision} /></> : <TextField label="Business name" name="business_name" autoComplete="organization" optional error={errors.business_name} />}
      <TextField label="Mobile number" name="phone" type="tel" autoComplete="tel" optional placeholder="+91" error={errors.phone} className={kind === "assessment" ? "sm:col-span-2" : ""} />
      <div className="flex flex-col gap-3 sm:col-span-2">
        <CheckField name="email_consent">{CONSENT_TEXT.email}</CheckField>
        <CheckField name="whatsapp_consent">{CONSENT_TEXT.whatsapp}</CheckField>
      </div>
      <Honeypot />
      <div className="sm:col-span-2"><button className="btn btn-primary" disabled={sending}>{sending ? "Preparing your report…" : "Send me the full report"}</button>
        {errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}
        <p className="mt-3 text-[14.5px] text-ink-soft">We use your details to send the report and to follow up on it once. Read the <Link href="/privacy" className="tlink">privacy notice</Link>.</p></div>
    </form>
  );
}
