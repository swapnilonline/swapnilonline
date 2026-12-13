import { expect, test } from "@playwright/test";
import { checkAccessible, checkFits, PORTAL, SIZES, stateFile, ready } from "./helpers";
test.describe("client A", () => {
  test.use({ storageState: stateFile("client-a") });
  for (const path of PORTAL) test(`${path} loads, fits and is accessible`, async ({ page }) => {
    const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.setViewportSize(SIZES.desktop); expect((await page.goto(path))!.status()).toBe(200); await expect(page.locator("main h1")).toBeVisible(); await checkAccessible(page);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${path.replace(/\W+/g, "_")}.png`, fullPage: true });
    for (const s of [SIZES.tablet, SIZES.phone]) { await page.setViewportSize(s); await checkFits(page); } if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${path.replace(/\W+/g, "_")}_phone.png`, fullPage: true }); expect(errors).toEqual([]);
  });
  test("can't open the admin or its downloads", async ({ page, request }) => {
    for (const p of ["/admin", "/admin/leads", "/admin/settings/team"]) { expect(await (await page.request.get(p)).text(), p).not.toMatch(/sample\.test|Example Castings/); await page.goto(p); await expect(page, p).toHaveURL(/\/portal/); }
    expect((await request.get("/api/admin/leads.csv", { maxRedirects: 0 })).ok()).toBe(false);
  });
  test("internal tasks stay internal", async ({ page }) => { await page.goto("/portal/projects"); await expect(page.locator("main")).toContainText("Review the last twenty enquiries"); await expect(page.locator("main")).not.toContainText("Sample internal note"); });
  test("raises a ticket, and refuses a password", async ({ page }) => {
    const subject = `Sample: banner text ${Date.now()}`; await page.goto("/portal/support"); await ready(page);
    await page.getByLabel("In a few words").fill(subject); await page.getByLabel("What do you need?").fill("The password is hunter22"); await page.getByRole("button", { name: "Send" }).click(); await expect(page.locator("main [role=alert]").first()).toContainText(/password/i);
    await page.getByLabel("What do you need?").fill("Please change the banner on the home page."); await page.getByRole("button", { name: "Send" }).click(); await expect(page.locator("main")).toContainText(subject);
  });
});
test("one client can't see another client's records", async ({ browser, baseURL }) => {
  const a = await browser.newContext({ baseURL, storageState: stateFile("client-a") }), b = await browser.newContext({ baseURL, storageState: stateFile("client-b") }), pa = await a.newPage(), pb = await b.newPage();
  await pa.goto("/portal/support"); await pb.goto("/portal/support"); const links = (p: typeof pa) => p.locator('a[href^="/portal/support/"]').evaluateAll((x) => x.map((e) => e.getAttribute("href")!)); const own = await links(pa), other = await links(pb);
  expect(own.length).toBeGreaterThan(0); expect(other.length).toBeGreaterThan(0); expect(own.filter((h) => other.includes(h))).toEqual([]);
  for (const [p, href] of [[pa, other[0]], [pb, own[0]]] as const) { await p.goto(href); await expect(p.locator("body")).toContainText(/can.t find|not found|doesn.t exist/i); expect(await (await p.request.get(href)).text()).not.toMatch(/Please change|Sample client/); }
  await pa.goto("/portal"); await pb.goto("/portal"); expect(await pa.locator("body").innerText()).not.toContain("Example Castings 2"); expect(await pb.locator("body").innerText()).not.toContain("Example Pumps 1"); await a.close(); await b.close();
});
