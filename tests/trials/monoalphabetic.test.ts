// The monoalphabetic trial (plan 03-32). It reads the committed measurement files and the stored examples
// and checks that they still agree with each other and with the engine. Nothing here measures anything new:
// the reliability rates are read from the files, never typed, and the search runs once per example.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { CAESAR_PRACTICE } from "../../app/algorithms/caesar/practice";
import { AFFINE_PRACTICE } from "../../app/algorithms/affine/practice";
import { affineBruteForce } from "../../app/algorithms/affine/attacks/bruteForce";
import type { AttackProgress } from "../../app/attacks/types";
import { loadQuadgrams } from "../../app/algorithms/substitution/quadgrams";
import {
  PRACTICE_CIPHERTEXT,
  PRACTICE_KEY,
  PRACTICE_PASSAGE,
  PRACTICE_SEARCH_SEED,
} from "../../app/algorithms/substitution/practice";
import {
  SHORT_EXAMPLE_CIPHERTEXT,
  SHORT_EXAMPLE_KEY,
} from "../../app/algorithms/substitution/short-example";
import { decryptSubstitution } from "../../app/engine/substitution";
import {
  prepareText,
  runRestarts,
  scoreKey,
} from "../../app/engine/substitution-search";
import { rankShifts } from "../../app/analysis/shiftRanking";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

type Row = { letters: number; texts: number; successes: number; rate: number };
type Source = {
  title: string;
  author: string;
  url: string;
  licence: string;
  retrieved: string;
  corpusSha256: string;
  corpusLetters: number;
};
type Measured = { source: Source; seed: number; rows: Row[] };

function readMeasured(path: string): Measured {
  return JSON.parse(readFileSync(path, "utf8")) as Measured;
}

const CAESAR_FILE = fileURLToPath(
  new URL(
    "../../app/algorithms/caesar/attacks/reliability.json",
    import.meta.url,
  ),
);
const AFFINE_FILE = fileURLToPath(
  new URL(
    "../../app/algorithms/affine/attacks/reliability.json",
    import.meta.url,
  ),
);
const SUBSTITUTION_FILE = fileURLToPath(
  new URL(
    "../../app/algorithms/substitution/attacks/reliability.json",
    import.meta.url,
  ),
);

// Every measured file names its corpus and records its digest, so a reader can tell what the rates came from.
function expectSourceRecord(source: Source) {
  expect(source.title).toBe("Pride and Prejudice");
  expect(source.author).toBe("Jane Austen");
  expect(source.url).toContain("gutenberg");
  expect(source.licence.length).toBeGreaterThan(0);
  expect(source.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(source.corpusSha256).toMatch(/^[0-9a-f]{64}$/);
  expect(source.corpusLetters).toBeGreaterThan(0);
}

// Each row is one length. Its rate is its successes over its texts, rounded to three places, and the
// lengths rise. A row that does not add up would show a rate the samples do not support.
function expectRowsConsistent(rows: Row[]) {
  expect(rows.length).toBeGreaterThan(0);
  rows.forEach((row, index) => {
    expect(row.texts).toBeGreaterThan(0);
    expect(row.successes).toBeGreaterThanOrEqual(0);
    expect(row.successes).toBeLessThanOrEqual(row.texts);
    expect(Math.abs(row.rate - row.successes / row.texts)).toBeLessThanOrEqual(
      0.0005,
    );
    if (index > 0)
      expect(row.letters).toBeGreaterThan(rows[index - 1]!.letters);
  });
}

describe("measured reliability files", () => {
  it("Caesar: names its source, records its digest and holds consistent rows", () => {
    const measured = readMeasured(CAESAR_FILE);
    expectSourceRecord(measured.source);
    expectRowsConsistent(measured.rows);
  });

  it("affine: names its source, records its digest and holds consistent rows", () => {
    const measured = readMeasured(AFFINE_FILE);
    expectSourceRecord(measured.source);
    expectRowsConsistent(measured.rows);
  });

  it("substitution: names its source, its totals add up and every row is consistent", () => {
    const measured = readMeasured(SUBSTITUTION_FILE) as Measured & {
      restarts: number;
    };
    expectSourceRecord(measured.source);
    expect(measured.restarts).toBe(20);
    expectRowsConsistent(measured.rows);
    const textsTotal = measured.rows.reduce((sum, row) => sum + row.texts, 0);
    const successesTotal = measured.rows.reduce(
      (sum, row) => sum + row.successes,
      0,
    );
    expect(textsTotal).toBeGreaterThan(0);
    expect(successesTotal).toBeLessThanOrEqual(textsTotal);
  });
});

describe("stored practice examples", () => {
  it("Caesar: the top of the 26-shift ranking is the hidden shift", () => {
    const ranking = rankShifts(CAESAR_PRACTICE.ciphertext);
    expect(ranking).toHaveLength(26);
    expect(ranking[0]?.shift).toBe(CAESAR_PRACTICE.key);
  });

  it("affine: the top brute-force candidate is the hidden multiplier and shift", () => {
    const run = affineBruteForce({ ciphertext: AFFINE_PRACTICE.ciphertext });
    let step: IteratorResult<
      AttackProgress,
      { candidates: { a: number; b: number }[] }
    > = run.next();
    while (!step.done) step = run.next();
    const top = step.value.candidates[0];
    expect(top?.a).toBe(AFFINE_PRACTICE.a);
    expect(top?.b).toBe(AFFINE_PRACTICE.b);
  });
});

describe("substitution search examples", () => {
  const scoreFn = loadQuadgrams(
    new Uint8Array(readFileSync(BINARY_PATH)),
    meta,
  );

  it("seed 2026 at 20 restarts recovers every stored key letter that occurs in the 400 letter passage", () => {
    const result = runRestarts(PRACTICE_CIPHERTEXT, scoreFn, {
      seed: PRACTICE_SEARCH_SEED,
      restarts: 20,
    });
    // Letters that never occur in the passage cannot be recovered, so only the used letters are compared.
    const used = new Set(PRACTICE_PASSAGE.toUpperCase().replace(/[^A-Z]/g, ""));
    expect(used.size).toBeGreaterThan(0);
    for (const letter of used) {
      const index = letter.charCodeAt(0) - 65;
      expect(result.bestCandidate.key[index]).toBe(PRACTICE_KEY[index]);
    }
  });

  it("the 40 letter too-short example: at seed 2026 and 20 restarts, the best key is a wrong winner that scores higher than the true key", () => {
    const result = runRestarts(SHORT_EXAMPLE_CIPHERTEXT, scoreFn, {
      seed: PRACTICE_SEARCH_SEED,
      restarts: 20,
    });
    const prepared = prepareText(SHORT_EXAMPLE_CIPHERTEXT);
    const trueScore = scoreKey(prepared.letters, SHORT_EXAMPLE_KEY, scoreFn);
    expect(result.bestCandidate.key).not.toBe(SHORT_EXAMPLE_KEY);
    expect(result.bestCandidate.score).toBeGreaterThan(trueScore);
    expect(
      decryptSubstitution(SHORT_EXAMPLE_CIPHERTEXT, result.bestCandidate.key),
    ).not.toBe(
      decryptSubstitution(SHORT_EXAMPLE_CIPHERTEXT, SHORT_EXAMPLE_KEY),
    );
  });
});
