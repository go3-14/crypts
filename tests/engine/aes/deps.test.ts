import { describe, expect, it } from "vitest";
import {
  invMixColumn,
  invSubByte,
  mixColumn,
  subByte,
} from "../../../app/engine/aes";
import {
  buildAesDecryptTrace,
  buildAesEncryptTrace,
  type AesGranularity,
} from "../../../app/algorithms/aes/trace";
import { AES_ENCRYPT_LISTING } from "../../../app/algorithms/aes/listing";
import {
  arrayTrace,
  traceViolations,
  type CellRef,
  type Step,
  type Trace,
} from "../../../app/trace/index";

// Every link is checked by meaning, not only by shape: the cells it names must be the bytes the
// operation reads (FIPS 197 section 5), the target must equal the operation applied to those bytes,
// and changing any one of them must change the target. A link that names too few bytes fails the
// first check, and one that names a byte the target does not use fails the last.

const BEFORE = "before";
const AFTER = "after";
const KEY = "key";

function keyOf(length: number): Uint8Array {
  return Uint8Array.from({ length }, (_, i) => (i * 37 + 11) & 0xff);
}

const BLOCK = Uint8Array.from({ length: 16 }, (_, i) => (i * 91 + 5) & 0xff);

const CASES = [16, 24, 32] as const;
const GRANULARITIES: readonly AesGranularity[] = ["operation", "byte"];

function valueAt(trace: Trace, index: number, ref: CellRef): number {
  const pane = trace
    .at(index)
    .panes.find((candidate) => candidate.id === ref.pane);
  if (pane === undefined || pane.kind !== "grid") {
    throw new Error(`step ${index} has no grid pane ${ref.pane}`);
  }
  if (typeof ref.cell !== "number") {
    throw new Error(`cell ${String(ref.cell)} is not an index`);
  }
  const value = pane.cells[ref.cell];
  if (typeof value !== "number") {
    throw new Error(`${ref.pane}[${ref.cell}] at step ${index} has no value`);
  }
  return value;
}

// The round is in every operation id (enc/r3/mix/c2 is round 3). The start has no round.
function roundOf(step: Step): number {
  const match = /\/r(\d+)\//.exec(step.id);
  return Number(match?.[1] ?? Number.NaN);
}

// ShiftRows from FIPS 197 section 5.1.2, written again here so the test does not use the engine's
// own index helper. Row r moves left by r columns. InvShiftRows (section 5.3.1) moves it right.
function fipsShiftSource(target: number, inverse: boolean): number {
  const row = target % 4;
  const col = Math.floor(target / 4);
  const sourceCol = inverse ? (col - row + 4) % 4 : (col + row) % 4;
  return row + 4 * sourceCol;
}

// The cells an operation reads for one target cell. A pane list of two means either pane is accepted,
// because a byte after the first in a shift reads the operation input from the before pane.
interface ExpectedSource {
  panes: readonly string[];
  cell: number;
}

function expectedSources(
  op: string,
  target: number,
  round: number,
): ExpectedSource[] {
  switch (op) {
    case "sub":
    case "sub-last":
    case "inv-sub":
    case "inv-sub-last":
      return [{ panes: [AFTER], cell: target }];
    case "ark0":
    case "ark":
    case "ark-last":
      return [
        { panes: [AFTER], cell: target },
        { panes: [KEY], cell: 16 * round + target },
      ];
    case "shift":
    case "shift-last":
      return [{ panes: [BEFORE, AFTER], cell: fipsShiftSource(target, false) }];
    case "inv-shift":
    case "inv-shift-last":
      return [{ panes: [BEFORE, AFTER], cell: fipsShiftSource(target, true) }];
    case "mix":
    case "inv-mix": {
      const first = 4 * (target >>> 2);
      return [0, 1, 2, 3].map((row) => ({ panes: [AFTER], cell: first + row }));
    }
    default:
      throw new Error(`no expected sources for operation ${op}`);
  }
}

// The value an operation writes to one target, from the values of the sources in link order.
function operationResult(op: string, target: number, values: number[]): number {
  switch (op) {
    case "sub":
    case "sub-last":
      return subByte(valueOrThrow(values, 0));
    case "inv-sub":
    case "inv-sub-last":
      return invSubByte(valueOrThrow(values, 0));
    case "ark0":
    case "ark":
    case "ark-last":
      return valueOrThrow(values, 0) ^ valueOrThrow(values, 1);
    case "shift":
    case "shift-last":
    case "inv-shift":
    case "inv-shift-last":
      return valueOrThrow(values, 0);
    case "mix":
      return mixColumn(Uint8Array.from(values))[target % 4] ?? -1;
    case "inv-mix":
      return invMixColumn(Uint8Array.from(values))[target % 4] ?? -1;
    default:
      throw new Error(`no result for operation ${op}`);
  }
}

