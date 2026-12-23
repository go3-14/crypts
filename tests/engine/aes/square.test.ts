import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  cutEncrypt,
  invertKeySchedule128,
  roundKeys128,
} from "../../../app/algorithms/aes/attacks/cut";
import { attacks } from "../../../app/algorithms/aes/attacks/index";
import {
  squareAttack,
  type SquareOracle,
  type SquareParams,
  type SquareResult,
  type SquareSnapshot,
} from "../../../app/algorithms/aes/attacks/square";
import type { AttackProgress, AttackRun } from "../../../app/attacks/types";
import {
  encryptStates,
  expandKey,
  invSubByte,
  roundKeyBytes,
  subByte,
} from "../../../app/engine/aes";

// The square attack is tested against the cut it attacks. The cut is checked against an independent
// round loop, and rounds 1 to 3 against the states of the full cipher. The independent loop has its
// own xtime multiplication and its own ShiftRows rule. Only the S-box is shared with the engine, and
// the engine's S-box and key schedule are checked by the FIPS 197 vector tests.

const APPENDIX_B_KEY = "2b7e151628aed2a6abf7158809cf4f3c";
const APPENDIX_B_BLOCK = "3243f6a8885a308d313198a2e0370734";
const ROUND_KEY_1_APPENDIX_A1 = "a0fafe1788542cb123a339392a6c7605";
const RANDOM_CUT_CASES = 50;
const SQUARE_RUNS = 300;
const CHOSEN_PLAINTEXTS = 513;
const SET_SIZE = 256;
// The attack yields after each of the 16 bytes of both sets, whatever the clock says.
const FIXED_YIELDS = 32;

// A seeded generator for the test's own keys and blocks. It is not the attack's generator.
function testStream(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

function randomBytes(next: () => number, count: number): Uint8Array {
  const out = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    out[i] = next() & 0xff;
  }
  return out;
}

function fromHex(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = Number.parseInt(hex.slice(2 * i, 2 * i + 2), 16);
  }
  return out;
}

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

// Round keys 0 to 4 from the engine's key expansion, which the FIPS 197 Appendix A tests cover.
function referenceRoundKeys(key: Uint8Array): number[][] {
  const bytes = roundKeyBytes(expandKey(key));
  const keys: number[][] = [];
  for (let round = 0; round <= 4; round++) {
    keys.push(bytes.slice(16 * round, 16 * round + 16));
  }
  return keys;
}

// Multiplication by x in GF(2^8), written here so the test does not use the engine's gmul.
function xtime(value: number): number {
  const shifted = value << 1;
  return (shifted & 0x100 ? shifted ^ 0x11b : shifted) & 0xff;
}

function mul(value: number, factor: 1 | 2 | 3): number {
  if (factor === 1) {
    return value;
  }
  if (factor === 2) {
    return xtime(value);
  }
  return xtime(value) ^ value;
}

function mixColumnReference(column: number[]): number[] {
  const [a0 = 0, a1 = 0, a2 = 0, a3 = 0] = column;
  return [
    mul(a0, 2) ^ mul(a1, 3) ^ a2 ^ a3,
    a0 ^ mul(a1, 2) ^ mul(a2, 3) ^ a3,
    a0 ^ a1 ^ mul(a2, 2) ^ mul(a3, 3),
    mul(a0, 3) ^ a1 ^ a2 ^ mul(a3, 2),
  ];
}

// The state is column-major: index r + 4c. ShiftRows moves row r left by r columns, so output
// (r, c) is input (r, c + r).
function shiftRowsReference(state: number[]): number[] {
  const out: number[] = new Array<number>(16).fill(0);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      out[row + 4 * column] = state[row + 4 * ((column + row) % 4)] ?? 0;
    }
  }
  return out;
}

