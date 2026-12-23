// The 4-round square attack (ATTK-03, D-14) on the cut in cut.ts. The attack sees only an oracle
// that maps a plaintext block to its ciphertext block, plus a seed for its own chosen plaintexts.
// It never receives key bytes: the factory in index.ts builds the oracle, and the key reaches this
// file only as answers to queries.
//
// Two sets of 256 plaintexts differ only in byte 0. After three full rounds, the XOR of every byte
// over a set is 00, so for a guess g of one round key 4 byte, the XOR over the set of
// InvSubBytes(ciphertext byte XOR g) is 00 when g is right. A guess that passes both sets is kept,
// and a check block resolves what is left. The generator yields about every 2 ms of work (D-41),
// so the harness can post progress and cancel without the page freezing.
import type { AttackProgress, AttackRun } from "../../../attacks/types";
import { invSubByte } from "../../../engine/aes";
import { cutEncrypt, invertKeySchedule128, roundKeys128 } from "./cut";

const BLOCK_BYTES = 16;
const SET_SIZE = 256;
const SET_COUNT = 2;
// 512 plaintexts for the two sets and one check block.
const CHOSEN_PLAINTEXTS = SET_COUNT * SET_SIZE + 1;
// Each set gives one pass per byte, so the progress bar counts plaintexts and set passes.
const TOTAL_UNITS = CHOSEN_PLAINTEXTS + SET_COUNT * BLOCK_BYTES;
// Above this many combinations the run stops and reports a reason, rather than verifying them all.
const MAX_COMBINATIONS = 4096;
// The generator yields once about this much work has run since its last yield.
const YIELD_EVERY_MS = 2;
// The clock is read once every this many units of work, so the check costs little.
const CLOCK_EVERY = 8;

export type SquareOracle = (block: Uint8Array) => Uint8Array;

export interface SquareParams {
  oracle: SquareOracle;
  seed: number;
}

/** Bounded, plain data for the page: the candidate count per byte and the plaintexts used. */
export interface SquareSnapshot {
  /** For each byte of round key 4 (0 to 15), the number of values still possible. */
  candidates: number[];
  /** Chosen plaintexts sent to the oracle so far. */
  plaintexts: number;
}

/**
 * One stage of the run, recorded when the stage ends. The page steps through these after the run
 * (D-44), because the harness posts progress at most once every 50 ms and a run that finishes in a
 * few milliseconds can leave only one progress report behind.
 */
export interface SquareStage {
  /** "start" is before any set, "set-1" and "set-2" are after that set, "check" is after the check block. */
  id: "start" | "set-1" | "set-2" | "check";
  /** Chosen plaintexts sent to the oracle when the stage was recorded. */
  plaintexts: number;
  /** For each byte of round key 4 (0 to 15), the number of values still possible at this stage. */
  candidates: number[];
}

/** One guess for one byte of round key 4, as set 1 tested it. */
export interface SquareGuessCheck {
  /** The guess for the byte, 0 to 255. */
  guess: number;
  /** The XOR over set 1 of InvSubBytes(ciphertext byte XOR guess). 00 means the guess stays. */
  sum: number;
}

/** The worked guesses for one byte of round key 4 in set 1, taken from the run. */
export interface SquareByteCheck {
  byte: number;
  /** The lowest guess that stays after set 1, or null when no guess stayed. Its sum is 00. */
  stays: SquareGuessCheck | null;
  /** The lowest guess that set 1 rules out, or null when every guess stayed. Its sum is not 00. */
  ruledOut: SquareGuessCheck | null;
  /** Every guess that set 1 keeps, lowest first. The true byte is one of them, and any other is a chance survivor. */
  setOneKept: number[];
  /** Every guess that both sets keep, lowest first. Empty until set 2 has run. */
  setTwoKept: number[];
}

export interface SquareResult {
  /** Round key 4 in hex, or "" when the run failed. */
  roundKey4: string;
  /** The cipher key in hex, or "" when the run failed. */
  cipherKey: string;
  /** Chosen plaintexts sent to the oracle: 513 when the run reached the check block. */
  chosenPlaintexts: number;
  /** The page compares with its own key afterwards, so the attack always reports false. */
  matched: boolean;
  /** The reason the run did not recover a key. Absent on success. */
  error?: string;
  /** The stages in order: start, set-1, set-2, and check when the check block was queried. */
  stages: SquareStage[];
  /** For each byte of round key 4, one guess that stays and one that set 1 rules out. */
  setOneChecks: SquareByteCheck[];
  /** Milliseconds from the start of the run to its end, on the run's own clock. */
  elapsedMs: number;
}

