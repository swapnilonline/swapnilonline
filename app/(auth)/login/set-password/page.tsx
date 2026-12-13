import type { Metadata } from "next";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { setPassword } from "../actions";
export const metadata: Metadata = { title: "Choose a password" };
export default async function Page({ searchParams }: PageProps<"/login/set-password">) {
  const q = await searchParams, token = q.token_hash ? `${q.type === "recovery" ? "recovery" : "invite"}:${q.token_hash}` : String(q.token ?? "");
  if (!token) return <><h1 className="display-md">This link is incomplete.</h1><p className="mt-3">Open the full link from your email, or ask for a new one.</p></>;
  return <><h1 className="display-md">Choose a password</h1><p className="mt-2">At least 12 characters, and one you don&rsquo;t use anywhere else.</p><ActionForm action={setPassword} className="mt-7 flex flex-col gap-5"><input type="hidden" name="token" value={token} /><Field label="New password" name="password" type="password" autoComplete="new-password" /><Field label="The same password again" name="again" type="password" autoComplete="new-password" /><div><Submit>Save password</Submit></div></ActionForm></>;
}
