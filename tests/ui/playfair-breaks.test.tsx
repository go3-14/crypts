import "../../app/ui/tokens.css";
import "../../app/ui/base.css";
import { afterEach, describe, expect, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import {
  SquareSearchPanel,
  BUDGET_LINE_LENGTH,
  CAP_NOTICE,
  EMPTY_HEADING,
  EXPLANATION_COPY,
  PRACTICE_MATCH_COPY,
  PRACTICE_MISS_COPY,
  PLAYFAIR_SEARCH_SEED,
  ROTATED_COPY,
  SCORE_HELPER,
  STARTING_COPY,
  budgetLine,
  disabledReason,
  lengthSentence,
  rankedSquares,
  reliabilityBody,
} from "../../app/algorithms/playfair/ui/breaks/SquareSearchPanel";
import { PLAYFAIR_TIMING } from "../../app/algorithms/playfair/timing";
import { PLAYFAIR_LETTER_ITERATION_BUDGET } from "../../app/algorithms/playfair/attacks/budget";
import { PLAYFAIR_PRACTICE } from "../../app/algorithms/playfair/practice";
import {
  playfairSquare,
  playfairDecrypt,
  playfairEncrypt,
} from "../../app/engine/playfair";
import {
  usuallyWorksFrom,
  minimumMeasuredLength,
} from "../../app/algorithms/playfair/reliability";
import { PLAYFAIR_ATTACK_ROWS } from "../../app/algorithms/playfair/attack-rows";
import { PLAYFAIR_ATTACK_KEY } from "../../app/algorithms/playfair/ui/breaks/SquareSearchPanel";
import { rotateSquare } from "../../app/algorithms/playfair/rotation";

// A stand-in for the attack worker. It reports one progress tick and then either finishes with a stored
// result (finish), or waits for Cancel (hang). The searches themselves are measured elsewhere, so no test here
// runs the full budget.
type Mode = "finish" | "hang";
const fake: {
  mode: Mode;
  result: unknown;
  snapshot: unknown;
  posted: string[];
} = {
  mode: "finish",
  result: null,
  snapshot: null,
  posted: [],
};

class FakeWorker {
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  constructor() {}
  postMessage(message: { type: string; jobId: number; attack: string }) {
    if (message.type !== "start") return;
    fake.posted.push(message.attack);
    const jobId = message.jobId;
    setTimeout(() => {
      this.onmessage?.({
        data: {
          type: "progress",
          jobId,
          done: 100,
          total: 1000,
          label: "Annealing run: 100 of 1000 steps",
          snapshot: fake.snapshot,
        },
      } as MessageEvent);
    }, 0);
    if (fake.mode === "finish") {
      setTimeout(() => {
        this.onmessage?.({
          data: { type: "done", jobId, result: fake.result },
        } as MessageEvent);
      }, 20);
    }
  }
  terminate() {}
}

const BRIGHTEN_SQUARE = playfairSquare("BRIGHTEN").join("");
const OTHER_SQUARE = playfairSquare("PLAYFAIR").join("");
const PRACTICE = PLAYFAIR_PRACTICE.ciphertext;
const PRACTICE_PLAIN_DECRYPT = playfairDecrypt(PRACTICE, BRIGHTEN_SQUARE);

function bestsFor(square: string) {
  return [
    { steps: 10, score: -900, square: OTHER_SQUARE },
    { steps: 40, score: -700, square },
  ];
}

function resultFor(square: string, capped = false) {
  return {
    square,
    decryption: playfairDecrypt(PRACTICE, square),
    score: -700,
    iterations: 1000,
    acceptedMoves: 12,
    bestScore: -700,
    bests: bestsFor(square),
    bestsCapped: capped,
    curve: [
      { x: 0, y: -1000 },
      { x: 10, y: -900 },
      { x: 40, y: -700 },
      { x: 1000, y: -700 },
    ],
  };
}

function snapshotFor(square: string) {
  return {
    bestScore: -700,
    bests: bestsFor(square),
    bestsCapped: false,
    curve: [
      { x: 0, y: -1000 },
      { x: 40, y: -700 },
    ],
  };
}

function text(): string {
  return document.body.textContent ?? "";
}

function button(label: string): HTMLButtonElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (found === undefined) throw new Error(`no button ${label}`);
  return found;
}

function toggle(label: string): HTMLElement {
  const found = Array.from(document.querySelectorAll("button")).find(
    (candidate) => candidate.textContent?.trim() === label,
  );
  if (found === undefined) throw new Error(`no toggle ${label}`);
  return found;
}

vi.stubGlobal("Worker", FakeWorker);

afterEach(() => {
  fake.mode = "finish";
  fake.posted = [];
  vi.unstubAllGlobals();
  vi.stubGlobal("Worker", FakeWorker);
});

