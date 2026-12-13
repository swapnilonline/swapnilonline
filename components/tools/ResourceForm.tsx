"use client";
import { useState } from "react";
import { CONSENT_TEXT } from "@/lib/consent-text";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { track } from "@/lib/client/track";
import { CheckField, Honeypot, TextField } from "@/components/ui/form";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import Captcha from "@/components/site/Captcha";

export default function ResourceForm({ slug, title }: { slug: string; title: string }) {
  const [url, setUrl] = useState(""), [mailed, setMailed] = useState(false), { send, errors, sending } = useSubmit<{ url: string; emailed: boolean }>("/api/enquiry", (d) => { setUrl(d.url); setMailed(d.emailed); });
  return (
    <Dialog><DialogTrigger className="btn btn-ghost">Get the PDF<span className="sr-only"> of {title}</span></DialogTrigger>
      <DialogContent title={title} description={url ? (mailed ? "It's ready, and we've emailed you the link." : "It's ready. Open it here and save a copy.") : "Tell us where to send it."}>
        {url ? <a href={url} target="_blank" rel="noreferrer" className="btn btn-primary" onClick={() => track("report_downloaded", { kind: "resource" })}>Open the PDF</a> : (
          <form noValidate className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void send({ ...formValues(e.currentTarget), kind: "resource", resource: slug }, e.currentTarget); }}>
            <TextField label="Your name" name="name" autoComplete="name" error={errors.name} /><TextField label="Work email" name="email" type="email" autoComplete="email" error={errors.email} /><TextField label="Business name" name="business_name" optional autoComplete="organization" error={errors.business_name} />
            <CheckField name="email_consent">{CONSENT_TEXT.email}</CheckField><Honeypot /><Captcha />
            <button className="btn btn-primary" disabled={sending}>{sending ? "Preparing…" : "Send me the PDF"}</button>{errors.form && <p role="alert" tabIndex={-1} className="font-medium text-danger">{errors.form}</p>}
          </form>)}
      </DialogContent></Dialog>
  );
}
