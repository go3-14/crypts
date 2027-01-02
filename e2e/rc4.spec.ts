import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { RC4_ATTACK_MAP } from "../app/algorithms/rc4/attack-map";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const ADDRESS = "ciphers/rc4";
const HEADING = "RC4";
const BLOCKING = new Set(["serious", "critical"]);

// The anchor each attack row is reached by: the live demo anchor for a live row, else the row anchor.
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const ANCHORS = RC4_ATTACK_MAP.map((row) =>
  LIVE.has(row.demo) ? `demo-${row.id}` : `attack-${row.id}`,
);

// The bottom of the sticky header, in CSS pixels. A target must sit below it to be read.
async function headerBottom(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.querySelector(".site-header")?.getBoundingClientRect().bottom ??
      0,
  );
}

// Opens the page with the 256-value state, the bias chart and the broadcast chart all on screen and finished.
async function openWithCharts(page: Page): Promise<void> {
  await page.goto(ADDRESS);
  await expect(
    page.locator('.hydration-gate[data-hydrated="false"]'),
  ).toHaveCount(0);
  const press = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await press("256 values");
  await press("Skip the question");
  await press("Collect ciphertexts");
  const counts = page.getByTestId("keys-so-far");
  for (const count of [counts.nth(0), counts.nth(1)]) {
    await expect(count).toHaveText("Keys so far: 65,536 of 65,536", {
      timeout: 30_000,
    });
  }
}

test("the RC4 page loads with its heading and no console or page error", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible({ timeout: 60_000 });
  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("the RC4 page has no horizontal page scroll at 320 pixels", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto(ADDRESS);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow, "pixels of sideways page scroll").toBeLessThanOrEqual(0);
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no serious or critical violation on the RC4 page in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript((choice) => {
      localStorage.setItem("crypts-theme", choice);
    }, theme);
    await page.goto(ADDRESS);
    await expect(
      page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
    ).toBeVisible();
    await expect(
      page.locator('.hydration-gate[data-hydrated="false"]'),
    ).toHaveCount(0);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    const blocking = results.violations
      .filter((violation) => BLOCKING.has(violation.impact ?? ""))
      .map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        nodes: violation.nodes.map((node) => node.target.join(" ")),
      }));
    expect(blocking).toEqual([]);
  });
}

test("each attack anchor of the RC4 page scrolls its target into view below the header", async ({
  page,
}) => {
  const failures: string[] = [];
  for (const anchor of ANCHORS) {
    await page.goto(`${ADDRESS}#${anchor}`);
    await page.waitForLoadState("load");
    const element = page.locator(`[id="${anchor}"]`);
    await expect(element, anchor).toHaveCount(1);
    // The page scrolls to the target after it hydrates, so wait for the target to sit below the header.
    let landed = false;
    for (let attempt = 0; attempt < 50 && !landed; attempt += 1) {
      const box = await element.boundingBox();
      const top = await headerBottom(page);
      const viewport = page.viewportSize()?.height ?? 800;
      landed =
        box !== null && box.y >= top - 1 && box.y < viewport && box.height > 0;
      if (!landed) await page.waitForTimeout(100);
    }
    if (!landed)
      failures.push(`${anchor}: target not in view below the header`);
  }
  expect(failures).toEqual([]);
});

test("the built worker counts the keys, and the broadcast attack names the second byte", async ({
  page,
}) => {
  await openWithCharts(page);
  // The hidden message starts with "Th", and h is 68.
  await expect(page.getByTestId("broadcast-result")).toContainText(
    "68, which is h",
  );
  await expect(page.getByTestId("bias-result")).toContainText("00 came up");
});

for (const theme of ["light", "dark"] as const) {
  test(`axe finds no serious or critical violation with the charts and the full state shown, in ${theme} theme`, async ({
    page,
  }) => {
    await page.addInitScript((choice) => {
      localStorage.setItem("crypts-theme", choice);
    }, theme);
    await openWithCharts(page);
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(
      results.violations
        .filter((violation) => BLOCKING.has(violation.impact ?? ""))
        .map((violation) => violation.id),
    ).toEqual([]);
  });
}

test("the built page holds no random value, so every visitor gets the same first page", async ({
  request,
}) => {
  const html = await (await request.get(ADDRESS)).text();
  expect(html).toContain("This is a teaching size, not real RC4.");
  // The keystream of the built-in example, so nothing in it was made at random.
  expect(html).toContain("01 02 03 04 05");
});