function valueOrThrow(values: readonly number[], index: number): number {
  const value = values[index];
  if (value === undefined) {
    throw new Error(`no source value ${index}`);
  }
  return value;
}

// Every problem with the links of a trace, one message each. An empty list means the links are right.
function dependencyProblems(trace: Trace): string[] {
  const problems: string[] = [];
  for (let index = 1; index < trace.length; index++) {
    const step = trace.at(index);
    for (const link of step.links) {
      const label = `${step.id} link to ${link.to.pane}[${String(link.to.cell)}]`;
      const actual = valueAt(trace, index, link.to);

      if (link.to.pane === BEFORE) {
        // A copy of the previous after cell at an operation boundary.
        const [from] = link.from;
        if (
          link.from.length !== 1 ||
          from === undefined ||
          from.pane !== AFTER ||
          from.cell !== link.to.cell ||
          valueAt(trace, index - 1, from) !== actual
        ) {
          problems.push(`${label}: is not a copy of the previous after cell`);
        }
        continue;
      }

      if (typeof link.to.cell !== "number") {
        problems.push(`${label}: target is not a state index`);
        continue;
      }
      const target = link.to.cell;
      const op = step.line.id;
      const want = expectedSources(op, target, roundOf(step));

      const sourcesMatch =
        want.length === link.from.length &&
        want.every((expected, position) => {
          const got = link.from[position];
          return (
            got !== undefined &&
            expected.panes.includes(got.pane) &&
            got.cell === expected.cell
          );
        });
      if (!sourcesMatch) {
        const named = link.from
          .map((from) => `${from.pane}[${String(from.cell)}]`)
          .join(", ");
        problems.push(`${label}: names ${named}, not the sources of ${op}`);
        continue;
      }

      const values = link.from.map((from) => valueAt(trace, index - 1, from));
      if (operationResult(op, target, values) !== actual) {
        problems.push(`${label}: value ${actual} is not ${op} of its sources`);
      }
      values.forEach((_, position) => {
        const changed = values.map((value, k) =>
          k === position ? value ^ 1 : value,
        );
        if (operationResult(op, target, changed) === actual) {
          problems.push(
            `${label}: changing source ${position} does not change the target`,
          );
        }
      });
    }
  }
  return problems;
}

// The state leaves of a backward walk. A link gives the cells its target was computed from. A cell with
// no link in a step keeps the value it had in the previous step, so the walk passes through it. A link
// with an empty from, or the start step, ends the walk. Each leaf is a key naming step, pane and cell.
function sourcesOf(
  trace: Trace,
  index: number,
  ref: CellRef,
  memo: Map<string, Set<string>>,
): Set<string> {
  const key = `${index}|${ref.pane}|${String(ref.cell)}`;
  const known = memo.get(key);
  if (known !== undefined) {
    return known;
  }
  const link = trace
    .at(index)
    .links.find(
      (candidate) =>
        candidate.to.pane === ref.pane && candidate.to.cell === ref.cell,
    );
  let result: Set<string>;
  if (link !== undefined && link.from.length > 0) {
    result = new Set<string>();
    for (const from of link.from) {
      for (const leaf of sourcesOf(trace, index - 1, from, memo)) {
        result.add(leaf);
      }
    }
  } else if (link !== undefined || index === 0) {
    result = new Set([key]);
  } else {
    result = sourcesOf(trace, index - 1, ref, memo);
  }
  memo.set(key, result);
  return result;
}

function stateLeaves(leaves: ReadonlySet<string>): string[] {
  return [...leaves].filter((leaf) => leaf.includes(`|${AFTER}|`));
}