// What a run records as it goes, so a failure and a success both return it.
interface RunTrail {
  stages: SquareStage[];
  setOneChecks: SquareByteCheck[];
  startedAt: number;
}

// The stage ids of the two sets, in order. The run has exactly SET_COUNT sets.
const SET_STAGE_IDS = ["set-1", "set-2"] as const;

// A clock that uses performance.now when the realm has it. The engine is typed without DOM
// or Node globals, so the clock is read through globalThis.
function clockNow(): number {
  const perf = (globalThis as unknown as { performance?: { now(): number } })
    .performance;
  return perf !== undefined ? perf.now() : Date.now();
}

// Decides when a generator yields. due() is called once per unit of work and returns true when a
// slice has run for YIELD_EVERY_MS. restart() is called after each yield.
class Pacer {
  private calls = 0;
  private sliceStart = clockNow();

  due(): boolean {
    this.calls++;
    if (this.calls % CLOCK_EVERY !== 0) {
      return false;
    }
    return clockNow() - this.sliceStart >= YIELD_EVERY_MS;
  }

  restart(): void {
    this.sliceStart = clockNow();
  }
}

// Seeded 32-bit generator (sfc32). It is written here so the attack never uses the platform random
// source: the same seed gives the same chosen plaintexts, so a run can be repeated exactly.
class SeededWords {
  private a: number;
  private b = 0x9e3779b9;
  private c = 0x243f6a88;
  private d = 0xb7e15162;

  constructor(seed: number) {
    this.a = seed >>> 0;
    for (let i = 0; i < 12; i++) {
      this.next();
    }
  }

  next(): number {
    const oldB = this.b;
    const oldC = this.c;
    const t0 = (this.a + oldB) | 0;
    this.a = oldB ^ (oldB >>> 9);
    this.b = (oldC + (oldC << 3)) | 0;
    this.c = (oldC << 21) | (oldC >>> 11);
    this.d = (this.d + 1) | 0;
    const t = (t0 + this.d) | 0;
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  block(): Uint8Array {
    const out = new Uint8Array(BLOCK_BYTES);
    for (let i = 0; i < BLOCK_BYTES; i++) {
      out[i] = this.next() & 0xff;
    }
    return out;
  }
}

// The inverse S-box as a table, read from the engine once. The inner loops index it directly.
const INV_SBOX: Uint8Array = Uint8Array.from({ length: 256 }, (_, value) =>
  invSubByte(value),
);

function toHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let i = 0; i < left.length; i++) {
    if (left[i] !== right[i]) {
      return false;
    }
  }
  return true;
}

// Checks what the oracle returned. An oracle that breaks the block contract is an error, not a result.
function checkedOutput(output: Uint8Array): Uint8Array {
  if (output.length !== BLOCK_BYTES) {
    throw new RangeError(
      `the oracle must return 16 bytes, returned ${output.length}`,
    );
  }
  return output;
}

function failure(
  chosenPlaintexts: number,
  reason: string,
  trail: RunTrail,
): SquareResult {
  return {
    roundKey4: "",
    cipherKey: "",
    chosenPlaintexts,
    matched: false,
    error: reason,
    stages: trail.stages,
    setOneChecks: trail.setOneChecks,
    elapsedMs: clockNow() - trail.startedAt,
  };
}

// Copies the candidate counts into a stage, so later eliminations do not change a recorded stage.
function stageOf(
  id: SquareStage["id"],
  plaintexts: number,
  candidates: readonly number[],
): SquareStage {
  return { id, plaintexts, candidates: [...candidates] };
}

// The balanced sum of one byte over the set: the XOR of InvSubBytes(ciphertext byte XOR guess).
function balancedSum(column: Uint8Array, guess: number): number {
  let sum = 0;
  for (let value = 0; value < SET_SIZE; value++) {
    sum ^= INV_SBOX[(column[value] ?? 0) ^ guess] ?? 0;
  }
  return sum;
}

