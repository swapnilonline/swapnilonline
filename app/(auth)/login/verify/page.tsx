import type { Metadata } from "next";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { authAdapter, getSession } from "@/server/auth";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { Button } from "@/components/ui/button";
import { logout, verify } from "../actions";
export const metadata: Metadata = { title: "Two-step sign-in" };
export default async function Page() {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.aal === 2) redirect(s.role === "client" ? "/portal" : "/admin");
  const setup = s.mfaEnrolled ? null : await authAdapter()!.startMfa(s.email);
  return (
    <><h1 className="display-md">{setup ? "Set up two-step sign-in" : "Enter your code"}</h1><p className="mt-2">{setup ? "This account can see customer data, so a password alone isn't enough. Scan this with an authenticator app, then enter the six-digit code it shows." : "Open your authenticator app and enter the six-digit code."}</p>
      {setup && <div className="mt-6"><div className="w-[200px] rounded-md border border-line bg-white p-2" role="img" aria-label="QR code for your authenticator app" dangerouslySetInnerHTML={{ __html: await QRCode.toString(setup.uri, { type: "svg", margin: 1 }) }} /><details className="mt-3 text-[15px]"><summary className="cursor-pointer">Can&rsquo;t scan it?</summary><p className="mt-2">Enter this key by hand: <code className="break-all font-semibold text-ink" data-testid="totp-secret">{setup.secret}</code></p></details></div>}
      <ActionForm action={verify} className="mt-7 flex flex-col gap-5">{setup && <input type="hidden" name="factor" value={setup.factorId} />}<Field label="Six-digit code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={7} autoFocus /><div><Submit>{setup ? "Turn on and continue" : "Continue"}</Submit></div></ActionForm>
      <form action={logout} className="mt-8"><Button type="submit" variant="link">Sign in as someone else</Button></form></>
  );
}
