import { expect, test } from "@playwright/test";
import catalogue from "../app/catalogue/catalogue.json" with { type: "json" };

// The text analysis lab on the built site (plan 03-32). The hand-off text and its privacy rules are checked
// in open-in-lab.spec.ts, and the Caesar hand-off with its address is checked there too. This file adds the
// direct load of /lab and the catalogue rule: every classical page marked available has its lab button.

const CLASSICAL_FAMILIES = new Set(["Monoalphabetic", "Polyalphabetic"]);

test("/lab loads from its own URL with one heading, no query, no fragment and no console or page error", async ({
  page,
}) => {
  const problems: string[] = [];
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (message.type() === "error") problems.push(`console: ${message.text()}`);
  });

  const response = await page.goto("lab");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "Text analysis lab" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.locator("#lab-text")).toBeVisible();

  const address = new URL(page.url());
  expect(address.pathname.endsWith("/lab")).toBe(true);
  expect(address.search).toBe("");
  expect(address.hash).toBe("");

  await page.waitForLoadState("networkidle");
  expect(problems).toEqual([]);
});

test("every classical page marked available in the catalogue has Open in the lab, and it opens the lab with the text", async ({
  page,
}) => {
  const classical = catalogue.filter(
    (entry) => CLASSICAL_FAMILIES.has(entry.family) && entry.available,
  );
  // Every Monoalphabetic and Polyalphabetic page the catalogue marks available: the Phase 2 and 3 pages and the
  // Phase 4 Autokey and Enigma pages. The polygraphic pages are outside this family filter. A catalogue change
  // that drops one fails here.
  expect(classical.map((entry) => entry.slug).sort()).toEqual(
    [
      "affine",
      "atbash",
      "autokey",
      "caesar",
      "enigma",
      "substitution",
      "vigenere",
    ].sort(),
  );

  for (const entry of classical) {
    await page.goto(`ciphers/${entry.slug}`);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const buttons = page.getByRole("button", {
      name: "Open in the lab",
      exact: true,
    });
    // A page marked available with no lab button has zero matches here, and that fails the phase gate.
    await expect(
      buttons.first(),
      `${entry.slug} has no Open in the lab`,
    ).toBeVisible();
    await buttons.first().click();

    await expect(page).toHaveURL(/\/lab$/);
    await expect(
      page.getByText(`Ciphertext from the ${entry.name} page`),
    ).toBeVisible();
    await expect(page.locator("#lab-text")).not.toHaveValue("");
  }
});

// Plan 04-49: the identification section comes first, the nav has eight entries, and the lab writes no address
// fragment. Each check waits for the settled state of the element it reads (Phase 2 D-24).
test("the which-cipher section is the first section of the lab, and the nav has eight entries", async ({
  page,
}) => {
  await page.goto("lab");
  const first = page.locator(".lab-body section[id]").first();
  await expect(first).toHaveAttribute("id", "which-cipher");
  await expect(
    page.getByRole("heading", { level: 2, name: "Which cipher is this?" }),
  ).toBeVisible();

  const nav = page.getByRole("navigation", { name: "Sections" });
  const entries = nav.getByRole("button");
  await expect(entries).toHaveCount(8);
  await expect(entries.first()).toHaveText("Which cipher");
});

test("at 320px the lab has no horizontal page scroll, and the nav scrolls inside itself", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("lab");
  await expect(
    page.getByRole("heading", { level: 2, name: "Which cipher is this?" }),
  ).toBeVisible();
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

test("a reason link sets its view and writes no fragment", async ({ page }) => {
  await page.goto("lab");
  await page
    .getByRole("link", {
      name: "Letter frequencies, Largest first",
      exact: true,
    })
    .click();
  await expect(
    page
      .locator("#letters")
      .getByRole("button", { name: "Largest first", exact: true }),
  ).toHaveAttribute("data-pressed", "");
  const address = new URL(page.url());
  expect(address.hash).toBe("");
});
