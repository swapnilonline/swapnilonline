import { z } from "zod";
import { answer } from "@/server/assistant";
import { dbEnabled, json, one, query } from "@/server/db";
import { token as newToken } from "@/server/crypto";
import { fail, ok, publicPost, req } from "@/server/http";
import { getSetting } from "@/server/settings";

type M = { role: "user" | "assistant"; content: string };
const schema = z.object({ message: req(500, "Type a question"), token: z.string().max(60).nullish() });
export const POST = publicPost("assistant", schema, { limit: 25, windowSec: 600 }, async ({ data }) => {
  if (!(await getSetting("assistant")).enabled) return fail({ form: "The assistant is switched off. Please use the contact page." }, 503);
  // History comes from our own record, so a visitor can't write words into the assistant's mouth.
  const c = data.token && dbEnabled() ? await one<{ id: string; messages: M[] }>("select id, messages from assistant_conversations where token = $1", [data.token]) : null;
  const reply = await answer(data.message, c?.messages ?? []);
  let token = c ? data.token : null;
  if (dbEnabled()) {
    const add = json([{ role: "user", content: data.message }, { role: "assistant", content: reply.text }]);
    if (c) await query("update assistant_conversations set messages = messages || $2::jsonb, escalated = escalated or $3 where id = $1 and jsonb_array_length(messages) < 80", [c.id, add, reply.escalate]);
    else { token = newToken(); await query("insert into assistant_conversations (token, messages, escalated) values ($1,$2,$3)", [token, add, reply.escalate]); }
  }
  return ok({ reply, token });
});
