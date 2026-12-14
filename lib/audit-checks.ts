export type Check = { id: string; area: AreaId; label: string; status: "good" | "attention" | "problem" | "not_assessed"; detail: string; method: "automated" | "manual" };
export type AreaId = "performance" | "mobile" | "accessibility" | "seo" | "content" | "cta" | "conversion";
export const AREAS: { id: AreaId; label: string }[] = [
  { id: "performance", label: "Performance and loading" }, { id: "mobile", label: "Mobile usability" }, { id: "accessibility", label: "Accessibility" }, { id: "seo", label: "SEO fundamentals" },
  { id: "content", label: "Content clarity" }, { id: "cta", label: "Call to action" }, { id: "conversion", label: "Conversion flow" },
];

const strip = (s: string) => s.replace(/<(script|style|noscript|svg|template)\b[\s\S]*?<\/\1\s*>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ");
const textOf = (s: string) => strip(s).replace(/<[^>]+>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const attr = (tag: string, name: string) => tag.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"))?.slice(1).find((x) => x !== undefined) ?? null;

/** Reads the page's HTML as delivered. It sees no scripts run and makes no judgement about quality, only facts. */
export function checkHtml(html: string, url: string): Check[] {
  const out: Check[] = [];
  const add = (area: AreaId, id: string, label: string, status: Check["status"], detail: string) => out.push({ id, area, label, status, detail, method: "automated" });
  const tags = (n: string) => html.match(new RegExp(`<${n}\\b[^>]*>`, "gi")) ?? [];
  const metas = tags("meta");
  const meta = (name: string) => { const m = metas.find((x) => (attr(x, "name") ?? attr(x, "property"))?.toLowerCase() === name); return m ? attr(m, "content") : null; };
  const text = textOf(html);

  add("performance", "https", "Secure connection", url.startsWith("https:") ? "good" : "problem", url.startsWith("https:") ? "The page is served over HTTPS." : "The page is served without HTTPS. Browsers label it “Not secure”.");
  const vp = meta("viewport");
  add("mobile", "viewport", "Mobile layout setting", vp && /width=device-width/.test(vp) ? (/user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\D|$)/.test(vp) ? "attention" : "good") : "problem",
    !vp ? "No mobile layout setting was found, so phones may show a shrunken desktop page." : /user-scalable\s*=\s*(no|0)|maximum-scale\s*=\s*1(\D|$)/.test(vp) ? "The page adapts to phones, but stops people zooming in." : "The page tells phones to use their own width.");

  const title = textOf(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  add("seo", "title", "Page title", !title ? "problem" : title.length < 15 || title.length > 70 ? "attention" : "good", !title ? "The page has no title." : `“${title.slice(0, 90)}” (${title.length} characters). Between 15 and 70 usually displays in full.`);
  const desc = meta("description");
  add("seo", "description", "Search description", !desc ? "attention" : desc.length < 50 || desc.length > 170 ? "attention" : "good", !desc ? "No description was found. Google will pick its own words from the page." : `${desc.length} characters. Between 50 and 170 usually displays in full.`);
  const h1 = html.match(/<h1\b[^>]*>[\s\S]*?<\/h1>/gi) ?? [];
  add("seo", "h1", "Main heading", h1.length === 1 ? "good" : "attention", h1.length === 0 ? "No main heading was found in the delivered page." : h1.length === 1 ? `“${textOf(h1[0]).slice(0, 100)}”` : `${h1.length} main headings were found. One is clearer.`);
  const noindex = /noindex/i.test(meta("robots") ?? "");
  add("seo", "index", "Allowed in search results", noindex ? "problem" : "good", noindex ? "The page asks search engines not to list it." : "Nothing on the page blocks search engines.");
  add("seo", "canonical", "Preferred address", tags("link").some((l) => /canonical/i.test(attr(l, "rel") ?? "")) ? "good" : "attention", tags("link").some((l) => /canonical/i.test(attr(l, "rel") ?? "")) ? "The page declares its preferred address." : "No preferred address is declared. Duplicate versions may compete.");

  const imgs = tags("img"), noAlt = imgs.filter((i) => attr(i, "alt") === null).length;
  add("accessibility", "alt", "Image descriptions", !imgs.length ? "good" : noAlt === 0 ? "good" : noAlt / imgs.length > 0.3 ? "problem" : "attention", !imgs.length ? "No images in the delivered page." : noAlt === 0 ? "Every image has a description or is marked as decorative." : `${noAlt} of ${imgs.length} images have no description for screen readers.`);
  const lang = attr(tags("html")[0] ?? "", "lang");
  add("accessibility", "lang", "Page language", lang ? "good" : "attention", lang ? `Declared as “${lang}”.` : "The page language isn't declared, so screen readers may mispronounce it.");
  // Fields inside a <label> are labelled by it. Fields taken out of the tab order are usually spam traps, which people never reach.
  const field = (i: string) => !/^(hidden|submit|button|image|reset)$/i.test(attr(i, "type") ?? "text") && attr(i, "tabindex") !== "-1";
  const inputs = tags("input").filter(field), loose = html.replace(/<label\b[^>]*>[\s\S]*?<\/label\s*>/gi, (l) => (textOf(l) ? " " : l)).match(/<input\b[^>]*>/gi)?.filter(field) ?? [];
  const labels = new Set(tags("label").map((l) => attr(l, "for")).filter(Boolean));
  const unlabelled = loose.filter((i) => !attr(i, "aria-label") && !attr(i, "aria-labelledby") && !labels.has(attr(i, "id"))).length;
  if (inputs.length) add("accessibility", "labels", "Form labels", unlabelled === 0 ? "good" : "attention", unlabelled === 0 ? "Every form field has a label." : `${unlabelled} of ${inputs.length} form fields have no linked label.`);

  const words = text ? text.split(" ").length : 0;
  add("content", "words", "Readable text", words < 100 ? "attention" : "good", words < 100 ? `Only about ${words} words arrive with the page. The rest may load by script, which some search and AI tools don't see.` : `About ${words.toLocaleString("en-IN")} words arrive with the page.`);

  const ctaText = /\b(get|request|book|call|contact|enquire|enquiry|inquire|buy|shop|order|start|schedule|download|quote|demo|subscribe|sign up|apply|whatsapp|check|take|try|find|join|register|enrol|enroll|claim|compare|calculate|reserve|talk|speak|chat|message|write to|send|ask|visit|add to|view plans)\b/i;
  const clickables = (html.match(/<(a|button)\b[^>]*>[\s\S]*?<\/\1>/gi) ?? []).map((x) => ({ t: textOf(x), x })).filter((c) => c.t.length > 0 && c.t.length < 50);
  const ctas = clickables.filter((c) => ctaText.test(c.t));
  add("cta", "cta", "Action buttons and links", ctas.length === 0 ? "attention" : "good", ctas.length === 0 ? "We looked for buttons and links with common action words, such as “book” or “get a quote”, and found none. Check that the next step is obvious." : `Found ${ctas.length}, including “${ctas[0].t.slice(0, 40)}”.`);
  const tel = /href\s*=\s*["']tel:/i.test(html), wa = /wa\.me|api\.whatsapp\.com|whatsapp:\/\//i.test(html), form = /<form\b/i.test(html), mail = /href\s*=\s*["']mailto:/i.test(html);
  const routes = [form && "a form", tel && "a tappable phone number", wa && "a WhatsApp link", mail && "an email link"].filter(Boolean);
  add("conversion", "routes", "Ways to get in touch", routes.length === 0 ? "problem" : routes.length === 1 ? "attention" : "good", routes.length ? `This page offers ${routes.join(", ")}.` : "No form, tappable phone number, WhatsApp or email link was found on this page.");
  const tracked = /googletagmanager\.com|google-analytics\.com|gtag\(|fbevents\.js|clarity\.ms|matomo|plausible/i.test(html);
  add("conversion", "analytics", "Visitor measurement", tracked ? "good" : "attention", tracked ? "A measurement tool is installed. Whether it records enquiries needs a manual check." : "No common measurement tool was found in the delivered page.");
  return out;
}

/** Things software can't judge fairly. Listed so nobody mistakes silence for a pass. */
export const MANUAL_CHECKS: Check[] = [
  { id: "m_message", area: "content", label: "Does a stranger understand what you offer?", status: "not_assessed", detail: "Needs a person to read the first screen as a buyer would.", method: "manual" },
  { id: "m_cta", area: "cta", label: "Is the main action easy to see on a phone?", status: "not_assessed", detail: "Needs a person to look at the page on a real phone.", method: "manual" },
  { id: "m_flow", area: "conversion", label: "Does an enquiry reach the right person?", status: "not_assessed", detail: "Needs a test enquiry. We never submit forms on your website.", method: "manual" },
  { id: "m_touch", area: "mobile", label: "Are buttons and menus comfortable to use?", status: "not_assessed", detail: "Needs a person to try the menus on a phone.", method: "manual" },
];
