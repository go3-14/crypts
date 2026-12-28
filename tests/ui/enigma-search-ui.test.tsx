import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { page, userEvent } from "vitest/browser";
import {
  ENIGMA_PRACTICE,
  ENIGMA_PRACTICE_HIDDEN_SETTINGS,
} from "../../app/algorithms/enigma/practice";
import {
  ENIGMA_TIMING,
  longestPairRow,
} from "../../app/algorithms/enigma/reliability";
import {
  StagedSearchPanel,
  capOf,
} from "../../app/algorithms/enigma/ui/breaks/StagedSearchPanel";
import {
  CAP_INVALID,
  canonicalPairs,
  curveOf,
  grouped,
  limitSentences,
  matchesPractice,
  pairRowSentence,
  previewOf,
  previewOfBest,
  reliabilityNote,
  stageOneIntro,
  highPairSentences,
  tenPairSentence,
  timingSentence,
} from "../../app/algorithms/enigma/ui/breaks/stagedView";
import { enigmaDecrypt, enigmaLetters } from "../../app/engine/enigma";

const PRACTICE_LETTERS = enigmaLetters(ENIGMA_PRACTICE.ciphertext);
const HIDDEN_FORM = "II IV V / KEY / AAA / EZ KP LM BD";
const CHECK_LABEL_TEXT = "Check the top settings";
// The first 32 letters of the practice passage, which the search's decrypt with the found pairs must give.
const PRACTICE_PREVIEW = "ELIZABETHAWOKETHENEXTMORNINGTOTH";

function bodyText(): string {
  return document.body.textContent ?? "";
}

function panel(
  props: {
    source?: "practice" | "input";
    inputPairs?: number;
    givenUp?: boolean;
  } = {},
) {
  return (
    <StagedSearchPanel
      ciphertext={ENIGMA_PRACTICE.ciphertext}
      source={props.source ?? "practice"}
      inputPairs={props.inputPairs ?? 0}
      practice={ENIGMA_PRACTICE_HIDDEN_SETTINGS}
      givenUp={props.givenUp ?? false}
    />
  );
}

describe("staged search: copy before a run", () => {
  test("the intro, the rings note and the plugboard field read as UI-SPEC says", async () => {
    await render(panel());
    const text = bodyText();
    expect(text).toContain(
      "The search assumes the rings are AAA. It finds the rotors and start positions first.",
    );
    expect(text).toContain(
      "Rings assumed: AAA. This search does not change them.",
    );
    expect(text).toContain("Plugboard pairs to try");
    const input = document.querySelector<HTMLInputElement>(
      "#demo-staged-search input",
    );
    expect(input?.value).toBe("4");
    expect(document.querySelector("#demo-staged-search")).not.toBeNull();
  });

  test("the reliability note reads the measured 500-letter row for the 501-letter practice text", async () => {
    await render(panel());
    expect(bodyText()).toContain(
      "At 500 letters, with 4 plugboard pairs, rings AAA, the top 20 stage 1 candidates and 20 restarts, the whole message was recovered in 19 of 20 runs. Usually works.",
    );
  });

  test("the stage 1 intro counts come from the engine and the stage 2 panel says Not started", async () => {
    await render(panel());
    expect(bodyText()).toContain(stageOneIntro());
    expect(bodyText()).toContain("That is 1,054,560 candidates.");
    expect(bodyText()).toContain("Stage 1: rotors and start positions");
    expect(bodyText()).toContain("Stage 2: plugboard pairs");
    expect(bodyText()).toContain("Not started");
  });

  test("the limits sentences are in the DOM before a run, with the file values", async () => {
    await render(panel());
    const text = bodyText();
    expect(text).toContain("Limits");
    for (const sentence of highPairSentences(
      [6, 8, 10].map((pairs) => ({
        pairs,
        row: longestPairRow("more-pairs", pairs),
      })),
    )) {
      expect(text).toContain(sentence);
    }
    expect(text).toContain(timingSentence());
    expect(text).toContain(
      `In testing, stage 1 took ${(ENIGMA_TIMING.stage1.buildMs / 1000).toFixed(1)} seconds to build its table and ${(ENIGMA_TIMING.stage1.searchMs / 1000).toFixed(1)} seconds to search 300 letters`,
    );
    for (const sentence of limitSentences()) {
      expect(text).toContain(sentence);
    }
  });

  test("the practice settings are not on the page before a match", async () => {
    await render(panel());
    expect(bodyText()).not.toContain(HIDDEN_FORM);
    expect(bodyText()).not.toContain("EZ KP LM BD");
    expect(bodyText()).not.toContain("The decrypted text starts with");
    expect(bodyText()).not.toContain(CHECK_LABEL_TEXT);
  });

  test("the input cap line shows only for the input with more than 4 pairs", async () => {
    await render(panel({ source: "practice", inputPairs: 6 }));
    expect(bodyText()).not.toContain("Your message uses 6 pairs.");
  });

  test("the input cap line names the pair count of the learner's plugboard", async () => {
    await render(panel({ source: "input", inputPairs: 6 }));
    expect(bodyText()).toContain(
      "This search tries up to 4 pairs. Your message uses 6 pairs. The search will not find a message with more than 4 pairs.",
    );
  });
});

