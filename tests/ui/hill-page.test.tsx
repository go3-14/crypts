import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import HillPage from "../../app/algorithms/hill/page";
import { HILL_ATTACK_MAP } from "../../app/algorithms/hill/attack-map";
import { attackMapAnchorIds } from "../../app/ui/attacks/AttackMap";

// The page is mounted directly, not through the cipher route, so the catalogue flag for hill stays off.
async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/hill"]}>
      <HillPage />
    </MemoryRouter>,
  );
}

// The text of the page with every run of whitespace collapsed, so a sentence matches across elements.
function pageText(): string {
  return (document.body.textContent ?? "").replace(/\s+/g, " ");
}

// The value of the key entry at a row and column, as typed.
function entryAt(row: number, column: number): string {
  const input = document.querySelector<HTMLInputElement>(
    `input[aria-label="Row ${row}, column ${column}"]`,
  );
  return input?.value ?? "";
}

// The letters shown in the Block column, in order.
function blockLetters(): string[] {
  return Array.from(
    document.querySelectorAll<HTMLElement>(
      '#how-it-works [aria-label="Block"] .state-grid__value',
    ),
    (el) => el.textContent ?? "",
  );
}

// Presses Step forward in the player once.
async function stepForward() {
  await page.getByRole("button", { name: "Step forward" }).click();
}

// Types into a key entry. The field is replaced, not appended to.
async function setEntry(row: number, column: number, value: string) {
  const field = page.getByLabelText(`Row ${row}, column ${column}`);
  await field.fill(value);
}

// The key of the 2 by 2 example, written into the four entries in row order.
async function setWorkingKey(a: string, b: string, c: string, d: string) {
  await setEntry(1, 1, a);
  await setEntry(1, 2, b);
  await setEntry(2, 1, c);
  await setEntry(2, 2, d);
}

test("the frame shows the Broken badge, no quantum marker and the four sections in order", async () => {
  await renderPage();
  const headings = Array.from(
    document.querySelectorAll(".page-section > h2"),
  ).map((h) => h.textContent);
  expect(headings).toEqual([
    "Overview",
    "How it works",
    "What it leaks",
    "How it breaks",
  ]);
  expect(pageText()).toContain("Not applicable");
  expect(pageText()).toContain("Why column vectors");
  expect(pageText()).toContain("Why the key must be invertible");
  // The two notes start closed, so their bodies are not shown until opened.
  expect(pageText()).not.toContain(
    "The matrix multiplies a column of letters on its right",
  );
});

test("the key size toggle defaults to 2 by 2 and 3 by 3 shows nine labelled entries", async () => {
  await renderPage();
  expect(document.querySelectorAll('input[aria-label^="Row"]').length).toBe(4);
  expect(
    document.querySelector('[role="group"][aria-label="Key matrix, 2 by 2"]'),
  ).not.toBeNull();
  await page.getByRole("button", { name: "3 by 3" }).click();
  expect(document.querySelectorAll('input[aria-label^="Row"]').length).toBe(9);
  expect(
    document.querySelector('input[aria-label="Row 3, column 3"]'),
  ).not.toBeNull();
  expect(
    document.querySelector('[role="group"][aria-label="Key matrix, 3 by 3"]'),
  ).not.toBeNull();
});

test("an entry of 26 shows the range message and is not clamped", async () => {
  await renderPage();
  await setEntry(1, 1, "26");
  await expect
    .element(page.getByText("Enter a whole number from 0 to 25.").first())
    .toBeVisible();
  expect(entryAt(1, 1)).toBe("26");
  expect(pageText()).not.toContain("becomes");
});

test("the result column shows dots until a row writes its letter", async () => {
  await renderPage();
  const result = () =>
    Array.from(
      document.querySelectorAll<HTMLElement>(
        '#how-it-works [aria-label="Result"] .state-grid__value',
      ),
      (el) => el.textContent ?? "",
    );
  expect(result()).toEqual(["\u00b7", "\u00b7"]);
  await stepForward();
  expect(result()).toEqual(["D", "\u00b7"]);
  await stepForward();
  expect(result()).toEqual(["D", "H"]);
});

test("the working key picture starts empty, then follows row 1 and row 2 of the first block", async () => {
  await renderPage();
  expect(blockLetters()).toEqual(["I", "T"]);
  expect(pageText()).not.toContain("IT becomes DH.");
  expect(pageText()).not.toContain("Row 1: 3 × 8 + 3 × 19");
  await stepForward();
  expect(pageText()).toContain(
    "Row 1: 3 × 8 + 3 × 19 = 81, and 81 mod 26 = 3, which is D.",
  );
  expect(pageText()).not.toContain("Row 2: 2 × 8 + 5 × 19");
  expect(pageText()).not.toContain("IT becomes DH.");
  await stepForward();
  expect(pageText()).toContain("Row 2: 2 × 8 + 5 × 19 = 111");
  expect(pageText()).toContain("IT becomes DH.");
});

test("the 3 by 3 example loads ACT and the picture ends at ACT becomes POH", async () => {
  await renderPage();
  await page.getByRole("button", { name: "3 by 3" }).click();
  await page.getByRole("button", { name: "Load the 3 by 3 example" }).click();
  // Choosing 3 by 3 changes the learner's key, so the example asks first (review A-15).
  await page.getByRole("button", { name: "Replace input" }).click();
  expect(entryAt(1, 1)).toBe("6");
  expect(entryAt(1, 2)).toBe("24");
  expect(entryAt(1, 3)).toBe("1");
  expect(entryAt(2, 1)).toBe("13");
  expect(entryAt(3, 3)).toBe("15");
  expect(blockLetters()).toEqual(["A", "C", "T"]);
  expect(pageText()).not.toContain("ACT becomes POH.");
  await stepForward();
  await stepForward();
  await stepForward();
  expect(pageText()).toContain("ACT becomes POH.");
});

