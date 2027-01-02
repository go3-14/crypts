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
  { name: "Autokey page", address: "ciphers/autokey" },
  { name: "Hill page", address: "ciphers/hill" },
  { name: "Playfair page", address: "ciphers/playfair" },
  { name: "Enigma page", address: "ciphers/enigma" },
  { name: "rail fence page", address: "ciphers/rail-fence" },
  { name: "columnar page", address: "ciphers/columnar-transposition" },
  { name: "one-time pad page", address: "ciphers/one-time-pad" },
  { name: "ChaCha20 page", address: "ciphers/chacha20" },
  { name: "RC4 page", address: "ciphers/rc4" },
  { name: "lab", address: "lab" },
  { name: "attack index", address: "attacks" },
  { name: "planned page", address: "ciphers/des" },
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

test("on a 320 pixel phone every ranked restart shows its score and its button without sideways scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("ciphers/substitution");
  await page.getByRole("button", { name: "Run search", exact: true }).click();
  const table = page.locator(".search-results__ranked .ranked-table-wrap");
  await expect(table).toBeVisible({ timeout: 60_000 });
  const fit = await table.evaluate((el) => ({
    scroll: el.scrollWidth,
    client: el.clientWidth,
  }));
  expect(fit.scroll).toBeLessThanOrEqual(fit.client);
  const row = table.locator("tbody tr").first();
  await expect(row).toContainText(/-\d+\.\d/);
  const button = await row.getByRole("button").boundingBox();
  expect(button).not.toBeNull();
  expect((button?.x ?? 0) + (button?.width ?? 999)).toBeLessThanOrEqual(320);
});
