import { z } from "zod";
import { baseUrl } from "@/lib/site";
import { email, fail, ok, publicPost, text } from "@/server/http";
import { isLocalDb, one } from "@/server/db";
import { sha256, token } from "@/server/crypto";
import { sendEmail } from "@/server/messaging";

const schema = z.object({ type: z.enum(["access", "correction", "deletion"], { message: "Choose one" }), email, details: text(1500).optional() });
export const POST = publicPost("privacy", schema, { limit: 4, windowSec: 3600, captcha: true }, async ({ data }) => {
  const t = token();
  const r = (await one<{ id: string }>("insert into data_requests (type, email, details, verify_token_hash) values ($1,$2,$3,$4) returning id", [data.type, data.email, data.details ?? "", sha256(t)]))!;
  // The reply is the same whether or not we hold data, so the form can't be used to check who is a customer.
  const mail = await sendEmail({ key: "verify_request", to: data.email, vars: { setup_url: `${baseUrl()}/privacy/confirm?r=${r.id}&t=${t}` } });
  // Without the confirmation link the request would wait forever, so say so and give another way.
  if (mail.status !== "sent" && !isLocalDb()) return fail({ form: "We can't send the confirmation email right now. Please write to contact@swapnilonline.com with your request." }, 503);
  return ok();
});
