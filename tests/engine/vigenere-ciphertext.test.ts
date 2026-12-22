import { describe, expect, it } from "vitest";
import type { AttackProgress } from "../../app/attacks/types";
import {
  ANALYSIS_EXAMPLE,
  SHORT_EXAMPLE,
  WORKED_EXAMPLE,
} from "../../app/algorithms/vigenere/examples";
import {
  ciphertextOnly,
  type CiphertextOnlyResult,
} from "../../app/algorithms/vigenere/attacks/ciphertextOnly";
import {
  RELIABILITY_TRIALS,
  reliabilityFor,
} from "../../app/algorithms/vigenere/attacks/reliability";
import { keepTopLengths, meanIocByLength } from "../../app/analysis/candidates";
import { encrypt, lettersOf } from "../../app/engine/vigenere";

function run<R>(gen: Generator<AttackProgress, R, void>): {
  result: R;
  progress: AttackProgress[];
} {
  const progress: AttackProgress[] = [];
  let step = gen.next();
  while (!step.done) {
    progress.push(step.value);
    step = gen.next();
  }
  return { result: step.value, progress };
}

function attack(ciphertext: string): {
  result: CiphertextOnlyResult;
  progress: AttackProgress[];
} {
  return run(ciphertextOnly({ ciphertext, seed: 1 }));
}

const ANALYSIS_CIPHERTEXT = encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPHER");

describe("ciphertextOnly on the analysis example", () => {
  it("ranks CIPHER first, with a score above the rank 2 score", () => {
    const { result } = attack(ANALYSIS_CIPHERTEXT);
    expect(result.letterCount).toBe(300);
    const first = result.candidates[0];
    const second = result.candidates[1];
    expect(first?.key).toBe("CIPHER");
    expect(first?.rank).toBe(1);
    expect(second).toBeDefined();
    expect(first?.score ?? 0).toBeGreaterThan(second?.score ?? 0);
  });

  it("is deterministic: two runs on the same input are deep equal", () => {
    const a = attack(ANALYSIS_CIPHERTEXT).result;
    const b = attack(ANALYSIS_CIPHERTEXT).result;
    expect(a).toEqual(b);
  });

  it("starts its progress with Scoring key lengths: 1 of 20", () => {
    const { progress } = attack(ANALYSIS_CIPHERTEXT);
    expect(progress[0]?.label).toBe("Scoring key lengths: 1 of 20");
    // One total for the whole run: 20 length scores, then one step per kept key column.
    const kept = keepTopLengths(
      meanIocByLength(lettersOf(ANALYSIS_CIPHERTEXT), 20),
    );
    const columns = kept.reduce((sum, length) => sum + length, 0);
    expect(progress[0]?.total).toBe(20 + columns);
  });

  it("WR-03: the progress total is the same for every report and done never goes backwards", () => {
    const { progress } = attack(ANALYSIS_CIPHERTEXT);
    const totals = new Set(progress.map((p) => p.total));
    expect(totals.size).toBe(1);
    for (let i = 1; i < progress.length; i++) {
      expect(progress[i]?.done ?? 0).toBeGreaterThanOrEqual(
        progress[i - 1]?.done ?? 0,
      );
    }
    const last = progress[progress.length - 1];
    expect(last?.done).toBe(last?.total);
  });

  it("reports every length from 1 to 20 with a flag and a top length", () => {
    const { result } = attack(ANALYSIS_CIPHERTEXT);
    expect(result.lengths.map((l) => l.length)).toEqual(
      Array.from({ length: 20 }, (_, i) => i + 1),
    );
    expect(result.topLength).not.toBeNull();
    expect(result.reliability.reason).toBe("measured");
  });

  it("keeps five lengths and returns plain data", () => {
    const { result } = attack(ANALYSIS_CIPHERTEXT);
    const kept = keepTopLengths(
      meanIocByLength(lettersOf(ANALYSIS_CIPHERTEXT), 20),
    );
    expect(kept).toHaveLength(5);
    expect(JSON.parse(JSON.stringify(result))).toEqual(result);
  });
});

describe("ciphertextOnly on the too-short example", () => {
  it("does not recover CIPHER at rank 1 from 31 letters", () => {
    const { result } = attack(encrypt(SHORT_EXAMPLE.plaintext, "CIPHER"));
    expect(result.letterCount).toBe(31);
    expect(result.candidates[0]?.key).not.toBe("CIPHER");
  });

  it("suggests key length 13 and reads it as often fails, long key, with no probability", () => {
    // Lengths with fewer than two letters per column are not scored, so no length above 15 is
    // scored for 31 letters. The suggestion is 13, which is above the measured key length of 12.
    const { result } = attack(encrypt(SHORT_EXAMPLE.plaintext, "CIPHER"));
    expect(result.suggestedLength).toBe(13);
    expect(result.reliability.band).toBe("often-fails");
    expect(result.reliability.reason).toBe("long-key");
    expect(result.reliability.probability).toBeNull();
  });
});

