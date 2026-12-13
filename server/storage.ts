import "server-only";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isLocalDb } from "./db";
import { token } from "./crypto";
import { supabaseAdmin, supabaseConfigured } from "./auth/supabase";

const BUCKET = "platform"; // private. Files are only ever served through a route that checks access.
const ROOT = join(process.cwd(), ".data", "uploads");

/** Allowed types, with the first bytes each must have. A file that only claims to be a PNG is refused. */
const TYPES: Record<string, { ext: string; image: boolean; ok: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", image: true, ok: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/png": { ext: "png", image: true, ok: (b) => b.subarray(0, 4).toString("hex") === "89504e47" },
  "image/webp": { ext: "webp", image: true, ok: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  "application/pdf": { ext: "pdf", image: false, ok: (b) => b.subarray(0, 5).toString() === "%PDF-" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: "docx", image: false, ok: (b) => b.subarray(0, 2).toString() === "PK" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: "xlsx", image: false, ok: (b) => b.subarray(0, 2).toString() === "PK" },
};
// Kept under the 4.5 MB request limit that Vercel applies to server functions.
export const MAX_UPLOAD = 4 * 1024 * 1024;
export const ACCEPT_IMAGES = "image/jpeg,image/png,image/webp";
export const ACCEPT_FILES = Object.keys(TYPES).join(",");
export class UploadError extends Error {}

export async function saveFile(file: File, folder: string, imagesOnly = false): Promise<{ key: string; filename: string; mime: string; size: number }> {
  const t = TYPES[file.type];
  if (!t || (imagesOnly && !t.image)) throw new UploadError(imagesOnly ? "Use a JPG, PNG or WebP image" : "Use a JPG, PNG, WebP, PDF, Word or Excel file");
  if (file.size > MAX_UPLOAD) throw new UploadError("The file is larger than 4 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!t.ok(buf)) throw new UploadError("The file's contents don't match its type");
  const key = `${folder}/${token(18)}.${t.ext}`;
  if (supabaseConfigured()) {
    const { error } = await supabaseAdmin().storage.from(BUCKET).upload(key, buf, { contentType: file.type });
    if (error) throw error;
  } else if (isLocalDb()) {
    await mkdir(dirname(join(ROOT, key)), { recursive: true });
    await writeFile(join(ROOT, key), buf);
  } else throw new UploadError("File storage isn't configured");
  return { key, filename: file.name.replace(/[^\w. ()-]/g, "_").slice(-120) || `file.${t.ext}`, mime: file.type, size: file.size };
}

export async function readStored(key: string): Promise<Buffer> {
  if (!/^[\w-]+(\/[\w-]+)*\.\w+$/.test(key)) throw new Error("Bad storage key");
  if (supabaseConfigured()) {
    const { data, error } = await supabaseAdmin().storage.from(BUCKET).download(key);
    if (error) throw error;
    return Buffer.from(await data.arrayBuffer());
  }
  return readFile(join(ROOT, key));
}
export async function removeStored(key: string) {
  if (supabaseConfigured()) await supabaseAdmin().storage.from(BUCKET).remove([key]);
  else await unlink(join(ROOT, key)).catch(() => {});
}
/** Documents open as downloads, images inline. Neither can run as a page on our domain. */
export const fileHeaders = (f: { mime: string; filename: string }, o: { inline?: boolean; cache?: string }) => ({
  "content-type": f.mime, "x-content-type-options": "nosniff", "content-security-policy": "default-src 'none'; sandbox", "cache-control": o.cache ?? "private, no-store",
  "content-disposition": `${o.inline ? "inline" : "attachment"}; filename="${f.filename.replace(/["\\\r\n]/g, "_")}"`,
});