// Every guess whose flag is 1, lowest first.
function keptOf(flags: Uint8Array): number[] {
  const kept: number[] = [];
  for (let guess = 0; guess < SET_SIZE; guess++) {
    if (flags[guess] === 1) kept.push(guess);
  }
  return kept;
}

// The lowest kept guess and the lowest ruled-out guess for one byte, with their sums, and every kept guess.
function checkOf(
  byte: number,
  column: Uint8Array,
  pass: Uint8Array,
): SquareByteCheck {
  let stays: number | null = null;
  let ruledOut: number | null = null;
  for (let guess = 0; guess < SET_SIZE; guess++) {
    if (pass[guess] === 1) {
      stays ??= guess;
    } else {
      ruledOut ??= guess;
    }
  }
  return {
    byte,
    stays:
      stays === null ? null : { guess: stays, sum: balancedSum(column, stays) },
    ruledOut:
      ruledOut === null
        ? null
        : { guess: ruledOut, sum: balancedSum(column, ruledOut) },
    setOneKept: keptOf(pass),
    setTwoKept: [],
  };
}

// Builds one progress report. The snapshot is copied so the page never shares the live array. The
// total is the sets' units unless the run is recovering the key, which has one unit per candidate.
function report(
  done: number,
  label: string,
  candidates: readonly number[],
  plaintexts: number,
  total: number = TOTAL_UNITS,
): AttackProgress {
  const snapshot: SquareSnapshot = {
    candidates: [...candidates],
    plaintexts,
  };
  return { done, total, label, snapshot };
}

// Checks the parameters, then returns the run. Validation happens when the run is created, so a
// bad parameter fails in the factory and never inside the loop.
export function squareAttack(params: SquareParams): AttackRun<SquareResult> {
  if (typeof params.oracle !== "function") {
    throw new TypeError("square attack needs an oracle function");
  }
  if (!Number.isInteger(params.seed)) {
    throw new RangeError("square attack needs an integer seed");
  }
  return runSquare(params.oracle, params.seed);
}

