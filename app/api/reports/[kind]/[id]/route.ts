import { getSession, staffCan } from "@/server/auth";
import { assessmentByToken } from "@/server/assessments";
import { auditByToken } from "@/server/audits";
import type { Invoice } from "@/server/billing";
import { getResources } from "@/server/content";
import { verifySig } from "@/server/crypto";
import { one, query, withUser } from "@/server/db";
import { assessmentPdf, auditPdf, invoicePdf, proposalPdf, resourcePdf } from "@/server/pdf/reports";
import { proposalByToken, type Proposal, type ProposalItem } from "@/server/proposals";
import { readSetting } from "@/server/settings";
import { allow } from "@/server/ratelimit";

const UUID = /^[0-9a-f]{8}-[0-9a-f-]{27}$/;

/** Every PDF goes through here. Who may open one depends on the kind: a secret link, a signature, or a signed-in owner. */
export async function GET(request: Request, { params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  const none = () => new Response("Not found", { status: 404 });
  if (!(await allow("pdf", request.headers, 30, 300))) return new Response("Too many requests", { status: 429 });
  const send = (b: Buffer, name: string) => new Response(new Uint8Array(b), { headers: { "content-type": "application/pdf", "content-disposition": `inline; filename="${name}"`, "cache-control": "private, no-store", "x-robots-tag": "noindex", "x-content-type-options": "nosniff" } });

  if (kind === "resource") {
    const r = (await getResources()).find((x) => x.slug === id);
    return r && verifySig("resource", id, new URL(request.url).searchParams.get("s") ?? "") ? send(await resourcePdf(r), `${r.slug}.pdf`) : none();
  }
  if (kind === "assessment") {
    const a = await assessmentByToken(id);
    // The full PDF is what people exchange their email for, so it needs an owner, unless staff are looking.
    return a?.result && (a.lead_id || (await staffCan("crm.read"))) ? send(await assessmentPdf(a), "report.pdf") : none();
  }
  if (kind === "audit") { const a = await auditByToken(id); return a?.status === "completed" && (a.lead_id || (await staffCan("crm.read"))) ? send(await auditPdf(a), "website-audit.pdf") : none(); }
  if (kind === "proposal") {
    if (!UUID.test(id)) { const p = await proposalByToken(id); return p ? send(await proposalPdf(p), `${p.ref}.pdf`) : none(); }
    if (!(await staffCan("crm.read"))) return none();
    const p = await one<Proposal & { business_name: string; lead_name: string }>("select p.*, l.business_name, l.name as lead_name from proposals p join leads l on l.id = p.lead_id where p.id = $1", [id]);
    return p ? send(await proposalPdf({ ...p, items: await query<ProposalItem>("select * from proposal_items where proposal_id = $1 order by position", [id]) }), `${p.ref}.pdf`) : none();
  }
  if (kind === "invoice" && UUID.test(id)) {
    const s = await getSession();
    if (!s) return none();
    // A client's request runs under row-level security, so another client's invoice simply isn't there.
    const visible = s.role === "client" ? (await withUser(s.userId, (t) => t.query("select 1 from invoices where id = $1", [id]))).length > 0 : !!(await staffCan("billing.read"));
    const i = visible && (await one<Invoice & { customer_name: string; billing_address: string | null; gstin: string | null }>("select i.*, c.name as customer_name, c.billing_address, c.gstin from invoices i join customers c on c.id = i.customer_id where i.id = $1", [id]));
    return i ? send(await invoicePdf(i, await readSetting("site")), `${i.ref}.pdf`) : none();
  }
  return none();
}
