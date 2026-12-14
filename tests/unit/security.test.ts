import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { isPublicIp, parsePublicUrl, fetchPublicPage } from "@/server/safe-fetch";
import { verifyMeta, verifyRazorpay, verifySvix } from "@/server/integrations/providers";
import { fill, renderEmail } from "@/server/messaging";
import { cleanProps, cleanTouch } from "@/lib/events";
import { checkHtml } from "@/lib/audit-checks";

describe("audit address guard", () => {
  it.each(["http://localhost", "http://127.0.0.1", "http://2130706433", "http://0x7f.1", "http://10.0.0.5", "http://192.168.1.1", "http://169.254.169.254/latest/meta-data", "http://[::1]", "http://[::ffff:127.0.0.1]", "http://[fd00::1]", "http://100.64.0.1", "http://0.0.0.0", "ftp://example.com", "file:///etc/passwd", "javascript:alert(1)", "http://user:pw@google.com", "http://google.com:8080", "google.com:22", "http://router.local", "http://intranet", "http://metadata.google.internal"])("refuses %s", (u) => {
    expect(() => parsePublicUrl(u)).toThrow();
  });
  it("accepts ordinary addresses and adds https", () => {
    expect(parsePublicUrl("shiwalay.com/about#x").href).toBe("https://shiwalay.com/about");
    expect(parsePublicUrl("http://www.google.com").protocol).toBe("http:");
  });
  it("knows private ranges", () => {
    expect(isPublicIp("8.8.8.8")).toBe(true);
    for (const ip of ["10.1.1.1", "172.16.0.1", "224.0.0.1", "::ffff:10.0.0.1", "fe80::1", "nonsense"]) expect(isPublicIp(ip), ip).toBe(false);
  });
  it("refuses a public name that resolves to a private address", async () => {
    // localtest.me style names resolve to loopback; the resolver check is what stops them.
    await expect(fetchPublicPage(new URL("http://localhost.localdomain./"))).rejects.toThrow();
  });
});

describe("webhook signatures", () => {
  const h = (o: Record<string, string>) => new Headers(o);
  it("Razorpay", () => {
    const sig = createHmac("sha256", "s").update("{}").digest("hex");
    expect(verifyRazorpay(h({ "x-razorpay-signature": sig }), "{}", "s")).toBe(true);
    expect(verifyRazorpay(h({ "x-razorpay-signature": sig }), '{"a":1}', "s")).toBe(false);
    expect(verifyRazorpay(h({}), "{}", "s")).toBe(false);
    expect(verifyRazorpay(h({ "x-razorpay-signature": sig }), "{}", undefined)).toBe(false);
  });
  it("WhatsApp", () => {
    const sig = `sha256=${createHmac("sha256", "s").update("{}").digest("hex")}`;
    expect(verifyMeta(h({ "x-hub-signature-256": sig }), "{}", "s")).toBe(true);
    expect(verifyMeta(h({ "x-hub-signature-256": "sha256=00" }), "{}", "s")).toBe(false);
  });
  it("Resend, including replay protection", () => {
    const key = Buffer.from("secret-key"), secret = `whsec_${key.toString("base64")}`;
    const make = (ts: number) => h({ "svix-id": "1", "svix-timestamp": String(ts), "svix-signature": `v1,${createHmac("sha256", key).update(`1.${ts}.{}`).digest("base64")}` });
    const now = Math.floor(Date.now() / 1000);
    expect(verifySvix(make(now), "{}", secret)).toBe(true);
    expect(verifySvix(make(now - 3600), "{}", secret)).toBe(false);
  });
});

describe("form labels in the website audit", () => {
  const labels = (body: string) => checkHtml(`<html lang="en"><body>${body}</body></html>`, "https://x.example").find((c) => c.id === "labels")!;
  it("accepts every usual way to label a field, and ignores spam traps", () => {
    expect(labels('<label><input type="radio" name="a"> Yes</label><label for="e">Email</label><input id="e"><input aria-label="Phone"><input tabindex="-1" name="trap">').status).toBe("good");
  });
  it("still reports a field with no label", () => { expect(labels('<label for="e">Email</label><input id="e"><input name="phone"><label><input name="empty"></label>').detail).toMatch(/^2 of 3/); });
});
describe("email templates", () => {
  it("falls back when a value is missing", () => expect(fill("Hello {{first_name|there}}", {})).toBe("Hello there"));
  it("stops visitors adding links or markup through their name", () => {
    const e = renderEmail("Hi {{first_name}}", "Hello {{first_name}}", { first_name: "[Win](http://evil.example) <img src=x>\nBcc: a@b.c" });
    // Our own logo is the one picture allowed.
    const html = e.html.replace(/<img src="[^"]*\/logo\.png" alt="SwapnilOnline"[^>]*>/, "");
    expect(html).not.toMatch(/evil|<img|href="http:/);
    expect(e.subject).not.toMatch(/\n/);
  });
  it("adds unsubscribe only where asked", () => {
    expect(renderEmail("s", "b", {}, "https://x/unsubscribe").html).toContain("Unsubscribe");
    expect(renderEmail("s", "b", {}).html).not.toContain("Unsubscribe");
  });
});

describe("analytics hygiene", () => {
  it("drops properties that aren't on the list", () => expect(cleanProps("assessment_completed", { kind: "health", email: "a@b.c", band: "x@y.z" })).toEqual({ kind: "health" }));
  it("drops personal data and query strings from attribution", () =>
    expect(cleanTouch({ source: "google", campaign: "me@example.com", landing: "/book?email=a@b.c", referrer: "www.google.com", extra: "x" })).toEqual({ source: "google", landing: "/book", referrer: "www.google.com" }));
});

describe("page checks", () => {
  const by = (html: string) => Object.fromEntries(checkHtml(html, "https://x.in").map((c) => [c.id, c.status]));
  it("reads a healthy page", () => {
    const r = by(`<html lang="en"><head><title>SS flanges manufacturer in Pune</title><meta name="viewport" content="width=device-width"><meta name="description" content="${"a".repeat(90)}"><link rel="canonical" href="/"></head><body><h1>SS flanges</h1><p>${"word ".repeat(150)}</p><img src="a" alt="Flange"><a href="/q">Request a quote</a><a href="tel:1">Call</a><form><label for="n">Name</label><input id="n"></form></body></html>`);
    expect(r).toMatchObject({ title: "good", viewport: "good", h1: "good", alt: "good", labels: "good", cta: "good", routes: "good", words: "good" });
  });
  it("reports a bare page honestly", () => {
    const r = by("<html><body><script>var h='<h1>x</h1>'</script></body></html>");
    expect(r).toMatchObject({ title: "problem", viewport: "problem", cta: "attention", routes: "problem", lang: "attention" });
  });
  it("recognises a button that asks a question", () => {
    expect(by('<body><a href="/fit">Check if you&rsquo;re ready</a></body>').cta).toBe("good");
  });
});