function* runSquare(
  oracle: SquareOracle,
  seed: number,
): AttackRun<SquareResult> {
  const words = new SeededWords(seed);
  const bases = [words.block(), words.block()];
  const checkBlock = words.block();
  const pacer = new Pacer();

  // alive[byte][guess] is 1 while the guess still fits every set so far.
  const alive: Uint8Array[] = Array.from({ length: BLOCK_BYTES }, () =>
    new Uint8Array(SET_SIZE).fill(1),
  );
  const candidates: number[] = new Array<number>(BLOCK_BYTES).fill(SET_SIZE);
  const trail: RunTrail = {
    stages: [stageOf("start", 0, candidates)],
    setOneChecks: [],
    startedAt: clockNow(),
  };
  let plaintexts = 0;
  let passes = 0;

  for (let set = 0; set < SET_COUNT; set++) {
    const base = set === 0 ? bases[0] : bases[1];
    if (base === undefined) {
      throw new RangeError("square attack lost its base block");
    }
    const setStageId = SET_STAGE_IDS[set];
    if (setStageId === undefined) {
      throw new RangeError(`square attack has no stage for set ${set + 1}`);
    }

    // Query the 256 plaintexts of this set. Byte 0 takes every value and the rest stay fixed.
    const outputs: Uint8Array[] = [];
    for (let value = 0; value < SET_SIZE; value++) {
      const block = base.slice();
      block[0] = value;
      outputs.push(checkedOutput(oracle(block)));
      plaintexts++;
      if (pacer.due()) {
        yield report(
          plaintexts + passes,
          `Encrypting set ${set + 1} of ${SET_COUNT}: ${plaintexts - set * SET_SIZE} of ${SET_SIZE} plaintexts`,
          candidates,
          plaintexts,
        );
        pacer.restart();
      }
    }

    // For each byte of round key 4, keep the guesses whose balanced sum over this set is 00.
    for (let byte = 0; byte < BLOCK_BYTES; byte++) {
      const column = Uint8Array.from(outputs, (output) => output[byte] ?? 0);
      const pass = new Uint8Array(SET_SIZE);
      for (let guess = 0; guess < SET_SIZE; guess++) {
        let sum = 0;
        for (let value = 0; value < SET_SIZE; value++) {
          sum ^= INV_SBOX[(column[value] ?? 0) ^ guess] ?? 0;
        }
        if (sum === 0) {
          pass[guess] = 1;
        }
        if (pacer.due()) {
          yield report(
            plaintexts + passes,
            `Testing guesses for round key 4, byte ${byte}, ${byte + 1} of ${BLOCK_BYTES}, set ${set + 1} of ${SET_COUNT}`,
            candidates,
            plaintexts,
          );
          pacer.restart();
        }
      }
      if (set === 0) {
        trail.setOneChecks.push(checkOf(byte, column, pass));
      }
      const current = alive[byte];
      if (current === undefined) {
        throw new RangeError(`no candidate list for byte ${byte}`);
      }
      let left = 0;
      for (let guess = 0; guess < SET_SIZE; guess++) {
        current[guess] = (current[guess] ?? 0) & (pass[guess] ?? 0);
        left += current[guess] ?? 0;
      }
      candidates[byte] = left;
      if (set === 1) {
        const check = trail.setOneChecks[byte];
        if (check !== undefined) {
          check.setTwoKept = keptOf(current);
        }
      }
      passes++;
      yield report(
        plaintexts + passes,
        `Eliminating candidates for round key 4, byte ${byte}, ${byte + 1} of ${BLOCK_BYTES}: ${left} left`,
        candidates,
        plaintexts,
      );
      pacer.restart();
    }
    trail.stages.push(stageOf(setStageId, plaintexts, candidates));
  }

  // A byte with no guess left means the oracle is not the cut, so stop before querying again.
  if (candidates.some((count) => count === 0)) {
    return failure(
      plaintexts,
      "no guess survives both sets for some byte of round key 4",
      trail,
    );
  }
  // The number of combinations is the product of the per-byte counts. The product is capped, so the
  // loop below never runs without bound.
  let combinations = 1;
  for (const count of candidates) {
    combinations *= count;
    if (combinations > MAX_COMBINATIONS) {
      return failure(
        plaintexts,
        `${MAX_COMBINATIONS} combinations is the most the run verifies, and the sets left more`,
        trail,
      );
    }
  }

  // The check block is always queried once, so a run that reaches verification uses 513 plaintexts.
  const checkOutput = checkedOutput(oracle(checkBlock));
  plaintexts++;
  trail.stages.push(stageOf("check", plaintexts, candidates));

  const options: number[][] = alive.map((flags) => {
    const values: number[] = [];
    for (let guess = 0; guess < SET_SIZE; guess++) {
      if (flags[guess] === 1) {
        values.push(guess);
      }
    }
    return values;
  });

  for (let index = 0; index < combinations; index++) {
    const roundKey4 = new Uint8Array(BLOCK_BYTES);
    let rest = index;
    for (let byte = 0; byte < BLOCK_BYTES; byte++) {
      const byteOptions = options[byte] ?? [];
      roundKey4[byte] = byteOptions[rest % byteOptions.length] ?? 0;
      rest = Math.floor(rest / byteOptions.length);
    }
    // Invert the key schedule to get the cipher key, then encrypt the check block with the cut.
    const cipherKey = invertKeySchedule128(roundKey4);
    const verified = cutEncrypt(roundKeys128(cipherKey), checkBlock);
    if (sameBytes(verified, checkOutput)) {
      return {
        roundKey4: toHex(roundKey4),
        cipherKey: toHex(cipherKey),
        chosenPlaintexts: plaintexts,
        matched: false,
        stages: trail.stages,
        setOneChecks: trail.setOneChecks,
        elapsedMs: clockNow() - trail.startedAt,
      };
    }
    if (pacer.due()) {
      // The sets and the check block are done, so the bar counts the candidates after them. Each
      // report counts the candidates before this one as done, so it never reads complete while a
      // candidate is still being tested.
      yield report(
        TOTAL_UNITS + index,
        `Recovering round key 4 from the candidates: ${index + 1} of ${combinations}`,
        candidates,
        plaintexts,
        TOTAL_UNITS + combinations,
      );
      pacer.restart();
    }
  }

  return failure(
    plaintexts,
    "no candidate round key 4 reproduced the check block",
    trail,
  );
}
