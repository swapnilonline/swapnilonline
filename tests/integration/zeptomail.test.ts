import { createHmac } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { one, query } from "@/server/db";
import { recordConsent, suppressionOf } from "@/server/consent";
import { emailProvider, verifyZepto } from "@/server/integrations/providers";
import { sendEmail } from "@/server/messaging";
import { upsertLead } from "@/server/leads";
import { parseAddress, zeptoUrl } from "@/lib/zeptomail";
import { POST } from "@/app/api/webhooks/zeptomail/route";

let calls: { url: string; headers: Record<string, string>; body: Record<string, unknown> }[] = [], n = 0;
beforeEach(() => {
  calls = [];
  for (const [k, v] of Object.entries({ OUTBOUND_ENABLED: "true", ZEPTOMAIL_TOKEN: "Zoho-enczapikey test-token", EMAIL_FROM: "Swapnil Shiwalay <contact@swapnilonline.example>", EMAIL_REPLY_TO: "", ZEPTOMAIL_WEBHOOK_SECRET: "agent-key", RESEND_API_KEY: "", LEAD_TO_EMAIL: "" })) vi.stubEnv(k, v);
  vi.stubGlobal("fetch", async (url: string, o: { headers: Record<string, string>; body: string }) => { calls.push({ url, headers: o.headers, body: JSON.parse(o.body) }); return new Response(JSON.stringify(url.includes("resend") ? { id: "re-1" } : { data: [{ code: "EM_104" }], message: "OK", request_id: `req-${++n}` }), { status: 201 }); });
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

const sign = (body: string, ts = Date.now(), key = "agent-key") => `ts=${ts};s=${encodeURIComponent(createHmac("sha256", key).update(body).digest("base64"))};s-algorithm=HmacSHA256`;
const hook = (o: object, signature?: string) => { const body = JSON.stringify(o); return POST(new Request("https://x.example/api/webhooks/zeptomail", { method: "POST", body, headers: { "producer-signature": signature ?? sign(body) } })); };
const event = (name: string, id: string, hookId: string) => ({ event_name: [name], event_message: [{ request_id: id, event_data: [{ object: name, details: [{ reason: "x" }] }] }], webhook_request_id: hookId });

describe("ZeptoMail", () => {
  it("sends a confirmation in the documented format, without link tracking", async () => {
    expect((await sendEmail({ key: "enquiry_received", to: "zepto-a@example.test", vars: { first_name: "Asha" }, attachments: [{ filename: "a.pdf", content: Buffer.from("x") }] })).status).toBe("sent");
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("https://cpaas.zoho.in/v1.1/email");
    expect(calls[0].headers.authorization).toBe("Zoho-enczapikey test-token");
    expect(calls[0].body).toMatchObject({ from: { address: "contact@swapnilonline.example", name: "Swapnil Shiwalay" }, to: [{ email_address: { address: "zepto-a@example.test" } }], track_clicks: false, attachments: [{ name: "a.pdf", mime_type: "application/pdf", content: "eA==" }] });
    expect(await one("select status, provider_id from message_logs where address = 'zepto-a@example.test'")).toMatchObject({ status: "sent", provider_id: `req-${n}` });
  });
  it("never sends marketing email, even to someone who agreed to it", async () => {
    const { id } = await upsertLead({ name: "Asha", email: "zepto-m@example.test" }, { entry: "contact" }); calls = [];
    await recordConsent({ leadId: id, channel: "email", address: "zepto-m@example.test", status: "granted", source: "test" });
    expect((await sendEmail({ key: "nurture_intro", to: "zepto-m@example.test", leadId: id })).status).toBe("simulated");
    expect(calls).toHaveLength(0);
    vi.stubEnv("RESEND_API_KEY", "re_test");
    expect(emailProvider("marketing")).toBe("resend");
    expect(emailProvider("transactional")).toBe("zeptomail");
  });
  it("stays silent until outbound is switched on", () => { vi.stubEnv("OUTBOUND_ENABLED", "false"); expect(emailProvider("transactional")).toBeNull(); });
  it("sends the key only to ZeptoMail's own addresses", () => {
    vi.stubEnv("ZEPTOMAIL_HOST", "api.zeptomail.com"); expect(zeptoUrl()).toBe("https://api.zeptomail.com/v1.1/email");
    for (const bad of ["evil.example", "api.zeptomail.com.evil.example", "cpaas.zoho.in/x"]) { vi.stubEnv("ZEPTOMAIL_HOST", bad); expect(() => zeptoUrl()).toThrow(); }
    expect(parseAddress("a@b.example")).toEqual({ address: "a@b.example" });
  });
  it("accepts only fresh, correctly signed news", async () => {
    const h = (s: string) => new Headers({ "producer-signature": s });
    expect(verifyZepto(h(sign("{}")), "{}")).toBe(true);
    expect(verifyZepto(h(sign("{}")), "{} ")).toBe(false);
    expect(verifyZepto(h(sign("{}", Date.now() - 3_600_000)), "{}")).toBe(false);
    expect(verifyZepto(h(sign("{}", Date.now(), "other")), "{}")).toBe(false);
    expect(verifyZepto(h(sign("{}").replace("HmacSHA256", "none")), "{}")).toBe(false);
    expect(verifyZepto(h(""), "{}")).toBe(false);
    expect(verifyZepto(h(sign("{}", Date.now(), "")), "{}", "")).toBe(false);
    expect((await hook(event("hardbounce", "x", "h0"), "ts=1;s=x;s-algorithm=HmacSHA256")).status).toBe(401);
  });
  it("stops writing to an address after a hard bounce, but not a soft one", async () => {
    const sent = async (to: string) => { await sendEmail({ key: "enquiry_received", to, vars: {} }); return `req-${n}`; };
    const soft = await sent("zepto-s@example.test"), hard = await sent("zepto-h@example.test");
    expect((await hook(event("softbounce", soft, "h1"))).status).toBe(200);
    expect(await (await hook(event("hardbounce", hard, "h2"))).json()).toEqual({ ok: true });
    expect(await (await hook(event("hardbounce", hard, "h2"))).json()).toMatchObject({ duplicate: true });
    expect(await suppressionOf("email", "zepto-s@example.test")).toBeFalsy();
    expect(await suppressionOf("email", "zepto-h@example.test")).toBe("bounced");
    calls = []; expect((await sendEmail({ key: "enquiry_received", to: "zepto-h@example.test", vars: {} })).status).toBe("suppressed"); expect(calls).toHaveLength(0);
    await hook(event("delivered", hard, "h3")); // late news doesn't undo the bounce
    expect((await query<{ status: string }>("select status from message_logs where provider_id = $1", [hard]))[0].status).toBe("bounced");
  });
});
