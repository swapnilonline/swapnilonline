import { staffCan } from "@/server/auth";
import { dbEnabled, one } from "@/server/db";
import { fileHeaders, readStored } from "@/server/storage";
/** Pictures marked public are open to everyone. Anything else needs a signed-in content editor. */
export async function GET(_: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params, m = dbEnabled() && /^[0-9a-f-]{36}$/.test(id) ? await one<{ storage_key: string; filename: string; mime: string; is_public: boolean }>("select storage_key, filename, mime, is_public from media_assets where id = $1", [id]) : null;
  if (!m || (!m.is_public && !(await staffCan("content.write")))) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(await readStored(m.storage_key)), { headers: fileHeaders(m, { inline: m.mime.startsWith("image/"), cache: m.is_public ? "public, max-age=3600, stale-while-revalidate=86400" : undefined }) });
}
