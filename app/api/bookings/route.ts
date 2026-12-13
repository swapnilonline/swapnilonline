import { z } from "zod";
import { BUDGET, TIMELINE, values } from "@/lib/options";
import { createBooking, SlotTaken } from "@/server/booking";
import { dbEnabled, one } from "@/server/db";
import { email, fail, ok, opt, phoneOpt, publicPost, req, text } from "@/server/http";
import { takeLead } from "@/server/intake";
import { track } from "@/server/analytics";

const schema = z.object({
  type: z.enum(["discovery", "strategy", "corporate"]), starts_at: z.iso.datetime().optional(), timezone: z.string().max(60).default("Asia/Kolkata"),
  name: req(80, "Enter your name"), business_name: req(120, "Enter your business name"), email, phone: phoneOpt,
  company_does: req(500, "Tell me what your company does"), challenge_text: req(800, "Describe the main challenge"), result_text: req(800, "Describe the result you want"),
  marketing_budget: opt(values(BUDGET)), timeline: opt(values(TIMELINE)), decision_maker: z.enum(["yes", "no"], { message: "Choose one" }), plan: text(40).optional(),
  email_consent: z.boolean().optional(), whatsapp_consent: z.boolean().optional(),
}).refine((d) => d.type === "corporate" || d.starts_at, { path: ["starts_at"], message: "Choose a time" });

export const POST = publicPost("booking", schema, { limit: 8, windowSec: 900, captcha: true }, async ({ data: d, first, last, ipHash }) => {
  const answers = { company_does: d.company_does, challenge: d.challenge_text, result: d.result_text, ...(d.plan ? { plan: d.plan } : {}) };
  const t = await takeLead({
    entry: "booking", first, last, ipHash, emailConsent: d.email_consent, whatsappConsent: d.whatsapp_consent, nurture: false, detail: d.challenge_text,
    lead: { name: d.name, business_name: d.business_name, email: d.email, phone: d.phone, marketing_budget: d.marketing_budget, timeline: d.timeline, is_decision_maker: d.decision_maker === "yes", desired_outcome: d.result_text, service_interest: ["digital-business-consulting"] },
  });
  if (!dbEnabled()) return t.delivered ? ok({ next: "/thank-you?for=request" }) : fail({ form: "Online booking isn't available right now. Please write to contact@swapnilonline.com." }, 503);
  try {
    const a = await createBooking({ type: d.type, leadId: t.id!, startsAt: d.starts_at ? new Date(d.starts_at) : undefined, timezone: d.timezone, answers });
    await track({ name: "consultation_booked", props: { type: d.type }, leadId: t.id, first, last });
    if (a.status === "pending_payment") { const p = await one<{ url: string }>("select url from payments where appointment_id = $1 order by created_at desc limit 1", [a.id]); return ok({ next: p!.url, external: true }); }
    return ok({ next: a.status === "requested" ? "/thank-you?for=request" : `/book/manage/${a.token}?new=1` });
  } catch (e) { if (e instanceof SlotTaken) return fail({ starts_at: "That time has just been taken. Please choose another." }, 409); throw e; }
});
