import "server-only";
import { lookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { createBrotliDecompress, createGunzip, createInflate } from "node:zlib";
import type { Readable } from "node:stream";
import ipaddr from "ipaddr.js";

/** A visitor chooses this address, so it must never be able to reach anything but the public web. */
export class UnsafeUrl extends Error {}

export function isPublicIp(ip: string): boolean {
  try {
    let a = ipaddr.parse(ip);
    if (a.kind() === "ipv6" && (a as ipaddr.IPv6).isIPv4MappedAddress()) a = (a as ipaddr.IPv6).toIPv4Address();
    return a.range() === "unicast";
  } catch { return false; }
}

export function parsePublicUrl(raw: string): URL {
  let s = raw.trim();
  if (!/^[a-z][a-z0-9+.-]*:/i.test(s) || /^[^/:]+:\d+(\/|$)/.test(s)) s = `https://${s}`;
  let u: URL;
  try { u = new URL(s); } catch { throw new UnsafeUrl("Enter a website address such as yourcompany.com"); }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new UnsafeUrl("Only http and https addresses can be checked");
  if (u.username || u.password) throw new UnsafeUrl("Remove the user name and password from the address");
  if (u.port && u.port !== "80" && u.port !== "443") throw new UnsafeUrl("Only standard web ports can be checked");
  const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "").toLowerCase();
  if (ipaddr.isValid(host)) { if (!isPublicIp(host)) throw new UnsafeUrl("Private and local addresses can't be checked"); }
  else if (!host.includes(".") || /(^|\.)(localhost|local|internal|intranet|lan|home|corp|test|example|invalid|onion|arpa)$/.test(host)) throw new UnsafeUrl("Private and local addresses can't be checked");
  u.hash = "";
  return u;
}

/** Looks the name up once, refuses it if any answer is private, and returns the address to connect to. */
async function resolvePublic(host: string): Promise<{ address: string; family: number }> {
  const h = host.replace(/^\[|\]$/g, "");
  if (ipaddr.isValid(h)) return { address: h, family: h.includes(":") ? 6 : 4 };
  let all;
  try { all = await lookup(h, { all: true, verbatim: true }); } catch { throw new UnsafeUrl("We couldn't find that website. Check the spelling"); }
  if (!all.length || all.some((a) => !isPublicIp(a.address))) throw new UnsafeUrl("Private and local addresses can't be checked");
  return all.find((a) => a.family === 4) ?? all[0];
}

export type Page = { url: string; status: number; headers: http.IncomingHttpHeaders; body: string; ms: number; truncated: boolean };

/** One GET with the connection pinned to the address that was checked, so DNS can't change in between. */
async function getOnce(u: URL, maxBytes: number, timeoutMs: number): Promise<Page & { location?: string }> {
  const pin = await resolvePublic(u.hostname);
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const mod = u.protocol === "https:" ? https : http;
    const req = mod.get(u, {
      headers: { "user-agent": "Mozilla/5.0 (compatible; WebsiteAuditBot/1.0)", accept: "text/html,application/xhtml+xml", "accept-encoding": "gzip, deflate, br" },
      // Node may ask for one address or for a list, depending on version and settings.
      lookup: ((_h: string, o: { all?: boolean }, cb: (...a: unknown[]) => void) => (o?.all ? cb(null, [pin]) : cb(null, pin.address, pin.family))) as never,
      signal: AbortSignal.timeout(timeoutMs),
    }, (res) => {
      const status = res.statusCode ?? 0;
      const done = (body: string, truncated = false) => resolve({ url: u.href, status, headers: res.headers, body, ms: Date.now() - started, truncated, location: res.headers.location });
      if (status >= 300 && status < 400) { res.destroy(); return done(""); }
      const enc = res.headers["content-encoding"];
      const stream: Readable = enc === "gzip" ? res.pipe(createGunzip()) : enc === "br" ? res.pipe(createBrotliDecompress()) : enc === "deflate" ? res.pipe(createInflate()) : res;
      const chunks: Buffer[] = [];
      let size = 0;
      stream.on("data", (c: Buffer) => {
        size += c.length; chunks.push(c);
        if (size > maxBytes) { res.destroy(); stream.destroy(); done(Buffer.concat(chunks).toString("utf8").slice(0, maxBytes), true); }
      });
      stream.on("end", () => done(Buffer.concat(chunks).toString("utf8")));
      stream.on("error", reject);
    });
    req.on("error", (e) => reject(e.name === "TimeoutError" || e.name === "AbortError" ? new Error("The website took too long to answer") : e));
  });
}

/** Follows up to five redirects and checks every hop as strictly as the first. */
export async function fetchPublicPage(start: URL, o: { maxBytes?: number; timeoutMs?: number } = {}): Promise<Page & { hops: number }> {
  let u = start;
  for (let hops = 0; hops <= 5; hops++) {
    const r = await getOnce(u, o.maxBytes ?? 2_000_000, o.timeoutMs ?? 12_000);
    if (!(r.status >= 300 && r.status < 400) || !r.location) return { ...r, hops };
    u = parsePublicUrl(new URL(r.location, u).href);
  }
  throw new Error("The website redirects too many times");
}
