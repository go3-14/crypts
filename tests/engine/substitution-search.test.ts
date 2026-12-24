import { describe, expect, it } from "vitest";
import {
  decryptSubstitution,
  encryptSubstitution,
  SubstitutionKeyError,
  validateKey,
} from "../../app/engine/substitution";
import {
  DEFAULT_RESTARTS,
  hillClimb,
  lockedStartKey,
  mulberry32,
  prepareText,
  replaySwaps,
  rerunRestart,
  runRestarts,
  scoreKey,
  SEARCH_TEXT_LETTER_LIMIT,
  SearchError,
  swapCipherLetters,
  type AcceptedSwap,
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
  8.2, 1.5, 2.8, 4.3, 12.7, 2.2, 2.0, 6.1, 7.0, 0.15, 0.8, 4.0, 2.4, 6.7, 7.5,
  1.9, 0.1, 6.0, 6.3, 9.1, 2.8, 1.0, 2.4, 0.15, 2.0, 0.07,
];
function toyScore(plain: Uint8Array): number {
  let total = 0;
  for (const p of plain) total += WEIGHT[p] ?? 0;
  return total;
}

describe("hillClimb tracer", () => {
  it("never ends below its start score, and improves on a reversed start", () => {
    const result = hillClimb(START, toyScore, mulberry32(7), {
      cipher: CIPHER,
    });
    expect(result.bestScore).toBeGreaterThanOrEqual(result.startScore);
    expect(result.bestScore).toBeGreaterThan(result.startScore);
  });

  it("gives the same final key and score for the same seed", () => {
    const first = hillClimb(START, toyScore, mulberry32(7), { cipher: CIPHER });
    const second = hillClimb(START, toyScore, mulberry32(7), {
      cipher: CIPHER,
    });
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
    const result = hillClimb(START, constant, mulberry32(3), {
      cipher: CIPHER,
    });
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
    expect(calls).toBe(result.evaluations);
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
    const result = hillClimb(start, toyScore, mulberry32(11), {
      cipher: CIPHER,
      locks: LOCKS,
    });
    expect(result.acceptedSwaps).toBeGreaterThan(0);
    expect(validateKey(result.bestKey).valid).toBe(true);
    for (const lock of LOCKS) {
      expect(result.bestKey.charAt(plainIndex(lock.plain))).toBe(lock.cipher);
    }
    for (const swap of result.swaps) {
      expect(
        LOCKS.some((lock) => lock.cipher === swap.a || lock.cipher === swap.b),
      ).toBe(false);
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
      hillClimb(START, counting, mulberry32(1), {
        cipher: CIPHER,
        locks: repeatedPlain,
      }),
    ).toThrow(SubstitutionKeyError);
    expect(() =>
      hillClimb(START, counting, mulberry32(1), {
        cipher: CIPHER,
        locks: repeatedCipher,
      }),
    ).toThrow(SubstitutionKeyError);
    expect(() => lockedStartKey(repeatedPlain, mulberry32(1))).toThrow(
      SubstitutionKeyError,
    );
    expect(calls).toBe(0);
  });

  it("refuses a lock letter that is not A to Z with a SearchError", () => {
    expect(() =>
      lockedStartKey([{ cipher: "1", plain: "E" }], mulberry32(1)),
    ).toThrow(SearchError);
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
    const locks = locksFromKey(
      KEY,
      Array.from({ length: 26 }, (_, p) => p).filter((p) => p !== 23),
    );
    const start = lockedStartKey(locks, mulberry32(4));
    expect(start).toBe(KEY);
    const result = hillClimb(start, toyScore, mulberry32(4), {
      cipher: CIPHER,
      locks,
    });
    expect(result.noClimb).toEqual({ reason: "fewer-than-two-free", free: 1 });
    expect(result.swapsTried).toBe(0);
    expect(result.bestKey).toBe(KEY);
    expect(result.bestScore).toBe(result.startScore);
  });

  it("runs no climb when no cipher letter is free, with no error", () => {
    const locks = locksFromKey(
      KEY,
      Array.from({ length: 26 }, (_, p) => p),
    );
    const result = hillClimb(KEY, toyScore, mulberry32(4), {
      cipher: CIPHER,
      locks,
    });
    expect(result.noClimb).toEqual({ reason: "fewer-than-two-free", free: 0 });
    expect(result.bestKey).toBe(KEY);
    expect(result.evaluations).toBe(1);
  });
});

// The ciphertext as text, for the restart runs that take a text rather than letter indices.
const CIPHER_TEXT = encryptSubstitution(PLAIN, KEY);
// A text of exactly 400 letters and one of 450 letters, built from the alphabet so the count is known.
const FOUR_HUNDRED = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(16).slice(0, 400);
const FOUR_FIFTY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(18).slice(0, 450);

