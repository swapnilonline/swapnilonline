import { auditByToken } from "@/server/audits";
import { fail, ok } from "@/server/http";

export async function GET(_r: Request, { params }: { params: Promise<{ token: string }> }) {
  const a = await auditByToken((await params).token);
  return a ? ok({ status: a.status, error: a.error }) : fail({ form: "Not found" }, 404);
}
