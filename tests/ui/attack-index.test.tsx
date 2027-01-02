import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes, StaticRouter } from "react-router";
import AttacksRoute from "../../app/routes/attacks";
import { AttackIndex } from "../../app/ui/attacks/AttackIndex";
import { indexAnchor } from "../../app/ui/attacks/AttackMap";
import { CAESAR_ATTACK_MAP } from "../../app/algorithms/caesar/attack-map";
import { AFFINE_ATTACK_MAP } from "../../app/algorithms/affine/attack-map";
import { ATBASH_ATTACK_MAP } from "../../app/algorithms/atbash/attack-map";
import { SUBSTITUTION_ATTACK_MAP } from "../../app/algorithms/substitution/attack-map";
import { VIGENERE_ATTACK_MAP } from "../../app/algorithms/vigenere/attack-map";
import { AES_ATTACK_MAP } from "../../app/algorithms/aes/attack-map";
import { AUTOKEY_ATTACK_MAP } from "../../app/algorithms/autokey/attack-map";
import { HILL_ATTACK_MAP } from "../../app/algorithms/hill/attack-map";
import { PLAYFAIR_ATTACK_MAP } from "../../app/algorithms/playfair/attack-map";
import { ENIGMA_ATTACK_MAP } from "../../app/algorithms/enigma/attack-map";
import { RAIL_FENCE_ATTACK_MAP } from "../../app/algorithms/rail-fence/attack-map";
import { COLUMNAR_ATTACK_MAP } from "../../app/algorithms/columnar-transposition/attack-map";
import { OTP_ATTACK_MAP } from "../../app/algorithms/one-time-pad/attack-map";
import { CHACHA_ATTACK_MAP } from "../../app/algorithms/chacha20/attack-map";
import { RC4_ATTACK_MAP } from "../../app/algorithms/rc4/attack-map";
import type { AttackMapRow } from "../../app/attacks/types";

