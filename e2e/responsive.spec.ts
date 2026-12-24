import { expect, test } from "@playwright/test";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
// The phone rule (UI spec, QUAL-03): every page is readable with no horizontal scrolling of the page.
const PAGES = [
  { name: "home page", address: "" },
  { name: "Vigenere page", address: "ciphers/vigenere" },
  { name: "AES page", address: "ciphers/aes" },
  { name: "substitution page", address: "ciphers/substitution" },
  { name: "Caesar page", address: "ciphers/caesar" },
  { name: "affine page", address: "ciphers/affine" },
  { name: "Atbash page", address: "ciphers/atbash" },
  { name: "lab", address: "lab" },
  { name: "attack index", address: "attacks" },
  { name: "planned page", address: "ciphers/enigma" },
] as const;
const WIDTHS = [320, 375, 640, 768, 1024, 1280] as const;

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