describe("the budget, the length and the reliability (before a run)", () => {
  test("the budget line reads the iteration count and the seconds from the files", () => {
    const iterations = Math.ceil(
      PLAYFAIR_LETTER_ITERATION_BUDGET / BUDGET_LINE_LENGTH,
    );
    const ms = PLAYFAIR_TIMING.lengths["300"]?.quadgram.medianMs;
    expect(ms).toBeTypeOf("number");
    expect(budgetLine()).toContain(
      `At 300 letters the page uses ${iterations.toLocaleString("en-US")} iterations, which took ${((ms ?? 0) / 1000).toFixed(1)} seconds in the measured browser.`,
    );
    expect(budgetLine()).toContain(
      "Cancel stops it at any point and keeps the best square so far.",
    );
  });

  test("the length sentence says shorter text is less reliable and points to the note, not that it often fails", () => {
    const sentence = lengthSentence("quadgram");
    expect(sentence).toContain(
      "Shorter text is less reliable, and the note below gives the measured rate.",
    );
    expect(sentence).not.toContain("often fails");
  });

  test("the length sentence names the shortest length from which every longer one reads Usually works", () => {
    const quadgram = usuallyWorksFrom(
      "quadgram",
      PLAYFAIR_LETTER_ITERATION_BUDGET,
    );
    const pairs = usuallyWorksFrom("digram", PLAYFAIR_LETTER_ITERATION_BUDGET);
    expect(quadgram).not.toBeNull();
    expect(lengthSentence("quadgram")).toContain(`from ${quadgram} letters`);
    expect(lengthSentence("digram")).toContain(`from ${pairs} letters`);
  });

  test("the reliability note reads the measured counts and the band, and below the minimum says so", () => {
    expect(reliabilityBody("quadgram", 100)).toMatch(
      /^At 100 letters, with quadgram scoring and the fixed budget, the square was recovered in \d+ of \d+ runs\. Often fails\.$/,
    );
    expect(reliabilityBody("quadgram", 300)).toMatch(/runs\. Marginal\.$/);
    expect(reliabilityBody("digram", 300)).toMatch(
      /^At 300 letters, with letter-pair scoring on the same fixed iteration count, the square was recovered in \d+ of \d+ runs\. Marginal\.$/,
    );
    const minimum = minimumMeasuredLength(
      "quadgram",
      PLAYFAIR_LETTER_ITERATION_BUDGET,
    );
    expect(reliabilityBody("quadgram", 50)).toBe(
      `Not measured below ${minimum} letters. The search runs anyway.`,
    );
  });

  test("a run is refused with its reason for empty, odd and too long text", () => {
    expect(disabledReason("")).toBe("Enter some ciphertext to break.");
    expect(disabledReason("ABC")).toBe(
      "Ciphertext needs an even number of letters.",
    );
    expect(disabledReason("AB".repeat(501))).toBe(
      "The search takes at most 1000 letters.",
    );
    expect(disabledReason(PRACTICE)).toBeNull();
  });

  test("the ranking takes the best squares by score, the final one included, with 32 letter previews", () => {
    const rows = rankedSquares(
      PRACTICE,
      {
        bestScore: -700,
        bests: bestsFor(BRIGHTEN_SQUARE),
        bestsCapped: false,
        curve: [],
      },
      { square: BRIGHTEN_SQUARE, score: -600 },
    );
    expect(rows.map((row) => row.key)).toEqual([BRIGHTEN_SQUARE, OTHER_SQUARE]);
    expect(rows[0]?.rank).toBe(1);
    expect(rows[0]?.preview).toBe(PRACTICE_PLAIN_DECRYPT.slice(0, 32));
  });

  test("the search seed and the registry keys are the ones the attacks module registers", () => {
    expect(PLAYFAIR_SEARCH_SEED).toBe(2026);
    expect(PLAYFAIR_ATTACK_KEY).toEqual({
      quadgram: "playfair/quadgram-anneal",
      digram: "playfair/letter-pair-scoring",
    });
    expect(PLAYFAIR_ATTACK_ROWS.map((row) => row.id)).toEqual([
      "quadgram-anneal",
      "pair-scoring",
    ]);
  });
});

