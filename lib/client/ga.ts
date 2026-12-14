"use client";

/**
 * Google Analytics, for public pages only.
 * Google's script always reports the full address and title of the page it starts on, whatever options it is given.
 * So it is never started on a page opened with a private link, and it is switched off when someone moves to one.
 */
const PRIVATE = /^\/(?:proposal|website-audit|assessment\/result|book\/manage|pay|portal|admin|login)\/.+|^\/(?:portal|admin|login|unsubscribe|privacy\/confirm|fit\/result)\/?$/;
/** Campaign tags and our own harmless page options. An address with anything else in it is treated as private. */
const SAFE = /^(utm_[a-z_]+|gclid|gbraid|wbraid|gad_source|gad_campaignid|srsltid|fbclid|msclkid|li_fat_id|type|plan|for)$/;

export function isPublic(href: string): boolean {
  try {
    const u = new URL(href);
    return !PRIVATE.test(u.pathname) && [...u.searchParams].every(([k, v]) => SAFE.test(k) && !v.includes("@"));
  } catch { return false; }
}

type W = { dataLayer?: unknown[]; gtag?: (...a: unknown[]) => void } & Record<`ga-disable-${string}`, boolean>;
const win = () => window as unknown as W;

/** Google's own off switch. True only while the visitor has agreed and the page is public. */
export function gaAllow(id: string, agreed: boolean): boolean {
  const on = agreed && isPublic(location.href);
  win()[`ga-disable-${id}`] = !on;
  return on;
}

let last = "";
/** Counts one public page. Call it only when gaAllow() said yes. */
export function gaPage(id: string) {
  const w = win(), page = { page_location: location.href.split("#")[0], page_title: document.title, ...(last ? { page_referrer: last } : {}) };
  last = page.page_location;
  if (w.gtag) { w.gtag("set", page); w.gtag("event", "page_view", page); return; }
  w.dataLayer ??= [];
  // Google's script reads the real `arguments` object, so a rest parameter won't do here.
  w.gtag = function () { w.dataLayer!.push(arguments); }; // eslint-disable-line prefer-rest-params
  w.gtag("js", new Date());
  w.gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
  const s = document.createElement("script"); // it counts this first page by itself
  s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
  document.head.appendChild(s);
}
