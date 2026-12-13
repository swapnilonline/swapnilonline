"use client";

import { useRouter } from "next/navigation";
import { useRef } from "react";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { track } from "@/lib/client/track";
import { Honeypot, TextField } from "@/components/ui/form";

export default function AuditStart() {
  const router = useRouter(), ref = useRef<HTMLFormElement>(null);
  const { send, errors, state } = useSubmit<{ token: string }>("/api/audit", (d) => router.push(`/website-audit/${d.token}`));
  return (
    <form ref={ref} noValidate className="max-w-[640px]" onSubmit={(e) => { e.preventDefault(); track("audit_started"); void send({ ...formValues(e.currentTarget), step: "start" }, e.currentTarget); }}>
      <div className="flex items-end gap-3 max-sm:flex-col max-sm:items-stretch"><TextField className="grow" label="Your website address" name="url" type="text" inputMode="url" autoComplete="url" autoCapitalize="none" spellCheck={false} placeholder="yourcompany.com" error={errors.url} /><button className={`btn btn-primary shrink-0 ${errors.url ? "sm:mb-[26px]" : ""}`} disabled={state !== "idle"}>{state !== "idle" ? "Starting…" : "Check my website"}</button></div>
      <Honeypot />{errors.form && <p role="alert" tabIndex={-1} className="mt-3 font-medium text-danger">{errors.form}</p>}
      <p className="mt-3 text-[14.5px] text-ink-soft">We open one public page, as any visitor would. Nothing is changed on your website. The address is sent to Google PageSpeed Insights for the speed test.</p>
    </form>
  );
}
