"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { actor } from "@/server/auth";
import { one, query } from "@/server/db";
import { audit } from "@/server/log";
import { removeStored, saveFile } from "@/server/storage";
import { refreshSite } from "@/server/admin/content-types";
import { type ActionState, parse, Problem, staff } from "@/server/admin/action";
const id = z.uuid();
export async function upload(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("content.write", "media.upload", async (s) => {
    const file = f.get("file"), alt = String(f.get("alt") ?? "").trim().slice(0, 250); if (!(file instanceof File) || !file.size) throw new Problem("Choose a picture");
    if (alt.length < 3) throw new Problem("Describe the picture", { alt: "Needed for people who can't see it" });
    const x = await saveFile(file, "media", true), m = (await one<{ id: string }>("insert into media_assets (filename, mime, size_bytes, alt, storage_key, is_public, created_by) values ($1,$2,$3,$4,$5,$6,$7) returning id", [x.filename, x.mime, x.size, alt, x.key, f.get("public") === "on", s.userId]))!;
    await audit(actor(s), "media.upload", "media", m.id); revalidatePath("/admin", "layout"); return "Added";
  });
}
export async function saveMedia(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("content.write", "media.save", async (s) => { const d = parse(z.object({ id, alt: z.string().trim().min(3, "Describe the picture").max(250), public: z.string().optional() }), f); await query("update media_assets set alt = $2, is_public = $3 where id = $1", [d.id, d.alt, d.public === "on"]); await audit(actor(s), "media.update", "media", d.id); refreshSite(); return "Saved"; });
}
export async function removeMedia(_: ActionState, f: FormData): Promise<ActionState> {
  return staff("content.approve", "media.delete", async (s) => {
    const { id: i } = parse(z.object({ id }), f), used = await one<{ title: string }>("select title from portfolio_projects where media_id = $1 or logo_media_id = $1 union all select title from case_studies where $1 = any(media_ids) limit 1", [i]);
    if (used) throw new Problem(`Still used by “${used.title}”. Change that first.`);
    const r = await one<{ storage_key: string }>("delete from media_assets where id = $1 returning storage_key", [i]); if (r) await removeStored(r.storage_key); await audit(actor(s), "media.delete", "media", i); revalidatePath("/admin", "layout"); return "Deleted";
  });
}
