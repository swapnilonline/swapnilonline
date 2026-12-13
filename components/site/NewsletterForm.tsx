"use client";

import { useState } from "react";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { Honeypot } from "@/components/ui/form";
import { CONSENT_TEXT } from "@/lib/consent-text";
import Captcha from "./Captcha";

export default function NewsletterForm() {
  const [done, setDone] = useState(false);
  const { send, errors, sending } = useSubmit("/api/enquiry", () => setDone(true));
  if (done) return <p role="status" className="text-[16px] text-ink">You&rsquo;re on the list. Every email has an unsubscribe link.</p>;
  return (
    <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; void send({ ...formValues(f), kind: "newsletter", email_consent: true }, f); }} noValidate>
      <label htmlFor="newsletter-email" className="text-[15px] text-ink">One useful article a month for business owners</label>
      <div className="flex gap-2">
        <input id="newsletter-email" name="email" type="email" autoComplete="email" required placeholder="you@company.com" className="field" aria-invalid={!!errors.email || undefined} aria-describedby="newsletter-note" />
        <button className="btn btn-primary shrink-0" disabled={sending}>{sending ? "Adding…" : "Subscribe"}</button>
      </div>
      <Honeypot /><Captcha />
      <p id="newsletter-note" role={errors.email || errors.form ? "alert" : undefined} className="text-[14px]">{errors.email || errors.form || CONSENT_TEXT.newsletter}</p>
    </form>
  );
}
