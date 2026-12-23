import { expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter, Route, Routes } from "react-router";
import CipherRoute from "../../app/routes/cipher";

// Phase 1 behaviour of the Vigenère page. These guards pin what the page shows and does before
// the shared grid changes the tabula recta, so a regression in any of them fails here.

async function renderAt(path: string) {
  await render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/ciphers/:slug" element={<CipherRoute />} />
      </Routes>
    </MemoryRouter>,
  );
}

function input(id: string): HTMLInputElement | HTMLTextAreaElement {
  const el = document.getElementById(id);
  if (
    !(el instanceof HTMLInputElement) &&
    !(el instanceof HTMLTextAreaElement)
  ) {
    throw new Error(`missing field ${id}`);
  }
  return el;
}

function sectionById(id: string): HTMLElement {
  const el = document.getElementById(id);
  if (el === null) {
    throw new Error(`missing section ${id}`);
  }
  return el;
}

// Longer than the default one second, so a busy machine does not fail a correct page.
const WAIT = { timeout: 10000 };

// One of the two View toggles, found by its text. The toggles sit in a container that only shows
// at wide widths, so they are found in the DOM and not by visibility.
function viewToggle(name: string): HTMLButtonElement {
  const group = document.querySelector('[aria-label="View"]');
  const button = Array.from(group?.querySelectorAll("button") ?? []).find(
    (candidate) => candidate.textContent?.trim() === name,
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error(`missing view toggle ${name}`);
  }
  return button;
}

// The view the page has chosen, from the class it sets on the .views wrapper.
function activeView(): string | null {
  const className = document.querySelector(".views")?.className ?? "";
  return /views--(tabula|shift)/.exec(className)?.[1] ?? null;
}

test.beforeEach(async () => {
  await page.viewport(1280, 900);
});

test("(a) the View toggle switches between the tabula recta and the shift view", async () => {
  await renderAt("/ciphers/vigenere");
  // The player renders after mount, so wait for its View group before reading the DOM.
  await vi.waitFor(() => {
    expect(document.querySelector('[aria-label="View"]')).not.toBeNull();
  }, WAIT);
  expect(activeView()).toBe("tabula");
  expect(viewToggle("Tabula recta").getAttribute("aria-pressed")).toBe("true");
  expect(viewToggle("Shift view").getAttribute("aria-pressed")).toBe("false");
  expect(document.querySelector(".views__tabula")).not.toBeNull();

  viewToggle("Shift view").click();
  await vi.waitFor(() => {
    expect(activeView()).toBe("shift");
  }, WAIT);
  expect(viewToggle("Shift view").getAttribute("aria-pressed")).toBe("true");
  expect(viewToggle("Tabula recta").getAttribute("aria-pressed")).toBe("false");
  expect(document.querySelector(".views__shift")).not.toBeNull();

  viewToggle("Tabula recta").click();
  await vi.waitFor(() => {
    expect(activeView()).toBe("tabula");
  }, WAIT);
  expect(viewToggle("Tabula recta").getAttribute("aria-pressed")).toBe("true");
  expect(viewToggle("Shift view").getAttribute("aria-pressed")).toBe("false");
});

test("(b) What happens has a sentence at step 0 and still has one after a step", async () => {
  await renderAt("/ciphers/vigenere");
  await expect
    .element(page.getByRole("heading", { name: "What happens" }))
    .toBeVisible();
  const sentence = () =>
    document
      .querySelector(".what-happens__live .what-happens__body")
      ?.textContent?.trim() ?? "";
  expect(sentence().length).toBeGreaterThan(0);

  await page.getByRole("button", { name: "Step forward" }).click();
  expect(sentence().length).toBeGreaterThan(0);
});

