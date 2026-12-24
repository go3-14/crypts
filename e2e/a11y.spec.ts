import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import catalogue from "../app/catalogue/catalogue.json" with { type: "json" };

// Only serious and critical violations fail the build. Lesser findings are reported in the summary.
const BLOCKING = new Set(["serious", "critical"]);
// Every open page in the catalogue is checked, so a page is covered from the day it opens.
const PAGES = [
  { name: "home page", address: "" },
  ...catalogue
    .filter((entry) => entry.available)
    .map((entry) => ({
      name: `${entry.slug} page`,
      address: `ciphers/${entry.slug}`,
    })),
  { name: "lab", address: "lab" },
  { name: "attack index", address: "attacks" },
  { name: "planned page", address: "ciphers/enigma" },
  { name: "404 page", address: "ciphers/no-such-page" },
];

async function blockingViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  return results.violations
    .filter((violation) => BLOCKING.has(violation.impact ?? ""))
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.map((node) => node.target.join(" ")),
    }));
}

for (const theme of ["light", "dark"] as const) {
  for (const target of PAGES) {
    test(`PAGE-07: axe finds no serious or critical violation on the ${target.name} in ${theme} theme`, async ({
      page,
    }) => {
      await page.addInitScript((choice) => {
        localStorage.setItem("crypts-theme", choice);
      }, theme);
      await page.goto(target.address);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // The check is about the page the learner can use. While the hydration gate is closed, its controls are
      // not focusable, so the check waits for the gate to open (the page's own readiness state, not a timeout).
      await expect(
        page.locator('.hydration-gate[data-hydrated="false"]'),
      ).toHaveCount(0);
      expect(await blockingViolations(page)).toEqual([]);
    });
  }
}

test("PAGE-07: the section navigation is reachable by Tab", async ({
  page,
}) => {
  await page.goto("ciphers/vigenere");
  await expect(
    page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
  ).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect(nav).toBeAttached();

  // Tab moves through the page in DOM order; the section links must be reached before the input.
  let reached = false;
  for (let i = 0; i < 80 && !reached; i += 1) {
    await page.keyboard.press("Tab");
    reached = await nav.evaluate((node) =>
      node.contains(document.activeElement),
    );
  }
  expect(reached).toBe(true);
});
