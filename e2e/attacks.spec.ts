import { expect, test, type Page } from "@playwright/test";
import { CAESAR_ATTACK_MAP } from "../app/algorithms/caesar/attack-map";
import { AFFINE_ATTACK_MAP } from "../app/algorithms/affine/attack-map";
import { ATBASH_ATTACK_MAP } from "../app/algorithms/atbash/attack-map";
import { SUBSTITUTION_ATTACK_MAP } from "../app/algorithms/substitution/attack-map";
import { VIGENERE_ATTACK_MAP } from "../app/algorithms/vigenere/attack-map";
import { AES_ATTACK_MAP } from "../app/algorithms/aes/attack-map";
import { AUTOKEY_ATTACK_MAP } from "../app/algorithms/autokey/attack-map";
import { HILL_ATTACK_MAP } from "../app/algorithms/hill/attack-map";
import { PLAYFAIR_ATTACK_MAP } from "../app/algorithms/playfair/attack-map";
import { ENIGMA_ATTACK_MAP } from "../app/algorithms/enigma/attack-map";
import { RAIL_FENCE_ATTACK_MAP } from "../app/algorithms/rail-fence/attack-map";
import { COLUMNAR_ATTACK_MAP } from "../app/algorithms/columnar-transposition/attack-map";
import { OTP_ATTACK_MAP } from "../app/algorithms/one-time-pad/attack-map";
import { CHACHA_ATTACK_MAP } from "../app/algorithms/chacha20/attack-map";
import { RC4_ATTACK_MAP } from "../app/algorithms/rc4/attack-map";
import type { AttackMapRow } from "../app/attacks/types";

// Addresses are relative so they resolve under the /crypts/ base URL from playwright.config.ts.
const PAGES: [string, readonly AttackMapRow[]][] = [
  ["caesar", CAESAR_ATTACK_MAP],
  ["affine", AFFINE_ATTACK_MAP],
  ["atbash", ATBASH_ATTACK_MAP],
  ["substitution", SUBSTITUTION_ATTACK_MAP],
  ["vigenere", VIGENERE_ATTACK_MAP],
  ["aes", AES_ATTACK_MAP],
  ["autokey", AUTOKEY_ATTACK_MAP],
  ["hill", HILL_ATTACK_MAP],
  ["playfair", PLAYFAIR_ATTACK_MAP],
  ["enigma", ENIGMA_ATTACK_MAP],
  ["rail-fence", RAIL_FENCE_ATTACK_MAP],
  ["columnar-transposition", COLUMNAR_ATTACK_MAP],
  ["one-time-pad", OTP_ATTACK_MAP],
  ["chacha20", CHACHA_ATTACK_MAP],
  ["rc4", RC4_ATTACK_MAP],
];

// The expected anchor for each index link: the demo anchor for a live row, else the row anchor (C22).
const LIVE = new Set(["live-above", "live-below", "live-below-limited"]);
const EXPECTED: { href: string; anchor: string; rowName: string }[] =
  PAGES.flatMap(([slug, rows]) =>
    rows.map((row) => {
      const anchor = LIVE.has(row.demo) ? `demo-${row.id}` : `attack-${row.id}`;
      return { href: `ciphers/${slug}#${anchor}`, anchor, rowName: row.name };
    }),
  );

// The bottom of the sticky header, in CSS pixels. A target must sit below it to be read.
async function headerBottom(page: Page): Promise<number> {
  return page.evaluate(
    () =>
      document.querySelector(".site-header")?.getBoundingClientRect().bottom ??
      0,
  );
}

test("SITE-03: /attacks and /attacks/ both load with status 200 and the heading Attacks", async ({
  page,
}) => {
  for (const address of ["attacks", "attacks/"]) {
    const response = await page.goto(address);
    expect(response?.status(), address).toBe(200);
    await expect(
      page.getByRole("heading", { level: 1, name: "Attacks" }),
    ).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  }
});

test("the header marks Attacks as the current page on /attacks", async ({
  page,
}) => {
  await page.goto("attacks");
  const nav = page.locator(".site-header__nav");
  await expect(nav.getByRole("link", { name: "Attacks" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(nav.getByRole("link", { name: "Lab" })).not.toHaveAttribute(
    "aria-current",
    "page",
  );
});

test("the pre-rendered page lists every row with a link before any script runs", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("attacks");
  await expect(
    page.getByRole("heading", { level: 1, name: "Attacks" }),
  ).toBeVisible();
  await expect(page.locator(".attack-index__link")).toHaveCount(
    EXPECTED.length,
  );
  await expect(
    page.getByRole("heading", { name: "No practical attack known" }),
  ).toBeVisible();
  // The filters need the page to be interactive, so they are disabled until it is.
  await expect(
    page.locator(".attack-index__filter .attack-toggle__item").first(),
  ).toBeDisabled();
  await context.close();
});

test("every link on the index opens its row or live demo, below the sticky header", async ({
  page,
}) => {
  await page.goto("attacks");
  const hrefs = await page
    .locator(".attack-index__link")
    .evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    );
  // The browser router sits under the /crypts/ base, so each index href starts with it.
  expect([...hrefs].sort()).toEqual(
    EXPECTED.map((entry) => `/crypts/${entry.href}`).sort(),
  );

  const failures: string[] = [];
  for (const { href, anchor, rowName } of EXPECTED) {
    const hash = href.slice(href.indexOf("#") + 1);
    await page.goto(href);
    await page.waitForLoadState("load");
    const element = page.locator(`[id="${hash}"]`);
    await expect(element, href).toHaveCount(1);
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
    if (!landed) failures.push(`${href}: target not in view below the header`);
    if (anchor.startsWith("attack-")) {
      const isRow = await element.evaluate(
        (el, name) =>
          el.tagName === "TR" &&
          (el.querySelector("th")?.textContent ?? "").trim() === name,
        rowName,
      );
      if (!isRow) failures.push(`${href}: target is not the row "${rowName}"`);
    }
  }
  expect(failures).toEqual([]);
});

test("the No practical attack known list holds the AES, ChaCha20 and one-time pad full-key rows only, and its links reach them", async ({
  page,
}) => {
  await page.goto("attacks");
  const none = page.locator(".attack-index__none");
  await expect(
    none.getByRole("heading", { name: "No practical attack known" }),
  ).toBeVisible();
  await expect(none.locator(".attack-index__link")).toHaveCount(3);
  await expect(none.locator(".attack-index__name")).toHaveText(
    "Full key recovery",
  );
  const hrefs = await none
    .locator(".attack-index__link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs.sort()).toEqual([
    "/crypts/ciphers/aes#attack-full-key",
    "/crypts/ciphers/chacha20#attack-full-key",
    "/crypts/ciphers/one-time-pad#attack-every-pad",
  ]);
  // The rule the list states: only trying every key or every pad has no known practical attack in any attack map.
  const noneKnown = PAGES.flatMap(([slug, rows]) =>
    rows
      .filter((row) => row.feasibility === "none-known")
      .map((row) => `${slug}:${row.id}`),
  );
  expect(noneKnown).toEqual([
    "aes:full-key",
    "one-time-pad:every-pad",
    "chacha20:full-key",
  ]);
});
