import { z } from "zod";
import { decideProposal } from "@/server/proposals";
import { fail, ok, publicPost, req, text } from "@/server/http";

const schema = z.object({ decision: z.enum(["accept", "changes", "decline"]), name: req(80, "Enter your full name"), message: text(2000).optional(), agree: z.boolean().optional() })
  .refine((d) => d.decision !== "accept" || d.agree, { path: ["agree"], message: "Please confirm that you can accept on behalf of the business" })
  .refine((d) => d.decision !== "changes" || (d.message?.length ?? 0) > 4, { path: ["message"], message: "Tell me what you'd like changed" });
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return publicPost("proposal", schema, { limit: 10, windowSec: 600 }, async ({ data }) => ((await decideProposal(token, data)) ? ok() : fail({ form: "This proposal has already been decided or has expired. Please get in touch." }, 409)))(request);
}
