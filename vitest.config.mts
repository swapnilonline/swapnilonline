import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)).replace(/\/$/, ""),
      // `server-only` throws outside React Server Components; tests run the same modules in plain Node.
      "server-only": fileURLToPath(new URL("tests/empty.ts", import.meta.url)),
    },
  },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    env: { LOCAL_DB: "memory", APP_SECRET: "test-secret-test-secret-test-secret", NEXT_PUBLIC_SITE_URL: "http://localhost:3000" },
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
