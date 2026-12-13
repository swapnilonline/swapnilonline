import { z } from "zod";
import { cancelBooking, reschedule, SlotTaken } from "@/server/booking";
import { fail, ok, publicPost } from "@/server/http";

const schema = z.discriminatedUnion("action", [z.object({ action: z.literal("cancel") }), z.object({ action: z.literal("reschedule"), starts_at: z.iso.datetime() })]);
/** The long random token in the link is the permission. */
export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return publicPost("booking-manage", schema, { limit: 15, windowSec: 600 }, async ({ data }) => {
    if (data.action === "cancel") return (await cancelBooking({ token })) ? ok() : fail({ form: "This meeting can't be cancelled" }, 409);
    try { await reschedule(token, new Date(data.starts_at)); return ok(); } catch (e) { return fail({ form: e instanceof SlotTaken ? "That time has just been taken. Please choose another." : e instanceof Error ? e.message : "Couldn't move the meeting" }, 409); }
  })(request);
}