describe("the square search panel", () => {
  test("starts on quadgrams, says so, and shows the empty state", async () => {
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    expect(toggle("Quadgrams (recommended)").getAttribute("aria-pressed")).toBe(
      "true",
    );
    expect(text()).toContain(EMPTY_HEADING);
    expect(text()).toContain(SCORE_HELPER);
    expect(text()).toContain(budgetLine());
    expect(text()).not.toContain("BRIGHTEN");
    expect(button("Run the square search").disabled).toBe(false);
  });

  test("the letter-pair choice reads its own length sentence and helper", async () => {
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    toggle("Letter pairs only").click();
    await vi.waitFor(() => {
      expect(toggle("Letter pairs only").getAttribute("aria-pressed")).toBe(
        "true",
      );
    });
    expect(text()).toContain(lengthSentence("digram"));
  });

  test("a 100-letter text shows the band for 100 letters from the file", async () => {
    const short = playfairEncrypt(
      "ELIZABETHASTHEYDROVEALONGWATCHEDFORTHEFIRSTAPPEARANCEOFPEMBERLEYWOODSWITHSOMEPERTURBATIONANDWHENATLENGTH",
      "PLAYFAIR",
    ).slice(0, 100);
    await render(
      <SquareSearchPanel ciphertext={short} practiceKeyword={null} />,
    );
    expect(text()).toMatch(
      /At 100 letters, with quadgram scoring[^.]*\. Often fails\./,
    );
    expect(button("Run the square search").disabled).toBe(false);
  });

  test("a run ranks the squares and the check reveals the key only on a match", async () => {
    fake.result = resultFor(BRIGHTEN_SQUARE);
    fake.snapshot = snapshotFor(BRIGHTEN_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() => expect(text()).toContain("Finished."));
    expect(text()).toContain("Top");
    expect(text()).toContain("Best square");
    expect(text()).not.toContain("The practice key is BRIGHTEN.");
    button("Check the top square").click();
    await vi.waitFor(() => expect(text()).toContain(PRACTICE_MATCH_COPY));
    expect(text()).toContain("The practice key is BRIGHTEN.");
    expect(text()).toContain(EXPLANATION_COPY);
    expect(fake.posted).toEqual([PLAYFAIR_ATTACK_KEY.quadgram]);
  });

  test("a square that does not decrypt the practice text keeps the key hidden", async () => {
    fake.result = resultFor(OTHER_SQUARE);
    fake.snapshot = snapshotFor(OTHER_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() => expect(text()).toContain("Finished."));
    button("Check the top square").click();
    await vi.waitFor(() => expect(text()).toContain(PRACTICE_MISS_COPY));
    expect(text()).not.toContain("BRIGHTEN");
  });

  test("a rotated practice square matches the check and says it is rotated", async () => {
    const rotated = rotateSquare(playfairSquare("BRIGHTEN"), 1, 0).join("");
    fake.result = resultFor(rotated);
    fake.snapshot = snapshotFor(rotated);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() => expect(text()).toContain("Finished."));
    button("Check the top square").click();
    await vi.waitFor(() => expect(text()).toContain(ROTATED_COPY));
    expect(text()).toContain(PRACTICE_MATCH_COPY);
    expect(text()).toContain("The practice key is BRIGHTEN.");
  });

  test("the exact practice square matches without the rotation sentence", async () => {
    fake.result = resultFor(BRIGHTEN_SQUARE);
    fake.snapshot = snapshotFor(BRIGHTEN_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() => expect(text()).toContain("Finished."));
    button("Check the top square").click();
    await vi.waitFor(() => expect(text()).toContain(PRACTICE_MATCH_COPY));
    expect(text()).not.toContain(ROTATED_COPY);
  });

  test("the progress is not announced tick by tick: the live line keeps the start message while running", async () => {
    fake.mode = "hang";
    fake.snapshot = snapshotFor(BRIGHTEN_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() =>
      expect(text()).toContain("Annealing run: 100 of 1000 steps"),
    );
    const announce = document.querySelector("[data-announce='attack']");
    expect(announce?.textContent).toBe("Attack started.");
  });

  test("cancel keeps the best square so far, with the partial sentence", async () => {
    // The best square so far is not the key, so the page text holds no keyword. A square that is the key is
    // the learner's own find and may be shown as its letters.
    fake.mode = "hang";
    fake.snapshot = snapshotFor(OTHER_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword="BRIGHTEN" />,
    );
    button("Run the square search").click();
    await vi.waitFor(() =>
      expect(text()).toContain("Annealing run: 100 of 1000 steps"),
    );
    button("Cancel attack").click();
    await vi.waitFor(() =>
      expect(text()).toContain(
        "Partial. Cancelled after 100 of 1,000 steps. The best square so far is shown.",
      ),
    );
    expect(text()).toContain("Best square");
    expect(text()).not.toContain("BRIGHTEN");
  });

  test("the replay names the cap when the log was cut", async () => {
    fake.result = resultFor(BRIGHTEN_SQUARE, true);
    fake.snapshot = snapshotFor(BRIGHTEN_SQUARE);
    await render(
      <SquareSearchPanel ciphertext={PRACTICE} practiceKeyword={null} />,
    );
    button("Run the square search").click();
    await vi.waitFor(() => expect(text()).toContain("Finished."));
    expect(text()).toContain(
      "Each new best square raised the score. Steps that lowered the score are not shown.",
    );
    expect(text()).toContain(CAP_NOTICE);
  });

  test("the starting copy is the one the page names", () => {
    expect(STARTING_COPY).toBe(
      "Starting the search. The quadgram table loads first.",
    );
  });
});
