import { defineConfig } from "@playwright/test";
/**
 * Browser tests. They use a running server if there is one, otherwise they start `npm run dev`.
 * Sign-in uses the local test accounts, so point BASE_URL only at a local server.
 */
export default defineConfig({
  testDir: "tests/e2e", timeout: 120_000, expect: { timeout: 15_000 }, fullyParallel: false, workers: 1, retries: 0, reporter: [["list"]], outputDir: "test-results",
  globalSetup: "./tests/e2e/setup.ts",
  use: { baseURL: process.env.BASE_URL ?? "http://localhost:3000", channel: process.env.CI ? undefined : "chrome", trace: "retain-on-failure",
    // Every run counts as a new visitor, so repeated runs don't share one form allowance. Hosting platforms set this header themselves.
    extraHTTPHeaders: { "x-real-ip": `10.${Math.floor(Date.now() / 65536) % 256}.${Math.floor(Date.now() / 256) % 256}.${Date.now() % 256}` } },
  webServer: process.env.BASE_URL ? undefined : { command: "npm run dev", url: "http://localhost:3000/api/health", reuseExistingServer: true, timeout: 120_000 },
});
