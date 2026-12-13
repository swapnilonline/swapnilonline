import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { authAdapter, getSession } from "@/server/auth";
import { isLocalDb } from "@/server/db";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { login } from "./actions";
export const metadata: Metadata = { title: "Sign in" };
export default async function Page({ searchParams }: PageProps<"/login">) {
  const q = await searchParams, s = await getSession();
  if (s) redirect(s.role === "client" ? "/portal" : "/admin");
  if (!authAdapter()) return <><h1 className="display-md">Sign-in isn&rsquo;t open yet.</h1><p className="mt-4">The client portal hasn&rsquo;t been connected on this website. Write to <a className="tlink" href="mailto:contact@swapnilonline.com">contact@swapnilonline.com</a> if you need something from us.</p></>;
  return (
    <><h1 className="display-md">Sign in</h1><p className="mt-2">For clients and the Shiwalay Digital team.</p>
      {q.set && <p role="status" className="mt-5 font-medium text-teal">Your password is set. You can sign in now.</p>}
      <ActionForm action={login} className="mt-7 flex flex-col gap-5"><input type="hidden" name="next" value={String(q.next ?? "")} /><Field label="Email" name="email" type="email" autoComplete="username" /><Field label="Password" name="password" type="password" autoComplete="current-password" /><div className="flex items-center justify-between"><Submit>Sign in</Submit><Link href="/login/forgot" className="tlink text-[15px]">Forgot your password?</Link></div></ActionForm>
      {isLocalDb() && <p className="mt-8 rounded-md bg-warn-soft p-4 text-[14.5px] text-warn">Local development. Test accounts are in <code>db/local/dev-accounts.json</code>.</p>}</>
  );
}
