import { expect, test } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import LabRoute from "../../app/routes/lab";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { LAB_NAV_SECTIONS } from "../../app/lab/LabSectionNav";

const EMPTY_COPY = "Paste text to see this measure.";

async function renderLab(state?: unknown) {
  await render(
    <MemoryRouter initialEntries={[{ pathname: "/lab", state }]}>
      <Routes>
        <Route path="/lab" element={<LabRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function textarea(): HTMLTextAreaElement {
  const el = document.getElementById("lab-text");
  if (!(el instanceof HTMLTextAreaElement)) {
    throw new Error("the lab text field is missing");
  }
  return el;
}

function sectionBodies(): string[] {
  return Array.from(
    document.querySelectorAll('[data-testid="lab-section-body"]'),
    (el) => el.textContent ?? "",
  );
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("a typed text of 4001 characters keeps the whole text, names the cut and analyses only the first 4,000", async () => {
  await renderLab();
  await page.getByLabelText("Text to analyse").fill("a".repeat(4000) + "b");
  await expect.poll(() => textarea().value.length).toBe(4001);
  await expect
    .poll(
      () =>
        document.querySelector('[data-testid="text-limit"]')?.textContent ?? "",
    )
    .toContain(
      "The lab analyses the first 4,000 characters, so the figures below use only those. Paste a shorter part to analyse the rest.",
    );
  expect(document.querySelector('[data-testid="text-count"]')).toBeNull();
  // Only the first 4,000 letters are counted: every letter is A, so the B after them is not analysed.
  await expect
    .poll(
      () => document.querySelector("#letters .leak-sr-only")?.textContent ?? "",
    )
    .toBe("A is the most common letter, 100.0 percent.");
});

test("a text of exactly 4000 characters is accepted with no limit message", async () => {
  await renderLab();
  await page.getByLabelText("Text to analyse").fill("a".repeat(4000));
  await expect.poll(() => textarea().value.length).toBe(4000);
  expect(document.querySelector('[data-testid="text-limit"]')).toBeNull();
  expect(document.querySelector('[data-testid="text-count"]')).not.toBeNull();
});

test("Clear opens the confirmation and confirming returns the empty state", async () => {
  await renderLab();
  await expect
    .element(page.getByRole("button", { name: "Clear the text", exact: true }))
    .toBeVisible();
  await page
    .getByRole("button", { name: "Clear the text", exact: true })
    .click();
  await expect
    .element(page.getByRole("heading", { name: "Clear this text?" }))
    .toBeVisible();
  await page.getByRole("button", { name: "Clear text", exact: true }).click();
  await expect.poll(() => textarea().value).toBe("");
  await expect
    .element(page.getByRole("heading", { name: "Nothing to analyse yet" }))
    .toBeVisible();
  expect(sectionBodies().every((body) => body === EMPTY_COPY)).toBe(true);
});

test("Keep my text leaves the text in place", async () => {
  await renderLab();
  await page
    .getByRole("button", { name: "Clear the text", exact: true })
    .click();
  await page.getByRole("button", { name: "Keep my text", exact: true }).click();
  await expect.poll(() => textarea().value).toBe(ANALYSIS_EXAMPLE.ciphertext);
});

test("loading router state leaves the address and the storage unchanged", async () => {
  const before = window.location.href;
  await renderLab({ text: "Hello secret text" });
  await expect.poll(() => textarea().value).toBe("Hello secret text");
  expect(window.location.href).toBe(before);
  expect(window.location.hash).toBe("");
  for (const store of [window.localStorage, window.sessionStorage]) {
    for (let i = 0; i < store.length; i++) {
      const key = store.key(i) ?? "";
      expect(store.getItem(key) ?? "").not.toContain("Hello secret text");
    }
  }
});

test("an over-long carried text is kept whole and its first 4,000 characters are analysed", async () => {
  await renderLab({ text: "b".repeat(4001) });
  await expect.poll(() => textarea().value.length).toBe(4001);
  await expect
    .poll(
      () =>
        document.querySelector('[data-testid="text-limit"]')?.textContent ?? "",
    )
    .toContain("This text has 4,001 characters.");
  await expect
    .poll(
      () => document.querySelector("#letters .leak-sr-only")?.textContent ?? "",
    )
    .toBe("B is the most common letter, 100.0 percent.");
});

test("the section nav lists the eight sections in order, the identification entry first", async () => {
  await renderLab();
  const labels = LAB_NAV_SECTIONS.map((section) => section.label);
  expect(labels).toEqual([
    "Which cipher",
    "Letters",
    "Digrams",
    "Common pairs",
    "Index and entropy",
    "Repeats",
    "Autocorrelation",
    "Key length",
  ]);
  for (const section of LAB_NAV_SECTIONS) {
    expect(document.getElementById(section.id)).not.toBeNull();
    await expect
      .element(page.getByRole("button", { name: section.label, exact: true }))
      .toBeVisible();
  }
});

test("a carried text leaves the example select without an example, and picking one names it again", async () => {
  await renderLab({ text: "WKLV LV D WHVW", page: "Caesar cipher" });
  const trigger = page.getByRole("combobox", { name: "Example" });
  await expect
    .poll(() => trigger.element().textContent)
    .toContain("Choose an example");
  await trigger.click();
  await page.getByRole("option", { name: /Plain English/ }).click();
  await page.getByRole("button", { name: "Replace input" }).click();
  await expect.poll(() => textarea().value).toBe(ANALYSIS_EXAMPLE.plaintext);
  await expect
    .poll(() => trigger.element().textContent)
    .toContain("Plain English");
});

test("on a phone the letter values are open, the button offers to hide them, and the table keeps its headings", async () => {
  await page.viewport(360, 800);
  await renderLab();
  const button = page
    .getByRole("button", { name: "Hide the values", exact: true })
    .first();
  await expect.element(button).toBeVisible();
  const table = document.querySelector("#letters table");
  if (table === null) throw new Error("the letter table is missing");
  expect(
    table.querySelector("thead")?.getBoundingClientRect().height,
  ).toBeGreaterThan(0);
  expect(table.getBoundingClientRect().width).toBeLessThanOrEqual(360);
  // One line a row: 26 letters stay well under the 3,000 pixels they took when each value had its own line.
  expect(table.getBoundingClientRect().height).toBeLessThan(1300);
  await button.click();
  await expect
    .element(
      page
        .getByRole("button", { name: "Show the values", exact: true })
        .first(),
    )
    .toBeVisible();
});
