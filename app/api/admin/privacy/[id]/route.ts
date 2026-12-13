import { actor, staffCan } from "@/server/auth";
import { one } from "@/server/db";
import { audit } from "@/server/log";
import { exportPerson } from "@/server/privacy";
/** The file for an access request. Only after the person has confirmed the address is theirs. */
export async function GET(_: Request, { params }: RouteContext<"/api/admin/privacy/[id]">) {
  const s = await staffCan("settings.write"), { id } = await params, r = s && /^[0-9a-f-]{36}$/.test(id) ? await one<{ email: string }>("select email from data_requests where id = $1 and status = 'identity_verified'", [id]) : null;
  if (!s || !r) return new Response("Not found", { status: 404 });
  await audit(actor(s), "privacy.export", "data_request", id);
  return new Response(JSON.stringify(await exportPerson(r.email), null, 2), { headers: { "content-type": "application/json; charset=utf-8", "content-disposition": 'attachment; filename="personal-data.json"', "cache-control": "no-store" } });
}
