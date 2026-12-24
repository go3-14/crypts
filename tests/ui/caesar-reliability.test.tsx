// The Caesar reliability note sits before the Rank all 26 shifts button. Every rate it shows is read from
// the committed table, and the note never blocks the button (CONTEXT D-10).
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";
import { CAESAR_EXAMPLE } from "../../app/algorithms/caesar/examples";
import reliabilityTable from "../../app/algorithms/caesar/attacks/reliability.json";
import {
  caesarReliability,
  caesarReliabilityCopy,
} from "../../app/algorithms/caesar/reliability";

// The text of the first count letters of the working example, with its punctuation up to that point.
function textOfLetters(count: number): string {
  let letters = 0;
  let out = "";
  for (const ch of CAESAR_EXAMPLE.plaintext) {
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

function rankButton(): HTMLButtonElement {
  const button = Array.from(document.querySelectorAll("button")).find(
    (item) => item.textContent?.trim() === "Rank all 26 shifts",
  );
  if (!(button instanceof HTMLButtonElement)) {
    throw new Error("the Rank all 26 shifts button is missing");
  }
  return button;
}

async function renderPage(Page: typeof CaesarPage = CaesarPage) {
  await render(
    <MemoryRouter initialEntries={["/ciphers/caesar"]}>
      <Page />
    </MemoryRouter>,
  );
}

async function typeText(text: string) {
  const textarea = document.getElementById("text-input");
  if (!(textarea instanceof HTMLTextAreaElement)) {
    throw new Error("the text input is missing");
  }
  await userEvent.fill(textarea, text);
}

describe("the Caesar reliability note", () => {
  test("a 200 letter text reads its rate from the committed table and says Usually works", async () => {
    await renderPage();
    await typeText(textOfLetters(200));
    const row = rowFor(200);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right shift first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain("Band: Usually works.");
    expect(text).not.toContain("the next shorter measured length");
  });

  test("a 150 letter text names the 120 letter row and says it used the next shorter length", async () => {
    await renderPage();
    await typeText(textOfLetters(150));
    const row = rowFor(120);
    const text = noteText();
    expect(text).toContain(
      `In our tests with ${row.letters} letters, the ranking put the right shift first in ${groupedCount(row.successes)} of ${groupedCount(row.texts)} texts.`,
    );
    expect(text).toContain(
      "Measured at 120 letters, the next shorter measured length, because this text has 150 letters.",
    );
  });

  // Browser mode cannot replace a JSON module the page has already imported, so an absent table is tested
  // at the copy function, which the page calls with the stored table. The button is checked in the next test.
  test("with no stored table the copy reads Not measured and gives no rate", () => {
    const copy = caesarReliabilityCopy(caesarReliability(200, null));
    expect(copy.lead).toBe("Not measured");
    expect(copy.body).toBe(
      "Texts of this length were not measured, so there is no success rate to show.",
    );
    expect(copy.body).not.toMatch(/\d+ of [\d,]+ texts/);
  });

  test("the note sits above the Rank all 26 shifts button in document order", async () => {
    await renderPage();
    const note = document.querySelector('#how-it-breaks [role="note"]');
    expect(note).not.toBeNull();
    const button = rankButton();
    const following = Boolean(
      note &&
      note.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(following).toBe(true);
    expect(rankButton().disabled).toBe(false);
    await expect
      .element(page.getByRole("button", { name: "Rank all 26 shifts" }))
      .toBeEnabled();
  });
});
