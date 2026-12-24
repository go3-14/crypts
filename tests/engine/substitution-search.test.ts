import { describe, expect, it } from "vitest";
import { encryptSubstitution, SubstitutionKeyError, validateKey } from "../../app/engine/substitution";
import {
  hillClimb,
  lockedStartKey,
  mulberry32,
  SearchError,
  type ClimbSnapshot,
  type SearchLock,
} from "../../app/engine/substitution-search";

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

// Plain index 0 to 25 for a capital letter.
function plainIndex(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

// The lock set for the given plain letter positions of a key: each lock names the cipher letter the
// key gives that plain letter, so the locks agree with the key.
function locksFromKey(key: string, plainPositions: number[]): SearchLock[] {
  return plainPositions.map((p) => ({
    cipher: key.charAt(p),
    plain: String.fromCharCode(65 + p),
  }));
}

// Five locks, all consistent with KEY. Cipher I is plain E, C is T, P is A, J is Q and B is Z.
const LOCKS: SearchLock[] = [
  { cipher: "I", plain: "E" },
  { cipher: "C", plain: "T" },
  { cipher: "P", plain: "A" },
  { cipher: "J", plain: "Q" },
  { cipher: "B", plain: "Z" },
];

describe("hillClimb with locks", () => {
  it("keeps every locked cipher letter on its plain letter through the whole search", () => {
    const start = lockedStartKey(LOCKS, mulberry32(11));
    const result = hillClimb(start, toyScore, mulberry32(11), { cipher: CIPHER, locks: LOCKS });
    expect(result.acceptedSwaps).toBeGreaterThan(0);
    expect(validateKey(result.bestKey).valid).toBe(true);
    for (const lock of LOCKS) {
      expect(result.bestKey.charAt(plainIndex(lock.plain))).toBe(lock.cipher);
    }
    for (const swap of result.swaps) {
      expect(LOCKS.some((lock) => lock.cipher === swap.a || lock.cipher === swap.b)).toBe(false);
    }
  });

  it("fills the free cipher letters only with plain letters that no lock uses", () => {
    const lockedPlain = new Set(LOCKS.map((lock) => lock.plain));
    const lockedCipher = new Set(LOCKS.map((lock) => lock.cipher));
    for (const seed of [1, 2, 3, 99]) {
      const start = lockedStartKey(LOCKS, mulberry32(seed));
      expect(validateKey(start).valid).toBe(true);
      for (let p = 0; p < 26; p++) {
        const plain = String.fromCharCode(65 + p);
        const cipher = start.charAt(p);
        if (!lockedCipher.has(cipher)) {
          expect(lockedPlain.has(plain)).toBe(false);
        }
      }
    }
  });

  it("refuses a lock set that repeats a plain or cipher letter with a KeyError before any climb", () => {
    let calls = 0;
    const counting = (plain: Uint8Array): number => {
      calls++;
      return toyScore(plain);
    };
    const repeatedPlain: SearchLock[] = [
      { cipher: "I", plain: "E" },
      { cipher: "C", plain: "E" },
    ];
    const repeatedCipher: SearchLock[] = [
      { cipher: "I", plain: "E" },
      { cipher: "I", plain: "F" },
    ];
    expect(() =>
      hillClimb(START, counting, mulberry32(1), { cipher: CIPHER, locks: repeatedPlain }),
    ).toThrow(SubstitutionKeyError);
    expect(() =>
      hillClimb(START, counting, mulberry32(1), { cipher: CIPHER, locks: repeatedCipher }),
    ).toThrow(SubstitutionKeyError);
    expect(() => lockedStartKey(repeatedPlain, mulberry32(1))).toThrow(SubstitutionKeyError);
    expect(calls).toBe(0);
  });

  it("refuses a lock letter that is not A to Z with a SearchError", () => {
    expect(() => lockedStartKey([{ cipher: "1", plain: "E" }], mulberry32(1))).toThrow(SearchError);
  });

  it("refuses a start key that disagrees with a lock with a SearchError", () => {
    expect(() =>
      hillClimb(START, toyScore, mulberry32(1), {
        cipher: CIPHER,
        locks: [{ cipher: "I", plain: "E" }],
      }),
    ).toThrow(SearchError);
  });

  it("runs no climb when exactly one cipher letter is free, and returns the locked key", () => {
    // Every plain letter except X (plain index 23) is locked. The one free cipher letter, Z, must stand
    // for X, so the key is fully determined and equals KEY.
    const locks = locksFromKey(KEY, Array.from({ length: 26 }, (_, p) => p).filter((p) => p !== 23));
    const start = lockedStartKey(locks, mulberry32(4));
    expect(start).toBe(KEY);
    const result = hillClimb(start, toyScore, mulberry32(4), { cipher: CIPHER, locks });
    expect(result.noClimb).toEqual({ reason: "fewer-than-two-free", free: 1 });
    expect(result.swapsTried).toBe(0);
    expect(result.bestKey).toBe(KEY);
    expect(result.bestScore).toBe(result.startScore);
  });

  it("runs no climb when no cipher letter is free, with no error", () => {
    const locks = locksFromKey(KEY, Array.from({ length: 26 }, (_, p) => p));
    const result = hillClimb(KEY, toyScore, mulberry32(4), { cipher: CIPHER, locks });
    expect(result.noClimb).toEqual({ reason: "fewer-than-two-free", free: 0 });
    expect(result.bestKey).toBe(KEY);
    expect(result.evaluations).toBe(1);
  });
});
