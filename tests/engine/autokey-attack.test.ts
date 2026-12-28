// Autokey attacks (plan 04-09): the probable-word attack, the primer hill climb with restart progress,
// the per-chain test, and the registry keys. The English fixture is the opening of Pride and Prejudice
// chapter 1 (Project Gutenberg eBook 1342), read for tests only. The practice text is not used here.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import meta from "../../app/analysis/data/english-quadgrams.meta.json";
import { AUTOKEY_ATTACKS, attacks } from "../../app/algorithms/autokey/attacks";
import { probableWordAttack } from "../../app/algorithms/autokey/attacks/probableWord";
import {
  PRIMER_RESTARTS,
  PRIMER_SWEEPS,
  primerHillClimb,
  seedForLength,
} from "../../app/algorithms/autokey/attacks/primerHillClimb";
import {
  PER_CHAIN_LENGTHS,
  perChainChi,
  perChainRun,
} from "../../app/algorithms/autokey/attacks/perChain";
import type { AttackProgress } from "../../app/attacks/types";
import { autokeyEncrypt } from "../../app/engine/autokey";
import { lettersOf } from "../../app/engine/vigenere";

const BINARY_PATH = fileURLToPath(
  new URL("../../app/analysis/data/english-quadgrams.q8", import.meta.url),
);

// Chapter 1 opening, 302 letters, from Pride and Prejudice.
const ENGLISH =
  "It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife. However little known the feelings or views of such a man may be on his first entering a neighbourhood, this truth is so well fixed in the minds of the surrounding families, that he is considered as the rightful property of some one or other of their daughters";

// Written for this test. It begins with the word the probable-word cases place at the start.
const PLAIN_WITH_WORD =
  "My dear Lizzy, where can you have been walking to? We were all anxious for you and the news is good.";

function committedBinary(): Uint8Array {
  return new Uint8Array(readFileSync(BINARY_PATH));
}

// Runs a generator to its end and returns every progress event and the final result.
function runToEnd<Y, R>(
  run: Generator<Y, R, void>,
): { progress: Y[]; result: R } {
  const progress: Y[] = [];
  for (;;) {
    const step = run.next();
    if (step.done) {
      return { progress, result: step.value };
    }
    progress.push(step.value);
  }
}

describe("probable-word attack", () => {
  it("recovers SISTER from a self-built ciphertext with MYDEARLIZZY at primer length 6", () => {
    const cipher = autokeyEncrypt(PLAIN_WITH_WORD, "SISTER");
    const result = probableWordAttack(cipher, "MYDEARLIZZY", 6);
    expect(result).toEqual({
      status: "found",
      primer: "SISTER",
      plaintext: lettersOf(PLAIN_WITH_WORD),
    });
  });

  it("refuses a word that does not match the key consistency check", () => {
    const cipher = autokeyEncrypt(PLAIN_WITH_WORD, "SISTER");
    const result = probableWordAttack(cipher, "ZZZZZZZZZZZ", 6);
    expect(result).toEqual({ status: "refused", reason: "inconsistent" });
  });

  it("refuses a primer length outside 1 to 12", () => {
    const cipher = autokeyEncrypt(PLAIN_WITH_WORD, "SISTER");
    expect(probableWordAttack(cipher, "MYDEARLIZZY", 0)).toEqual({
      status: "refused",
      reason: "bad-length",
    });
    expect(probableWordAttack(cipher, "MYDEARLIZZY", 13)).toEqual({
      status: "refused",
      reason: "bad-length",
    });
  });

  it("refuses a word longer than the text", () => {
    expect(probableWordAttack("ABCDEFGH", "MYDEARLIZZY", 6)).toEqual({
      status: "refused",
      reason: "too-long",
    });
  });

  it("refuses a word shorter than the primer, which cannot fix every primer letter", () => {
    const cipher = autokeyEncrypt(PLAIN_WITH_WORD, "SISTER");
    expect(probableWordAttack(cipher, "MY", 6)).toEqual({
      status: "refused",
      reason: "short-word",
    });
  });
});

