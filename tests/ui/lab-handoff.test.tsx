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

test("a typed text of 4001 characters shows the limit message, keeps the text and shows no figures", async () => {
  await renderLab();
  await page.getByLabelText("Text to analyse").fill("a".repeat(4001));
  await expect.poll(() => textarea().value.length).toBe(4001);
  await expect
    .poll(
      () =>
        document.querySelector('[data-testid="text-limit"]')?.textContent ?? "",
    )
    .toContain("4,000");
  expect(document.querySelector('[data-testid="text-count"]')).toBeNull();
  for (const body of sectionBodies()) {
    expect(body).not.toMatch(/\d/);
  }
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

test("an over-long carried text is refused and the working example loads", async () => {
  await renderLab({ text: "b".repeat(4001) });
  await expect.poll(() => textarea().value).toBe(ANALYSIS_EXAMPLE.ciphertext);
});

test("the section nav lists the seven measures in order, each linking to its section", async () => {
  await renderLab();
  const labels = LAB_NAV_SECTIONS.map((section) => section.label);
  expect(labels).toEqual([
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
