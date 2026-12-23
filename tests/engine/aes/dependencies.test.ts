import { describe, expect, it } from "vitest";
import {
  decryptStates,
  encryptStates,
  invMixColumn,
  invSubByte,
  mixColumn,
  roundKeyBytes,
  shiftSourceIndex,
  subByte,
  type AesRun,
  type AesStateStep,
} from "../../../app/engine/aes";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
} from "../../../app/algorithms/aes/trace";
import {
  byteToOperation,
  couldAffectCount,
  couldAffectLine,
  operationToByte,
  pendingCells,
  reachIndex,
  sourceLeaves,
  sourceSentence,
  sourcesOf,
  type TraceBackOption,
} from "../../../app/algorithms/aes/dependencies";
import type { Trace } from "../../../app/trace/types";

// FIPS 197 Appendix B: the key and block the page uses as its example.
const FIPS_KEY = hex("2b7e151628aed2a6abf7158809cf4f3c");
const FIPS_BLOCK = hex("3243f6a8885a308d313198a2e0370734");

// Other keys for AES-192 and AES-256, so every key size is exercised with values that are not the example.
function keyOf(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 37 + 11) & 0xff);
}

const OTHER_BLOCK = Uint8Array.from(
  { length: 16 },
  (_, i) => (i * 91 + 5) & 0xff,
);

const OPTIONS: readonly TraceBackOption[] = [
  "one-step",
  "start-of-round",
  "input",
];

function hex(text: string): Uint8Array {
  const bytes = text.match(/../g) ?? [];
  return Uint8Array.from(bytes, (pair) => Number.parseInt(pair, 16));
}

function stepIndex(trace: Trace, id: string): number {
  const index = trace.find(id);
  if (index === -1) {
    throw new Error(`no step ${id}`);
  }
  return index;
}

// The state cells that a set of leaves names, from the reference rule.
function cellsOfLeaves(leaves: ReadonlySet<string>): number[] {
  const cells = new Set<number>();
  for (const leaf of leaves) {
    const parts = leaf.split("|");
    const cell = Number(parts[2]);
    if (parts[1] === "before" || parts[1] === "after") {
      cells.add(cell);
    }
  }
  return [...cells].sort((a, b) => a - b);
}

// Structural counts from the walk, checked by hand in the plan. Interior mix output of round 3, AES-128,
// byte granularity. Column 2 is cells 8 to 11, so cell 9 is row 1 of that column.
describe("structural counts for an interior MixColumns output", () => {
  const trace = buildAesEncryptTrace({
    key: FIPS_KEY,
    block: FIPS_BLOCK,
    granularity: "byte",
  });
  const mixStep = stepIndex(trace, "enc/r3/mix/c2");

  it("one step back is the four bytes of the same column before MixColumns", () => {
    expect(sourcesOf(trace, mixStep, 9, "one-step")).toEqual([8, 9, 10, 11]);
    expect(couldAffectCount(trace, mixStep, 9, "one-step")).toBe(4);
  });

  it("the start of round 3 is four bytes, one from each column that ShiftRows brings in", () => {
    // ShiftRows moves row r of column c from column c + r. For column 2 that is cells 8, 13, 2 and 7.
    expect(sourcesOf(trace, mixStep, 9, "start-of-round")).toEqual([
      2, 7, 8, 13,
    ]);
    expect(couldAffectCount(trace, mixStep, 9, "start-of-round")).toBe(4);
  });

  it("the input block is 16 bytes after more than two full rounds", () => {
    expect(sourcesOf(trace, mixStep, 9, "input")).toEqual(
      Array.from({ length: 16 }, (_, index) => index),
    );
    expect(couldAffectCount(trace, mixStep, 9, "input")).toBe(16);
  });

  it("a MixColumns output of round 2 reaches all 16 input bytes", () => {
    const round2 = stepIndex(trace, "enc/r2/mix/c2");
    expect(couldAffectCount(trace, round2, 9, "input")).toBe(16);
  });
});

describe("the step each option reaches", () => {
  const trace = buildAesEncryptTrace({
    key: FIPS_KEY,
    block: FIPS_BLOCK,
    granularity: "byte",
  });
  const mixStep = stepIndex(trace, "enc/r3/mix/c2");
  const roundStart =
    trace.segments.find((segment) => segment.id === "r3")?.start ?? -1;

  it("one step reaches the step before, start of round reaches the last step of the previous round, and input reaches the start", () => {
    expect(reachIndex(trace, mixStep, "one-step")).toBe(mixStep - 1);
    expect(reachIndex(trace, mixStep, "start-of-round")).toBe(roundStart - 1);
    expect(reachIndex(trace, mixStep, "input")).toBe(0);
  });

  it("the start step reaches itself for every option", () => {
    for (const option of OPTIONS) {
      expect(reachIndex(trace, 0, option)).toBe(0);
    }
  });
});