// The cut as a plain loop: AddRoundKey 0, rounds 1 to 3 with MixColumns, then round 4 without it.
// lastRound lets a test stop after round 3, to compare with the full cipher's round states.
function referenceCut(
  key: Uint8Array,
  block: Uint8Array,
  lastRound = 4,
): number[] {
  const keys = referenceRoundKeys(key);
  let state = Array.from(block, (byte, i) => byte ^ (keys[0]?.[i] ?? 0));
  for (let round = 1; round <= lastRound; round++) {
    const shifted = shiftRowsReference(state.map((byte) => subByte(byte)));
    const mixed: number[] = [];
    if (round < 4) {
      for (let column = 0; column < 4; column++) {
        mixed.push(
          ...mixColumnReference(shifted.slice(4 * column, 4 * column + 4)),
        );
      }
    } else {
      mixed.push(...shifted);
    }
    const roundKey = keys[round] ?? [];
    state = mixed.map((byte, i) => byte ^ (roundKey[i] ?? 0));
  }
  return state;
}

// An oracle built from the independent loop. The attack must give the same result with it as with
// the engine's cut.
function referenceOracle(key: Uint8Array): SquareOracle {
  return (block) => Uint8Array.from(referenceCut(key, block));
}

// The run's own elapsed time differs between two runs, so whole-result comparisons leave it out.
function withoutTiming(result: SquareResult): SquareResult {
  return { ...result, elapsedMs: 0 };
}

// Every guess for one byte whose balanced sum over a set of outputs is 00, counted by this test.
function keptByReference(
  outputs: readonly Uint8Array[],
  byte: number,
): number[] {
  const kept: number[] = [];
  for (let guess = 0; guess < SET_SIZE; guess++) {
    let sum = 0;
    for (const output of outputs) {
      sum ^= invSubByte((output[byte] ?? 0) ^ guess);
    }
    if (sum === 0) kept.push(guess);
  }
  return kept;
}

// Runs a generator to completion. It records one progress report per yield.
interface Drive {
  result: SquareResult;
  progress: AttackProgress[];
}

function drive(run: AttackRun<SquareResult>): Drive {
  const progress: AttackProgress[] = [];
  for (;;) {
    const step = run.next();
    if (step.done) {
      return { result: step.value, progress };
    }
    progress.push(step.value);
  }
}

function recording(inner: SquareOracle): {
  oracle: SquareOracle;
  queries: Uint8Array[];
} {
  const queries: Uint8Array[] = [];
  const oracle: SquareOracle = (block) => {
    queries.push(block.slice());
    return inner(block);
  };
  return { oracle, queries };
}

// Starts the attack through the registry, the same way the worker does.
function startRegistered(params: unknown): AttackRun<SquareResult> {
  const factory = attacks["aes-square-4"];
  if (factory === undefined) {
    throw new Error("aes-square-4 is not registered");
  }
  return factory(params) as AttackRun<SquareResult>;
}

