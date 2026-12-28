import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HILL_ATTACK_MAP } from "../app/algorithms/hill/attack-map";
import {
  HILL_3_EXAMPLE_BLOCK,
  HILL_3_EXAMPLE_KEY,
  HILL_WORKING_KEY,
  HILL_WORKING_TEXT,
} from "../app/algorithms/hill/examples";
import { hillEncryptBlocks } from "../app/engine/hill";
import { decodeShare } from "../app/share/codec";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const ADDRESS = "ciphers/hill";
const HEADING = "Hill cipher";
// The published worked example: the key GYBNQKURP turns ACT into POH.
const HILL_3_EXAMPLE_OUTPUT = "POH";
const BLOCKING = new Set(["serious", "critical"]);

// The anchor each attack row is reached by: the live demo anchor for a live row, else the row anchor.
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const ANCHORS = HILL_ATTACK_MAP.map((row) =>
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

test("the Hill page loads with its heading and no console or page error", async ({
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

test("the Hill page has no horizontal page scroll at 320 pixels", async ({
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
  test(`axe finds no serious or critical violation on the Hill page in ${theme} theme`, async ({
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

test("each attack anchor of the Hill page scrolls its target into view below the header", async ({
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

test("the share link of the Hill page decodes to the ciphertext the page shows", async ({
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
  await page
    .getByRole("button", { name: "Copy link", exact: true })
    .first()
    .click();
  const link = await page.evaluate(
    () => (window as unknown as { __copied: string }).__copied,
  );
  // The copied link is "s1=v1.<payload>". The section key s1 is not part of the share payload.
  const match = /s1=(v1\.[^&]+)/.exec(link);
  expect(match, "a version 1 share link").not.toBeNull();
  const decoded = decodeShare(match?.[1] ?? "");
  expect(decoded.ok).toBe(true);
  if (!decoded.ok) return;
  expect(decoded.payload.a).toBe("hill");
  // The link carries the plaintext the page reads and its key. Encrypting that text with the key gives the
  // ciphertext the page shows.
  expect(decoded.payload.i).toBe(HILL_WORKING_TEXT);
  const shown = hillEncryptBlocks(HILL_WORKING_TEXT, HILL_WORKING_KEY);
  expect(hillEncryptBlocks(decoded.payload.i, HILL_WORKING_KEY)).toBe(shown);
});

test("the 3 by 3 example encrypts ACT to POH", async ({ page }) => {
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Load the 3 by 3 example", exact: true })
    .click();
  // The example loads its own block and key, so the page must hold ACT and the 3 by 3 key.
  await expect(page.locator("#text-input")).toHaveValue(HILL_3_EXAMPLE_BLOCK);
  expect(hillEncryptBlocks(HILL_3_EXAMPLE_BLOCK, HILL_3_EXAMPLE_KEY)).toBe(
    HILL_3_EXAMPLE_OUTPUT,
  );
  // The picture steps through the block. Go to the end, where the Result grid holds every output letter.
  await page
    .getByRole("button", { name: "Go to end", exact: true })
    .first()
    .click();
  const result = page.getByRole("grid", { name: "Result" }).first();
  await expect(result.getByRole("gridcell")).toHaveText(
    HILL_3_EXAMPLE_OUTPUT.split(""),
  );
});

test("the known-plaintext solve finds the key 3 3; 2 5 from two blocks", async ({
  page,
}) => {
  // Two plaintext blocks with an invertible pair, encrypted with the working 2 by 2 key 3 3; 2 5. The page is
  // given the blocks and the ciphertext, and must recover the key.
  const plainBlocks = ["HE", "LP"];
  const cipher = hillEncryptBlocks(plainBlocks.join(""), HILL_WORKING_KEY);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  for (let i = 0; i < plainBlocks.length; i += 1) {
    await page
      .getByLabel(`Plaintext block ${i + 1}`, { exact: true })
      .fill(plainBlocks[i] ?? "");
    await page
      .getByLabel(`Ciphertext block ${i + 1}`, { exact: true })
      .fill(cipher.slice(i * 2, i * 2 + 2));
  }
  await page
    .getByRole("button", { name: "Solve the key", exact: true })
    .click();
  await expect(
    page.getByText("Key found: 3 3; 2 5.", { exact: true }),
  ).toBeVisible({ timeout: 60_000 });
});