describe("single-byte operations and edges", () => {
  const trace = buildAesEncryptTrace({
    key: FIPS_KEY,
    block: FIPS_BLOCK,
    granularity: "byte",
  });

  it("a SubBytes byte depends on the one byte it replaces, one step and to the start of its round", () => {
    const step = stepIndex(trace, "enc/r3/sub/b5");
    for (const option of ["one-step", "start-of-round"] as const) {
      expect(sourcesOf(trace, step, 5, option)).toEqual([5]);
      expect(couldAffectCount(trace, step, 5, option)).toBe(1);
    }
    // Going back to the input passes through every earlier round, so the count is the full block.
    expect(couldAffectCount(trace, step, 5, "input")).toBe(16);
  });

  it("a ShiftRows byte takes its source from the operation input, and the round key is not a state byte", () => {
    const shift = stepIndex(trace, "enc/r1/shift/b5");
    expect(sourcesOf(trace, shift, 5, "one-step")).toEqual([9]);
    const ark = stepIndex(trace, "enc/r1/ark/b0");
    expect(sourcesOf(trace, ark, 0, "one-step")).toEqual([0]);
  });

  it("a cell that this step does not write keeps its value, so its count is 1 for every option", () => {
    // In byte mode, SubBytes writes byte 5 at this step. Byte 0 was written earlier in the operation.
    const step = stepIndex(trace, "enc/r1/sub/b5");
    expect(sourcesOf(trace, step, 0, "one-step")).toEqual([0]);
    expect(couldAffectCount(trace, step, 0, "start-of-round")).toBe(1);
    expect(couldAffectCount(trace, step, 0, "input")).toBe(1);
  });

  it("the start step has no earlier step, so its own byte is the only source", () => {
    for (const option of OPTIONS) {
      expect(sourcesOf(trace, 0, 7, option)).toEqual([7]);
      expect(couldAffectCount(trace, 0, 7, option)).toBe(1);
    }
  });

  it("rejects a cell or a step index outside the trace", () => {
    expect(() => sourcesOf(trace, 1, 16, "one-step")).toThrow(RangeError);
    expect(() => sourcesOf(trace, trace.length, 0, "input")).toThrow(
      RangeError,
    );
  });
});

// The independent method: flip one byte of a state the walk starts from, replay the cipher from there with
// the engine's own operations, and see which bytes of the target output can change. This does not read the
// links. Each flip is tried with three XOR values, so a single value that happens to cancel cannot hide a
// dependency.
const DELTAS = [0x01, 0x10, 0x80] as const;

function applyOp(
  op: AesStateStep,
  state: Uint8Array,
  keys: readonly number[],
): Uint8Array {
  const out = new Uint8Array(16);
  const name = op.id.replace(/-last$/, "");
  switch (name) {
    case "ark0":
    case "ark":
      for (let i = 0; i < 16; i++) {
        out[i] = (state[i] ?? 0) ^ (keys[16 * op.round + i] ?? 0);
      }
      return out;
    case "sub":
      for (let i = 0; i < 16; i++) out[i] = subByte(state[i] ?? 0);
      return out;
    case "inv-sub":
      for (let i = 0; i < 16; i++) out[i] = invSubByte(state[i] ?? 0);
      return out;
    case "shift":
    case "inv-shift": {
      const inverse = name === "inv-shift";
      for (let target = 0; target < 16; target++) {
        out[target] = state[shiftSourceIndex(target, inverse)] ?? 0;
      }
      return out;
    }
    case "mix":
    case "inv-mix":
      for (let col = 0; col < 4; col++) {
        const column = state.slice(4 * col, 4 * col + 4);
        const result =
          name === "mix" ? mixColumn(column) : invMixColumn(column);
        out.set(result, 4 * col);
      }
      return out;
    default:
      throw new Error(`no replay for ${op.id}`);
  }
}

// The operation index whose after state is the start of the round of op `to`. Round 0 of encrypt and round
// Nr of decrypt start at the load step, so the result is never below 0.
function startOfRoundOp(run: AesRun, to: number): number {
  const round = run.steps[to]?.round;
  let first = to;
  while (first > 0 && run.steps[first - 1]?.round === round) {
    first--;
  }
  return Math.max(first - 1, 0);
}

