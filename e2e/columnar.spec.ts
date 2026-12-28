import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { COLUMNAR_ATTACK_MAP } from "../app/algorithms/columnar-transposition/attack-map";
import { COLUMNAR_EXAMPLE } from "../app/algorithms/columnar-transposition/examples";
import { COLUMNAR_PRACTICE } from "../app/algorithms/columnar-transposition/practice";
import { decodeShare } from "../app/share/codec";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const ADDRESS = "ciphers/columnar-transposition";
const HEADING = "Columnar transposition";
const BLOCKING = new Set(["serious", "critical"]);
// The share payload fields the codec defines. A column order would need a field of its own, and none exists.
const PAYLOAD_FIELDS = new Set(["v", "a", "m", "s", "i", "f", "k", "n", "sec"]);

// The anchor each attack row is reached by: the live demo anchor for a live row, else the row anchor.
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const ANCHORS = COLUMNAR_ATTACK_MAP.map((row) =>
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

test("the columnar page loads with its heading and no console or page error", async ({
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

test("the columnar page has no horizontal page scroll at 320 pixels", async ({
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
  test(`axe finds no serious or critical violation on the columnar page in ${theme} theme`, async ({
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

test("each attack anchor of the columnar page scrolls its target into view below the header", async ({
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

test("the share link carries the keyword in k and no column order, and the hidden keyword stays out of the page", async ({
  page,
}) => {
  // The copied link is captured by a stub in this page, so no other test sharing the clipboard can change it.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          (window as unknown as { __copied: string }).__copied = text;
        },
      },
    });
  });
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  // The hidden practice keyword is not in the page before a match or a confirmed give-up.
  expect(await page.content()).not.toContain(COLUMNAR_PRACTICE.hiddenKeyword);
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  const link = await page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
  const match = /s1=(v1\.[^&]+)/.exec(link);
  expect(match, "a version 1 share link").not.toBeNull();
  const decoded = decodeShare(match?.[1] ?? "");
  expect(decoded.ok).toBe(true);
  if (!decoded.ok) return;
  expect(decoded.payload.a).toBe("columnar");
  expect(decoded.payload.k).toBe(COLUMNAR_EXAMPLE.keyword);
  expect(decoded.payload.k).not.toBe(COLUMNAR_PRACTICE.hiddenKeyword);
  for (const field of Object.keys(decoded.payload)) {
    expect(PAYLOAD_FIELDS.has(field), `payload field ${field}`).toBe(true);
  }
});

test("the practice search finds the known opening ONSATURDAYMORNINGELIZABETH", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Run the width and order search",
      exact: true,
    })
    .first()
    .click();
  await expect(
    page.getByText(/ONSATURDAYMORNINGELIZABETH/).first(),
  ).toBeVisible({ timeout: 60_000 });
});

test("the letter pair search runs with no table and shows its own reliability", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Letter pairs only", exact: true })
    .first()
    .click();
  await expect(
    page.getByText("with letter-pair scoring, the width was exact in").first(),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Run the width and order search",
      exact: true,
    })
    .first()
    .click();
  await expect(
    page.getByText("The best reading uses width").first(),
  ).toBeVisible({ timeout: 60_000 });
  await expect(
    page.getByText(/ONSATURDAYMORNINGELIZABETH/).first(),
  ).toBeVisible({ timeout: 60_000 });
});
