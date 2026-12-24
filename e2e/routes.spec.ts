import { expect, test } from "@playwright/test";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.

test("SITE-01: the home page lists all 42 catalogue rows and the Vigenere row reads Open", async ({
  page,
}) => {
  await page.goto("");
  await expect(
    page.getByRole("heading", { name: "Cryptography, step by step" }),
  ).toBeVisible();
  await expect(page.getByTestId("catalogue-row")).toHaveCount(42);
  const vigenere = page
    .getByTestId("catalogue-row")
    .filter({ hasText: "Vigenère cipher" });
  await expect(vigenere.getByRole("link", { name: "Open" })).toBeVisible();
});

for (const address of ["ciphers/vigenere", "ciphers/vigenere/"]) {
  test(`SITE-07: /${address} loads with status 200 and the heading Vigenère cipher`, async ({
    page,
  }) => {
    const response = await page.goto(address);
    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: "Vigenère cipher" }),
    ).toBeVisible();
  });
}

test("the built /ciphers/caesar page has exactly one h1, the route's title, and no nested page frame", async ({
  page,
}) => {
  const response = await page.goto("ciphers/caesar");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Caesar cipher" }),
  ).toBeVisible();
  await expect(page.locator(".caesar-page")).toHaveCount(1);
  await expect(page.locator(".algorithm-body .algorithm-body")).toHaveCount(0);
});

test("the built /ciphers/affine page has exactly one h1, the route's title, and no nested page frame", async ({
  page,
}) => {
  const response = await page.goto("ciphers/affine");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Affine cipher" }),
  ).toBeVisible();
  await expect(page.locator(".affine-page")).toHaveCount(1);
  await expect(page.locator(".algorithm-body .algorithm-body")).toHaveCount(0);
});

test("the built /ciphers/atbash page has exactly one h1, the route's title, and no nested page frame", async ({
  page,
}) => {
  const response = await page.goto("ciphers/atbash");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(
    page.getByRole("heading", { level: 1, name: "Atbash cipher" }),
  ).toBeVisible();
  await expect(page.locator(".atbash-page")).toHaveCount(1);
  await expect(page.locator(".algorithm-body .algorithm-body")).toHaveCount(0);
});

for (const address of ["ciphers/no-such-page", "ciphers/"]) {
  test(`SITE-07: /${address} shows No page at this address`, async ({
    page,
  }) => {
    await page.goto(address);
    await expect(
      page.getByRole("heading", { name: "No page at this address" }),
    ).toBeVisible();
  });
}
