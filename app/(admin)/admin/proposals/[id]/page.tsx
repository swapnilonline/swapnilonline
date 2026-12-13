import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm, Area, Field, Rows, Submit } from "@/components/admin/forms";
import { Facts, Head, Panel, Sample, Tag } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { requireStaff } from "@/server/auth";
import { one, query } from "@/server/db";
import { aiReady } from "@/server/integrations/providers";
import { PROPOSAL_SECTIONS, type Proposal, type ProposalItem } from "@/server/proposals";
import { baseUrl } from "@/lib/site";
import { dateTime, inr } from "@/lib/format";
import { aiDraft, approve, removeDraft, save, send, toCustomer } from "../actions";
export const metadata: Metadata = { title: "Proposal" };
export default async function Page({ params }: PageProps<"/admin/proposals/[id]">) {
  const s = await requireStaff("crm.read"), { id } = await params;
  const p = /^[0-9a-f-]{36}$/.test(id) ? await one<Proposal & { lead: string; is_sample: boolean; approver: string | null }>("select p.*, coalesce(nullif(l.business_name,''), l.name) as lead, l.is_sample, u.full_name as approver from proposals p join leads l on l.id = p.lead_id left join users u on u.id = p.approved_by where p.id = $1", [id]) : null;
  if (!p) notFound();
  const items = await query<ProposalItem>("select description, kind, quantity, unit_price, package_id from proposal_items where proposal_id = $1 order by position", [id]), editable = ["draft", "approved", "negotiation"].includes(p.status) && s.permissions.has("proposals.write"), live = !["draft", "approved"].includes(p.status);
  const blanks = PROPOSAL_SECTIONS.filter(([k]) => /\[[A-Z][^\]]*\]/.test(p.content[k] ?? ""));
  return (
    <><Head back={["/admin/proposals", "Proposals"]} title={p.title} sub={<><Link className="tlink" href={`/admin/leads/${p.lead_id}`}>{p.lead}</Link>, {p.ref}<Sample on={p.is_sample} /></>}><Tag s={p.status} /><Button asChild variant="outline"><a href={`/api/reports/proposal/${p.id}`} target="_blank">Preview PDF</a></Button>{live && <Button asChild variant="outline"><a href={`/proposal/${p.token}`} target="_blank">Client&rsquo;s page</a></Button>}</Head>
      <div className="grid items-start gap-5 xl:grid-cols-[1.8fr_1fr]">
        <Panel><ActionForm action={save} className="flex flex-col gap-6"><input type="hidden" name="id" value={id} /><fieldset disabled={!editable} className="flex min-w-0 flex-col gap-6">
          <Field label="Title" name="title" defaultValue={p.title} /><div className="grid grid-cols-2 gap-4"><Field label="Valid until" name="valid_until" type="date" defaultValue={p.valid_until ?? ""} /><Field label="GST %" name="gst_rate" inputMode="decimal" defaultValue={p.gst_rate} /></div>
          <Rows key={JSON.stringify(items)} name="items" label="Investment" add="Add an item" hint="Prices are in rupees, before GST" value={items.map((i) => ({ ...i, package_id: i.package_id ?? "" })) as never} blank={{ description: "", kind: "one_time", quantity: 1, unit_price: 0, package_id: "" }} columns={[{ key: "description", label: "Item", width: "3 1 240px" }, { key: "kind", label: "Charged", type: "select", options: [{ value: "one_time", label: "Once" }, { value: "monthly", label: "Monthly" }], width: "1 1 110px" }, { key: "quantity", label: "Quantity", type: "number", width: "0 1 80px" }, { key: "unit_price", label: "Price", type: "number", width: "1 1 110px" }]} />
          {PROPOSAL_SECTIONS.map(([k, t]) => <Area key={k + (p.content[k] ?? "").length} label={t} name={`c_${k}`} optional defaultValue={p.content[k] ?? ""} rows={Math.min(14, Math.max(3, Math.ceil((p.content[k] ?? "").length / 85) + 2))} />)}
          {editable ? <div><Submit>{p.status === "draft" ? "Save draft" : "Save and return to draft"}</Submit>{p.status !== "draft" && <p className="mt-2 text-[14.5px] text-ink-soft">Any change needs a fresh approval before the client sees it.</p>}</div> : <p className="text-ink-soft">This version can&rsquo;t be edited.</p>}</fieldset></ActionForm></Panel>
        <div className="flex flex-col gap-5 xl:sticky xl:top-20">
          <Panel title="Next step">
            {p.status === "draft" && <>{blanks.length > 0 && <p className="mb-4 rounded-md bg-warn-soft p-3 text-[15px] text-warn">Text in [square brackets] still needs your input: {blanks.map(([, t]) => t.toLowerCase()).join(", ")}.</p>}{s.permissions.has("proposals.approve") ? <ActionForm action={approve}><input type="hidden" name="id" value={id} /><p className="mb-3">Read the PDF first. Approval records your name and the time.</p><Submit confirm="Have you read all of it?">Approve proposal</Submit></ActionForm> : <p>Ask the owner or an admin to approve this.</p>}</>}
            {p.status === "approved" && (s.permissions.has("proposals.approve") ? <ActionForm action={send}><input type="hidden" name="id" value={id} /><p className="mb-3">Approved by {p.approver}. Sending opens the private link and emails it to the client.</p><Submit confirm={`Send to ${p.lead}?`}>Send proposal</Submit></ActionForm> : <p>Approved. The owner or an admin can send it.</p>)}
            {["sent", "viewed"].includes(p.status) && <p>Waiting for the client&rsquo;s decision.</p>}{p.status === "negotiation" && <p>The client asked for changes. Their comments are in the <Link className="tlink" href={`/admin/leads/${p.lead_id}`}>lead&rsquo;s notes</Link>.</p>}
            {p.status === "accepted" && s.permissions.has("customers.write") && <ActionForm action={toCustomer}><input type="hidden" name="lead" value={p.lead_id} /><p className="mb-3">Accepted by {p.decided_by}. This creates the customer, project, subscriptions and a draft first invoice.</p><Submit>Start onboarding</Submit></ActionForm>}
            {["declined", "expired"].includes(p.status) && <p>This proposal is closed.</p>}
          </Panel>
          <Panel title="Totals before GST"><Facts items={[["One-time", inr(p.one_time_total)], ["Every month", inr(p.monthly_total)]]} /></Panel>
          <Panel title="Record"><Facts cols="" items={[["Created", dateTime(p.created_at)], ["AI helped with the draft", p.ai_assisted ? "Yes" : "No"], ["Approved", p.approved_at && `${dateTime(p.approved_at)} by ${p.approver ?? "a former team member"}`], ["Sent", p.sent_at && dateTime(p.sent_at)], ["Opened", p.viewed_at && dateTime(p.viewed_at)], ["Decided", p.decided_at && `${dateTime(p.decided_at)} by ${p.decided_by}`], ["Private link", live && <code className="text-[13px]">{baseUrl()}/proposal/{p.token}</code>]]} /></Panel>
          {p.status === "draft" && editable && <Panel title="Draft with AI"><p className="mb-3">{aiReady() ? "Writes the text sections from the lead's record. It can't set prices, and you still approve the result." : "No AI provider is connected. The draft above was filled in from the lead's record by fixed rules."}</p>{aiReady() && <ActionForm action={aiDraft}><input type="hidden" name="id" value={id} /><Submit variant="outline" confirm="Replace the current text?">Draft the text</Submit></ActionForm>}</Panel>}
          {p.status === "draft" && editable && <ActionForm action={removeDraft}><input type="hidden" name="id" value={id} /><Submit variant="danger" size="sm" confirm="Delete this draft?">Delete draft</Submit></ActionForm>}
        </div></div></>
  );
}
