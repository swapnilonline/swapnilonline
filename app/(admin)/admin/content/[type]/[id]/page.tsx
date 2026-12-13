import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Area, Check, Field, Rows, Select, Submit } from "@/components/admin/forms";
import { MediaPicker } from "@/components/admin/MediaPicker";
import { MarkdownField } from "@/components/admin/MarkdownField";
import { Head, Panel, q1, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { CONTENT, selectOptions, toForm, type F } from "@/server/admin/content-types";
import { requireStaff } from "@/server/auth";
import { one, query } from "@/server/db";
import { deleteContent, saveContent } from "../../actions";
export const metadata: Metadata = { title: "Edit content" };
export default async function Page({ params, searchParams }: PageProps<"/admin/content/[type]/[id]">) {
  const s = await requireStaff("content.write"), { type, id } = await params, t = Object.hasOwn(CONTENT, type) ? CONTENT[type] : null; if (!t) notFound();
  const isNew = id === "new", row = isNew ? {} as Record<string, unknown> : /^[0-9a-f-]{36}$/.test(id) ? await one<Record<string, unknown>>(`select * from ${t.table} where id = $1`, [id]) : null; if (!row) notFound();
  const approve = s.permissions.has("content.approve"), live = row.status === "published", locked = live && !approve, saved = q1((await searchParams).saved);
  const media = t.fields.some((f) => f.type.startsWith("media")) ? await query<{ id: string; filename: string; alt: string }>("select id, filename, alt from media_assets where is_public and mime like 'image/%' order by created_at desc limit 200") : [];
  const opts = Object.fromEntries(await Promise.all(t.fields.filter((f) => f.from).map(async (f) => [f.key, await selectOptions(f.from!)] as const)));
  const input = (f: F) => {
    const v = toForm(f, row), c = { label: f.label, name: f.key, hint: f.hint, className: f.col === "full" ? "sm:col-span-2" : undefined, optional: !f.required };
    switch (f.type) {
      case "area": case "lines": case "jsonlines": case "sections": return <Area key={f.key} {...c} hint={f.hint ?? (f.type === "area" ? undefined : "One per line")} rows={f.rows ?? 5} defaultValue={String(v)} />;
      case "markdown": return <MarkdownField key={f.key} {...c} rows={f.rows ?? 20} defaultValue={String(v)} />;
      case "check": return <div key={f.key} className="self-center"><Check name={f.key} defaultChecked={!!v}>{f.label}</Check></div>;
      case "select": return <Select key={f.key} {...c} options={f.options ?? opts[f.key] ?? []} defaultValue={String(v || (f.required ? f.options?.[0].value : ""))} placeholder="None" />;
      case "rows": return <div key={f.key} className="sm:col-span-2"><Rows name={f.key} label={f.label} hint={f.hint} value={v as never} columns={f.columns!} /></div>;
      case "media": case "medias": return <MediaPicker key={f.key} name={f.key} label={f.label} items={media} value={String(v).split("\n").filter(Boolean)} many={f.type === "medias"} />;
      case "date": return <Field key={f.key} {...c} type="date" defaultValue={String(v)} />;
      default: return <Field key={f.key} {...c} inputMode={f.type === "number" || f.type === "year" ? "decimal" : undefined} defaultValue={String(v)} />;
    }
  };
  return (
    <><Head back={[`/admin/content/${type}`, t.title]} title={isNew ? `New ${t.one}` : String(row[t.titleKey])}>{!isNew && <Tag s={String(row.status)}>{live ? "Live" : "Draft"}</Tag>}{live && t.view && <Button asChild variant="outline"><a href={t.view(String(row.slug ?? ""))} target="_blank">View on the site</a></Button>}</Head>
      {saved && <p role="status" className="mb-5 rounded-md bg-teal-soft p-4 text-teal-text">{saved === "live" ? "Saved and live on the site." : "Draft saved. Visitors can't see it yet."}</p>}{locked && <p className="mb-5 rounded-md bg-warn-soft p-4 text-warn">This is live, so only the owner or an admin can change it.</p>}
      <Panel className="max-w-4xl"><ActionForm action={saveContent}><input type="hidden" name="type" value={type} /><input type="hidden" name="id" value={isNew ? "" : id} /><fieldset disabled={locked} className="grid min-w-0 gap-5 sm:grid-cols-2">
        {t.fields.map(input)}{t.slug && <Field className="sm:col-span-2" label="Web address" name="slug" optional hint={live ? "Locked while it's live" : "Made from the title if you leave it empty"} readOnly={live} defaultValue={String(row.slug ?? "")} />}
        {approve && !live && t.gateText && <div className="rounded-md bg-surface-2/60 p-4 sm:col-span-2"><Check name="confirmed">{t.gateText}</Check></div>}
        <div className="flex flex-wrap gap-2 sm:col-span-2">{live ? <><Submit name="do" value="save">Save and update the site</Submit><Submit variant="outline" name="do" value="unpublish" confirm="Take this off the site?">Take off the site</Submit></> : <>{approve && <Submit name="do" value="publish">Publish</Submit>}<Submit variant={approve ? "outline" : "primary"} name="do" value="save">Save draft</Submit></>}</div></fieldset></ActionForm></Panel>
      {!isNew && !live && approve && <ActionForm action={deleteContent} className="mt-5"><input type="hidden" name="type" value={type} /><input type="hidden" name="id" value={id} /><Submit variant="danger" size="sm" confirm="Delete this draft for good?">Delete draft</Submit></ActionForm>}</>
  );
}
