import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: [["list"]],
  use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:4321", viewport: { width: 1365, height: 900 } },
  webServer: {
    // CI builds once before running tests; locally build here so the spec runs against fresh output.
    command: process.env.CI ? "pnpm preview --port 4321 --ignore-lock" : "pnpm build:site && pnpm preview --port 4321 --ignore-lock",
    url: "http://localhost:4321",
    reuseExistingServer: !process.env.CI,
    timeout: 240_000,
  },
});