describe("staged search: pure rules", () => {
  test("the plugboard cap accepts whole numbers 0 to 4 only", () => {
    expect(capOf(4)).toBe(4);
    expect(capOf(0)).toBe(0);
    expect(capOf(5)).toBeNull();
    expect(capOf(-1)).toBeNull();
    expect(capOf(2.5)).toBeNull();
    expect(capOf(null)).toBeNull();
    expect(CAP_INVALID).toBe("Enter a whole number from 0 to 4.");
  });

  test("the 10-pair line uses the file's longest 10-pair row, and a missing row says so", () => {
    expect(tenPairSentence(null)).toBe("Not measured at 10 pairs.");
    expect(
      tenPairSentence({
        letters: 500,
        texts: 20,
        successes: 0,
        group: "more-pairs",
        pairs: 10,
        rate: 0,
        id: "",
        medianMs: 0,
        rings: "AAA",
      }),
    ).toBe(
      "At 10 plugboard pairs and 500 letters, the search recovered the whole message in 0 of 20 runs. The search finds up to 4 pairs, so this row shows the limit and is not a result to rely on.",
    );
    expect(pairRowSentence(null, 6)).toBe("Not measured at 6 pairs.");
  });

  test("a text below the smallest measured length gets the not-measured note with the shortest length", () => {
    const note = reliabilityNote(50);
    expect(note.body).toBe(
      "Not measured for 50 letters with 20 restarts. The shortest measured length is 100 letters. The search runs anyway.",
    );
  });

  test("a text between two measured lengths reads the lower measured row", () => {
    expect(reliabilityNote(350).body).toContain(
      "At 300 letters, with 4 plugboard pairs",
    );
    expect(reliabilityNote(300).body).toContain(
      "the whole message was recovered in 20 of 20 runs. Usually works.",
    );
  });

  test("the check compares the rotors, window and pairs with the practice settings", () => {
    const best = {
      rank: 1,
      order: "II IV V",
      window: "KEY",
      rings: "AAA" as const,
      pairs: "BD EZ KP LM",
      score: 0,
    };
    expect(matchesPractice(best, ENIGMA_PRACTICE_HIDDEN_SETTINGS)).toBe(true);
    expect(
      matchesPractice(
        { ...best, window: "KEX" },
        ENIGMA_PRACTICE_HIDDEN_SETTINGS,
      ),
    ).toBe(false);
    expect(
      matchesPractice(
        { ...best, pairs: "BD EZ KP" },
        ENIGMA_PRACTICE_HIDDEN_SETTINGS,
      ),
    ).toBe(false);
    expect(canonicalPairs(["LM", "EZ", "KP", "BD"])).toBe("BD EZ KP LM");
  });

  test("the preview is the decrypt with the pairs the search found, not the empty board", () => {
    const best = { order: "II IV V", window: "KEY", pairs: "BD EZ KP LM" };
    const preview = previewOfBest(PRACTICE_LETTERS, best);
    expect(preview).toBe(PRACTICE_PREVIEW);
    // The engine decrypt under the hidden practice settings, first 32 letters.
    const plain = enigmaLetters(
      enigmaDecrypt(
        ENIGMA_PRACTICE.ciphertext,
        ENIGMA_PRACTICE_HIDDEN_SETTINGS,
      ),
    );
    expect(preview).toBe(plain.slice(0, 32));
    // Without the pairs the decrypt is different, so the preview must use them.
    expect(previewOf(PRACTICE_LETTERS, "II IV V", "KEY", [])).not.toBe(preview);
  });

  test("the score curve marks the start of each candidate", () => {
    const curve = curveOf([
      { candidate: 1, restart: 1, score: -10 },
      { candidate: 1, restart: 2, score: -9 },
      { candidate: 2, restart: 1, score: -12 },
    ]);
    expect(curve.points).toHaveLength(3);
    expect(curve.markers.map((marker) => marker.restart)).toEqual([1, 2]);
    expect(curve.bestScore).toBe(-9);
  });

  test("the limit sentences are all taken from the file", () => {
    // One sentence covers 6, 8 and 10 pairs, because the file gives them the same result at 500 letters.
    expect(limitSentences()).toHaveLength(4);
    expect(limitSentences()[0]).toBe(
      "The search tries at most 4 pairs. With 6, 8 or 10 pairs it recovered 0 of 20 messages each at 500 letters.",
    );
    expect(grouped(1054560)).toBe("1,054,560");
  });
});

describe("staged search: a real run", () => {
  test("the run finds stage 1 and stage 2 results, and the check reveals the preview only on a match", async () => {
    await render(panel());
    await userEvent.click(
      page.getByRole("button", { name: "Run the staged search" }),
    );
    await expect
      .poll(() => bodyText().includes("Finished."), { timeout: 120000 })
      .toBe(true);
    const text = bodyText();
    expect(text).toContain("Stage 1 ranks ");
    expect(text).toMatch(/Stage 2 found (no pairs|\d+ pairs?) /);
    expect(text).not.toContain("The decrypted text starts with");
    await userEvent.click(page.getByRole("button", { name: CHECK_LABEL_TEXT }));
    // The practice run finds the practice settings: the check must match and show the preview the search found
    // (review A-10). A miss would fail here, so no branch can pass with the wrong text on the page.
    const after = bodyText();
    expect(after).toContain("Matches the practice settings.");
    expect(after).toContain(HIDDEN_FORM);
    expect(after).toContain(
      `The decrypted text starts with: ${PRACTICE_PREVIEW}.`,
    );
  }, 180000);
});
