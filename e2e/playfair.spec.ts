import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { PLAYFAIR_ATTACK_MAP } from "../app/algorithms/playfair/attack-map";
import {
  PLAYFAIR_KEYWORD,
  PLAYFAIR_TOO_SHORT_EXAMPLE,
  PLAYFAIR_WORKING_TEXT,
} from "../app/algorithms/playfair/examples";
import { PLAYFAIR_PRACTICE } from "../app/algorithms/playfair/practice";
import { decodeShare } from "../app/share/codec";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const ADDRESS = "ciphers/playfair";
const HEADING = "Playfair cipher";
const BLOCKING = new Set(["serious", "critical"]);

// The anchor each attack row is reached by: the live demo anchor for a live row, else the row anchor.
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const ANCHORS = PLAYFAIR_ATTACK_MAP.map((row) =>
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

test("the Playfair page loads with its heading and no console or page error", async ({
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

test("the Playfair page has no horizontal page scroll at 320 pixels", async ({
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
  test(`axe finds no serious or critical violation on the Playfair page in ${theme} theme`, async ({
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

test("each attack anchor of the Playfair page scrolls its target into view below the header", async ({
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

test("the share link of the Playfair page has no query string, and carries the keyword only in k", async ({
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
  // A share link keeps its state in the fragment. The part before the hash has no query string.
  const beforeHash = link.split("#")[0] ?? "";
  expect(beforeHash, "no query string on the link").not.toContain("?");
  const match = /s1=(v1\.[^&]+)/.exec(link);
  expect(match, "a version 1 share link").not.toBeNull();
  const decoded = decodeShare(match?.[1] ?? "");
  expect(decoded.ok).toBe(true);
  if (!decoded.ok) return;
  expect(decoded.payload.a).toBe("playfair");
  // The keyword goes in k only. The text field i holds the text and never the keyword.
  expect(decoded.payload.k).toBe(PLAYFAIR_KEYWORD);
  expect(decoded.payload.i).toBe(PLAYFAIR_WORKING_TEXT);
  expect(decoded.payload.i).not.toContain(PLAYFAIR_KEYWORD);
  // The hidden practice keyword never reaches a link.
  expect(decoded.payload.k).not.toBe(PLAYFAIR_PRACTICE.hiddenKeyword);
});

test("the Example select offers the too-short example of 100 letters", async ({
  page,
}) => {
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  await page.getByRole("combobox", { name: "Example", exact: true }).click();
  await expect(
    page.getByRole("option", {
      name: PLAYFAIR_TOO_SHORT_EXAMPLE.label,
      exact: true,
    }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
});

test("the practice break finds the known opening ELIZABETHASTHEYDROVE, and the keyword stays hidden before it", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(ADDRESS);
  await expect(
    page.getByRole("heading", { level: 1, name: HEADING, exact: true }),
  ).toBeVisible();
  // The hidden practice keyword is not in the page before a match or a confirmed give-up.
  expect(await page.content()).not.toContain(PLAYFAIR_PRACTICE.hiddenKeyword);
  await page
    .getByRole("button", { name: "Run the square search", exact: true })
    .first()
    .click();
  // The preview of the top result starts with the known opening. The search takes about 17 seconds.
  await expect(page.getByText(/ELIZABETHASTHEYDROVE/).first()).toBeVisible({
    timeout: 60_000,
  });
});