describe("runRestarts bounds, ties and the 400 letter cap", () => {
  it("refuses 0, 61 and a fraction of restarts with a SearchError, and never clamps them", () => {
    for (const restarts of [0, 61, 2.5]) {
      expect(() =>
        runRestarts(CIPHER_TEXT, toyScore, { restarts, seed: 1 }),
      ).toThrow(SearchError);
    }
  });

  it("accepts 1 and 60 restarts and returns that many restart results", () => {
    expect(
      runRestarts(CIPHER_TEXT, toyScore, { restarts: 1, seed: 1 }).restarts
        .length,
    ).toBe(1);
    expect(
      runRestarts(CIPHER_TEXT, toyScore, { restarts: 60, seed: 1 }).restarts
        .length,
    ).toBe(60);
  });

  it("defaults to 20 restarts when none is passed", () => {
    expect(DEFAULT_RESTARTS).toBe(20);
    expect(
      runRestarts(CIPHER_TEXT, toyScore, { seed: 1 }).restarts.length,
    ).toBe(20);
  });

  it("names the highest restart score as the best candidate", () => {
    const result = runRestarts(CIPHER_TEXT, toyScore, { restarts: 8, seed: 5 });
    const top = Math.max(...result.restarts.map((r) => r.bestScore));
    const first = result.restarts.find((r) => r.bestScore === top);
    expect(result.bestCandidate.score).toBe(top);
    expect(result.bestCandidate.restart).toBe(first?.restart);
    expect(result.bestCandidate.key).toBe(first?.bestKey);
  });

  it("gives the earliest restart on an exact tie", () => {
    const constant = (): number => 1;
    const result = runRestarts(CIPHER_TEXT, constant, { restarts: 5, seed: 5 });
    expect(result.bestCandidate.restart).toBe(1);
  });

  it("scores only the first 400 letters of a longer text and reports the truncation", () => {
    const seen = new Set<number>();
    const lengthProbe = (plain: Uint8Array): number => {
      seen.add(plain.length);
      return toyScore(plain);
    };
    const result = runRestarts(FOUR_FIFTY, lengthProbe, {
      restarts: 1,
      seed: 2,
    });
    expect(SEARCH_TEXT_LETTER_LIMIT).toBe(400);
    expect(result.truncated).toBe(true);
    expect(result.totalLetters).toBe(450);
    expect(result.scoredLetters).toBe(400);
    expect([...seen]).toEqual([400]);
  });

  it("does not truncate a text of exactly 400 letters", () => {
    const result = runRestarts(FOUR_HUNDRED, toyScore, {
      restarts: 1,
      seed: 2,
    });
    expect(result.truncated).toBe(false);
    expect(result.totalLetters).toBe(400);
    expect(result.scoredLetters).toBe(400);
    expect(prepareText(FOUR_HUNDRED).letters.length).toBe(400);
  });

  it("reports each finished restart in order, and a best-so-far that never falls", () => {
    const finished: number[] = [];
    const bests: number[] = [];
    runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 4,
      seed: 8,
      onRestart: (r) => finished.push(r.restart),
      onProgress: (p) => bests.push(p.bestScore),
    });
    expect(finished).toEqual([1, 2, 3, 4]);
    for (let i = 1; i < bests.length; i++) {
      expect(bests[i]).toBeGreaterThanOrEqual(bests[i - 1] ?? 0);
    }
  });
});

describe("what the score curve reads", () => {
  it("reports the running restart's own key and score, which fall when a new restart begins", () => {
    const points: { restart: number; current: number; best: number }[] = [];
    const result = runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 4,
      seed: 8,
      onProgress: (p) => {
        points.push({
          restart: p.restart,
          current: p.currentScore,
          best: p.bestScore,
        });
        expect(
          scoreKey(prepareText(CIPHER_TEXT).letters, p.currentKey, toyScore),
        ).toBe(p.currentScore);
      },
    });
    for (const point of points) {
      const own = result.restarts[point.restart - 1];
      expect(point.current).toBeLessThanOrEqual(own?.bestScore ?? -Infinity);
      expect(point.current).toBeLessThanOrEqual(point.best);
    }
    expect(points.some((point) => point.current < point.best)).toBe(true);
  });

  it("numbers each accepted swap by the swaps tried when it was accepted", () => {
    const result = runRestarts(CIPHER_TEXT, toyScore, { restarts: 3, seed: 9 });
    for (const restart of result.restarts) {
      let previous = 0;
      for (const swap of restart.swaps) {
        expect(swap.tried).toBeGreaterThan(previous);
        previous = swap.tried;
      }
      // The climb ends after 1,000 swaps in a row with no gain, so the last gain is exactly 1,000 back.
      expect(restart.swapsTried - previous).toBe(1000);
    }
  });
});