describe("each link names the bytes its target depends on", () => {
  for (const keyLength of CASES) {
    for (const granularity of GRANULARITIES) {
      it(`holds for AES-${keyLength * 8}, ${granularity} granularity, encrypt`, () => {
        const trace = buildAesEncryptTrace({
          key: keyOf(keyLength),
          block: BLOCK,
          granularity,
        });
        expect(dependencyProblems(trace)).toEqual([]);
      });

      it(`holds for AES-${keyLength * 8}, ${granularity} granularity, decrypt`, () => {
        const trace = buildAesDecryptTrace({
          key: keyOf(keyLength),
          block: BLOCK,
          granularity,
        });
        expect(dependencyProblems(trace)).toEqual([]);
      });
    }
  }

  it("names the four bytes of a column for every mix output byte (composed link)", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const step = trace.at(trace.find("enc/r3/mix/c2"));
    const link = step.links.find(
      (candidate) => candidate.to.pane === AFTER && candidate.to.cell === 9,
    );
    expect(link?.from.map((from) => from.cell)).toEqual([8, 9, 10, 11]);
  });

  it("makes ShiftRows read the input of the operation, not a byte an earlier unit overwrote", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    // Byte 13 (row 1, column 3) takes byte 1 (row 1, column 0) from the operation input. Byte 1 is
    // written earlier in this operation, so the source must come from the before pane.
    const index = trace.find("enc/r1/shift/b13");
    const link = trace
      .at(index)
      .links.find(
        (candidate) => candidate.to.pane === AFTER && candidate.to.cell === 13,
      );
    expect(link?.from).toEqual([{ pane: BEFORE, cell: 1 }]);
    expect(dependencyProblems(trace)).toEqual([]);
  });
});

describe("the backward walk reaches the input block", () => {
  for (const keyLength of CASES) {
    for (const granularity of GRANULARITIES) {
      it(`reaches only the start step from every link, AES-${keyLength * 8} ${granularity}`, () => {
        for (const build of [buildAesEncryptTrace, buildAesDecryptTrace]) {
          const trace = build({
            key: keyOf(keyLength),
            block: BLOCK,
            granularity,
          });
          const memo = new Map<string, Set<string>>();
          for (let index = 1; index < trace.length; index++) {
            for (const link of trace.at(index).links) {
              const leaves = sourcesOf(trace, index, link.to, memo);
              expect(leaves.size).toBeGreaterThan(0);
              for (const leaf of leaves) {
                expect(leaf.startsWith("0|")).toBe(true);
              }
            }
          }
        }
      });
    }
  }

  it("walks from every output byte of AES-128 back to a state input byte", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const memo = new Map<string, Set<string>>();
    const last = trace.length - 1;
    for (let cell = 0; cell < 16; cell++) {
      const leaves = stateLeaves(
        sourcesOf(trace, last, { pane: AFTER, cell }, memo),
      );
      expect(leaves.length).toBeGreaterThan(0);
      expect(leaves.every((leaf) => leaf.startsWith("0|"))).toBe(true);
    }
  });

  it("gives exactly one input byte for output byte 0 of round 0 (AddRoundKey)", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const memo = new Map<string, Set<string>>();
    const index = trace.find("enc/r0/ark0/b0");
    const leaves = stateLeaves(
      sourcesOf(trace, index, { pane: AFTER, cell: 0 }, memo),
    );
    expect(leaves).toEqual(["0|after|0"]);
  });
});

describe("the checks fail when a link is wrong", () => {
  it("reports a changed cell with no link, so the trace invariant is not vacuous", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const steps: Step[] = Array.from({ length: trace.length }, (_, index) =>
      trace.at(index),
    );
    const index = trace.find("enc/r1/sub/b0");
    const original = trace.at(index);
    steps[index] = { ...original, links: [] };
    const broken = arrayTrace(steps, trace.segments);
    const lineIds = new Set(AES_ENCRYPT_LISTING.map((line) => line.id));
    expect(traceViolations(broken, lineIds).length).toBeGreaterThan(0);
  });

  it("reports a shift link that names the wrong source byte", () => {
    const trace = buildAesEncryptTrace({
      key: keyOf(16),
      block: BLOCK,
      granularity: "byte",
    });
    const steps: Step[] = Array.from({ length: trace.length }, (_, index) =>
      trace.at(index),
    );
    const index = trace.find("enc/r1/shift/b13");
    const original = trace.at(index);
    steps[index] = {
      ...original,
      links: original.links.map((link) =>
        link.to.cell === 13
          ? { ...link, from: [{ pane: BEFORE, cell: 2 }] }
          : link,
      ),
    };
    const broken = arrayTrace(steps, trace.segments);
    expect(dependencyProblems(broken).length).toBeGreaterThan(0);
  });
});