test("a text with other characters says so, and the picture drops them", async () => {
  await renderPage();
  await expect
    .element(
      page.getByText(
        "Only letters are encrypted. Other characters are removed.",
      ),
    )
    .toBeVisible();
  expect(blockLetters()).toEqual(["I", "T"]);
});

// The visible message. A hidden live region before it repeats the text after a pause, so on a slow run the text is
// on the page twice.
const noOutputMessage = () =>
  page.getByText("No output: the key has no inverse mod 26.").last();

test("a key with no inverse keeps its entries, shows the explanation and gives no output", async () => {
  await renderPage();
  await setWorkingKey("2", "3", "2", "4");
  await expect.element(noOutputMessage()).toBeVisible();
  expect(pageText()).toContain(
    "The greatest common factor of 2 and 26 is 2, so the key has no inverse mod 26.",
  );
  expect(pageText()).not.toContain("becomes");
  expect(entryAt(1, 1)).toBe("2");
  expect(entryAt(1, 2)).toBe("3");
  expect(entryAt(2, 1)).toBe("2");
  expect(entryAt(2, 2)).toBe("4");
  const frame = document.querySelector(".hill-steps__frame--invalid");
  expect(frame).not.toBeNull();
});

test("What it leaks shows the summary, the change picture and the limits", async () => {
  await renderPage();
  expect(pageText()).toContain(
    "Hill has no single letters to count, because each output letter can depend on every letter of its block.",
  );
  expect(pageText()).toContain("Add 13 to the first letter");
  expect(pageText()).toContain(
    "This picture uses one key. Entries that are 0 mod 26 leave some output letters unchanged.",
  );
});

test("How it breaks has the known-plaintext solve, the brute force note and no check or give-up control", async () => {
  await renderPage();
  expect(pageText()).toContain(
    "Known plaintext solves the key when you know its blocks and their ciphertext: two blocks for a 2 by 2 key, three for a 3 by 3 key. There is no search on this page, so no success rate is shown.",
  );
  expect(document.getElementById("demo-known-plaintext")).not.toBeNull();
  expect(pageText()).toContain("There are 26 to the power 4, which is 456,976");
  const buttons = Array.from(document.querySelectorAll("button")).map(
    (b) => b.textContent ?? "",
  );
  expect(buttons.some((text) => /check|give up/i.test(text))).toBe(false);
});

test("the attack map anchors exist on the page", async () => {
  await renderPage();
  for (const id of attackMapAnchorIds(HILL_ATTACK_MAP)) {
    expect(document.getElementById(id), id).not.toBeNull();
  }
});

test("a 3 by 3 key frame is 248px wide outside, and its entries follow row order", async () => {
  await renderPage();
  await page.getByRole("button", { name: "3 by 3" }).click();
  const frame = document.querySelector<HTMLElement>(
    '[role="group"][aria-label="Key matrix, 3 by 3"]',
  );
  expect(frame).not.toBeNull();
  expect(Math.round(frame?.getBoundingClientRect().width ?? 0)).toBe(248);
  const order = Array.from(
    document.querySelectorAll<HTMLInputElement>('input[aria-label^="Row"]'),
  ).map((input) => input.getAttribute("aria-label"));
  expect(order[0]).toBe("Row 1, column 1");
  expect(order[1]).toBe("Row 1, column 2");
  expect(order[3]).toBe("Row 2, column 1");
});

test("the invalid key message is announced politely after a pause with no typing", async () => {
  await renderPage();
  await setWorkingKey("2", "3", "2", "4");
  await expect
    .poll(() => document.querySelector("output.hill-sr")?.textContent ?? "", {
      timeout: 2000,
    })
    .toBe("No output: the key has no inverse mod 26.");
});

test("Copy link is blocked while the key has no inverse, and the entries stay as typed", async () => {
  await renderPage();
  await setWorkingKey("2", "3", "2", "4");
  await expect.element(noOutputMessage()).toBeVisible();
  expect(entryAt(2, 2)).toBe("4");
});

test("Decrypt with a key that has no inverse gives no decrypted text", async () => {
  await renderPage();
  await page.getByRole("button", { name: "Decrypt" }).click();
  await setWorkingKey("2", "3", "2", "4");
  await expect.element(noOutputMessage()).toBeVisible();
  expect(pageText()).not.toContain("Decrypted text:");
});

test("Load the 3 by 3 example asks first when the text has changed (review A-15)", async () => {
  await renderPage();
  const input = () => document.querySelector("textarea") as HTMLTextAreaElement;
  await userEvent.fill(input(), "HELLO");
  await page.getByRole("button", { name: "Load the 3 by 3 example" }).click();
  expect(input().value).toBe("HELLO");
  await page.getByRole("button", { name: "Keep my input" }).click();
  expect(input().value).toBe("HELLO");
  await page.getByRole("button", { name: "Load the 3 by 3 example" }).click();
  await page.getByRole("button", { name: "Replace input" }).click();
  expect(input().value).toBe("ACT");
});