// For each cell of operation `to`, the state cells of operation `from`'s after state that can change it.
function observedSources(
  run: AesRun,
  from: number,
  to: number,
): Map<number, number[]> {
  const keys = roundKeyBytes(run.words);
  const base = run.steps[from]?.after;
  const target = run.steps[to]?.after;
  if (base === undefined || target === undefined) {
    throw new Error(`no states for ${from} and ${to}`);
  }
  const seen = new Map<number, Set<number>>();
  for (let cell = 0; cell < 16; cell++) seen.set(cell, new Set());
  for (let source = 0; source < 16; source++) {
    for (const delta of DELTAS) {
      const flipped = Uint8Array.from(base);
      flipped[source] = (flipped[source] ?? 0) ^ delta;
      let state: Uint8Array = flipped;
      for (let i = from + 1; i <= to; i++) {
        state = applyOp(run.steps[i] as AesStateStep, state, keys);
      }
      for (let cell = 0; cell < 16; cell++) {
        if (state[cell] !== target[cell]) {
          seen.get(cell)?.add(source);
        }
      }
    }
  }
  const result = new Map<number, number[]>();
  for (const [cell, sources] of seen) {
    result.set(
      cell,
      [...sources].sort((a, b) => a - b),
    );
  }
  return result;
}

describe("the walk agrees with flipping the source bytes and replaying the cipher", () => {
  for (const keyLength of [16, 24, 32] as const) {
    for (const direction of ["encrypt", "decrypt"] as const) {
      it(`AES-${keyLength * 8} ${direction}, operation granularity, every step, cell and option`, () => {
        const key = keyLength === 16 ? FIPS_KEY : keyOf(keyLength);
        const build =
          direction === "encrypt" ? buildAesEncryptTrace : buildAesDecryptTrace;
        const run =
          direction === "encrypt"
            ? encryptStates(key, FIPS_BLOCK)
            : decryptStates(key, FIPS_BLOCK);
        const trace = build({ key, block: FIPS_BLOCK });
        const keys = roundKeyBytes(run.words);

        // The replay model is the engine's own operation sequence, so it must reproduce every after state.
        for (let i = 1; i < run.steps.length; i++) {
          const op = run.steps[i] as AesStateStep;
          expect(applyOp(op, op.before, keys)).toEqual(op.after);
        }

        for (let to = 1; to < trace.length; to++) {
          for (const option of OPTIONS) {
            const from =
              option === "one-step"
                ? to - 1
                : option === "input"
                  ? 0
                  : startOfRoundOp(run, to);
            const observed = observedSources(run, from, to);
            for (let cell = 0; cell < 16; cell++) {
              expect(
                sourcesOf(trace, to, cell, option),
                `${option} step ${to} cell ${cell}`,
              ).toEqual(observed.get(cell));
            }
          }
        }
      });
    }
  }
});

describe("byte granularity agrees with operation granularity for every written byte", () => {
  for (const keyLength of [16, 24, 32] as const) {
    for (const direction of ["encrypt", "decrypt"] as const) {
      it(`AES-${keyLength * 8} ${direction}`, () => {
        const key = keyOf(keyLength);
        const build =
          direction === "encrypt" ? buildAesEncryptTrace : buildAesDecryptTrace;
        const opTrace = build({ key, block: OTHER_BLOCK });
        const byteTrace = build({
          key,
          block: OTHER_BLOCK,
          granularity: "byte",
        });
        for (let index = 1; index < byteTrace.length; index++) {
          const step = byteTrace.at(index);
          const opIndex = opTrace.find(byteToOperation(step.id));
          expect(opIndex, step.id).toBeGreaterThan(0);
          const written = step.marks
            .filter((mark) => mark.mark === "write")
            .map((mark) => mark.ref.cell);
          for (const cell of written) {
            if (typeof cell !== "number")
              throw new Error("write mark is not a state cell");
            for (const option of OPTIONS) {
              expect(
                sourcesOf(byteTrace, index, cell, option),
                `${step.id} cell ${cell} ${option}`,
              ).toEqual(sourcesOf(opTrace, opIndex, cell, option));
            }
          }
        }
      });
    }
  }
});

describe("the frontier walk and the reference rule give the same input bytes", () => {
  it("for every cell of the last step of AES-256 byte granularity, encrypt and decrypt", () => {
    for (const build of [buildAesEncryptTrace, buildAesDecryptTrace]) {
      const trace = build({
        key: keyOf(32),
        block: OTHER_BLOCK,
        granularity: "byte",
      });
      const last = trace.length - 1;
      const memo = new Map<string, Set<string>>();
      for (let cell = 0; cell < 16; cell++) {
        const leaves = sourceLeaves(trace, last, { pane: "after", cell }, memo);
        expect(sourcesOf(trace, last, cell, "input")).toEqual(
          cellsOfLeaves(leaves),
        );
      }
    }
  });
});

