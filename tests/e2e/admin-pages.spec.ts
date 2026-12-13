import { expect, test } from "@playwright/test";
import { ADMIN, checkAccessible, checkFits, SIZES, stateFile } from "./helpers";
test.use({ storageState: stateFile("owner") });
for (const path of ADMIN) test(`${path} loads, fits and is accessible`, async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); page.on("console", (m) => { if (m.type() === "error" && !/hmr|favicon|WebSocket|about:srcdoc/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.setViewportSize(SIZES.desktop); const r = await page.goto(path); expect(r!.status()).toBe(200); await expect(page.locator("main h1")).toBeVisible(); await expect(page.locator("main [role=alert]")).toHaveCount(0); await checkAccessible(page);
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${path.replace(/\W+/g, "_")}.png`, fullPage: true });
  for (const s of [SIZES.tablet, SIZES.phone]) { await page.setViewportSize(s); await checkFits(page); }
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${path.replace(/\W+/g, "_")}_phone.png`, fullPage: true });
  expect(errors).toEqual([]);
});
for (const [list, link] of [["/admin/leads", "/admin/leads/"], ["/admin/customers", "/admin/customers/"], ["/admin/projects?status=all", "/admin/projects/"], ["/admin/proposals", "/admin/proposals/"], ["/admin/payments", "/admin/payments/"], ["/admin/tickets?status=all", "/admin/tickets/"], ["/admin/content/case-studies", "/admin/content/case-studies/"], ["/admin/content/services", "/admin/content/services/"]]) test(`first record in ${list} opens`, async ({ page }) => {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.goto(list); const href = await page.locator(`tbody a[href^="${link}"]`).first().getAttribute("href"); const r = await page.goto(href!); expect(r!.status()).toBe(200); await expect(page.locator("main h1")).toBeVisible(); await checkAccessible(page); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/detail${link.replace(/\W+/g, "_")}.png`, fullPage: true });
  for (const s of [SIZES.tablet, SIZES.phone]) { await page.setViewportSize(s); await checkFits(page); } expect(errors).toEqual([]);
});
