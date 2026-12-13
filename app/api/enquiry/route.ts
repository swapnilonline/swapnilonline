import { z } from "zod";
import { BUDGET, CHALLENGES, INDUSTRIES, SERVICE_INTEREST, TIMELINE, values } from "@/lib/options";
import { baseUrl } from "@/lib/site";
import { email, fail, ok, opt, phoneOpt, publicPost, req, text } from "@/server/http";
import { takeLead } from "@/server/intake";
import { sendEmail } from "@/server/messaging";
import { getResources } from "@/server/content";
import { dbEnabled, query } from "@/server/db";
import { sign } from "@/server/crypto";

const consent = { email_consent: z.boolean().optional(), whatsapp_consent: z.boolean().optional() };
const schema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("newsletter"), email, email_consent: z.literal(true) }),
  z.object({ kind: z.literal("contact"), name: req(80, "Enter your name"), business_name: text(120).optional(), email, phone: phoneOpt, industry: opt(values(INDUSTRIES)).optional(), service: opt(values(SERVICE_INTEREST)).optional(), message: req(2000, "Tell me a little about your business"), ...consent }),
  z.object({ kind: z.literal("calculator"), name: req(80, "Enter your name"), business_name: text(120).optional(), email, phone: phoneOpt, challenge: opt(values(CHALLENGES)).optional(), marketing_budget: opt(values(BUDGET)).optional(), timeline: opt(values(TIMELINE)).optional(), summary: text(600).optional(), ...consent }),
  z.object({ kind: z.literal("resource"), resource: z.string().regex(/^[a-z0-9-]{3,80}$/), name: req(80, "Enter your name"), business_name: text(120).optional(), email, ...consent }),
]);

export const POST = publicPost("enquiry", schema, { limit: 8, windowSec: 600, captcha: true }, async ({ data: d, first, last, ipHash }) => {
  const common = { first, last, ipHash, emailConsent: d.email_consent, whatsappConsent: "whatsapp_consent" in d ? d.whatsapp_consent : false };
  const undelivered = () => fail({ form: "We can't receive this form right now. Please write to contact@swapnilonline.com or use WhatsApp." }, 503);

  if (d.kind === "resource") {
    const r = (await getResources()).find((x) => x.slug === d.resource);
    if (!r) return fail({ form: "That resource isn't available any more" }, 404);
    const t = await takeLead({ ...common, entry: "resource", lead: { name: d.name, business_name: d.business_name, email: d.email }, detail: r.title });
    const url = `/api/reports/resource/${r.slug}?s=${sign("resource", r.slug)}`;
    let emailed = false;
    if (t.id) {
      await query("insert into downloads (resource_id, lead_id) select id, $2 from resources where slug = $1", [r.slug, t.id]);
      const mail = await sendEmail({ key: "resource_delivery", to: d.email, leadId: t.id, vars: { first_name: d.name.split(" ")[0], resource_title: r.title, report_url: `${baseUrl()}${url}` } });
      emailed = mail.status === "sent";
    }
    return ok({ url, emailed });
  }
  if (d.kind === "newsletter") { const t = await takeLead({ ...common, entry: "newsletter", lead: { email: d.email }, nurture: false }); return t.delivered ? ok() : undelivered(); }

  const t = await takeLead({
    ...common, entry: d.kind === "contact" ? "contact" : "calculator", detail: d.kind === "contact" ? d.message : d.summary,
    lead: { name: d.name, business_name: d.business_name, email: d.email, phone: d.phone, ...(d.kind === "contact" ? { industry: d.industry, service_interest: d.service ? [d.service] : undefined } : { challenge: d.challenge, marketing_budget: d.marketing_budget, timeline: d.timeline }) },
  });
  if (!t.delivered) return undelivered();
  if (t.id && dbEnabled()) await sendEmail({ key: "enquiry_received", to: d.email, leadId: t.id, vars: { first_name: d.name.split(" ")[0] } });
  return ok({ next: "/thank-you" });
});
