import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  applyHandBoardAction,
  boardCounts,
  emptyHandBoard,
  plaintextSoFar,
  type HandBoardState,
} from "../../app/algorithms/substitution/hand/board";
import {
  ENGLISH_ORDER,
  englishRankLine,
  letterRanks,
  pairsSentence,
  topPairs,
} from "../../app/algorithms/substitution/hand/hints";

// Cipher letter indexes: A is 0, C is 2, H is 7, Q is 16.
const C = 2;
const H = 7;

function withGuess(
  state: HandBoardState,
  cipher: number,
  letter: string,
): HandBoardState {
  return applyHandBoardAction(state, { type: "setGuess", cipher, letter })
    .state;
}

describe("hand board reducer", () => {
  it("starts with 26 empty guesses and 26 unlocked rows", () => {
    const state = emptyHandBoard();
    expect(state.guesses).toHaveLength(26);
    expect(state.locked).toHaveLength(26);
    expect(state.guesses.every((guess) => guess === "")).toBe(true);
    expect(state.locked.every((flag) => !flag)).toBe(true);
  });

  it("stores a guess on its own row and leaves the others empty", () => {
    const result = applyHandBoardAction(emptyHandBoard(), {
      type: "setGuess",
      cipher: C,
      letter: "Q",
    });
    expect(result.refusal).toBeNull();
    expect(result.state.guesses[C]).toBe("Q");
    expect(result.state.guesses.filter((guess) => guess !== "")).toEqual(["Q"]);
  });

  it("folds a lower case guess to a capital", () => {
    const state = withGuess(emptyHandBoard(), C, "q");
    expect(state.guesses[C]).toBe("Q");
  });

  it("ignores a guess that is not a letter, with no refusal and no change", () => {
    const before = emptyHandBoard();
    const result = applyHandBoardAction(before, {
      type: "setGuess",
      cipher: C,
      letter: "7",
    });
    expect(result.refusal).toBeNull();
    expect(result.state).toEqual(before);
  });

  it("refuses to lock a row that has no guess", () => {
    const before = emptyHandBoard();
    const result = applyHandBoardAction(before, {
      type: "toggleLock",
      cipher: C,
    });
    expect(result.refusal).toEqual({ reason: "empty", cipher: C });
    expect(result.state).toEqual(before);
  });

  it("toggles the lock and keeps the guess", () => {
    const guessed = withGuess(emptyHandBoard(), C, "Q");
    const locked = applyHandBoardAction(guessed, {
      type: "toggleLock",
      cipher: C,
    });
    expect(locked.refusal).toBeNull();
    expect(locked.state.locked[C]).toBe(true);
    expect(locked.state.guesses[C]).toBe("Q");
    const unlocked = applyHandBoardAction(locked.state, {
      type: "toggleLock",
      cipher: C,
    });
    expect(unlocked.state.locked[C]).toBe(false);
  });

  it("refuses a change to a locked guess and leaves the state as it was", () => {
    const locked = applyHandBoardAction(withGuess(emptyHandBoard(), C, "Q"), {
      type: "toggleLock",
      cipher: C,
    }).state;
    const typed = applyHandBoardAction(locked, {
      type: "setGuess",
      cipher: C,
      letter: "R",
    });
    expect(typed.refusal).toEqual({ reason: "locked", cipher: C });
    expect(typed.state).toEqual(locked);
    const cleared = applyHandBoardAction(locked, {
      type: "clearGuess",
      cipher: C,
    });
    expect(cleared.refusal).toEqual({ reason: "locked", cipher: C });
    expect(cleared.state.guesses[C]).toBe("Q");
  });

  it("refuses a letter already guessed for another row, and names both rows", () => {
    const first = withGuess(emptyHandBoard(), C, "Q");
    const result = applyHandBoardAction(first, {
      type: "setGuess",
      cipher: H,
      letter: "Q",
    });
    expect(result.refusal).toEqual({
      reason: "conflict",
      cipher: H,
      other: C,
      letter: "Q",
    });
    // The refused guess is not kept, so the board holds no conflict.
    expect(result.state).toEqual(first);
    expect(result.state.guesses[H]).toBe("");
  });

  it("does not treat a row's own letter as a conflict", () => {
    const first = withGuess(emptyHandBoard(), C, "Q");
    const again = applyHandBoardAction(first, {
      type: "setGuess",
      cipher: C,
      letter: "Q",
    });
    expect(again.refusal).toBeNull();
    expect(again.state.guesses[C]).toBe("Q");
  });

  it("frees a letter once the guess that used it is cleared", () => {
    const first = withGuess(emptyHandBoard(), C, "Q");
    const cleared = applyHandBoardAction(first, {
      type: "clearGuess",
      cipher: C,
    }).state;
    const next = applyHandBoardAction(cleared, {
      type: "setGuess",
      cipher: H,
      letter: "Q",
    });
    expect(next.refusal).toBeNull();
    expect(next.state.guesses[H]).toBe("Q");
  });

  it("counts filled guesses and locked rows, and no correct guesses", () => {
    let state = withGuess(emptyHandBoard(), C, "Q");
    state = withGuess(state, H, "T");
    state = applyHandBoardAction(state, {
      type: "toggleLock",
      cipher: C,
    }).state;
    expect(boardCounts(state)).toEqual({ filled: 2, locked: 1 });
  });

  it("applies the guesses to the ciphertext, with unknown letters as a middle dot", () => {
    const state = withGuess(emptyHandBoard(), C, "Q");
    const cells = plaintextSoFar("C h, Z", state);
    expect(cells[0]).toEqual({ kind: "guess", char: "Q", locked: false });
    expect(cells[1]).toEqual({ kind: "text", char: " " });
    expect(cells[2]).toEqual({ kind: "unknown", char: "·" });
    expect(cells[3]).toEqual({ kind: "text", char: "," });
    expect(cells[5]).toEqual({ kind: "unknown", char: "·" });
    expect(cells).toHaveLength(6);
  });

  it("keeps the board free of DOM types and of any link to the UI", () => {
    const source = readFileSync(
      "app/algorithms/substitution/hand/board.ts",
      "utf8",
    );
    expect(source).not.toContain("app/ui");
    expect(source).not.toMatch(/\bHTML[A-Za-z]*Element\b/);
    expect(source).not.toMatch(/\bdocument\b|\bwindow\b/);
  });
});