describe("cut: the 4-round cut of AES-128", () => {
  it("gives the FIPS 197 Appendix A.1 round key 1 for the Appendix B key", () => {
    const keys = roundKeys128(fromHex(APPENDIX_B_KEY));
    expect(keys).toHaveLength(5);
    expect(toHex(keys[1] ?? [])).toBe(ROUND_KEY_1_APPENDIX_A1);
  });

  it("inverts the key schedule: round key 4 of the Appendix B key gives the Appendix B key back", () => {
    const roundKey4 =
      roundKeys128(fromHex(APPENDIX_B_KEY))[4] ?? new Uint8Array();
    expect(toHex(invertKeySchedule128(roundKey4))).toBe(APPENDIX_B_KEY);
  });

  it("inverts the key schedule for 50 seeded random keys", () => {
    const next = testStream(101);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const roundKey4 = roundKeys128(key)[4] ?? new Uint8Array();
      expect(toHex(invertKeySchedule128(roundKey4))).toBe(toHex(key));
    }
  });

  it("encrypts the Appendix B block the same as the independent round loop", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const cut = cutEncrypt(roundKeys128(key), block);
    expect(cut).toHaveLength(16);
    expect(toHex(cut)).toBe(toHex(referenceCut(key, block)));
  });

  it("matches the independent round loop for 50 seeded random keys and blocks", () => {
    const next = testStream(202);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const block = randomBytes(next, 16);
      expect(toHex(cutEncrypt(roundKeys128(key), block))).toBe(
        toHex(referenceCut(key, block)),
      );
    }
  });

  it("matches the full cipher's state after round 3 for 50 seeded random keys", () => {
    // encryptStates is the full cipher, whose round states the vector tests check against FIPS 197.
    // Rounds 1 to 3 of the cut are the same rounds, so the state after round 3's AddRoundKey agrees.
    const next = testStream(303);
    for (let i = 0; i < RANDOM_CUT_CASES; i++) {
      const key = randomBytes(next, 16);
      const block = randomBytes(next, 16);
      const afterRound3 = encryptStates(key, block).steps.find(
        (step) => step.id === "ark" && step.round === 3,
      );
      expect(afterRound3).toBeDefined();
      expect(toHex(afterRound3?.after ?? [])).toBe(
        toHex(referenceCut(key, block, 3)),
      );
    }
  });

  it("differs from the full cipher, so the cut is not AES-128", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const block = fromHex(APPENDIX_B_BLOCK);
    const full = encryptStates(key, block).output;
    expect(toHex(cutEncrypt(roundKeys128(key), block))).not.toBe(toHex(full));
  });

  it("rejects a key that is not 16 bytes, and a block or round key list of the wrong size", () => {
    expect(() => roundKeys128(new Uint8Array(24))).toThrow(RangeError);
    const keys = roundKeys128(fromHex(APPENDIX_B_KEY));
    expect(() => cutEncrypt(keys, new Uint8Array(8))).toThrow(RangeError);
    expect(() => cutEncrypt(keys.slice(0, 4), new Uint8Array(16))).toThrow(
      RangeError,
    );
    expect(() => invertKeySchedule128(new Uint8Array(8))).toThrow(RangeError);
  });
});

