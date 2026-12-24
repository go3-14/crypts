import { describe, expect, it } from "vitest";
import { encryptSubstitution } from "../../app/engine/substitution";
import { hillClimb, mulberry32, type ClimbSnapshot } from "../../app/engine/substitution-search";

// Letter indices 0 to 25 for the ASCII letters of a text, in order. Other characters are skipped.
function lettersOf(text: string): Uint8Array {
  const codes: number[] = [];
  for (const ch of text.toUpperCase()) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) codes.push(code - 65);
  }
  return Uint8Array.from(codes);
}

const KEY = "PHQGIUMEAYLNOFDXJKRCVSTZWB";
const PLAIN =
  "IT WAS THE BEST OF TIMES, IT WAS THE WORST OF TIMES, IT WAS THE AGE OF WISDOM, IT WAS THE AGE OF FOOLISHNESS, IT WAS THE EPOCH OF BELIEF, IT WAS THE EPOCH OF INCREDULITY";
const CIPHER = lettersOf(encryptSubstitution(PLAIN, KEY));
const START = "ZYXWVUTSRQPONMLKJIHGFEDCBA";

// English letter weights, A to Z. A toy score: the sum of the weight of each decoded letter.
const WEIGHT = [
  8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.8, 4.0, 2.4, 6.7, 7.5, 1.9, 0.1, 6.0, 6.3,
  9.1, 2.8, 1.0, 2.4, 0.15, 2.0, 0.07,
];
function toyScore(plain: Uint8Array): number {
  let total = 0;
  for (const p of plain) total += WEIGHT[p] ?? 0;
  return total;
}

describe("hillClimb tracer", () => {
  it("never ends below its start score, and improves on a reversed start", () => {
    const result = hillClimb(START, toyScore, mulberry32(7), { cipher: CIPHER });
    expect(result.bestScore).toBeGreaterThanOrEqual(result.startScore);
    expect(result.bestScore).toBeGreaterThan(result.startScore);
  });

  it("gives the same final key and score for the same seed", () => {
    const first = hillClimb(START, toyScore, mulberry32(7), { cipher: CIPHER });
    const second = hillClimb(START, toyScore, mulberry32(7), { cipher: CIPHER });
    expect(second.bestKey).toBe(first.bestKey);
    expect(second.bestScore).toBe(first.bestScore);
    expect(second.swaps).toEqual(first.swaps);
  });

  it("stops after exactly 1000 consecutive non-improving swaps", () => {
    let calls = 0;
    const constant = (): number => {
      calls++;
      return 1;
    };
    const result = hillClimb(START, constant, mulberry32(3), { cipher: CIPHER });
    expect(result.swapsTried).toBe(1000);
    expect(result.evaluations).toBe(1001);
    expect(calls).toBe(1001);
    expect(result.acceptedSwaps).toBe(0);
  });

  it("emits one progress snapshot per 500 evaluations, rounded down", () => {
    let calls = 0;
    const constant = (): number => {
      calls++;
      return 1;
    };
    const snapshots: ClimbSnapshot[] = [];
    const result = hillClimb(START, constant, mulberry32(3), {
      cipher: CIPHER,
      onProgress: (snapshot) => snapshots.push(snapshot),
    });
    expect(snapshots.map((s) => s.evaluations)).toEqual([500, 1000]);
    expect(snapshots.length).toBe(Math.floor(result.evaluations / 500));

    const improving: ClimbSnapshot[] = [];
    const toy = hillClimb(START, toyScore, mulberry32(7), {
      cipher: CIPHER,
      onProgress: (snapshot) => improving.push(snapshot),
    });
    expect(improving.length).toBe(Math.floor(toy.evaluations / 500));
  });

  it("keeps at most 500 swap log entries after more than 500 accepted swaps", () => {
    // Each call returns a larger score until call 600, so every swap in that range is accepted.
    let calls = 0;
    const rising = (): number => {
      calls++;
      return Math.min(calls, 600);
    };
    const result = hillClimb(START, rising, mulberry32(5), { cipher: CIPHER });
    expect(result.acceptedSwaps).toBeGreaterThan(500);
    expect(result.swaps.length).toBe(500);
    expect(result.swapLogTruncated).toBe(true);
  });
});