test("(c) Keyboard keys opens the key map, which lists the Phase 1 rows", async () => {
  await renderAt("/ciphers/vigenere");
  await page.getByRole("button", { name: "Keyboard keys" }).click();
  await expect
    .element(page.getByRole("dialog", { name: "Keyboard keys" }))
    .toBeVisible();
  const map = document.querySelector<HTMLElement>(".keyboard-map");
  expect(map).not.toBeNull();
  const keys = Array.from(map?.querySelectorAll("kbd") ?? []).map(
    (key) => key.textContent,
  );
  expect(keys).toEqual([
    "Space",
    "Right arrow",
    "Left arrow",
    "Shift + Right arrow",
    "Shift + Left arrow",
    "Home",
    "End",
    "Up arrow",
    "Down arrow",
    "Escape",
    "?",
  ]);
  expect(map?.textContent).toContain("Next line (16 characters on desktop)");
});

// W-2: the key map says Shift + arrow moves the next line of 16 characters on desktop, so a desktop
// tape line must hold 16 characters, and the jump is one line.
test("(g) on desktop a Vigenere tape line holds the 16 characters that Shift with the arrows moves", async () => {
  await page.viewport(1280, 900);
  await renderAt("/ciphers/vigenere");
  const firstLine = document.querySelector<HTMLElement>(
    ".tape-window .tape__block .tape__row .tape__cells",
  );
  expect(firstLine).not.toBeNull();
  expect(firstLine?.children.length).toBe(16);
});

test("(d) Escape closes the key map and returns focus to the Keyboard keys button", async () => {
  await renderAt("/ciphers/vigenere");
  const trigger = page.getByRole("button", { name: "Keyboard keys" });
  await trigger.click();
  await expect
    .element(page.getByRole("dialog", { name: "Keyboard keys" }))
    .toBeVisible();

  await userEvent.keyboard("{Escape}");
  await vi.waitFor(() => {
    expect(document.querySelector(".keyboard-map")).toBeNull();
  }, WAIT);
  await vi.waitFor(() => {
    expect(document.activeElement).toBe(trigger.element());
  }, WAIT);
});

test("(e) Overview shows the summary, both formulas, the status and two closed notes", async () => {
  await renderAt("/ciphers/vigenere");
  const overview = sectionById("overview");

  expect(
    overview.querySelector(".page-section__summary")?.textContent,
  ).toContain("Vigenère encrypts each letter with a Caesar shift.");
  // Both formulas are rendered by KaTeX, not left as source text.
  expect(overview.querySelectorAll(".katex-display")).toHaveLength(2);

  const status = Array.from(overview.querySelectorAll("dt")).find(
    (term) => term.textContent === "Security status",
  );
  expect(status?.nextElementSibling?.textContent).toContain("Broken");

  const notes = Array.from(overview.querySelectorAll(".note__trigger"));
  expect(notes.map((note) => note.textContent)).toEqual([
    "Index of coincidence",
    "Kasiski examination",
  ]);
  for (const note of notes) {
    expect(note.getAttribute("aria-expanded")).toBe("false");
  }

  await expect
    .element(page.getByRole("button", { name: "How it works" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "What it leaks" }))
    .toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "How it breaks" }))
    .toBeVisible();
});

test("(f) the input panel has labelled Mode, Input and Example controls, and Example asks before it replaces typed input", async () => {
  await renderAt("/ciphers/vigenere");
  await expect
    .element(page.getByRole("region", { name: "Input" }))
    .toBeVisible();
  await expect.element(page.getByRole("group", { name: "Mode" })).toBeVisible();
  await expect
    .element(page.getByRole("button", { name: "Encrypt" }))
    .toHaveAttribute("aria-pressed", "true");

  // Typed text that differs from the example. Choosing another example must ask first.
  await userEvent.fill(input("text-input"), "HELLO");
  await page.getByRole("combobox", { name: "Example" }).click();
  await page
    .getByRole("option", {
      name: "Worked example, ATTACKATDAWN with key LEMON",
    })
    .click();
  await expect
    .element(page.getByRole("dialog", { name: "Replace input" }))
    .toBeVisible();
  expect(input("text-input").value).toBe("HELLO");
});
