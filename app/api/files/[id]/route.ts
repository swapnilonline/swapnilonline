import { getSession } from "@/server/auth";
import { one, withUser } from "@/server/db";
import { fileHeaders, readStored } from "@/server/storage";

type Doc = { storage_key: string; filename: string; mime: string };
/** Staff need the customer permission. Clients go through row-level security, so another company's file doesn't exist for them. */
export async function GET(_: Request, { params }: RouteContext<"/api/files/[id]">) {
  const s = await getSession(), { id } = await params, sql = "select storage_key, filename, mime from documents where id = $1";
  const ok = s && !(s.mfaRequired && s.aal < 2) && /^[0-9a-f-]{36}$/.test(id);
  const d = !ok ? null : s.role === "client" ? await withUser(s.userId, (q) => one<Doc>(sql, [id], q)) : s.permissions.has("customers.read") ? await one<Doc>(sql, [id]) : null;
  if (!d) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(await readStored(d.storage_key)), { headers: fileHeaders(d, {}) });
}