describe("primer hill climb", () => {
  const binary = committedBinary();
  const cipher = autokeyEncrypt(ENGLISH, "LEMON");

  it("returns the primer it was built with, over every length from 1 to 12", () => {
    const { result } = runToEnd(
      primerHillClimb({ ciphertext: cipher, seed: 7, binary, meta }),
    );
    expect(result.bestPrimer).toBe("LEMON");
    expect(result.bestLength).toBe(5);
    expect(result.ranked[0]).toMatchObject({
      rank: 1,
      length: 5,
      primer: "LEMON",
    });
    expect(result.ranked[0]?.preview).toBe(lettersOf(ENGLISH).slice(0, 32));
    expect(result.ranked).toHaveLength(12);
    expect(result.complete).toBe(true);
  });

  it("yields one progress event per restart, with restart numbers that only increase", () => {
    const { progress } = runToEnd(
      primerHillClimb({ ciphertext: cipher, seed: 7, binary, meta }),
    );
    const total = PER_CHAIN_LENGTHS.length * PRIMER_RESTARTS;
    expect(progress).toHaveLength(total);
    let previousRestart = 0;
    let previousBest = Number.NEGATIVE_INFINITY;
    progress.forEach((event: AttackProgress, index) => {
      const restart = (event.snapshot as { restart: number }).restart;
      expect(restart).toBeGreaterThan(previousRestart);
      expect(restart).toBe(index + 1);
      expect(event.done).toBe(index + 1);
      expect(event.total).toBe(total);
      const best = (event.snapshot as { bestScore: number }).bestScore;
      expect(best).toBeGreaterThanOrEqual(previousBest);
      previousRestart = restart;
      previousBest = best;
    });
  });

  it("gives the same result on two runs with the same seed", () => {
    const first = runToEnd(
      primerHillClimb({
        ciphertext: cipher,
        seed: 11,
        lengths: [3, 5],
        binary,
        meta,
      }),
    ).result;
    const second = runToEnd(
      primerHillClimb({
        ciphertext: cipher,
        seed: 11,
        lengths: [3, 5],
        binary,
        meta,
      }),
    ).result;
    expect(second).toEqual(first);
  });

  it("uses the research budget: 20 restarts and 20 sweeps", () => {
    expect(PRIMER_RESTARTS).toBe(20);
    expect(PRIMER_SWEEPS).toBe(20);
    expect(seedForLength(7, 5)).not.toBe(seedForLength(7, 6));
  });

  it("refuses a primer length outside 1 to 12 and an empty ciphertext", () => {
    expect(() =>
      runToEnd(
        primerHillClimb({
          ciphertext: cipher,
          seed: 7,
          lengths: [13],
          binary,
          meta,
        }),
      ),
    ).toThrow(RangeError);
    expect(() =>
      runToEnd(primerHillClimb({ ciphertext: "  ", seed: 7, binary, meta })),
    ).toThrow(RangeError);
  });
});

describe("per-chain test", () => {
  const cipher = autokeyEncrypt(ENGLISH, "LEMON");

  it("returns a result for each primer length from 1 to 12, every one flagged toy-only", () => {
    const { result } = runToEnd(perChainRun({ ciphertext: cipher }));
    expect(result.results.map((r) => r.primerLength)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12,
    ]);
    expect(result.results.every((r) => r.toyOnly === true)).toBe(true);
    expect(result.toyOnly).toBe(true);
    for (const r of result.results) {
      expect(r.primer).toHaveLength(r.primerLength);
      expect(r.candidates).toHaveLength(r.primerLength);
    }
  });

  it("keeps the three best letters for each primer position", () => {
    const one = perChainChi(cipher, 5);
    expect(one.candidates.every((position) => position.length === 3)).toBe(
      true,
    );
    expect(one.primer).toBe(one.candidates.map((c) => c[0]?.letter).join(""));
  });

  it("yields once per primer length", () => {
    const { progress } = runToEnd(
      perChainRun({ ciphertext: cipher, lengths: [2, 4] }),
    );
    expect(progress.map((p) => p.done)).toEqual([1, 2]);
    expect(progress.every((p) => p.total === 2)).toBe(true);
  });
});

describe("registry", () => {
  it("has exactly the two worker keys, both with the autokey folder prefix", () => {
    expect(Object.keys(AUTOKEY_ATTACKS).sort()).toEqual([
      "autokey/per-chain-chi",
      "autokey/primer-hill-climb",
    ]);
    expect(
      Object.keys(AUTOKEY_ATTACKS).every((key) => key.startsWith("autokey/")),
    ).toBe(true);
    expect(attacks).toBe(AUTOKEY_ATTACKS);
  });

  it("runs the per-chain job through its key", () => {
    const factory = AUTOKEY_ATTACKS["autokey/per-chain-chi"];
    expect(factory).toBeDefined();
    const { result } = runToEnd(
      factory!({
        ciphertext: autokeyEncrypt(ENGLISH, "LEMON"),
        lengths: [5],
      }) as Generator<AttackProgress, { results: unknown[] }, void>,
    );
    expect(result.results).toHaveLength(1);
  });
});
