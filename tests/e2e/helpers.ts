import { readFileSync } from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

type Account = { email: string; role: string; password: string };
const accounts = (JSON.parse(readFileSync("db/local/dev-accounts.json", "utf8")) as { accounts: Account[] }).accounts;
export const stateFile = (who: string) => `.data/e2e-auth/${who}.json`;
/** Ready means React has taken over the page, so clicks and typing count. Waiting for a quiet network isn't reliable, because the site prefetches links. */
export async function ready(page: Page, url?: string) {
  if (url) await page.goto(url);
  await page.waitForLoadState("load");
  await page.waitForFunction(() => { const e = [...document.querySelectorAll("form, button, a")]; return e.length > 0 && e.some((x) => Object.keys(x).some((k) => k.startsWith("__reactProps"))) && !document.querySelector("main [aria-busy=true]"); });
  await page.waitForTimeout(250);
}
export async function signIn(page: Page, email: string) {
  const a = accounts.find((x) => x.email === email)!;
  await ready(page, "/login");
  await page.getByLabel("Email").fill(a.email); await page.getByLabel("Password").fill(a.password); await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(admin|portal)/);
}
/** Serious and critical problems fail the test. The message lists the rule and the element. */
export async function checkAccessible(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")).map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.html.slice(0, 160)).join(" | ")}`)).toEqual([]);
}
export async function checkFits(page: Page) {
  const over = await page.evaluate(() => { const w = document.documentElement.clientWidth; return document.documentElement.scrollWidth > w + 1 ? [...document.querySelectorAll("body *")].filter((e) => e.getBoundingClientRect().right > w + 1 && !e.closest("[tabindex='0'], nav, .overflow-x-auto")).slice(0, 4).map((e) => e.outerHTML.slice(0, 140)) : []; });
  expect(over, "wider than the screen").toEqual([]);
}
export const SIZES = { phone: { width: 375, height: 812 }, tablet: { width: 820, height: 1180 }, desktop: { width: 1400, height: 900 } };
export const ADMIN = ["", "/notifications", "/leads", "/pipeline", "/appointments", "/appointments?tab=requests", "/assessments", "/audits", "/proposals", "/customers", "/projects", "/tickets", "/subscriptions", "/payments", "/payments?tab=payments", "/automation", "/automation?tab=sequences", "/automation?tab=messages", "/automation?tab=consent", "/email-templates", "/email-templates?key=booking_confirmed", "/whatsapp-templates", "/content", "/content/articles", "/content/articles/new", "/content/case-studies", "/content/packages", "/content/portfolio/new", "/content/testimonials", "/media", "/analytics", "/analytics?by=industry", ...["site", "booking", "messaging", "scoring", "goals", "assistant", "team", "integrations", "privacy", "history", "errors"].map((s) => `/settings/${s}`)].map((p) => `/admin${p}`);
export const PORTAL = ["", "/projects", "/onboarding", "/documents", "/invoices", "/meetings", "/support", "/subscription"].map((p) => `/portal${p}`);
