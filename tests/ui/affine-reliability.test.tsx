// The affine reliability note sits above the Try all 312 keys section. Every rate it shows is read from the
// committed affine table, and the note never blocks the Run attack button (CONTEXT D-10).
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import AffinePage from "../../app/algorithms/affine/page";
import { AFFINE_EXAMPLE } from "../../app/algorithms/affine/examples";
import reliabilityTable from "../../app/algorithms/affine/attacks/reliability.json";
import {
  affineReliability,
  affineReliabilityCopy,
} from "../../app/algorithms/affine/reliability";

// The text of the first count letters of the working example, with its punctuation up to that point.
function textOfLetters(count: number): string {
  let letters = 0;
  let out = "";
  for (const ch of AFFINE_EXAMPLE.plaintext) {
    if (letters >= count) break;
    out += ch;
    if (/[A-Za-z]/.test(ch)) letters++;
  }
  return out;
}

// The stored row for a measured length, read from the committed file.
function rowFor(letters: number) {
  const row = reliabilityTable.rows.find((item) => item.letters === letters);
  if (row === undefined) throw new Error(`no stored row for ${letters}`);
  return row;
}

function groupedCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function noteText(): string {
  return (
    document.querySelector('#how-it-breaks [role="note"]')?.textContent ?? ""
  );
}

function runButton(): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (item) => item.textContent?.trim() === "Run attack",
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("the Run attack button is missing");
  }
  return button;
}

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/affine"]}>
      <AffinePage />
    </MemoryRouter>,
  );
}

// The break reads the practice ciphertext on load. The note reads the letters of the source it breaks, so
// these tests choose the learner's own ciphertext first.
async function chooseOwnCiphertext() {
  await page
    .getByRole("button", { name: "Ciphertext from the input", exact: true })
    .click();
}

async function typeText(text: string) {
  const textarea = document.getElementById("text-input");
  if (!(textarea instanceof HTMLTextAreaElement)) {
    throw new Error("the text input is missing");
  }
  await userEvent.fill(textarea, text);
}

describe("the affine reliability note", () => {
  test("a 200 letter text reads its rate from the committed table and says Usually works", async () => {
    await renderPage();
    await chooseOwnCiphertext();
    await typeText(textOfLetters(200));
    const row = rowFor(200);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right key first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain("Band: Usually works.");
    expect(text).not.toContain("the next shorter measured length");
  });

  test("a 150 letter text names the 120 letter row and says it used the next shorter length", async () => {
    await renderPage();
    await chooseOwnCiphertext();
    await typeText(textOfLetters(150));
    const row = rowFor(120);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right key first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain(
      "Measured at 120 letters, the next shorter measured length, because this text has 150 letters.",
    );
  });

  test("the note sits above the Try all 312 keys heading and Run attack stays enabled", async () => {
    await renderPage();
    const note = document.querySelector('#how-it-breaks [role="note"]');
    const heading = Array.from(document.querySelectorAll("h3")).find(
      (item) => item.textContent?.trim() === "Try all 312 keys",
    );
    expect(note).not.toBeNull();
    expect(heading).toBeDefined();
    const above = Boolean(
      note &&
      heading &&
      note.compareDocumentPosition(heading) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(above).toBe(true);
    expect(runButton().disabled).toBe(false);
    await expect
      .element(page.getByRole("button", { name: "Run attack" }))
      .toBeEnabled();
  });

  // Browser mode cannot replace a JSON module the page has already imported, so an absent table is tested
  // at the copy function, which the page calls with the stored table.
  test("with no stored table the copy reads Not measured and gives no rate", () => {
    const copy = affineReliabilityCopy(affineReliability(200, null));
    expect(copy.lead).toBe("Not measured");
    expect(copy.body).toBe(
      "Texts of this length were not measured, so there is no success rate to show.",
    );
    expect(copy.body).not.toMatch(/\d+ of [\d,]+ texts/);
  });
});

describe("the affine reliability copy for empty and very short texts", () => {
  test("a text with no letters says there is nothing to rank and gives no rate", () => {
    const copy = affineReliabilityCopy(affineReliability(0));
    expect(copy.body).toBe(
      "This text has no letters, so there are no letters to rank and no success rate to show.",
    );
    expect(copy.body).not.toMatch(/\d+ of [\d,]+ texts/);
  });

  test("a text shorter than the shortest measured length keeps the 10 letter sentence and gives no band", () => {
    const row = rowFor(10);
    const copy = affineReliabilityCopy(affineReliability(7));
    expect(copy.body).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right key first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(copy.body).toContain(
      "This text has 7 letters, which is shorter than the shortest measured length, 10.",
    );
    expect(copy.body).toContain("A shorter text is likely to do worse");
    expect(copy.body).toContain("texts this short were not measured");
    expect(copy.body).not.toMatch(/Band:/);
  });

  test("a 12 letter text reads the 10 letter row and says it used the next shorter length", () => {
    const row = rowFor(10);
    const copy = affineReliabilityCopy(affineReliability(12));
    expect(copy.body).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right key first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts. Band: Marginal.`,
    );
    expect(copy.body).toContain(
      "Measured at 10 letters, the next shorter measured length, because this text has 12 letters.",
    );
  });
});
