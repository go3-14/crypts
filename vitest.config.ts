import { playwright } from "@vitest/browser-playwright";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { UI_TEST_DEPS } from "./vitest.deps";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "engine",
          environment: "node",
          include: ["tests/engine/**/*.test.ts"],
        },
      },
      {
        plugins: [react()],
        // Every library the pages import. Vite prepares a library the first time it meets it, and one it meets
        // halfway through a run reloads the browser and fails the test that is loading. A machine with an empty
        // cache, such as CI, would hit that on every run. tests/engine/ui-test-deps.test.ts keeps this list whole.
        optimizeDeps: { include: [...UI_TEST_DEPS] },
        test: {
          name: "ui",
          include: ["tests/ui/**/*.test.tsx"],
          setupFiles: ["tests/ui/setup.ts"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({
              launchOptions: process.env.CHROME_EXE
                ? { executablePath: process.env.CHROME_EXE }
                : {},
            }),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        test: {
          name: "trials",
          environment: "node",
          include: ["tests/trials/**/*.test.ts"],
        },
      },
    ],
  },
});
