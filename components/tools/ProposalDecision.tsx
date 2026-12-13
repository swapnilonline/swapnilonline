"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formValues, useSubmit } from "@/lib/client/use-submit";
import { CheckField, Honeypot, TextArea, TextField } from "@/components/ui/form";

const D = { accept: { b: "Accept this proposal", h: "Accept the proposal", s: "Confirm acceptance" }, changes: { b: "Ask for a change", h: "What would you like changed?", s: "Send my comments" }, decline: { b: "Decline", h: "Decline the proposal", s: "Confirm" } } as const;
export default function ProposalDecision({ token }: { token: string }) {
  const [d, setD] = useState<keyof typeof D | null>(null), router = useRouter();
  const { send, errors, sending } = useSubmit(`/api/proposals/${token}`, () => router.refresh());
  if (!d) return <p className="flex flex-wrap gap-3"><button className="btn btn-primary" onClick={() => setD("accept")}>{D.accept.b}</button><button className="btn btn-ghost" onClick={() => setD("changes")}>{D.changes.b}</button><button className="btn btn-ghost" onClick={() => setD("decline")}>{D.decline.b}</button></p>;
  return (
    <form noValidate className="flex max-w-[560px] flex-col gap-5" onSubmit={(e) => { e.preventDefault(); void send({ ...formValues(e.currentTarget), decision: d }, e.currentTarget); }}>
      <h2 className="display-md">{D[d].h}</h2>
      {d !== "accept" && <TextArea label={d === "changes" ? "Your comments" : "Reason"} name="message" optional={d === "decline"} maxLength={2000} error={errors.message} autoFocus />}
      <TextField label="Your full name" name="name" autoComplete="name" error={errors.name} />
      {d === "accept" && <CheckField name="agree" error={errors.agree}>I have read this proposal and can accept it on behalf of the business. We&rsquo;ll follow up with the invoice and onboarding steps.</CheckField>}
      <Honeypot />
      <p className="flex flex-wrap gap-3"><button className="btn btn-primary" disabled={sending}>{sending ? "Sending…" : D[d].s}</button><button type="button" className="btn btn-ghost" onClick={() => setD(null)}>Back</button></p>
      {errors.form && <p role="alert" tabIndex={-1} className="font-medium text-danger">{errors.form}</p>}
    </form>
  );
}