describe("square attack: the run on the 4-round cut", () => {
  it("takes only an oracle and a seed as parameters", () => {
    // The attack cannot read key bytes: its parameter type has no key field.
    expectTypeOf<keyof SquareParams>().toEqualTypeOf<"oracle" | "seed">();
  });

  it("recovers the round key 4 and the cipher key of the Appendix B key", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const { oracle, queries } = recording(referenceOracle(key));
    const run = drive(squareAttack({ oracle, seed: 1 }));
    expect(run.result.error).toBeUndefined();
    expect(run.result.cipherKey).toBe(APPENDIX_B_KEY);
    expect(run.result.roundKey4).toBe(toHex(referenceRoundKeys(key)[4] ?? []));
    expect(run.result.chosenPlaintexts).toBe(CHOSEN_PLAINTEXTS);
    expect(run.result.matched).toBe(false);
    expect(queries).toHaveLength(CHOSEN_PLAINTEXTS);
  });

  it("records the start, both sets and the check block as stages, with counts that only fall", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const { oracle } = recording(referenceOracle(key));
    const run = drive(squareAttack({ oracle, seed: 3 }));
    const stages = run.result.stages;
    expect(stages.map((stage) => stage.id)).toEqual([
      "start",
      "set-1",
      "set-2",
      "check",
    ]);
    expect(stages.map((stage) => stage.plaintexts)).toEqual([
      0,
      SET_SIZE,
      2 * SET_SIZE,
      CHOSEN_PLAINTEXTS,
    ]);
    for (const stage of stages) {
      expect(stage.candidates).toHaveLength(16);
    }
    expect(stages[0]?.candidates).toEqual(new Array<number>(16).fill(SET_SIZE));
    const setOne = stages[1]?.candidates ?? [];
    const setTwo = stages[2]?.candidates ?? [];
    const check = stages[3]?.candidates ?? [];
    for (let byte = 0; byte < 16; byte++) {
      expect(setTwo[byte]).toBeLessThanOrEqual(setOne[byte] ?? -1);
      expect(setTwo[byte]).toBeGreaterThanOrEqual(1);
    }
    expect(check).toEqual(setTwo);
  });

  it("reports, for each byte, a guess that stays after set 1 and one it rules out, with sums that recompute", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const reference = referenceOracle(key);
    // Record the first 256 queries: set 1 varies byte 0 over every value from one base block.
    const asked: Uint8Array[] = [];
    const oracle = (block: Uint8Array): Uint8Array => {
      if (asked.length < SET_SIZE) asked.push(block.slice());
      return reference(block);
    };
    const run = drive(squareAttack({ oracle, seed: 5 }));
    const checks = run.result.setOneChecks;
    expect(checks).toHaveLength(16);
    const outputs = asked.map((block) => reference(block));
    const sumFor = (byte: number, guess: number): number => {
      let sum = 0;
      for (let value = 0; value < SET_SIZE; value++) {
        sum ^= invSubByte((outputs[value]?.[byte] ?? 0) ^ guess);
      }
      return sum;
    };
    checks.forEach((check, byte) => {
      expect(check.byte).toBe(byte);
      expect(check.stays).not.toBeNull();
      expect(check.ruledOut).not.toBeNull();
      expect(check.stays?.sum).toBe(0);
      expect(check.ruledOut?.sum).not.toBe(0);
      expect(sumFor(byte, check.stays?.guess ?? -1)).toBe(0);
      expect(sumFor(byte, check.ruledOut?.guess ?? -1)).toBe(
        check.ruledOut?.sum,
      );
    });
  });

  it("keeps, for each byte, exactly the guesses that the two sets keep, counted here from the oracle's answers", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const reference = referenceOracle(key);
    // The first 512 queries are set 1 then set 2, each over 256 plaintexts.
    const asked: Uint8Array[] = [];
    const oracle = (block: Uint8Array): Uint8Array => {
      if (asked.length < 2 * SET_SIZE) asked.push(block.slice());
      return reference(block);
    };
    const run = drive(squareAttack({ oracle, seed: 11 }));
    const setOne = asked.slice(0, SET_SIZE).map((block) => reference(block));
    const setTwo = asked.slice(SET_SIZE).map((block) => reference(block));
    run.result.setOneChecks.forEach((check, byte) => {
      const keptOne = keptByReference(setOne, byte);
      const keptAfterTwo = keptByReference(setTwo, byte);
      const keptTwo = keptOne.filter((guess) => keptAfterTwo.includes(guess));
      const recovered = parseInt(
        run.result.roundKey4.slice(2 * byte, 2 * byte + 2),
        16,
      );
      expect(check.setOneKept).toEqual(keptOne);
      expect(check.setTwoKept).toEqual(keptTwo);
      expect(keptTwo).toContain(recovered);
    });
  });

  it("gives a seed where set 1 leaves a chance survivor for byte 0, and a seed where it leaves none, both checked here", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const reference = referenceOracle(key);
    let withSurvivor: number | null = null;
    let withoutSurvivor: number | null = null;
    for (
      let seed = 1;
      seed <= 60 && (withSurvivor === null || withoutSurvivor === null);
      seed++
    ) {
      const asked: Uint8Array[] = [];
      const oracle = (block: Uint8Array): Uint8Array => {
        if (asked.length < SET_SIZE) asked.push(block.slice());
        return reference(block);
      };
      const run = drive(squareAttack({ oracle, seed }));
      const setOne = asked.map((block) => reference(block));
      const kept = keptByReference(setOne, 0);
      const truth = parseInt(run.result.roundKey4.slice(0, 2), 16);
      expect(run.result.setOneChecks[0]?.setOneKept).toEqual(kept);
      expect(kept).toContain(truth);
      if (kept.length > 1 && withSurvivor === null) withSurvivor = seed;
      if (kept.length === 1 && withoutSurvivor === null) withoutSurvivor = seed;
    }
    expect(withSurvivor).not.toBeNull();
    expect(withoutSurvivor).not.toBeNull();
  });

  it("reports the elapsed time of the run, never negative", () => {
    const run = drive(
      squareAttack({
        oracle: referenceOracle(fromHex(APPENDIX_B_KEY)),
        seed: 3,
      }),
    );
    expect(run.result.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(run.result.elapsedMs)).toBe(true);
  });

  it("queries two sets of 256 plaintexts that differ only in byte 0, then one check block", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const { oracle, queries } = recording(referenceOracle(key));
    drive(squareAttack({ oracle, seed: 7 }));
    for (const query of queries) {
      expect(query).toHaveLength(16);
    }
    for (let set = 0; set < 2; set++) {
      const first = queries[set * SET_SIZE]?.slice(1) ?? new Uint8Array();
      for (let value = 0; value < SET_SIZE; value++) {
        const query = queries[set * SET_SIZE + value] ?? new Uint8Array();
        expect(query[0]).toBe(value);
        expect(toHex(query.slice(1))).toBe(toHex(first));
      }
    }
    // The two sets use different base blocks, and the check block is the 513th query.
    expect(toHex((queries[0] ?? new Uint8Array()).slice(1))).not.toBe(
      toHex((queries[SET_SIZE] ?? new Uint8Array()).slice(1)),
    );
    expect(queries[2 * SET_SIZE]).toHaveLength(16);
    expect(queries).toHaveLength(CHOSEN_PLAINTEXTS);
  });

  it("gives the same queries and result for the same seed, and other queries for another seed", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const first = recording(referenceOracle(key));
    const second = recording(referenceOracle(key));
    const other = recording(referenceOracle(key));
    const a = drive(squareAttack({ oracle: first.oracle, seed: 42 }));
    const b = drive(squareAttack({ oracle: second.oracle, seed: 42 }));
    drive(squareAttack({ oracle: other.oracle, seed: 43 }));
    expect(withoutTiming(a.result)).toEqual(withoutTiming(b.result));
    expect(first.queries.map(toHex)).toEqual(second.queries.map(toHex));
    expect(toHex(first.queries[0] ?? [])).not.toBe(
      toHex(other.queries[0] ?? []),
    );
  });

  it("gives the same result with the engine cut as with the independent round loop", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const roundKeys = roundKeys128(key);
    const engine = drive(
      squareAttack({
        oracle: (block) => cutEncrypt(roundKeys, block),
        seed: 9,
      }),
    );
    const reference = drive(
      squareAttack({ oracle: referenceOracle(key), seed: 9 }),
    );
    expect(withoutTiming(engine.result)).toEqual(
      withoutTiming(reference.result),
    );
  });

  it("reports the candidate count per byte and the plaintexts used in each progress snapshot", () => {
    const key = fromHex(APPENDIX_B_KEY);
    const run = drive(squareAttack({ oracle: referenceOracle(key), seed: 3 }));
    expect(run.progress.length).toBeGreaterThan(0);
    let previous = new Array<number>(16).fill(SET_SIZE);
    let previousPlaintexts = 0;
    for (const report of run.progress) {
      const snapshot = report.snapshot as SquareSnapshot;
      expect(snapshot.candidates).toHaveLength(16);
      expect(snapshot.plaintexts).toBeGreaterThanOrEqual(previousPlaintexts);
      expect(snapshot.plaintexts).toBeLessThanOrEqual(CHOSEN_PLAINTEXTS);
      // A count never rises, because a guess is only ever removed, and the true key always stays.
      snapshot.candidates.forEach((count, byte) => {
        expect(count).toBeLessThanOrEqual(previous[byte] ?? 0);
        expect(count).toBeGreaterThanOrEqual(1);
      });
      previous = snapshot.candidates;
      previousPlaintexts = snapshot.plaintexts;
      expect(report.done).toBeLessThanOrEqual(report.total);
    }
    // The page reads a snapshot after each set: one with 256 plaintexts used and one with 512.
    const plaintextCounts = new Set(
      run.progress.map(
        (report) => (report.snapshot as SquareSnapshot).plaintexts,
      ),
    );
    expect(plaintextCounts.has(SET_SIZE)).toBe(true);
    expect(plaintextCounts.has(2 * SET_SIZE)).toBe(true);
  });

  it("returns a failure reason when the candidates exceed 4096, and never verifies them", () => {
    // A constant oracle makes every guess pass both sets, so the product of counts is 256^16.
    let calls = 0;
    const run = drive(
      squareAttack({
        oracle: () => {
          calls++;
          return new Uint8Array(16);
        },
        seed: 5,
      }),
    );
    expect(run.result.error).toContain("4096");
    expect(run.result.stages.map((stage) => stage.id)).toEqual([
      "start",
      "set-1",
      "set-2",
    ]);
    expect(run.result.roundKey4).toBe("");
    expect(run.result.cipherKey).toBe("");
    expect(run.result.chosenPlaintexts).toBe(2 * SET_SIZE);
    expect(calls).toBe(2 * SET_SIZE);
  });

  it("returns a failure reason when the oracle is not the cut and a byte has no candidate left", () => {
    const next = testStream(404);
    const run = drive(
      squareAttack({ oracle: () => randomBytes(next, 16), seed: 6 }),
    );
    expect(run.result.error).toBeDefined();
    expect(run.result.roundKey4).toBe("");
    expect(run.result.chosenPlaintexts).toBe(2 * SET_SIZE);
  });

  it("returns a failure when no candidate reproduces the check block, and reports 513 plaintexts", () => {
    // The check block is the 513th query. Answering it with noise leaves no candidate that
    // reproduces it, so the run reports the failure after the check.
    const inner = referenceOracle(fromHex(APPENDIX_B_KEY));
    let calls = 0;
    const run = drive(
      squareAttack({
        oracle: (block) => {
          calls++;
          return calls === CHOSEN_PLAINTEXTS
            ? new Uint8Array(16).fill(0x5a)
            : inner(block);
        },
        seed: 1,
      }),
    );
    expect(run.result.error).toContain("check block");
    expect(run.result.chosenPlaintexts).toBe(CHOSEN_PLAINTEXTS);
    expect(calls).toBe(CHOSEN_PLAINTEXTS);
  });

  it("throws when an oracle answer is not 16 bytes", () => {
    const run = squareAttack({ oracle: () => new Uint8Array(8), seed: 1 });
    expect(() => drive(run)).toThrow(RangeError);
  });

  it("rejects an oracle that is not a function, and a seed that is not an integer", () => {
    expect(() =>
      squareAttack({ oracle: 5 as unknown as SquareOracle, seed: 1 }),
    ).toThrow(TypeError);
    expect(() =>
      squareAttack({
        oracle: referenceOracle(fromHex(APPENDIX_B_KEY)),
        seed: 1.5,
      }),
    ).toThrow(RangeError);
  });

  it("names no key input: the attack modules have no keyHex and import nothing from the UI or worker", () => {
    // Structural check. The factory in index.ts is the only file that reads keyHex, and the attack
    // modules import nothing from the UI or the worker.
    const cutSource = readFileSync(
      new URL("../../../app/algorithms/aes/attacks/cut.ts", import.meta.url),
      "utf8",
    );
    const squareSource = readFileSync(
      new URL("../../../app/algorithms/aes/attacks/square.ts", import.meta.url),
      "utf8",
    );
    expect(squareSource).not.toContain("keyHex");
    expect(cutSource).not.toContain("keyHex");
    expect(squareSource).not.toMatch(/from ["'](\.\.\/)+(ui|workers)\b/);
    expect(cutSource).not.toMatch(/from ["'](\.\.\/)+(ui|workers)\b/);
  });
});

describe("registry: aes-square-4", () => {
  it("is registered under the key aes-square-4", () => {
    expect(Object.keys(attacks)).toContain("aes-square-4");
  });

  it("rejects parameters with no keyHex string, or a bad key or seed", () => {
    expect(() => startRegistered({ seed: 1 })).toThrow(RangeError);
    expect(() => startRegistered({ keyHex: 12, seed: 1 })).toThrow(RangeError);
    expect(() =>
      startRegistered({ keyHex: APPENDIX_B_KEY.slice(2), seed: 1 }),
    ).toThrow(RangeError);
    expect(() => startRegistered({ keyHex: "zz".repeat(16), seed: 1 })).toThrow(
      RangeError,
    );
    expect(() =>
      startRegistered({ keyHex: APPENDIX_B_KEY, seed: "1" }),
    ).toThrow(RangeError);
    expect(() => startRegistered(null)).toThrow(TypeError);
  });

  it("recovers the Appendix B key through the registry", () => {
    const run = drive(startRegistered({ keyHex: APPENDIX_B_KEY, seed: 11 }));
    expect(run.result.cipherKey).toBe(APPENDIX_B_KEY);
    expect(run.result.chosenPlaintexts).toBe(CHOSEN_PLAINTEXTS);
  });
});

describe("square attack: 300 random AES-128 keys", () => {
  it("recovers the round key 4 and the cipher key in every run, with 513 chosen plaintexts", () => {
    const next = testStream(2026);
    let successes = 0;
    const times: number[] = [];
    let fewestYields = Infinity;
    for (let i = 0; i < SQUARE_RUNS; i++) {
      const key = randomBytes(next, 16);
      const start = performance.now();
      const run = drive(startRegistered({ keyHex: toHex(key), seed: i }));
      times.push(performance.now() - start);
      fewestYields = Math.min(fewestYields, run.progress.length);
      const expectedRoundKey4 = toHex(referenceRoundKeys(key)[4] ?? []);
      if (
        run.result.error === undefined &&
        run.result.roundKey4 === expectedRoundKey4 &&
        run.result.cipherKey === toHex(key) &&
        run.result.chosenPlaintexts === CHOSEN_PLAINTEXTS
      ) {
        successes++;
      }
    }
    const sorted = [...times].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)] ?? 0;
    // The figures reported for this machine: successes and the median time per run.
    console.info(
      `square attack: ${successes} of ${SQUARE_RUNS} runs recovered both keys; median ${median.toFixed(2)} ms per run`,
    );
    expect(successes).toBe(SQUARE_RUNS);
    expect(fewestYields).toBeGreaterThanOrEqual(FIXED_YIELDS);
  }, 120_000);

  // The clock is faked, so the check does not depend on the speed of the machine. Each reading is
  // 1 ms later, so the 2 ms pace is due after every 16 units of work, about 540 times in a run.
  it("yields on its 2 ms pace, not only after each byte", () => {
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => ++now);
    try {
      const run = drive(startRegistered({ keyHex: APPENDIX_B_KEY, seed: 11 }));
      expect(run.result.cipherKey).toBe(APPENDIX_B_KEY);
      expect(run.progress.length).toBeGreaterThan(400);
    } finally {
      clock.mockRestore();
    }
  });
});

