import { baseUrl } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm, Area, Field, Submit } from "@/components/admin/forms";
import { Empty, Head, Panel, q1, Tag } from "@/components/admin/ui";
import { EMAIL_TEMPLATES } from "@/content/platform/messaging";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { renderEmail } from "@/server/messaging";
import { SAMPLE_VARS } from "@/lib/template-vars";
import { saveEmailTemplate, testEmail } from "../automation/actions";
export const metadata: Metadata = { title: "Email templates" };
type T = { key: string; name: string; category: string; subject: string; body: string };
export default async function Page({ searchParams }: PageProps<"/admin/email-templates">) {
  const s = await requireStaff("automation.read"), w = s.permissions.has("automation.write"), stored = await query<T>("select key, name, category, subject, body from email_templates"), all: T[] = [...stored, ...EMAIL_TEMPLATES.filter((d) => !stored.some((t) => t.key === d.key))];
  const key = q1((await searchParams).key), t = all.find((x) => x.key === key), order = EMAIL_TEMPLATES.map((x) => x.key), sorted = all.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
  const out = t && renderEmail(t.subject, t.body, SAMPLE_VARS, t.category === "marketing" ? "https://swapnilonline.com/unsubscribe" : undefined), tokens = t && [...new Set([...`${t.subject} ${t.body}`.matchAll(/\{\{\s*([a-z0-9_]+)/g)].map((m) => m[1]))];
  return <><Head title="Email templates" /><div className="grid items-start gap-5 lg:grid-cols-[270px_minmax(0,1fr)]">
    <nav aria-label="Templates" className={`rounded-lg border border-line bg-surface p-3 ${t ? "max-lg:hidden" : ""}`}>{["transactional", "marketing"].map((c) => <div key={c} className="mb-3"><p className="px-2 pb-1 text-[13.5px] font-semibold text-ink-soft">{c === "marketing" ? "Marketing, needs consent" : "Service messages"}</p>{sorted.filter((x) => x.category === c).map((x) => <Link key={x.key} href={`/admin/email-templates?key=${x.key}`} aria-current={x.key === key ? "page" : undefined} className={`block rounded-md px-2 py-1.5 text-[15px] no-underline ${x.key === key ? "bg-accent-soft font-semibold text-accent-text" : "text-body hover:bg-surface-2"}`}>{x.name}</Link>)}</div>)}</nav>
    {!t || !out ? <Panel><Empty>Choose a template to read or change it.</Empty></Panel> : <div className="flex min-w-0 flex-col gap-5"><Link className="tlink lg:hidden" href="/admin/email-templates">All templates</Link>
      <Panel title={t.name} action={<Tag s={t.category === "marketing" ? "waiting" : "draft"}>{t.category === "marketing" ? "Marketing" : "Service"}</Tag>}><ActionForm key={t.body} action={saveEmailTemplate}><fieldset disabled={!w} className="flex min-w-0 flex-col gap-4"><input type="hidden" name="key" value={t.key} /><Field label="Subject" name="subject" defaultValue={t.subject} /><Area label="Message" name="body" hint="Markdown: **bold**, [link text](address), and lines starting with - for a list" rows={18} defaultValue={t.body} />{tokens!.length > 0 && <p className="text-[14.5px] text-ink-soft">This template uses {tokens!.map((x) => `{{${x}}}`).join(", ")}. Write {"{{first_name|there}}"} to set a fallback.</p>}<div className="flex flex-wrap gap-2"><Submit>Save</Submit><Submit variant="ghost" name="reset" value="1" confirm="Replace your text with the original?">Restore original</Submit></div></fieldset></ActionForm></Panel>
      <Panel title="Preview with example values"><p className="mb-3 text-ink"><strong>{out.subject}</strong></p><iframe title="Email preview" sandbox="" srcDoc={out.html.replace(`${baseUrl()}/logo.png`, "/logo.png")} className="h-[560px] w-full rounded-md border border-line bg-white" />{w && t.category !== "marketing" && <ActionForm action={testEmail} className="mt-4"><input type="hidden" name="key" value={t.key} /><Submit variant="outline">Send this preview to me</Submit></ActionForm>}</Panel></div>}</div></>;
}
