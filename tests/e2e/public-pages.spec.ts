import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { checkAccessible, checkFits, SIZES } from "./helpers";
const EXTRA = ["/login", "/login/forgot", "/fit", "/program", "/call", "/thank-you", "/book?type=strategy"];

test("every public page loads, fits and is accessible, and no link is broken", async ({ page, request, baseURL }) => {
  test.setTimeout(900_000);
  const xml = await (await request.get("/sitemap.xml")).text(), paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  expect(paths.length).toBeGreaterThan(30); const links = new Map<string, string>(), titles = new Map<string, string>();
  for (const path of [...new Set([...paths, ...EXTRA])]) await test.step(path, async () => {
    const errors: string[] = [], on = (e: Error) => errors.push(e.message); page.on("pageerror", on);
    await page.setViewportSize(SIZES.desktop); const r = await page.goto(path); expect.soft(r!.status(), path).toBe(200); await expect.soft(page.locator("h1"), `${path} has one h1`).toHaveCount(1);
    const title = await page.title(); if (!EXTRA.includes(path)) { expect.soft(titles.get(title), `${path} repeats a title`).toBeUndefined(); titles.set(title, path); expect.soft(await page.locator('meta[name="description"]').getAttribute("content"), `${path} description`).toBeTruthy(); }
    expect.soft(await page.locator("main").innerText(), `${path} shows placeholder text`).not.toMatch(/\[(PLACEHOLDER|CONFIRM|DRAFT)|lorem ipsum/i);
    // Sections fade in on scroll, so colours are measured with that effect off.
    await page.emulateMedia({ reducedMotion: "reduce" });
    try { await checkAccessible(page); } catch (e) { expect.soft((e as Error).message.slice(0, 900), `${path} accessibility`).toBe(""); }
    for (const a of await page.locator("a[href^='/']").evaluateAll((x) => x.map((e) => (e as HTMLAnchorElement).getAttribute("href")!))) if (!links.has(a.split("#")[0])) links.set(a.split("#")[0], path);
    const shot = (s: string) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/site${path.replace(/\W+/g, "_")}_${s}.png`, fullPage: true }); await shot("desktop");
    for (const [n, s] of Object.entries({ tablet: SIZES.tablet, phone: SIZES.phone })) { await page.setViewportSize(s); try { await checkFits(page); } catch (e) { expect.soft((e as Error).message.slice(0, 600), `${path} on a ${n}`).toBe(""); } await shot(n); }
    page.off("pageerror", on); expect.soft(errors, path).toEqual([]);
  });
  for (const [href, from] of links) if (href) expect.soft((await request.get(`${baseURL}${href}`)).status(), `${href}, linked from ${from}`).toBeLessThan(400);
});
// Unpublished case studies must not open either.
const draftFile = "db/private/drafts.json";
const draftResults: string[] = existsSync(draftFile) ? JSON.parse(readFileSync(draftFile, "utf8")).caseStudies.map((c: { slug: string }) => `/results/${c.slug}`) : [];
test("a missing page says so and returns 404", async ({ page }) => { for (const p of ["/nope", "/solutions/nope", "/insights/nope", "/results/nope", ...draftResults]) expect((await page.goto(p))!.status(), p).toBe(404); });
