import { z } from "zod";
import { after } from "next/server";
import { cleanAnswers, DEFINITIONS, questionsOf, score } from "@/lib/assessment";
import { INDUSTRIES, label } from "@/lib/options";
import { baseUrl } from "@/lib/site";
import { dateIST } from "@/lib/format";
import { dbEnabled, query } from "@/server/db";
import { assessmentByToken, attachAssessment, completeAssessment, personalise, startAssessment } from "@/server/assessments";
import { email, fail, ok, phoneOpt, publicPost, req, text } from "@/server/http";
import { takeLead } from "@/server/intake";
import { moveStage } from "@/server/leads";
import { sendEmail, sendWhatsapp } from "@/server/messaging";
import { track } from "@/server/analytics";
import { assessmentPdf } from "@/server/pdf/reports";

const kind = z.enum(["health", "ai_readiness"]);
const schema = z.discriminatedUnion("step", [
  z.object({ step: z.literal("complete"), kind, answers: z.record(z.string().max(40), z.string().max(200)) }),
  z.object({ step: z.literal("report"), token: z.string().min(20).max(60), name: req(80, "Enter your name"), email, phone: phoneOpt, job: text(80).optional(), decision: z.enum(["yes", "no"]).optional(), email_consent: z.boolean().optional(), whatsapp_consent: z.boolean().optional() }),
]);

export const POST = publicPost("assessment", schema, { limit: 20, windowSec: 600 }, async ({ data: d, first, last, ipHash }) => {
  if (d.step === "complete") {
    const def = DEFINITIONS[d.kind];
    if (!dbEnabled()) {
      const { answers, missing } = cleanAnswers(def, d.answers);
      return missing.length ? fail({ form: "Some answers are missing", missing: missing.join(",") }, 422) : ok({ token: null, result: score(def, answers) });
    }
    const { missing } = cleanAnswers(def, d.answers);
    if (missing.length) return fail({ form: "Some answers are missing", missing: missing.join(",") }, 422);
    const token = await startAssessment(d.kind, first, last);
    const r = await completeAssessment(token, d.answers);
    if (!r.ok) return fail({ form: "Some answers are missing" }, 422);
    await track({ name: "assessment_completed", props: { kind: d.kind, band: r.result.band }, first, last });
    after(() => personalise(r.id, r.result, label(INDUSTRIES, r.answers.industry)));
    return ok({ token });
  }

  const a = await assessmentByToken(d.token);
  if (!a?.result) return fail({ form: "We couldn't find that result. Please take the assessment again." }, 404);
  if (d.whatsapp_consent && !d.phone) return fail({ phone: "Add your WhatsApp number, or untick the box" }, 422);
  const x = a.answers, name = d.name;
  const t = await takeLead({
    entry: a.kind === "health" ? "assessment" : "ai_readiness", first, last, ipHash, emailConsent: d.email_consent, whatsappConsent: d.whatsapp_consent, nurture: false,
    lead: { name, email: d.email, phone: d.phone, job_title: d.job, business_name: x.business_name, industry: x.industry, turnover_range: x.turnover, website: x.website_url, marketing_budget: x.budget, timeline: x.timeline, challenge: x.challenge, desired_outcome: label(questionsOf(DEFINITIONS[a.kind]).find((q) => q.id === "desired_outcome")?.options ?? [], x.desired_outcome), is_decision_maker: d.decision ? d.decision === "yes" : undefined },
  });
  if (!(await attachAssessment(d.token, t.id!))) return fail({ form: "This report has already been sent to someone else. Take the assessment again to get your own." }, 409);
  const { rescoreLead } = await import("@/server/leads");
  const { enrol } = await import("@/server/automation");
  if (a.kind === "health") await moveStage(t.id!, "assessment_completed", undefined, { onlyForward: true });
  await rescoreLead(t.id!);
  await query("insert into downloads (assessment_id, lead_id) values ($1,$2)", [a.id, t.id]);

  const url = `${baseUrl()}/assessment/result/${d.token}`, top = a.result.opportunities[0];
  const isHealth = a.kind === "health";
  const mail = await sendEmail({ key: isHealth ? "report_delivery" : "ai_report_delivery", to: d.email, leadId: t.id, attachments: [{ filename: `${isHealth ? "Business health" : "AI readiness"} report ${dateIST(a.completed_at ?? new Date())}.pdf`, content: await assessmentPdf(a) }], vars: { first_name: name.split(" ")[0], score: a.result.total, band: a.result.band, report_url: url, top_priority: top?.title ?? "Keep your current rhythm", top_action: top?.first ?? a.result.plan30[0] } });
  if (d.phone && d.whatsapp_consent) await sendWhatsapp({ key: "wa_report_ready", to: d.phone, leadId: t.id, vars: { first_name: name.split(" ")[0], report_url: url } });
  if (d.email_consent) await enrol(t.id!);
  return ok({ pdf: `/api/reports/assessment/${d.token}`, emailed: mail.status === "sent" });
});
