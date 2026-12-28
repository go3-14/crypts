// The columnar transposition page, mounted in a router as the affine test does. The practice keyword and width stay out
// of the page until a check matches or the learner confirms a give-up. Share links carry no break state.
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-react";
import { MemoryRouter } from "react-router";
import ColumnarPage, {
  keywordProblemOf,
} from "../../app/algorithms/columnar-transposition/page";
import { COLUMNAR_PRACTICE_KEYWORD } from "../../app/algorithms/columnar-transposition/practice";
import { buildColumnarPayload } from "../../app/algorithms/columnar-transposition/share";
import {
  KEYWORD_EMPTY,
  KEYWORD_ERROR,
} from "../../app/algorithms/columnar-transposition/ui/ColumnarKeyArea";
import { COLUMNAR_MANIFEST } from "../../app/algorithms/columnar-transposition/manifest";

const LOAD_TIMEOUT = 15_000;

async function renderPage() {
  await render(
    <MemoryRouter initialEntries={["/ciphers/columnar-transposition"]}>
      <ColumnarPage />
    </MemoryRouter>,
  );
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function keywordInput(): HTMLInputElement {
  const input = document.querySelector<HTMLInputElement>(
    ".columnar-key__input",
  );
  if (input === null) throw new Error("no keyword field");
  return input;
}

function buttonNamed(name: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === name,
  );
  if (found === undefined) throw new Error(`no button named ${name}`);
  return found;
}

describe("columnar page: frame and keyword", () => {
  test("shows the four sections in order with the Broken status", async () => {
    await renderPage();
    const headings = Array.from(
      document.querySelectorAll("section.page-section > h2"),
    ).map((heading) => heading.textContent?.trim());
    expect(headings).toEqual([
      "Overview",
      "How it works",
      "What it leaks",
      "How it breaks",
    ]);
    expect(bodyText()).toContain("Broken");
    // The trace encrypts only, so the page offers no Decrypt choice.
    expect(
      Array.from(document.querySelectorAll("button")).some(
        (button) => button.textContent?.trim() === "Decrypt",
      ),
    ).toBe(false);
    expect(bodyText()).toContain(COLUMNAR_MANIFEST.facts.quantum);
  });

  test("a keyword with a digit keeps the last valid grid and says why", async () => {
    await renderPage();
    const before = document.querySelector(
      '[aria-label^="Columnar grid, width 6"]',
    );
    expect(before).not.toBeNull();
    await userEvent.fill(keywordInput(), "ZEB1");
    await expect
      .poll(() => bodyText().includes(KEYWORD_ERROR), { timeout: 5000 })
      .toBe(true);
    expect(
      document.querySelector('[aria-label^="Columnar grid, width 6"]'),
    ).not.toBeNull();
  });

  test("an empty keyword says what to enter", async () => {
    await renderPage();
    await userEvent.fill(keywordInput(), "");
    await expect
      .poll(() => bodyText().includes(KEYWORD_EMPTY), { timeout: 5000 })
      .toBe(true);
  });

  test("the keyword problem follows the engine: empty, invalid and valid", () => {
    expect(keywordProblemOf("")).toBe("empty");
    expect(keywordProblemOf("ZEB1")).toBe("invalid");
    expect(keywordProblemOf("A")).toBe("invalid");
    expect(keywordProblemOf("ZEBRAS")).toBeNull();
  });
});

describe("columnar page: the break keeps the practice key hidden", () => {
  test("the keyword and its width are not in the page before a check or a give-up", async () => {
    await renderPage();
    expect(bodyText()).toContain("Ciphertext to break");
    expect(bodyText()).toContain(
      "Pride and Prejudice, chapter 38, Project Gutenberg eBook 1342. The keyword is not shown.",
    );
    expect(bodyText()).not.toContain(COLUMNAR_PRACTICE_KEYWORD);
    expect(bodyText()).not.toContain("so the width is");
  });

  test("the give-up dialog reveals the keyword and width only on confirm", async () => {
    await renderPage();
    buttonNamed("Give up and show the practice key").click();
    await expect
      .poll(
        () =>
          Array.from(document.querySelectorAll("button")).some(
            (button) => button.textContent?.trim() === "Show the key",
          ),
        { timeout: 5000 },
      )
      .toBe(true);
    expect(bodyText()).not.toContain(COLUMNAR_PRACTICE_KEYWORD);
    buttonNamed("Show the key").click();
    await expect
      .poll(
        () =>
          bodyText().includes(
            `The practice keyword is ${COLUMNAR_PRACTICE_KEYWORD}, so the width is 8.`,
          ),
        {
          timeout: 5000,
        },
      )
      .toBe(true);
  });

  test("the attack map row and its live demo are anchored", async () => {
    await renderPage();
    expect(document.getElementById("attack-anagram-columns")).not.toBeNull();
    expect(document.getElementById("demo-anagram-columns")).not.toBeNull();
  });

  test(
    "the hand board shows a quadgram score once the table has loaded",
    async () => {
      await renderPage();
      await expect
        .poll(() => bodyText().includes("Higher is closer to English."), {
          timeout: LOAD_TIMEOUT,
        })
        .toBe(true);
    },
    LOAD_TIMEOUT + 5000,
  );
});

describe("columnar page: share link", () => {
  test("a link holds the text, keyword, step and section, and no break state", () => {
    const payload = buildColumnarPayload({
      stepId: "enc/w3",
      text: "WEAREDISCOVERED",
      keyword: "ZEBRAS",
      sectionId: "how-it-works",
    });
    expect(Object.keys(payload).sort()).toEqual(
      ["a", "f", "i", "k", "m", "s", "sec", "v"].sort(),
    );
    expect(payload.a).toBe("columnar");
    expect(JSON.stringify(payload)).not.toContain("BINGLEYS");
  });
});

describe("columnar page: layout and copy after review", () => {
  test("the page has no mode control, since it has one mode", async () => {
    await renderPage();
    expect(document.querySelector('[aria-label="Mode"]')).toBeNull();
  });

  test("the four sections sit apart, with a gap of at least 16px", async () => {
    await renderPage();
    const sections = Array.from(
      document.querySelectorAll<HTMLElement>("section.page-section"),
    );
    expect(sections.length).toBe(4);
    for (let index = 1; index < sections.length; index++) {
      const above = sections[index - 1]?.getBoundingClientRect();
      const below = sections[index]?.getBoundingClientRect();
      if (above === undefined || below === undefined) {
        throw new Error("a section is missing");
      }
      expect(below.top - above.bottom).toBeGreaterThanOrEqual(16);
    }
  });

  test("the attack map Demo cell reads Live, below", async () => {
    await renderPage();
    const cell = document.querySelector<HTMLElement>('td[data-label="Demo"]');
    expect(cell?.textContent?.trim()).toBe("Live, below");
  });

  test("the page carries no sentence written for builders", async () => {
    await renderPage();
    const text = bodyText();
    for (const phrase of [
      "planner",
      "research used",
      "measured file",
      "Open Item",
    ]) {
      expect(text).not.toContain(phrase);
    }
  });
});