describe("replay and reproduction", () => {
  it("replaying a restart's accepted swaps from its start key gives its final key and score", () => {
    const letters = prepareText(CIPHER_TEXT).letters;
    const result = runRestarts(CIPHER_TEXT, toyScore, { restarts: 3, seed: 9 });
    for (const r of result.restarts) {
      expect(r.swapLogTruncated).toBe(false);
      expect(replaySwaps(r.startKey, r.swaps)).toBe(r.bestKey);
      expect(scoreKey(letters, r.bestKey, toyScore)).toBe(r.bestScore);

      let key = r.startKey;
      let before = r.startScore;
      for (const swap of r.swaps) {
        key = swapCipherLetters(key, swap.a, swap.b);
        expect(swap.before).toBe(before);
        expect(swap.after).toBeGreaterThan(swap.before);
        expect(scoreKey(letters, key, toyScore)).toBe(swap.after);
        before = swap.after;
      }
    }
  });

  it("reproduces a restart exactly from its seed, with locks", () => {
    const result = runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 4,
      seed: 9,
      locks: LOCKS,
    });
    for (const r of result.restarts) {
      const again = rerunRestart(CIPHER_TEXT, toyScore, r.seed, LOCKS);
      expect(again.startKey).toBe(r.startKey);
      expect(again.bestKey).toBe(r.bestKey);
      expect(again.bestScore).toBe(r.bestScore);
      expect(again.swaps).toEqual(r.swaps);
    }
  });

  it("gives the same result for the same seed, text and locks", () => {
    const first = runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 5,
      seed: 17,
      locks: LOCKS,
    });
    const second = runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 5,
      seed: 17,
      locks: LOCKS,
    });
    expect(second).toEqual(first);
  });

  it("scores the same numbers as a plain full decryption with a string", () => {
    const letters = prepareText(CIPHER_TEXT).letters;
    for (const key of [KEY, START, "QWERTYUIOPASDFGHJKLZXCVBNM"]) {
      const plainText = decryptSubstitution(CIPHER_TEXT, key);
      expect(scoreKey(letters, key, toyScore)).toBe(
        toyScore(lettersOf(plainText)),
      );
    }
  });

  it("keeps every lock in every restart's start key, best key and swaps", () => {
    const result = runRestarts(CIPHER_TEXT, toyScore, {
      restarts: 6,
      seed: 21,
      locks: LOCKS,
    });
    for (const r of result.restarts) {
      for (const lock of LOCKS) {
        const index = plainIndex(lock.plain);
        expect(r.startKey.charAt(index)).toBe(lock.cipher);
        expect(r.bestKey.charAt(index)).toBe(lock.cipher);
      }
      for (const swap of r.swaps) {
        expect(
          LOCKS.some(
            (lock) => lock.cipher === swap.a || lock.cipher === swap.b,
          ),
        ).toBe(false);
      }
    }
  });
});

// A plain reference climb with no shortcuts: each candidate key is built as a string, validated and
// scored in full by scoreKey. It draws the same random numbers in the same order as hillClimb.
function referenceClimb(
  start: string,
  cipher: Uint8Array,
  scoreFn: (plain: Uint8Array) => number,
  seed: number,
): {
  bestKey: string;
  bestScore: number;
  swaps: AcceptedSwap[];
} {
  const rng = mulberry32(seed);
  let key = start;
  let best = scoreKey(cipher, key, scoreFn);
  let stalled = 0;
  let tried = 0;
  const swaps: AcceptedSwap[] = [];
  while (stalled < 1000) {
    const a = Math.floor(rng() * 26);
    let b = Math.floor(rng() * 25);
    if (b >= a) b++;
    const letterA = String.fromCharCode(65 + a);
    const letterB = String.fromCharCode(65 + b);
    const candidate = swapCipherLetters(key, letterA, letterB);
    const score = scoreKey(cipher, candidate, scoreFn);
    tried++;
    if (score > best) {
      swaps.push({ a: letterA, b: letterB, tried, before: best, after: score });
      best = score;
      key = candidate;
      stalled = 0;
    } else {
      stalled++;
    }
  }
  return { bestKey: key, bestScore: best, swaps };
}

describe("the fast path equals the plain full score", () => {
  it("gives the same key, score and swap log as the reference climb, for several seeds and texts", () => {
    for (const seed of [1, 2, 3]) {
      for (const text of [CIPHER_TEXT, FOUR_HUNDRED]) {
        const cipher = prepareText(text).letters;
        const reference = referenceClimb(START, cipher, toyScore, seed);
        const fast = hillClimb(START, toyScore, mulberry32(seed), { cipher });
        expect(fast.bestKey).toBe(reference.bestKey);
        expect(fast.bestScore).toBe(reference.bestScore);
        expect(fast.swaps).toEqual(reference.swaps);
      }
    }
  });
});
