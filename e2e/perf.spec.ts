import { expect, test, type Page } from "@playwright/test";

// Main-thread measurements of the AES page. playwright.config.ts runs this file as its own project,
// after every other project has finished, and this file runs its tests one at a time, so no other test
// shares the CPU while they measure. The limit is 100 ms: no main-thread task may last longer.

test.describe.configure({ mode: "serial" });

const UNIFORM_LINE = "Uniform, 0.39% per value";
const CHI_SQUARED_LINE = /^Output bytes: chi-squared against uniform is /;
const FINISHED_LINE =
  /^The attack used 513 chosen plaintexts and took .+ in this browser\.$/;
// A 128-bit key that is not the Appendix B key, so the sample has to be computed again.
const OTHER_KEY = "0f 1e 2d 3c 4b 5a 69 78 87 96 a5 b4 c3 d2 e1 f0";
const LIMIT_MS = 100;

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

async function clearLongTasks(page: Page): Promise<void> {
  await page.evaluate(() => {
    (window as unknown as { __longTasks: number[] }).__longTasks = [];
  });
}

function longest(durations: readonly number[]): number {
  return durations.reduce((max, duration) => Math.max(max, duration), 0);
}

function chiSquaredText(page: Page): Promise<string> {
  return page
    .getByText(CHI_SQUARED_LINE)
    .first()
    .textContent()
    .then((text) => text ?? "");
}

async function openAes(page: Page): Promise<void> {
  await page.goto("ciphers/aes");
  await expect(page.getByText(UNIFORM_LINE).first()).toBeVisible({
    timeout: 60_000,
  });
  await expect(page.getByText(/^Link length: /).first()).toBeVisible();
}

// Page start-up is measured and logged, not asserted: the limit is for the sample, which is measured
// separately below.
test("PERF: the leak sample recomputes after a key change with no task over 100 ms", async ({
  page,
}) => {
  await page.addInitScript(LONG_TASK_INIT);
  await page.setViewportSize({ width: 1280, height: 800 });
  await openAes(page);
  const load = await longTasks(page);
  console.log(
    `LONGTASK page load (not asserted): ${load.length} tasks of 50 ms or more, longest ${longest(load).toFixed(1)} ms`,
  );

  const before = await chiSquaredText(page);
  await clearLongTasks(page);
  await page.locator("#aes-key").fill(OTHER_KEY);
  await expect
    .poll(() => chiSquaredText(page), { timeout: 60_000 })
    .not.toBe(before);
  const sample = await longTasks(page);
  console.log(
    `LONGTASK leak sample after key change: ${sample.length} tasks of 50 ms or more, longest ${longest(sample).toFixed(1)} ms`,
  );
  expect(longest(sample)).toBeLessThanOrEqual(LIMIT_MS);
});

// The same measurements at 4x CPU throttling, which stands in for a slower phone. Logged, not asserted.
test("PERF: at 4x CPU throttling the load and the recompute are measured and logged", async ({
  page,
}) => {
  await page.addInitScript(LONG_TASK_INIT);
  await page.setViewportSize({ width: 1280, height: 800 });
  const session = await page.context().newCDPSession(page);
  await session.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await openAes(page);
  const load = await longTasks(page);
  console.log(
    `LONGTASK page load at 4x (not asserted): ${load.length} tasks of 50 ms or more, longest ${longest(load).toFixed(1)} ms`,
  );

  const before = await chiSquaredText(page);
  await clearLongTasks(page);
  await page.locator("#aes-key").fill(OTHER_KEY);
  await expect
    .poll(() => chiSquaredText(page), { timeout: 120_000 })
    .not.toBe(before);
  const sample = await longTasks(page);
  console.log(
    `LONGTASK leak sample after key change at 4x (not asserted): ${sample.length} tasks of 50 ms or more, longest ${longest(sample).toFixed(1)} ms`,
  );
  await session.send("Emulation.setCPUThrottlingRate", { rate: 1 });
});

// The attack runs in the worker. Its progress and finish must not block the page for more than 100 ms.
test("PERF: no main-thread task over 100 ms while the AES attack runs", async ({
  page,
}) => {
  await page.addInitScript(LONG_TASK_INIT);
  await page.setViewportSize({ width: 1280, height: 800 });
  await openAes(page);
  const before = (await longTasks(page)).length;
  await page.getByRole("button", { name: "Run attack", exact: true }).click();
  await expect(page.getByText(FINISHED_LINE)).toBeVisible({ timeout: 60_000 });
  const during = (await longTasks(page)).slice(before);
  console.log(
    `LONGTASK attack: ${during.length} tasks of 50 ms or more during the run, longest ${longest(during).toFixed(1)} ms`,
  );
  expect(longest(during)).toBeLessThanOrEqual(LIMIT_MS);
});
