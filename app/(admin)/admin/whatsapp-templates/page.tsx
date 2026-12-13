import type { Metadata } from "next";
import { ActionForm, Area, Field, Select, Submit } from "@/components/admin/forms";
import { Head, Panel, Tag } from "@/components/admin/ui";
import { requireStaff } from "@/server/auth";
import { query } from "@/server/db";
import { saveWhatsapp } from "../automation/actions";
export const metadata: Metadata = { title: "WhatsApp templates" };
export default async function Page() {
  const s = await requireStaff("automation.read"), w = s.permissions.has("automation.write"), rows = await query<{ id: string; name: string; provider_name: string; language: string; category: string; body: string; approval: string }>("select * from whatsapp_templates order by category desc, name");
  return <><Head title="WhatsApp templates" sub="WhatsApp must approve each template in Meta Business Manager before it can be sent. Record its decision here." /><div className="grid items-start gap-5 xl:grid-cols-2">{rows.map((t) => <Panel key={t.id} title={t.name} action={<Tag s={t.approval} />}><ActionForm action={saveWhatsapp}><fieldset disabled={!w} className="grid min-w-0 gap-4 sm:grid-cols-2"><input type="hidden" name="id" value={t.id} /><Area className="sm:col-span-2" label="Message" name="body" rows={4} hint="Must match the approved text exactly" defaultValue={t.body} /><Field label="Name" name="name" defaultValue={t.name} /><Field label="Name in Meta" name="provider_name" defaultValue={t.provider_name} /><Field label="Language code" name="language" defaultValue={t.language} /><Select label="Category" name="category" defaultValue={t.category} options={[{ value: "utility", label: "Utility" }, { value: "marketing", label: "Marketing" }]} /><Select label="WhatsApp's decision" name="approval" defaultValue={t.approval} options={[{ value: "not_submitted", label: "Not submitted" }, { value: "pending", label: "Pending" }, { value: "approved", label: "Approved" }, { value: "rejected", label: "Rejected" }]} /><div className="self-end"><Submit>Save</Submit></div></fieldset></ActionForm></Panel>)}</div></>;
}
