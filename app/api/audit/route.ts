import { z } from "zod";
import { after } from "next/server";
import { attachAudit, auditByToken, runAudit, startAudit } from "@/server/audits";
import { baseUrl } from "@/lib/site";
import { dbEnabled } from "@/server/db";
import { email, fail, ok, phoneOpt, publicPost, req, text } from "@/server/http";
import { takeLead } from "@/server/intake";
import { sendEmail } from "@/server/messaging";
import { track } from "@/server/analytics";
import { UnsafeUrl } from "@/server/safe-fetch";
import { auditPdf } from "@/server/pdf/reports";

export const maxDuration = 90;
const schema = z.discriminatedUnion("step", [
  z.object({ step: z.literal("start"), url: req(300, "Enter your website address") }),
  z.object({ step: z.literal("report"), token: z.string().min(20).max(60), name: req(80, "Enter your name"), business_name: text(120).optional(), email, phone: phoneOpt, email_consent: z.boolean().optional(), whatsapp_consent: z.boolean().optional() }),
]);

export const POST = publicPost("audit", schema, { limit: 6, windowSec: 600 }, async ({ data: d, first, last, ipHash }) => {
  if (!dbEnabled()) return fail({ form: "The audit isn't available right now. Please write to contact@swapnilonline.com with your website address." }, 503);
  if (d.step === "start") {
    try {
      const a = await startAudit(d.url);
      after(async () => { const r = await runAudit(a.id); await track({ name: "audit_completed", props: { ok: r.status === "completed" }, first, last }); });
      return ok({ token: a.token });
    } catch (e) { if (e instanceof UnsafeUrl) return fail({ url: e.message }, 422); throw e; }
  }
  const a = await auditByToken(d.token);
  if (a?.status !== "completed") return fail({ form: "That audit isn't ready" }, 404);
  const t = await takeLead({ entry: "website_audit", first, last, ipHash, emailConsent: d.email_consent, whatsappConsent: d.whatsapp_consent, lead: { name: d.name, business_name: d.business_name, email: d.email, phone: d.phone, website: a.final_url ?? a.url } });
  await attachAudit(d.token, t.id!);
  const { rescoreLead } = await import("@/server/leads");
  await rescoreLead(t.id!);
  const mail = await sendEmail({ key: "audit_delivery", to: d.email, leadId: t.id, attachments: [{ filename: "Website audit.pdf", content: await auditPdf(a) }], vars: { first_name: d.name.split(" ")[0], website: new URL(a.final_url ?? a.url).hostname, report_url: `${baseUrl()}/website-audit/${a.token}` } });
  return ok({ pdf: `/api/reports/audit/${a.token}`, emailed: mail.status === "sent" });
});
