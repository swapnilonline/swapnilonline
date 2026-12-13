import { existsSync, mkdirSync } from "node:fs";
import { chromium, type FullConfig } from "@playwright/test";
import { signIn, stateFile } from "./helpers";
/** Signs each test account in once and keeps the cookies for the tests. */
export default async function setup(c: FullConfig) {
  mkdirSync(".data/e2e-auth", { recursive: true }); const b = await chromium.launch({ channel: process.env.CI ? undefined : "chrome" });
  for (const [who, email] of [["owner", "owner@example.test"], ["sales", "sales@example.test"], ["editor", "editor@example.test"], ["client-a", "client-a@example.test"], ["client-b", "client-b@example.test"]]) {
    const baseURL = c.projects[0].use.baseURL, x = await b.newContext({ baseURL, storageState: existsSync(stateFile(who)) ? stateFile(who) : undefined }), page = await x.newPage();
    // A session from an earlier run is reused, so repeated runs don't reach the sign-in limit.
    await page.goto("/login"); if (!/\/(admin|portal)/.test(page.url())) await signIn(page, email);
    await x.storageState({ path: stateFile(who) }); await x.close();
  }
  await b.close();
}