// The engine's cut with output byte 0 forced to 0. Every guess for round key 4 byte 0 then survives
// both sets, so 256 candidates reach the recovery stage, which runs one check per candidate.
function zeroFirstByteOracle(key: Uint8Array): SquareOracle {
  const keys = roundKeys128(key);
  return (block) => {
    const out = Uint8Array.from(cutEncrypt(keys, block));
    out[0] = 0;
    return out;
  };
}

describe("square attack: progress while the candidates are checked", () => {
  it("reports the recovery stage below its total, because the stage still has candidates to test", () => {
    let now = 0;
    const clock = vi.spyOn(performance, "now").mockImplementation(() => ++now);
    try {
      const run = drive(
        squareAttack({
          oracle: zeroFirstByteOracle(fromHex(APPENDIX_B_KEY)),
          seed: 3,
        }),
      );
      const recovering = run.progress.filter((report) =>
        report.label.startsWith("Recovering round key 4"),
      );
      expect(recovering.length).toBeGreaterThan(0);
      for (const report of recovering) {
        expect(report.done).toBeLessThan(report.total);
      }
      // The sets used 512 plaintexts and the check block one more, so the run reached recovery.
      expect(run.result.chosenPlaintexts).toBe(CHOSEN_PLAINTEXTS);
      expect(run.result.matched).toBe(false);
      expect(run.result.stages.map((stage) => stage.id)).toEqual([
        "start",
        "set-1",
        "set-2",
        "check",
      ]);
    } finally {
      clock.mockRestore();
    }
  });
});