describe("hand board hints", () => {
  it("ranks the letters by count, with ties in alphabetical order", () => {
    const ranks = letterRanks("aaab");
    expect(ranks).toHaveLength(26);
    expect(ranks[0]).toEqual({
      letter: "A",
      count: 3,
      percent: 75,
      rank: 1,
    });
    expect(ranks[1]).toEqual({
      letter: "B",
      count: 1,
      percent: 25,
      rank: 2,
    });
    expect(ranks[2]?.rank).toBe(3);
    expect(ranks[25]?.rank).toBe(26);
  });

  it("gives every letter a rank from 1 to 26 exactly once", () => {
    const ranks = letterRanks("THEQUICKBROWNFOX").map((row) => row.rank);
    expect([...ranks].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 26 }, (_, i) => i + 1),
    );
  });

  it("lists the most common pairs, counted over the letters", () => {
    expect(topPairs("THETHE", 3)).toEqual([
      { pair: "HE", count: 2 },
      { pair: "TH", count: 2 },
      { pair: "ET", count: 1 },
    ]);
  });

  it("writes the pairs sentence, and says so when there are none", () => {
    expect(pairsSentence([{ pair: "HE", count: 2 }])).toBe(
      "Most common pairs in your text, ignoring spaces: HE (2 times).",
    );
    expect(pairsSentence([{ pair: "HE", count: 1 }])).toBe(
      "Most common pairs in your text, ignoring spaces: HE (1 time).",
    );
    expect(pairsSentence([])).toBe("Most common pairs in your text: none yet.");
  });

  it("gives the English letter expected at each rank", () => {
    expect(ENGLISH_ORDER).toHaveLength(26);
    expect(englishRankLine(1)).toBe("Rank 1 in your text. English rank 1: E.");
    expect(englishRankLine(26)).toBe(
      "Rank 26 in your text. English rank 26: Z.",
    );
  });
});
