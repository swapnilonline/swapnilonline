import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { dbEnabled, one } from "@/server/db";
import { sha256 } from "@/server/crypto";
import { audit, notify } from "@/server/log";
import { PageHead } from "@/components/site/blocks";

export const metadata: Metadata = { title: "Confirm your request", robots: { index: false } };
// Opening the link isn't enough: mail scanners open links too. The person presses a button.
async function confirm(f: FormData) {
  "use server";
  const r = String(f.get("r")), t = String(f.get("t"));
  if (!/^[0-9a-f-]{36}$/.test(r)) redirect("/privacy");
  const row = await one<{ id: string; type: string }>("update data_requests set status = 'identity_verified', verify_token_hash = null where id = $1 and verify_token_hash = $2 and status = 'received' and created_at > now() - interval '7 days' returning id, type", [r, sha256(t)]);
  if (row) { await audit({ id: null, label: "data subject" }, "privacy.verified", "data_request", row.id); await notify("privacy", `Privacy request to handle: ${row.type}`, "The person has confirmed their email address.", "/admin/settings/privacy"); }
  redirect(`/privacy/confirm?done=${row ? 1 : 0}`);
}
export default async function Page({ searchParams }: PageProps<"/privacy/confirm">) {
  const q = await searchParams;
  if (q.done === "1") return <PageHead crumbs={[["Privacy", "/privacy"], ["Confirm"]]} title="Confirmed. We'll take it from here." lede="We'll write to you when it's done." />;
  if (q.done === "0" || !q.r || !dbEnabled()) return <PageHead crumbs={[["Privacy", "/privacy"], ["Confirm"]]} title="This link has expired." lede="Links work once, for seven days. Please send the request again from the privacy page." />;
  return <PageHead crumbs={[["Privacy", "/privacy"], ["Confirm"]]} title="Is this your request?" lede="Press the button to confirm that you asked us about your personal data."><form action={confirm}><input type="hidden" name="r" value={String(q.r)} /><input type="hidden" name="t" value={String(q.t)} /><button className="btn btn-primary">Yes, go ahead</button></form></PageHead>;
}
