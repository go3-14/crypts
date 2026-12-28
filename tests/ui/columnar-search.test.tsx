// The columnar width and order search panel, run for real in the attack worker on the practice text. The practice
// keyword stays hidden until a matching check. The reliability note names no width.
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { ColumnSearchPanel } from "../../app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel";
import {
  COLUMNAR_PRACTICE_CIPHERTEXT,
  COLUMNAR_PRACTICE_KEYWORD,
} from "../../app/algorithms/columnar-transposition/practice";

const SHORT_TEXT = "WEAREDISCOVEREDFLEEATONCE";
const SEARCH_TIMEOUT = 120_000;

let cleanup: (() => Promise<void>) | null = null;

afterEach(async () => {
  if (cleanup !== null) {
    await cleanup();
    cleanup = null;
  }
});

async function renderPanel(ciphertext: string, practiceKeyword: string) {
  const result = await render(
    <ColumnSearchPanel
      ciphertext={ciphertext}
      practiceKeyword={practiceKeyword}
    />,
  );
  cleanup = async () => {
    await result.unmount();
  };
}

function bodyText(): string {
  return document.body.textContent ?? "";
}

function buttonNamed(name: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (button) => button.textContent?.trim() === name,
  );
  if (found === undefined) throw new Error(`no button named ${name}`);
  return found;
}

async function runSearch(): Promise<void> {
  buttonNamed("Run the width and order search").click();
  await expect
    .poll(() => bodyText().includes("The best reading uses width"), {
      timeout: SEARCH_TIMEOUT,
    })
    .toBe(true);
}

describe("columnar width and order search, before a run", () => {
  test("shows the heading, the intro, the reliability note and the empty state, and no key", async () => {
    await renderPanel(COLUMNAR_PRACTICE_CIPHERTEXT, COLUMNAR_PRACTICE_KEYWORD);
    const text = bodyText();
    expect(text).toContain("Search the widths and orders");
    expect(text).toContain(
      "The search tries every width from 2 to 12. Up to the widest width that is quick to try in full (the planner sets it; the research used 8), it tries every order.",
    );
    expect(text).toContain(
      "At 200 letters, the width was exact in 220 of 220 runs. With the width known, the order was exact in 200 of 220 runs.",
    );
    expect(text).toContain(
      "These counts cover widths 2 to 12 together, so they do not show the width of this text.",
    );
    expect(text).toContain("No search run yet. Press Run to start.");
    // The note covers widths 2 to 12 together, so it names no width of the hidden text.
    expect(text).not.toMatch(/width 8/);
    expect(buttonNamed("Run the width and order search").disabled).toBe(false);
    expect(text).not.toContain(COLUMNAR_PRACTICE_KEYWORD);
  });

  test("a text below the shortest measured length says so, and Run stays enabled", async () => {
    await renderPanel(SHORT_TEXT, COLUMNAR_PRACTICE_KEYWORD);
    expect(bodyText()).toContain(
      "Not measured below 50 letters. The search runs anyway.",
    );
    expect(buttonNamed("Run the width and order search").disabled).toBe(false);
  });
});

describe("columnar width and order search, after a run", () => {
  test(
    "ranks the widths with Top first and the Width column, and gives the result line",
    async () => {
      await renderPanel(
        COLUMNAR_PRACTICE_CIPHERTEXT,
        COLUMNAR_PRACTICE_KEYWORD,
      );
      await runSearch();
      const text = bodyText();
      expect(text).toContain("Top");
      expect(text).toContain("Width");
      expect(text).toContain("The best reading uses width 8. Its score is");
      expect(text).toContain(
        "The search does not always find the order, even when the width is known. The reliability note gives both rates for the length you are testing.",
      );
      expect(
        document.querySelectorAll("[id^='demo-anagram-columns']").length,
      ).toBeGreaterThan(0);
    },
    SEARCH_TIMEOUT + 30_000,
  );

  test(
    "Check the top width reveals the keyword only on a match",
    async () => {
      await renderPanel(
        COLUMNAR_PRACTICE_CIPHERTEXT,
        COLUMNAR_PRACTICE_KEYWORD,
      );
      await runSearch();
      buttonNamed("Check the top width").click();
      await expect
        .poll(() => bodyText().includes("Matches the practice key."), {
          timeout: 5000,
        })
        .toBe(true);
      expect(bodyText()).toContain(COLUMNAR_PRACTICE_KEYWORD);
    },
    SEARCH_TIMEOUT + 30_000,
  );

  test(
    "a check that does not match shows the hidden-key sentence and never the keyword",
    async () => {
      await renderPanel(COLUMNAR_PRACTICE_CIPHERTEXT, "ZEBRAS");
      await runSearch();
      buttonNamed("Check the top width").click();
      await expect
        .poll(() => bodyText().includes("This is not the practice key."), {
          timeout: 5000,
        })
        .toBe(true);
      expect(bodyText()).toContain("The key stays hidden.");
      expect(bodyText()).not.toContain("ZEBRAS");
    },
    SEARCH_TIMEOUT + 30_000,
  );

  test(
    "the replay is offered after a search that climbed the wider widths",
    async () => {
      await renderPanel(
        COLUMNAR_PRACTICE_CIPHERTEXT,
        COLUMNAR_PRACTICE_KEYWORD,
      );
      await runSearch();
      const text = bodyText();
      expect(text).toContain("Replay the best restart");
      expect(text).toContain("Each accepted column move raised the score.");
    },
    SEARCH_TIMEOUT + 30_000,
  );
});
