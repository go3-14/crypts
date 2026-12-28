// The columnar width and order search panel, run for real in the attack worker on the practice text. The practice
// keyword stays hidden until a matching check. The reliability note names no width.
import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import {
  ColumnSearchPanel,
  replayNoteOf,
} from "../../app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel";
import type {
  BestRestart,
  WidthEntry,
} from "../../app/algorithms/columnar-transposition/attacks/anagramSearch";
import {
  COLUMNAR_PRACTICE_CIPHERTEXT,
  COLUMNAR_PRACTICE_KEYWORD,
} from "../../app/algorithms/columnar-transposition/practice";
import {
  columnarReliabilityCopy,
  columnarScorerComparison,
} from "../../app/algorithms/columnar-transposition/reliability";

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
      "The search tries every width from 2 to 12. Up to a fixed width it tries every order. Above that width it climbs with 30 restarts. Each climb step moves one column to any place or swaps two columns.",
    );
    // The intro is read by learners, so it carries no builder wording.
    expect(text).not.toContain("planner");
    expect(text).not.toContain("research");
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
      // The ranking has no Use this key action on this page.
      expect(document.querySelector(".ranked-table__cell--action")).toBeNull();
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

// A search entry for the replay note tests. A climbed entry carries one accepted move, so it has a replay.
function entryAt(width: number, score: number, climbed: boolean): WidthEntry {
  const order = Array.from({ length: width }, (_, index) => index);
  const replay: BestRestart | null = climbed
    ? {
        restart: 3,
        startScore: score - 1,
        start: order,
        moves: [{ kind: "move", from: 0, to: 1, score }],
      }
    : null;
  return {
    width,
    score,
    order,
    method: climbed ? "climb" : "enumerate",
    restarts: climbed ? 30 : 0,
    visited: 1,
    preview: "",
    climbed,
    replay,
  };
}

describe("the replay of the best restart", () => {
  test("when the top width was tried in full, the note says so and names the climbed width", () => {
    const full = entryAt(8, -2.0, false);
    const climbed = entryAt(12, -2.5, true);
    expect(replayNoteOf([full, climbed], full)).toBe(
      "Width 8 was tried in full, so it has no climb to replay. This is the best climb, at width 12.",
    );
  });

  test("when the top width was climbed, there is no note", () => {
    const full = entryAt(8, -2.0, false);
    const climbed = entryAt(12, -1.0, true);
    expect(replayNoteOf([full, climbed], climbed)).toBeNull();
  });

  test("when no width was climbed, there is no note", () => {
    const narrow = entryAt(2, -1.0, false);
    const wider = entryAt(3, -2.0, false);
    expect(replayNoteOf([narrow, wider], narrow)).toBeNull();
  });
});

// The letter pair scorer, the second choice of the search. It needs no table, and its figures are its own.
describe("columnar width and order search, with letter pairs", () => {
  test("the letter pair note and the comparison come from the two files, and name no width", async () => {
    await renderPanel(COLUMNAR_PRACTICE_CIPHERTEXT, COLUMNAR_PRACTICE_KEYWORD);
    buttonNamed("Letter pairs only").click();
    const copy = columnarReliabilityCopy(200, "digram");
    await expect
      .poll(() => bodyText().includes(copy.body), { timeout: 5000 })
      .toBe(true);
    expect(bodyText()).toContain(columnarScorerComparison(200) ?? "");
    expect(bodyText()).not.toMatch(/width 8/);
    expect(bodyText()).not.toContain(COLUMNAR_PRACTICE_KEYWORD);
  });

  test(
    "a letter pair run needs no table, names its score, and shows the ranking",
    async () => {
      await renderPanel(
        COLUMNAR_PRACTICE_CIPHERTEXT,
        COLUMNAR_PRACTICE_KEYWORD,
      );
      buttonNamed("Letter pairs only").click();
      await runSearch();
      const text = bodyText();
      expect(text).toContain("The letter pair score of the decrypted text.");
      expect(text).toContain("The best reading uses width");
      expect(text).not.toContain("The quadgram score of the decrypted text.");
    },
    SEARCH_TIMEOUT + 30_000,
  );

  test(
    "changing the scorer clears the result and the check",
    async () => {
      await renderPanel(
        COLUMNAR_PRACTICE_CIPHERTEXT,
        COLUMNAR_PRACTICE_KEYWORD,
      );
      await runSearch();
      buttonNamed("Letter pairs only").click();
      await expect
        .poll(
          () => bodyText().includes("No search run yet. Press Run to start."),
          {
            timeout: 5000,
          },
        )
        .toBe(true);
      expect(bodyText()).not.toContain("The best reading uses width");
    },
    SEARCH_TIMEOUT + 30_000,
  );
});
