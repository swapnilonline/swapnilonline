/* eslint-disable @next/next/no-img-element -- small previews of uploaded pictures, already reduced in size */
import type { Metadata } from "next";
import { ActionForm, Check, Field, Submit } from "@/components/admin/forms";
import { FileField } from "@/components/admin/FileField";
import { Empty, Head, Panel, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { ACCEPT_IMAGES } from "@/server/storage";
import { removeMedia, saveMedia, upload } from "./actions";
export const metadata: Metadata = { title: "Media library" };
export default async function Page() {
  const s = await requireStaff("content.write"), rows = await query<{ id: string; filename: string; alt: string; size_bytes: number; is_public: boolean }>("select id, filename, alt, size_bytes, is_public from media_assets order by created_at desc limit 300");
  return <><Head title="Media library" sub="Pictures for case studies and the portfolio." /><div className="grid items-start gap-5 xl:grid-cols-[320px_1fr]"><Panel title="Add a picture"><ActionForm action={upload} clear className="flex flex-col gap-4"><FileField accept={ACCEPT_IMAGES} hint="JPG, PNG or WebP, up to 4 MB" /><Field label="Description" name="alt" hint="What the picture shows" /><Check name="public">We have permission to show this publicly</Check><div><Submit>Upload</Submit></div></ActionForm></Panel>
    {rows.length === 0 ? <Panel><Empty>No pictures yet.</Empty></Panel> : <ul className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">{rows.map((m) => <li key={m.id} className="overflow-hidden rounded-lg border border-line bg-surface"><img src={`/media/${m.id}`} alt={m.alt} loading="lazy" className="aspect-[4/3] w-full bg-surface-2 object-contain" /><div className="p-4"><div className="flex items-center justify-between gap-3"><p className="truncate text-[14.5px]">{m.filename}, {Math.round(m.size_bytes / 1024)} KB</p><Tag s={m.is_public ? "published" : "draft"}>{m.is_public ? "Public" : "Private"}</Tag></div><ActionForm action={saveMedia} className="mt-3 flex flex-col gap-3"><input type="hidden" name="id" value={m.id} /><Field label="Description" name="alt" defaultValue={m.alt} /><Check name="public" defaultChecked={m.is_public}>Public</Check><div><Submit variant="outline" size="sm">Save</Submit></div></ActionForm>{s.permissions.has("content.approve") && <ActionForm action={removeMedia} className="mt-2"><input type="hidden" name="id" value={m.id} /><Submit variant="ghost" size="sm" confirm="Delete for good?">Delete</Submit></ActionForm>}</div></li>)}</ul>}</div></>;
}
