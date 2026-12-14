import { afterEach, expect, it, vi } from "vitest";

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
it("keeps the enquiry in the admin and copies it to the lead sheet", async () => {
  vi.stubEnv("LEAD_WEBHOOK_URL", "https://sheet.example/exec");
  const sent: { url: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (url: string, o: { body: string }) => { sent.push({ url, body: JSON.parse(o.body) }); return new Response('{"ok":true}'); });
  const { takeLead } = await import("@/server/intake"), { one } = await import("@/server/db");
  const r = await takeLead({ entry: "contact", lead: { name: "Sheet Test", business_name: "Sheet Works", email: "sheet@example.test" }, detail: "Please call", first: {}, last: {}, ipHash: "x", nurture: false });
  expect(r.delivered).toBe(true);
  expect(await one("select id from leads where id = $1", [r.id])).toBeTruthy();
  expect(sent).toHaveLength(1);
  expect(JSON.stringify(sent[0].body)).toMatch(/Sheet Works[\s\S]*Please call/);
});
