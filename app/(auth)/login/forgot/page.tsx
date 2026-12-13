import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Field, Submit } from "@/components/admin/forms";
import { forgot } from "../actions";
export const metadata: Metadata = { title: "Reset your password" };
export default function Page() { return <><h1 className="display-md">Reset your password</h1><p className="mt-2">We&rsquo;ll email you a link to set a new one.</p><ActionForm action={forgot} className="mt-7 flex flex-col gap-5"><Field label="Email" name="email" type="email" autoComplete="username" /><div><Submit>Send the link</Submit></div></ActionForm><p className="mt-7"><Link href="/login" className="tlink">Back to sign in</Link></p></>; }
