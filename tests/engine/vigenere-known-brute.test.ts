import { describe, expect, it } from "vitest";
import type { AttackProgress } from "../../app/attacks/types";
import { ANALYSIS_EXAMPLE } from "../../app/algorithms/vigenere/examples";
import { knownPlaintext } from "../../app/algorithms/vigenere/attacks/knownPlaintext";
import { bruteForce } from "../../app/algorithms/vigenere/attacks/bruteForce";
import { attacks } from "../../app/algorithms/vigenere/attacks/index";
import { bigramScore, toValues } from "../../app/analysis/bigram";
import { decrypt, encrypt } from "../../app/engine/vigenere";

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

const WORKED_CIPHERTEXT = encrypt("ATTACKATDAWN", "LEMON");

describe("knownPlaintext", () => {
  it("recovers LEMON from ATTACK at start 1 with key length 5", () => {
    const { result } = run(
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATTACK",
        start: 1,
        keyLength: 5,
      }),
    );
    expect(result.key).toBe("LEMON");
    expect(result.complete).toBe(true);
    expect(result.coveredPositions).toEqual([1, 2, 3, 4, 5]);
    expect(result.preview).toBe("ATTACKATDAWN");
  });

  it("leaves uncovered key positions as ? from the partial known text ATT", () => {
    const { result } = run(
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATT",
        start: 1,
        keyLength: 5,
      }),
    );
    expect(result.key).toBe("LEM??");
    expect(result.complete).toBe(false);
    expect(result.coveredPositions).toEqual([1, 2, 3]);
    expect(result.preview).toBe("ATT??KAT??WN");
  });

  it("emits one progress value before the result", () => {
    const { progress } = run(
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATTACK",
        start: 1,
        keyLength: 5,
      }),
    );
    expect(progress).toEqual([
      { done: 0, total: 1, label: "Matching known text", snapshot: null },
    ]);
  });

  it("throws RangeError for start 0, empty known text and key length 65", () => {
    expect(() =>
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATTACK",
        start: 0,
        keyLength: 5,
      }),
    ).toThrow(RangeError);
    expect(() =>
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "",
        start: 1,
        keyLength: 5,
      }),
    ).toThrow(RangeError);
    expect(() =>
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATTACK",
        start: 1,
        keyLength: 65,
      }),
    ).toThrow(RangeError);
  });
});

describe("knownPlaintext conflicts (WR-01)", () => {
  it("does not report a recovery when two known letters imply different key letters", () => {
    // Ciphertext ABC, known AC at start 1, key length 1. The first pair implies key A and the second
    // implies key Z, so the two known letters disagree at key position 1.
    const { result } = run(
      knownPlaintext({
        ciphertext: "ABC",
        known: "AC",
        start: 1,
        keyLength: 1,
      }),
    );
    expect(result.complete).toBe(false);
    expect(result.conflictPositions).toEqual([1]);
    expect(result.key).toBe("?");
    expect(result.coveredPositions).toEqual([]);
    expect(result.label).toContain("disagree at key position 1");
  });

  it("reports a conflict at only the position that disagrees", () => {
    // Key LE over ATTACK. The known text agrees at key position 1 and disagrees at key position 2.
    const ciphertext = encrypt("ATTACK", "LE");
    const { result } = run(
      knownPlaintext({ ciphertext, known: "ATTX", start: 1, keyLength: 2 }),
    );
    expect(result.conflictPositions).toEqual([2]);
    expect(result.complete).toBe(false);
    expect(result.key.charAt(0)).toBe("L");
    expect(result.key.charAt(1)).toBe("?");
  });

  it("is complete with no conflicts when every letter agrees", () => {
    const { result } = run(
      knownPlaintext({
        ciphertext: WORKED_CIPHERTEXT,
        known: "ATTACK",
        start: 1,
        keyLength: 5,
      }),
    );
    expect(result.conflictPositions).toEqual([]);
    expect(result.complete).toBe(true);
  });
});

describe("bruteForce with too little text (WR-05)", () => {
  it("refuses a text with fewer than two letters, so no keys are counted as tried", () => {
    expect(() => bruteForce({ ciphertext: "A", keyLength: 5 })).toThrow(
      RangeError,
    );
    expect(() => bruteForce({ ciphertext: "1 !?", keyLength: 1 })).toThrow(
      RangeError,
    );
  });
});

describe("bruteForce", () => {
  it("throws RangeError with the live limit for key length 6", () => {
    expect(() =>
      bruteForce({ ciphertext: WORKED_CIPHERTEXT, keyLength: 6 }),
    ).toThrow(RangeError);
    expect(() =>
      bruteForce({ ciphertext: WORKED_CIPHERTEXT, keyLength: 6 }),
    ).toThrow("up to 5 letters");
  });

  it("recovers CIPH from the analysis example at key length 4, trying 456976 keys", () => {
    const ciphertext = encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPH");
    const { result, progress } = run(bruteForce({ ciphertext, keyLength: 4 }));
    expect(result.keyLength).toBe(4);
    expect(result.total).toBe(456976);
    expect(result.keysTried).toBe(456976);
    expect(result.complete).toBe(true);
    expect(result.candidates[0]?.rank).toBe(1);
    expect(result.candidates[0]?.key).toBe("CIPH");
    expect(progress.map((p) => p.label)).toContain(
      "Trying keys: 4,096 of 456,976",
    );
  });

  it("reports progress at most every 4096 keys", () => {
    const ciphertext = encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPH");
    const { progress } = run(bruteForce({ ciphertext, keyLength: 4 }));
    // 456,976 keys in chunks of 4,096: 111 full chunks, then the last 2,320 keys reported at the total.
    expect(progress).toHaveLength(112);
    progress.forEach((p, i) => {
      expect(p.done).toBe(Math.min((i + 1) * 4096, 456976));
    });
  });

  it("scores the top candidate exactly as bigramScore scores the decrypted text", () => {
    const ciphertext = encrypt(ANALYSIS_EXAMPLE.plaintext, "CIPH");
    const { result } = run(bruteForce({ ciphertext, keyLength: 4 }));
    const top = result.candidates[0];
    const letters = ciphertext.replace(/[^A-Z]/g, "");
    expect(top?.score).toBe(
      bigramScore(toValues(decrypt(letters, top?.key ?? ""))),
    );
  });
});

describe("attack registry", () => {
  it("exposes the three Vigenere attacks in order", () => {
    expect(Object.keys(attacks)).toEqual([
      "vigenere/ciphertext-only",
      "vigenere/known-plaintext",
      "vigenere/brute-force",
    ]);
  });
});