describe("ciphertextOnly edge cases", () => {
  it("gives no candidates and a short reliability for one letter", () => {
    const { result } = attack("A");
    expect(result.candidates).toEqual([]);
    expect(result.suggestedLength).toBeNull();
    expect(result.reliability.band).toBe("not-measured");
    expect(result.reliability.reason).toBe("short");
  });

  it("gives no candidates and a short reliability for text with no letters", () => {
    const { result } = attack("123");
    expect(result.candidates).toEqual([]);
    expect(result.reliability.band).toBe("not-measured");
    expect(result.reliability.reason).toBe("short");
  });

  it("accepts a 4000 letter ciphertext without truncation", () => {
    const passage = lettersOf(ANALYSIS_EXAMPLE.plaintext);
    let long = "";
    while (long.length < 4000) {
      long += passage;
    }
    const ciphertext = encrypt(long.slice(0, 4000), "CIPHER");
    const { result } = attack(ciphertext);
    expect(result.letterCount).toBe(4000);
    const kept = keepTopLengths(meanIocByLength(lettersOf(ciphertext), 20));
    expect(kept).toHaveLength(5);
    expect(result.candidates.length).toBeGreaterThanOrEqual(1);
  });

  it("previews 12 letters for the worked example", () => {
    const { result } = attack(WORKED_EXAMPLE.ciphertext ?? "");
    expect(result.letterCount).toBe(12);
    expect(result.candidates[0]?.preview).toHaveLength(12);
  });
});

describe("reliabilityFor", () => {
  it("exposes the trial count", () => {
    expect(RELIABILITY_TRIALS).toBe(200);
  });

  it("reads 300 letters by key length 6 as usually works at 0.99", () => {
    const r = reliabilityFor(300, 6);
    expect(r.band).toBe("usually-works");
    expect(r.probability).toBe(0.99);
    expect(r.rowN).toBe(300);
    expect(r.columnM).toBe(6);
    expect(r.reason).toBe("measured");
  });

  it("reads 300 letters by key length 7 as usually works at 0.97, using the tabulated column 7", () => {
    const r = reliabilityFor(300, 7);
    expect(r.band).toBe("usually-works");
    expect(r.probability).toBe(0.97);
    expect(r.columnM).toBe(7);
  });

  it("reads 200 letters by key length 7 as marginal at 0.78, using the tabulated column 7", () => {
    const r = reliabilityFor(200, 7);
    expect(r.band).toBe("marginal");
    expect(r.probability).toBe(0.78);
    expect(r.columnM).toBe(7);
  });

  it("uses the next higher tabulated key length for 300 letters by key length 9", () => {
    const r = reliabilityFor(300, 9);
    expect(r.band).toBe("marginal");
    expect(r.probability).toBe(0.76);
    expect(r.columnM).toBe(10);
  });

  it("uses the next higher tabulated key length for 300 letters by key length 11", () => {
    const r = reliabilityFor(300, 11);
    expect(r.band).toBe("marginal");
    expect(r.probability).toBe(0.52);
    expect(r.columnM).toBe(12);
  });

  it("reads 31 letters by key length 3 as often fails at 0.29", () => {
    const r = reliabilityFor(31, 3);
    expect(r.band).toBe("often-fails");
    expect(r.probability).toBe(0.29);
    expect(r.rowN).toBe(31);
    expect(r.columnM).toBe(3);
  });

  it("maps key lengths 1 and 2 to the column for 3", () => {
    expect(reliabilityFor(300, 1).columnM).toBe(3);
    expect(reliabilityFor(300, 2).columnM).toBe(3);
  });

  it("reads 300 letters by key length 12 as marginal at 0.52", () => {
    const r = reliabilityFor(300, 12);
    expect(r.band).toBe("marginal");
    expect(r.probability).toBe(0.52);
  });

  it("does not measure key length 13 when the length 12 rate is at least 0.50", () => {
    const r = reliabilityFor(300, 13);
    expect(r.band).toBe("not-measured");
    expect(r.probability).toBeNull();
    expect(r.reason).toBe("long-key");
  });

  it("reads 31 letters by key length 20 as often fails, long key", () => {
    const r = reliabilityFor(31, 20);
    expect(r.band).toBe("often-fails");
    expect(r.probability).toBeNull();
    expect(r.reason).toBe("long-key");
  });

  it("does not measure a text shorter than 31 letters", () => {
    const r = reliabilityFor(30, 3);
    expect(r.band).toBe("not-measured");
    expect(r.probability).toBeNull();
    expect(r.reason).toBe("short");
  });
});
