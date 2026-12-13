"use client";

import type { EventName, TouchIn } from "@/lib/events";

const CONSENT = "so_consent", FIRST = "so_first", LAST = "so_last", VISITOR = "so_visitor";
export type Consent = { analytics: boolean; at: string } | null;

const read = <T,>(s: Storage | undefined, k: string): T | null => { try { return JSON.parse(s?.getItem(k) ?? "null"); } catch { return null; } };
const write = (s: Storage, k: string, v: unknown) => { try { s.setItem(k, JSON.stringify(v)); } catch {} };

export const getConsent = (): Consent => (typeof window === "undefined" ? null : read<Consent>(localStorage, CONSENT));
export function setConsent(analytics: boolean) {
  write(localStorage, CONSENT, { analytics, at: new Date().toISOString() });
  if (!analytics) {
    for (const k of [FIRST, LAST, VISITOR]) localStorage.removeItem(k);
    for (const c of document.cookie.split(";")) { const n = c.split("=")[0].trim(); if (/^_ga/.test(n)) for (const d of ["", `; domain=.${location.hostname.replace(/^www\./, "")}`]) document.cookie = `${n}=; path=/; max-age=0${d}`; }
  }
  window.dispatchEvent(new Event("so-consent"));
}

/**
 * Notes how this visit began: UTM values, referring domain and landing page. It stays in the tab unless the visitor
 * allows analytics, and it is only sent along with a form they choose to submit.
 */
export function captureTouch() {
  const q = new URLSearchParams(location.search);
  let referrer = "";
  try { referrer = document.referrer && new URL(document.referrer).hostname !== location.hostname ? new URL(document.referrer).hostname : ""; } catch {}
  const t: TouchIn = { source: q.get("utm_source") ?? undefined, medium: q.get("utm_medium") ?? undefined, campaign: q.get("utm_campaign") ?? undefined, referrer: referrer || undefined, landing: location.pathname, at: new Date().toISOString() };
  if (read(sessionStorage, LAST) && !t.source && !t.referrer) return;
  write(sessionStorage, LAST, t);
  if (!read(sessionStorage, FIRST)) write(sessionStorage, FIRST, t);
  if (getConsent()?.analytics) { write(localStorage, LAST, t); if (!read(localStorage, FIRST)) write(localStorage, FIRST, t); }
}
export const touches = () => ({ first: read<TouchIn>(localStorage, FIRST) ?? read<TouchIn>(sessionStorage, FIRST) ?? {}, last: read<TouchIn>(sessionStorage, LAST) ?? {} });

export function track(name: EventName, props: Record<string, string | number | boolean> = {}) {
  if (!getConsent()?.analytics) return;
  let visitor = read<string>(localStorage, VISITOR);
  if (!visitor) { visitor = crypto.randomUUID(); write(localStorage, VISITOR, visitor); }
  const body = JSON.stringify({ name, props, visitor, path: location.pathname, ...touches() });
  if (!navigator.sendBeacon?.("/api/events", new Blob([body], { type: "application/json" }))) void fetch("/api/events", { method: "POST", body, headers: { "content-type": "application/json" }, keepalive: true }).catch(() => {});
  const w = window as unknown as { gtag?: (...a: unknown[]) => void };
  if (name !== "page_view") w.gtag?.("event", name, props);
}
