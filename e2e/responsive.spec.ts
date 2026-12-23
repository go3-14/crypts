import { expect, test, type Page } from "@playwright/test";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
// The phone rule (UI spec, QUAL-03): every page is readable with no horizontal scrolling of the page.
const PAGES = [
  { name: "home page", address: "" },
  { name: "Vigenere page", address: "ciphers/vigenere" },
  { name: "AES page", address: "ciphers/aes" },
  { name: "planned page", address: "ciphers/caesar" },
] as const;
const WIDTHS = [320, 375, 768, 1024, 1280] as const;
const FINISHED_LINE =
  /^The attack used 513 chosen plaintexts and took .+ in this browser\.$/;

// Records every longtask entry (a main-thread task of 50 ms or more) from the first script on.
const LONG_TASK_INIT = `(() => {
  window.__longTasks = [];
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) window.__longTasks.push(entry.duration);
  }).observe({ type: "longtask", buffered: true });
})();`;

async function longTasks(page: Page): Promise<number[]> {
  return page.evaluate(
    () => (window as unknown as { __longTasks: number[] }).__longTasks,
  );
}

function longest(durations: readonly number[]): number {
  return durations.reduce((max, duration) => Math.max(max, duration), 0);
}

for (const target of PAGES) {
  for (const width of WIDTHS) {
    test(`QUAL-03: the ${target.name} has no horizontal page scroll at ${width} px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(target.address);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const overflow = await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      );
      expect(overflow, "pixels of sideways page scroll").toBeLessThanOrEqual(0);
    });
  }
}

// The leak sample is computed while the AES page loads. No main-thread task may last over 100 ms.
test("PERF: no main-thread task over 100 ms while the AES page computes its leak sample", async ({
  page,
}) => {
  await page.addInitScript(LONG_TASK_INIT);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("ciphers/aes");
  await expect(page.getByText("Uniform, 0.39% per value").first()).toBeVisible({
    timeout: 60_000,
  });
  const durations = await longTasks(page);
  console.log(
    `LONGTASK leak sample: ${durations.length} tasks of 50 ms or more, longest ${longest(durations).toFixed(1)} ms`,
  );
  expect(longest(durations)).toBeLessThanOrEqual(100);
});

// The attack runs in the worker. Its progress and finish must not block the page for more than 100 ms.
test("PERF: no main-thread task over 100 ms while the AES attack runs", async ({
  page,
}) => {
  await page.addInitScript(LONG_TASK_INIT);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("ciphers/aes");
  await expect(page.getByText("Uniform, 0.39% per value").first()).toBeVisible({
    timeout: 60_000,
  });
  const before = (await longTasks(page)).length;
  await page.getByRole("button", { name: "Run attack", exact: true }).click();
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });
  const during = (await longTasks(page)).slice(before);
  console.log(
    `LONGTASK attack: ${during.length} tasks of 50 ms or more during the run, longest ${longest(during).toFixed(1)} ms`,
  );
  expect(longest(during)).toBeLessThanOrEqual(100);
});
