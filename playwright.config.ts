import { defineConfig, devices } from "@playwright/test";

// perf.spec.ts measures main-thread tasks and lab-timing.spec.ts measures the lab's analysis. They run as
// their own project after every other project has finished, one at a time, so no other test shares the CPU
// while they measure.
const PERF_SPEC = /(perf|lab-timing)\.spec\.ts$/;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:4173/crypts/",
    trace: "retain-on-failure",
    launchOptions: process.env.CHROME_EXE
      ? { executablePath: process.env.CHROME_EXE }
      : {},
  },
  projects: [
    {
      name: "chromium",
      testIgnore: PERF_SPEC,
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "perf",
      testMatch: PERF_SPEC,
      workers: 1,
      dependencies: ["chromium"],
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node scripts/serve-built.mjs build/client 4173",
    url: "http://127.0.0.1:4173/crypts/",
    reuseExistingServer: !process.env.CI,
  },
});
