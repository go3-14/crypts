import { playwright } from "@vitest/browser-playwright";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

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