describe("mapping between operation steps and byte steps", () => {
  const byteTrace = buildAesEncryptTrace({
    key: FIPS_KEY,
    block: FIPS_BLOCK,
    granularity: "byte",
  });
  const opTrace = buildAesEncryptTrace({ key: FIPS_KEY, block: FIPS_BLOCK });

  it("a byte step and a column step map to their operation id", () => {
    expect(byteToOperation("enc/r1/sub/b6")).toBe("enc/r1/sub");
    expect(byteToOperation("enc/r3/mix/c2")).toBe("enc/r3/mix");
    expect(byteToOperation("enc/start")).toBe("enc/start");
  });

  it("an operation maps to its first byte step, as UI spec D-01 gives it", () => {
    expect(operationToByte(byteTrace, "enc/r1/sub")).toBe(17);
    expect(opTrace.find("enc/r1/sub")).toBe(2);
    expect(operationToByte(byteTrace, "enc/r1/mix")).toBe(
      byteTrace.find("enc/r1/mix/c0"),
    );
  });

  it("the start step and an unknown id have no byte step", () => {
    expect(operationToByte(byteTrace, "enc/start")).toBe(-1);
    expect(operationToByte(byteTrace, "enc/r99/sub")).toBe(-1);
  });

  it("the first byte step of an operation maps back to that operation", () => {
    const first = operationToByte(byteTrace, "enc/r1/sub");
    expect(opTrace.find(byteToOperation(byteTrace.at(first).id))).toBe(2);
  });

  it("pending bytes are the ones this operation has not written yet", () => {
    // SubBytes writes bytes in order, so at byte 5 only bytes 0 to 5 are written.
    const step = stepIndex(byteTrace, "enc/r1/sub/b5");
    expect([...pendingCells(byteTrace, step)].sort((a, b) => a - b)).toEqual([
      6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
    expect(pendingCells(opTrace, 2).size).toBe(0);
  });
});

describe("the sentences that tell a learner where a byte came from", () => {
  const trace = buildAesEncryptTrace({
    key: FIPS_KEY,
    block: FIPS_BLOCK,
    granularity: "byte",
  });

  it("names a ShiftRows source with its index, as in the example", () => {
    expect(sourceSentence(trace, stepIndex(trace, "enc/r1/shift/b5"), 5)).toBe(
      "Byte 5 after ShiftRows came from byte 9 before it.",
    );
  });

  it("names the four bytes of a MixColumns output", () => {
    expect(sourceSentence(trace, stepIndex(trace, "enc/r1/mix/c0"), 0)).toBe(
      "Byte 0 after MixColumns came from bytes 0, 1, 2 and 3 before it.",
    );
  });

  it("names the round key byte that AddRoundKey uses", () => {
    expect(sourceSentence(trace, stepIndex(trace, "enc/r1/ark/b0"), 0)).toBe(
      "Byte 0 after AddRoundKey came from byte 0 before it and round key byte 0.",
    );
  });

  it("says a byte this step does not write came from itself before", () => {
    expect(sourceSentence(trace, stepIndex(trace, "enc/r1/sub/b5"), 0)).toBe(
      "Byte 0 is not written by this step, so it came from byte 0 before it.",
    );
  });

  it("says the input bytes have no earlier step", () => {
    expect(sourceSentence(trace, 0, 3)).toBe(
      "Byte 3 is one of the 16 input bytes, so no earlier step feeds it.",
    );
  });

  it("states the count with the option that gives it, and never says affects or changes", () => {
    expect(couldAffectLine(4, "one-step", 5)).toBe(
      "Could affect this byte: 4 bytes of the state before this step.",
    );
    expect(couldAffectLine(4, "start-of-round", 5)).toBe(
      "Could affect this byte: 4 bytes at the start of this round.",
    );
    expect(couldAffectLine(16, "input", 5)).toBe(
      "Could affect this byte: 16 input bytes.",
    );
    expect(couldAffectLine(1, "input", 5)).toBe(
      "Could affect this byte: 1 input byte.",
    );
    expect(couldAffectLine(1, "one-step", 0)).toBe(
      "Could affect this byte: 1 input byte, itself.",
    );
    for (const option of OPTIONS) {
      expect(couldAffectLine(3, option, 4)).not.toMatch(
        /\b(affects|changes)\b/i,
      );
    }
  });
});
