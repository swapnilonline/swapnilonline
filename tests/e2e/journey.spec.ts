import { expect, test, type Page } from "@playwright/test";
import { stateFile, ready } from "./helpers";
/** The whole path from a stranger's message to a paid invoice, through the same pages real people use. Each run uses a new invented business. */
test.describe.configure({ mode: "serial" });
const run = Date.now().toString(36), firm = `Journey Test ${run}`, mail = `journey-${run}@sample.test`; let leadUrl = "", proposalUrl = "", clientPage = "", invoiceUrl = "";
const yes = async (p: Page, button: string) => { await p.getByRole("button", { name: button, exact: true }).click(); await p.getByRole("button", { name: "Yes", exact: true }).click(); };
const admin = async (b: import("@playwright/test").Browser, baseURL?: string) => (await b.newContext({ baseURL, storageState: stateFile("owner") })).newPage();

test("a visitor's message becomes a lead, and empty fields are explained", async ({ page, browser, baseURL }) => {
  await ready(page, "/contact?utm_source=linkedin&utm_medium=social&utm_campaign=journey"); const form = page.locator("main form").first();
  await form.getByRole("button", { name: "Send my message" }).click(); await expect(form.locator("[aria-invalid=true]").first()).toBeVisible(); await expect(page).toHaveURL(/contact/);
  await form.getByLabel("What would you like to talk about?").fill("We make industrial parts and enquiries from our website are not followed up."); await form.getByLabel("Your name").fill("Journey Person"); await form.getByLabel(/Business name/).fill(firm); await form.getByLabel("Work email").fill(mail); await form.getByLabel(/Industry/).selectOption("manufacturing");
  await page.waitForTimeout(3000); await form.getByRole("button", { name: "Send my message" }).click(); await expect(page).toHaveURL(/thank-you/);
  const a = await admin(browser, baseURL); await ready(a, `/admin/leads?q=${encodeURIComponent(firm)}`); await a.getByRole("link", { name: firm }).click(); await expect(a.locator("main h1")).toHaveText(firm); leadUrl = a.url(); await expect(a.locator("main")).toContainText(mail); await expect(a.locator("main")).toContainText("LinkedIn"); await a.context().close();
});
test("the same person writing again updates one lead", async ({ page, browser, baseURL }) => {
  await ready(page, "/contact"); const form = page.locator("main form").first(); await form.getByLabel("What would you like to talk about?").fill("One more question about the same thing."); await form.getByLabel("Your name").fill("Journey Person"); await form.getByLabel("Work email").fill(mail.toUpperCase()); await page.waitForTimeout(3000); await form.getByRole("button", { name: "Send my message" }).click(); await expect(page).toHaveURL(/thank-you/);
  const a = await admin(browser, baseURL); await ready(a, `/admin/leads?q=${encodeURIComponent(mail)}`); await expect(a.locator("tbody tr")).toHaveCount(1); await a.context().close();
});
test("drag moves the lead, and losing it needs a reason", async ({ browser, baseURL }) => {
  const a = await admin(browser, baseURL); await ready(a, "/admin/pipeline"); const col = (n: string) => a.locator(`section[aria-label="${n}"]`), card = (n: string) => col(n).locator("[draggable=true]", { hasText: firm });
  const from = card("New lead"); await from.scrollIntoViewIfNeeded(); const f = (await from.boundingBox())!, t = (await col("Contact attempted").boundingBox())!;
  await a.mouse.move(f.x + 30, f.y + 8); await a.mouse.down(); await a.mouse.move(f.x + 60, f.y + 20, { steps: 4 }); await a.mouse.move(t.x + t.width / 2, f.y + 20, { steps: 8 }); await a.mouse.up(); await expect(card("Contact attempted")).toBeVisible(); await a.reload(); await expect(card("Contact attempted")).toBeVisible();
  await a.getByLabel(`Move ${firm}`).selectOption("lost"); await expect(a.getByRole("dialog")).toBeVisible(); await a.getByRole("button", { name: "Cancel" }).click(); await a.reload(); await expect(card("Contact attempted")).toBeVisible(); await a.context().close();
});
test("a proposal can't reach the client before approval", async ({ browser, baseURL, page }) => {
  const a = await admin(browser, baseURL); await ready(a, leadUrl); await a.getByRole("button", { name: "Write a proposal" }).click(); await a.waitForURL(/\/admin\/proposals\//); await ready(a); proposalUrl = a.url();
  await expect(a.getByRole("button", { name: "Send proposal" })).toHaveCount(0);
  await expect(a.getByLabel(/^Executive summary/)).toBeVisible(); // .all() does not wait, so make sure the form is there first
  for (const t of await a.locator("main textarea").all()) { const v = await t.inputValue(); if (/\[[A-Z]/.test(v) || !v.trim()) await t.fill("Agreed in the meeting for this test."); }
  if (!(await a.getByLabel(/^Price, row/).count())) await a.getByRole("button", { name: "Add an item" }).click();
  await a.getByLabel(/^Item, row/).last().fill("Digital business consulting"); await a.getByLabel(/^Price, row/).last().fill("25000");
  await a.getByRole("button", { name: "Save draft" }).click(); await expect(a.locator("main [role=status]").first()).toBeVisible(); await a.reload(); await ready(a);
  await yes(a, "Approve proposal"); await expect(a.getByRole("button", { name: "Send proposal" })).toBeVisible(); await a.getByRole("button", { name: "Send proposal" }).click(); await a.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(a.locator("main")).toContainText("Waiting for the client"); clientPage = (await a.locator("main code").innerText()).trim(); await a.context().close();
  await ready(page, new URL(clientPage).pathname); await expect(page.locator("h1")).toContainText(firm); expect((await page.request.get(new URL(clientPage).pathname.replace("/proposal/", "/api/reports/proposal/"))).headers()["content-type"]).toContain("application/pdf");
});
test("the client accepts, and the team starts onboarding", async ({ browser, baseURL, page }) => {
  await ready(page, new URL(clientPage).pathname); await page.getByRole("button", { name: "Accept this proposal" }).click(); await page.getByLabel("Your full name").fill("Journey Person"); await page.getByRole("button", { name: "Confirm acceptance" }).click(); await expect(page.locator("[role=alert], [aria-invalid=true]").first()).toBeVisible();
  await page.getByRole("checkbox").check(); await page.getByRole("button", { name: "Confirm acceptance" }).click(); await expect(page.locator("main")).toContainText("You have accepted this proposal");
  const a = await admin(browser, baseURL); await ready(a, proposalUrl); await a.getByRole("button", { name: "Start onboarding" }).click(); await a.waitForURL(/\/admin\/customers\//); await expect(a.locator("main h1")).toHaveText(firm); invoiceUrl = new URL((await a.locator('main a[href^="/admin/payments/"]').first().getAttribute("href"))!, baseURL).href; await a.context().close();
});
test("the invoice is sent, paid in test mode and recorded once", async ({ browser, baseURL }) => {
  const a = await admin(browser, baseURL); await ready(a, invoiceUrl); await yes(a, "Send invoice"); const link = a.locator('main a[href*="/pay/test/"]').first(); await expect(link).toBeVisible(); const href = (await link.getAttribute("href"))!;
  const c = await (await browser.newContext({ baseURL })).newPage(); await c.goto(new URL(href, baseURL).href.replace(/^https?:\/\/[^/]+/, "")); await expect(c.locator("main")).toContainText("No real payment is possible here"); await c.getByRole("button", { name: "Mark as paid" }).click(); await ready(c, new URL(href, baseURL).href.replace(/^https?:\/\/[^/]+/, "")); await expect(c.locator("main")).toContainText("Marked as paid");
  await a.reload(); await expect(a.locator("main")).toContainText("Paid"); await expect(a.getByRole("button", { name: "Mark as paid" })).toHaveCount(0); await a.context().close();
});
