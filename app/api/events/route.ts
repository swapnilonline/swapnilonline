import { z } from "zod";
import { CLIENT_EVENTS, type EventName } from "@/lib/events";
import { track } from "@/server/analytics";
import { ok, publicPost } from "@/server/http";

const schema = z.object({ name: z.enum(CLIENT_EVENTS as [EventName, ...EventName[]]), visitor: z.uuid(), path: z.string().max(200).optional(), props: z.record(z.string(), z.unknown()).optional() });
/** The browser calls this only after the visitor allows analytics. */
export const POST = publicPost("events", schema, { limit: 120, windowSec: 60 }, async ({ data, first, last }) => {
  await track({ name: data.name, visitorId: data.visitor, path: data.path, props: data.props, first, last });
  return ok();
});
