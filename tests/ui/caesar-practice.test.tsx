// The Caesar practice ciphertext on the page: the break source toggle, the hidden practice shift, the
// reveal by the ranking, and the privacy rules (no request, no address, no fragment carries the puzzle).
import { afterEach, describe, expect, test, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import CaesarPage from "../../app/algorithms/caesar/page";
import { EXAMPLES } from "../../app/algorithms/caesar/examples";
import {
  CAESAR_PRACTICE,
  PRACTICE_PASSAGE,
} from "../../app/algorithms/caesar/practice";

// The practice shift as the page words it: the number and its letter.
function shiftWords(shift: number): string {
  return `${shift} (${String.fromCharCode(65 + shift)})`;
}

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/caesar"]}>
      <CaesarPage />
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

function bodyText(): string {
  return document.body.textContent ?? "";
}

function rankedTable(): Element | null {
  return document.querySelector('table[aria-label="Ranked candidate keys"]');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the break source toggle", () => {
  test("it is labelled Break this ciphertext, offers both sources, and starts on the practice ciphertext", async () => {
    await renderPage();
    await expect
      .element(page.getByRole("group", { name: "Break this ciphertext" }))
      .toBeVisible();
    await expect
      .element(
        page.getByRole("button", { name: "Practice ciphertext", exact: true }),
      )
      .toHaveAttribute("aria-pressed", "true");
    await expect
      .element(
        page.getByRole("button", {
          name: "Ciphertext from the input",
          exact: true,
        }),
      )
      .toHaveAttribute("aria-pressed", "false");
  });

  test("changing the source clears the ranking and the learner's pick", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    expect(rankedTable()).not.toBeNull();
    await page
      .getByRole("button", { name: "Increase decryption shift" })
      .click();
    await page
      .getByRole("button", { name: "Increase decryption shift" })
      .click();
    await expect
      .element(page.getByRole("slider", { name: "Decryption shift" }))
      .toHaveAttribute("aria-valuenow", "2");

    await page
      .getByRole("button", { name: "Ciphertext from the input", exact: true })
      .click();

    expect(rankedTable()).toBeNull();
    expect(bodyText()).not.toContain("Your pick");
    await expect
      .element(page.getByRole("slider", { name: "Decryption shift" }))
      .toHaveAttribute("aria-valuenow", "0");
  });

  test("an empty input with the input source shows the empty copy and no ranking", async () => {
    await renderPage();
    await page
      .getByRole("button", { name: "Ciphertext from the input", exact: true })
      .click();
    await typeText("");
    await expect
      .element(
        page.getByText(
          "No attack run yet. Run the attack to rank candidate keys for this text. Results appear here.",
        ),
      )
      .toBeVisible();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    expect(rankedTable()).toBeNull();
    await expect
      .element(
        page.getByText("Not enough letters to rank the shifts yet.", {
          exact: false,
        }),
      )
      .toBeVisible();
  });

  test("the practice source names the practice passage with its source line and no key", async () => {
    await renderPage();
    await expect
      .element(
        page.getByText(
          "This is a practice ciphertext. Its shift is hidden until you press Rank all 26 shifts, and the ranking shows it.",
        ),
      )
      .toBeVisible();
    expect(bodyText()).toContain("Pride and Prejudice");
    expect(bodyText()).toContain("Public domain in the United States");
    expect(bodyText()).not.toContain("The practice shift is");
  });
});

