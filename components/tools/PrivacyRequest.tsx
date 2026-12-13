"use client";
import { useState } from "react";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { Honeypot, SelectField, TextArea, TextField } from "@/components/ui/form";
import Captcha from "@/components/site/Captcha";
export default function PrivacyRequest() {
  const [done, setDone] = useState(false), { send, errors, sending } = useSubmit("/api/privacy-request", () => setDone(true));
  if (done) return <p role="status"><strong>Check your email.</strong> Open the link we send to confirm that the request is yours. We act on it after that.</p>;
  return (
    <form noValidate className="not-prose flex max-w-[520px] flex-col gap-5 font-body" onSubmit={(e) => { e.preventDefault(); void send(formValues(e.currentTarget), e.currentTarget); }}>
      <SelectField label="What would you like us to do?" name="type" options={[{ value: "access", label: "Send me a copy of my data" }, { value: "correction", label: "Correct my data" }, { value: "deletion", label: "Delete my data" }]} error={errors.type} />
      <TextField label="The email address you used with us" name="email" type="email" autoComplete="email" error={errors.email} />
      <TextArea label="Anything that helps us find or correct it" name="details" optional rows={3} maxLength={1500} error={errors.details} />
      <div><Honeypot /><Captcha /><button className="btn btn-primary" disabled={sending}>{sending ? "Sending…" : "Send the request"}</button>{errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}</div>
    </form>
  );
}
