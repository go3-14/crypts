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
  // The five pages of Phase 3 and Phase 2's Vigenère page. A catalogue change that drops one fails here.
  expect(classical.map((entry) => entry.slug).sort()).toEqual(
    ["affine", "atbash", "caesar", "substitution", "vigenere"].sort(),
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