describe("the hidden practice shift", () => {
  test("before Rank all 26 shifts is pressed, the practice shift is not on the page", async () => {
    await renderPage();
    expect(bodyText()).not.toContain("The practice shift is");
    expect(bodyText()).not.toContain("Matches the practice key");
    expect(bodyText()).not.toContain("Your pick was the practice shift");
    expect(rankedTable()).toBeNull();
    // No element carries the practice marker before the reveal.
    expect(document.querySelector(".ranked-table__label--matched")).toBeNull();
  });

  test("after ranking, the row that is the practice shift is marked and the shift is given", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    await expect
      .element(page.getByText("Matches the practice key", { exact: true }))
      .toBeVisible();
    const marked = document.querySelector(".ranked-table__row--matched");
    expect(marked?.textContent).toContain("Matches the practice key");
    expect(marked?.textContent).toContain(String(CAESAR_PRACTICE.key));
    expect(bodyText()).toContain(
      `The practice shift is ${shiftWords(CAESAR_PRACTICE.key)}.`,
    );
  });

  test("the pick line says the pick was the practice shift when the learner picks it", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    const marked = document.querySelector(".ranked-table__row--matched");
    const useKey = marked?.querySelector("button");
    if (!(useKey instanceof HTMLButtonElement)) {
      throw new Error("the practice row has no Use this key button");
    }
    useKey.click();
    await expect
      .element(
        page.getByText(
          `Your pick was the practice shift. The practice shift is ${shiftWords(CAESAR_PRACTICE.key)}.`,
        ),
      )
      .toBeVisible();
  });

  test("the ranking column is headed Chi-squared with one decimal, and the learner's pick is tagged", async () => {
    await renderPage();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    const heading = Array.from(document.querySelectorAll("th")).map(
      (item) => item.textContent,
    );
    expect(heading).toContain("Chi-squared");
    const scoreCell = rankedTable()?.querySelector("tbody tr td.mono");
    expect(scoreCell?.textContent ?? "").toMatch(/^\d+\.\d$/);

    await page
      .getByRole("button", { name: "Increase decryption shift" })
      .click();
    const tags = rankedTable()?.querySelectorAll(".ranked-table__row--pick");
    expect(tags?.length).toBe(1);
    expect(tags?.[0]?.textContent).toContain("Your pick");
  });
});

describe("the privacy rules for the practice text", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("building and ranking the practice text makes no request", async () => {
    const fetchSpy = vi.spyOn(window, "fetch");
    await renderPage();
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  test("neither the practice text nor the shift is in the address, before or after a reveal", async () => {
    const probe = CAESAR_PRACTICE.ciphertext.slice(0, 24);
    const plain = PRACTICE_PASSAGE.slice(0, 24);
    await renderPage();
    expect(window.location.search).not.toContain(probe);
    expect(window.location.hash).not.toContain(probe);
    await page.getByRole("button", { name: "Rank all 26 shifts" }).click();
    expect(window.location.search).not.toContain(probe);
    expect(window.location.hash).not.toContain(probe);
    expect(window.location.search).not.toContain(plain);
    expect(window.location.hash).not.toContain(plain);
  });

  test("the example select offers the too-short example", () => {
    const labels = EXAMPLES.map((example) => example.label);
    expect(labels).toContain("Too-short example, 12 letters");
  });
});

// Three words in a row are enough to guess the passage, so none may show while the puzzle is unsolved.
test("no three words of the practice plaintext are on the page before the ranking", async () => {
  await renderPage();
  const shown = bodyText()
    .toLowerCase()
    .replace(/[^a-z]+/g, " ");
  const words = PRACTICE_PASSAGE.toLowerCase().match(/[a-z]+/g) ?? [];
  const leaks: string[] = [];
  for (let i = 0; i + 3 <= words.length; i++) {
    const run = words.slice(i, i + 3).join(" ");
    if (shown.includes(` ${run} `)) leaks.push(run);
  }
  expect(leaks).toEqual([]);
});

test("the control has a visible label and shows the ciphertext it selects", async () => {
  await renderPage();
  await expect
    .element(page.getByText("Break this ciphertext", { exact: true }))
    .toBeVisible();
  const box = page.getByRole("region", { name: "Ciphertext to break" });
  await expect.element(box).toHaveTextContent(CAESAR_PRACTICE.ciphertext);
  await page.getByRole("button", { name: "Ciphertext from the input" }).click();
  await expect.poll(() => box.element().textContent).toMatch(/^Lw lv d wuxwk/);
});

test("each slider shows its value beside it", async () => {
  await renderPage();
  const values = () =>
    Array.from(
      document.querySelectorAll(".caesar-key__value"),
      (el) => el.textContent,
    );
  expect(values()).toEqual([
    "Shift 3 (D). H becomes K.",
    "Decrypting with shift 0. Each ciphertext letter moves back 0 places.",
  ]);
  await page.getByRole("button", { name: "Increase decryption shift" }).click();
  await expect
    .poll(() => values()[1])
    .toBe(
      "Decrypting with shift 1. Each ciphertext letter moves back 1 place.",
    );
});