// The rows of the fifteen open pages, keyed by page slug, as the index must list them.
const PAGE_ROWS: [string, readonly AttackMapRow[]][] = [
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
const TOTAL_ROWS = PAGE_ROWS.reduce((sum, [, rows]) => sum + rows.length, 0);

// The container of the index this test mounted. Every helper reads only that container.
let scope: HTMLElement = document.body;

async function renderIndex() {
  const view = await render(
    <MemoryRouter initialEntries={["/attacks"]}>
      <AttackIndex />
    </MemoryRouter>,
  );
  scope = view.container;
  // The filters are disabled until hydration. Wait until the first toggle is enabled.
  await vi.waitFor(() => {
    const toggle = scope.querySelector<HTMLButtonElement>(
      ".attack-index__filter .attack-toggle__item",
    );
    expect(toggle?.disabled).toBe(false);
  });
}

function mainList(): HTMLElement {
  const el = scope.querySelector<HTMLElement>(".attack-index__main");
  if (el === null) throw new Error("the main list is missing");
  return el;
}

function noPracticalList(): HTMLElement {
  const el = scope.querySelector<HTMLElement>(".attack-index__none");
  if (el === null) throw new Error("the separate list is missing");
  return el;
}

function entryNames(root: HTMLElement): string[] {
  return [...root.querySelectorAll<HTMLElement>(".attack-index__name")].map(
    (el) => el.textContent ?? "",
  );
}

function status(): string {
  return (
    scope.querySelector<HTMLElement>('output[aria-live="polite"]')
      ?.textContent ?? ""
  );
}

function toggle(name: string): HTMLButtonElement {
  const found = [
    ...scope.querySelectorAll<HTMLButtonElement>(".attack-toggle__item"),
  ].find((el) => el.textContent === name);
  if (found === undefined) throw new Error(`no toggle named ${name}`);
  return found;
}

afterEach(async () => {
  // Every test mounts its own index. The helpers read the document, so an earlier mount must not remain.
  await cleanup();
});

test.beforeEach(async () => {
  await page.viewport(1280, 900);
  window.history.replaceState(null, "", window.location.pathname);
});

test("the header names the techniques and pages from the maps, and the summary is stated", async () => {
  await renderIndex();
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Attacks" }))
    .toBeVisible();
  const summary = scope.querySelector(".attack-index__header .label-muted");
  expect(summary?.textContent).toMatch(/^\d+ techniques on 15 pages\. /);
});

test("with every filter off the full list shows and the count of entries is stated", async () => {
  await renderIndex();
  expect(status()).toMatch(/^\d+ techniques shown\.$/);
  const total = Number(status().split(" ")[0]);
  expect(
    entryNames(mainList()).length + entryNames(noPracticalList()).length,
  ).toBe(total);
});

test("every row of every open page is listed exactly once, each linked to its row or live demo", async () => {
  await renderIndex();
  const links = [
    ...scope.querySelectorAll<HTMLAnchorElement>(".attack-index__link"),
  ].map((a) => a.getAttribute("href") ?? "");
  expect(links).toHaveLength(TOTAL_ROWS);
  const expected = PAGE_ROWS.flatMap(([slug, rows]) =>
    rows.map((row) => `/ciphers/${slug}#${indexAnchor(row)}`),
  ).sort((a, b) => a.localeCompare(b));
  expect([...links].sort((a, b) => a.localeCompare(b))).toEqual(expected);
});

test("the Cause filter narrows the main list and states how many entries are shown", async () => {
  await renderIndex();
  const before = entryNames(mainList()).length;
  await userEvent.click(toggle("Parameters"));
  await expect
    .element(page.getByRole("button", { name: "Parameters" }))
    .toHaveAttribute("aria-pressed", "true");
  const after = entryNames(mainList()).length;
  expect(after).toBeGreaterThan(0);
  expect(after).toBeLessThan(before);
  expect(status()).toMatch(/^\d+ of \d+ techniques shown\.$/);
  for (const row of scope.querySelectorAll(".attack-index__row")) {
    expect(row.textContent).toContain("Parameters");
  }
  await userEvent.click(toggle("All causes"));
  expect(entryNames(mainList()).length).toBe(before);
});

test("the Feasibility filter narrows the main list only, so the separate list still shows the full-key row", async () => {
  await renderIndex();
  await userEvent.click(toggle("Toy parameters only"));
  expect(entryNames(mainList())).not.toContain("Full key recovery");
  for (const row of mainList().querySelectorAll(".attack-index__row")) {
    expect(row.textContent).toContain("Toy parameters only");
  }
  expect(entryNames(noPracticalList())).toEqual(["Full key recovery"]);
});

test("the cause filter applies to the separate list, and the feasibility filter does not", async () => {
  await renderIndex();
  await userEvent.click(toggle("Algorithm"));
  expect(entryNames(noPracticalList())).toEqual([]);
  await expect
    .element(
      page.getByRole("heading", {
        level: 2,
        name: "No practical attack known",
      }),
    )
    .toBeVisible();
  await userEvent.click(toggle("All causes"));
  await userEvent.click(toggle("Practical"));
  expect(entryNames(noPracticalList())).toEqual(["Full key recovery"]);
});

test("the full-key row appears only in the No practical attack known list, and the index never says AES is broken", async () => {
  await renderIndex();
  expect(entryNames(mainList())).not.toContain("Full key recovery");
  expect(noPracticalList().textContent).toContain("Full AES is not broken");
  expect(scope.textContent ?? "").not.toMatch(/AES (is )?broken/i);
});

test("an entry with one algorithm reads as one algorithm, and an entry with several reads in the plural", async () => {
  await renderIndex();
  const counts = [
    ...scope.querySelectorAll<HTMLElement>(".attack-index__head .label-muted"),
  ].map((el) => el.textContent ?? "");
  expect(counts).toContain("1 algorithm");
  expect(counts.some((text) => /^\d+ algorithms$/.test(text))).toBe(true);
  expect(counts.some((text) => text === "1 algorithms")).toBe(false);
});

test("a filter with no match shows the empty heading and Clear filters, and Clear filters restores the list and moves focus to the Cause filter", async () => {
  await renderIndex();
  const full = entryNames(mainList()).length;
  await userEvent.click(toggle("Misuse"));
  await userEvent.click(toggle("Toy parameters only"));
  await expect
    .element(
      page.getByRole("heading", { name: "No attacks match these filters" }),
    )
    .toBeVisible();
  expect(status()).toMatch(/^0 of \d+ techniques shown\.$/);
  const clear = page.getByRole("button", { name: "Clear filters" });
  await clear.click();
  expect(entryNames(mainList()).length).toBe(full);
  expect(scope.querySelector(".attack-index__empty")).toBeNull();
  expect(document.activeElement).toBe(toggle("All causes"));
});

test("the index is pre-rendered with every entry and link, so it reads before any script runs", () => {
  const html = renderToStaticMarkup(
    <StaticRouter location="/attacks">
      <AttackIndex />
    </StaticRouter>,
  );
  expect(html).toContain("<h1");
  expect(html.match(/class="attack-index__row"/g)?.length).toBe(TOTAL_ROWS);
  expect(html).toContain("Full key recovery");
  // The filters are disabled in the static markup, because they need the page to be interactive.
  expect(html).toContain('data-hydrated="false"');
});

test("the route renders the index heading and the entries inside the route", async () => {
  const view = await render(
    <MemoryRouter initialEntries={["/attacks"]}>
      <Routes>
        <Route path="/attacks" element={<AttacksRoute />} />
      </Routes>
    </MemoryRouter>,
  );
  scope = view.container;
  await expect
    .element(page.getByRole("heading", { level: 1, name: "Attacks" }))
    .toBeVisible();
  expect(scope.querySelectorAll(".attack-index__link").length).toBe(TOTAL_ROWS);
});

test("an entry with several algorithms wraps its list with no horizontal scroll at 320 pixels", async () => {
  await page.viewport(320, 800);
  await renderIndex();
  const overflow =
    document.documentElement.scrollWidth - document.documentElement.clientWidth;
  expect(overflow).toBeLessThanOrEqual(0);
  for (const row of scope.querySelectorAll<HTMLElement>(".attack-index__row")) {
    expect(row.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  }
});

test("each algorithm shows its own reason, and no line says where on its page the demo sits", async () => {
  await renderIndex();
  const text = scope.textContent ?? "";
  expect(text).toContain("The key has 26 values, so every shift can be tried.");
  expect(text).toContain("Only 312 valid keys, so every key can be tried.");
  expect(text).not.toMatch(/, (above|below)/);
  expect(text).toContain("Live demo");
});
