import { segmentAt } from "../../trace/segments";
import type { CellRef, Link, Step, Trace } from "../../trace/types";
import { AFTER_PANE, KEY_PANE } from "./links";

// The backward walk over the trace links for the dependency card (PLAY-04, D-11). The walk reads only
// the Trace interface and the links, never the operation names or any typed table of counts, so every
// count it returns is the number of state bytes the links connect.
//
// A link's `to` is a cell of its step, and its `from` are cells of the previous step (D-37). A cell with
// no link in a step keeps the value it had in the previous step, so the walk passes through that step
// unchanged. A link with an empty `from` (the start step) ends the walk at that cell.

export type TraceBackOption = "one-step" | "start-of-round" | "input";

export const TRACE_BACK_OPTIONS: readonly TraceBackOption[] = [
  "one-step",
  "start-of-round",
  "input",
];

export const TRACE_BACK_LABELS: Readonly<Record<TraceBackOption, string>> = {
  "one-step": "One step",
  "start-of-round": "Start of round",
  input: "Input",
};

// One leaf of a walk is keyed by the step it stops at, its pane and its cell, as in "0|after|5".
export type LeafMemo = Map<string, Set<string>>;

export function leafKey(index: number, pane: string, cell: unknown): string {
  return `${index}|${pane}|${String(cell)}`;
}

function findLink(links: readonly Link[], ref: CellRef): Link | undefined {
  return links.find(
    (candidate) =>
      candidate.to.pane === ref.pane && candidate.to.cell === ref.cell,
  );
}

function checkIndex(trace: Trace, index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= trace.length) {
    throw new RangeError(
      `step index must be 0 to ${trace.length - 1}, found ${index}`,
    );
  }
}

function checkStateCell(cell: number): void {
  if (!Number.isInteger(cell) || cell < 0 || cell > 15) {
    throw new RangeError(`state cell must be 0 to 15, found ${cell}`);
  }
}

// The leaves of a backward walk from one cell at one step, recursively, with a memo. This is the
// reference rule the engine tests check the frontier walk against. A link with a non-empty `from`
// passes to each of its sources. A link with an empty `from`, or the start step, is a leaf at that
// cell. A cell with no link passes to the same cell one step back. Each leaf is "step|pane|cell".
export function sourceLeaves(
  trace: Trace,
  index: number,
  ref: CellRef,
  memo: LeafMemo = new Map<string, Set<string>>(),
): Set<string> {
  const key = leafKey(index, ref.pane, ref.cell);
  const known = memo.get(key);
  if (known !== undefined) {
    return known;
  }
  const link = findLink(trace.at(index).links, ref);
  let result: Set<string>;
  if (link !== undefined && link.from.length > 0) {
    result = new Set<string>();
    for (const from of link.from) {
      for (const leaf of sourceLeaves(trace, index - 1, from, memo)) {
        result.add(leaf);
      }
    }
  } else if (link !== undefined || index === 0) {
    result = new Set([key]);
  } else {
    result = sourceLeaves(trace, index - 1, ref, memo);
  }
  memo.set(key, result);
  return result;
}

// The step an option reaches from a step, which is where the walk stops. One step reaches the step
// before. Input reaches the start. Start of round reaches the step before the first step of the segment
// that holds this step, which is the state at the start of the round (segments are r0 to rNr, so the
// start belongs to the first segment). The start step reaches itself.
export function reachIndex(
  trace: Trace,
  index: number,
  option: TraceBackOption,
): number {
  checkIndex(trace, index);
  if (index === 0) {
    return 0;
  }
  if (option === "one-step") {
    return index - 1;
  }
  if (option === "input") {
    return 0;
  }
  const segment = segmentAt(trace.segments, index);
  if (segment === undefined) {
    throw new RangeError(`step ${index} belongs to no segment`);
  }
  return Math.max(segment.start - 1, 0);
}

// The state bytes that feed one cell of a step, as sorted cell indices. Round key bytes are not state
// bytes, so they are left out of the count. The walk moves a set of state references one step at a time
// and stops at the step the option names. It gives the same leaves as sourceLeaves at that step.
export function sourcesOf(
  trace: Trace,
  index: number,
  cell: number,
  option: TraceBackOption,
): number[] {
  checkIndex(trace, index);
  checkStateCell(cell);
  if (index === 0) {
    // The start step has no earlier step. Its own cell is the only source.
    return [cell];
  }
  const stop = reachIndex(trace, index, option);
  type Ref = { pane: string; cell: number };
  const keyOfRef = (ref: Ref): string => `${ref.pane}|${ref.cell}`;
  let frontier = new Map<string, Ref>([
    [keyOfRef({ pane: AFTER_PANE, cell }), { pane: AFTER_PANE, cell }],
  ]);
  // Cells whose walk ended early at a link with an empty `from`.
  const ended = new Set<number>();

  for (let step = index; step > stop; step--) {
    const links = trace.at(step).links;
    const next = new Map<string, Ref>();
    for (const ref of frontier.values()) {
      const link = findLink(links, ref);
      if (link !== undefined && link.from.length > 0) {
        for (const from of link.from) {
          if (from.pane !== KEY_PANE && typeof from.cell === "number") {
            const ref: Ref = { pane: from.pane, cell: from.cell };
            next.set(keyOfRef(ref), ref);
          }
        }
      } else if (link !== undefined) {
        ended.add(ref.cell);
      } else {
        next.set(keyOfRef(ref), ref);
      }
    }
    frontier = next;
  }

  const found = new Set<number>(ended);
  for (const ref of frontier.values()) {
    found.add(ref.cell);
  }
  return [...found].sort((a, b) => a - b);
}

// The number of state bytes that could affect one cell under an option. The walk never returns an empty
// set for a valid cell, so the minimum of 1 only guards the card against a zero or negative count.
export function couldAffectCount(
  trace: Trace,
  index: number,
  cell: number,
  option: TraceBackOption,
): number {
  return Math.max(sourcesOf(trace, index, cell, option).length, 1);
}

// The operation id is the step id without its byte or column suffix. enc/r1/sub/b6 gives enc/r1/sub,
// and enc/r3/mix/c2 gives enc/r3/mix. The start step has no suffix, so it is returned as it is.
export function byteToOperation(stepId: string): string {
  return stepId.replace(/\/[bc]\d+$/, "");
}

// The index of the first byte or column step of an operation, or -1 when the trace has none (an
// operation-mode trace, or an id that is not an operation). The first byte step of enc/r1/sub is b0,
// and the first column step of enc/r1/mix is c0.
export function operationToByte(trace: Trace, operationId: string): number {
  const firstByte = trace.find(`${operationId}/b0`);
  if (firstByte !== -1) {
    return firstByte;
  }
  return trace.find(`${operationId}/c0`);
}

// True for a byte or column step (its id carries the /b or /c suffix).
export function isByteStep(stepId: string): boolean {
  return /\/[bc]\d+$/.test(stepId);
}

// The state cells of one step's pane, in column-major order, with null for a cell not yet computed.
export function paneCells(step: Step, pane: string): (number | null)[] {
  const found = step.panes.find((candidate) => candidate.id === pane);
  if (found === undefined || found.kind !== "grid") {
    throw new RangeError(`step ${step.id} has no grid pane ${pane}`);
  }
  return found.cells.map((value) => (typeof value === "number" ? value : null));
}

// The bytes of the current operation that this byte step has not written yet, counted from the first
// byte step of its operation up to this one. An operation-mode step and the start have none.
export function pendingCells(trace: Trace, index: number): Set<number> {
  checkIndex(trace, index);
  const pending = new Set<number>();
  const step = trace.at(index);
  if (!isByteStep(step.id)) {
    return pending;
  }
  const operation = byteToOperation(step.id);
  const written = new Set<number>();
  for (let back = index; back >= 0; back--) {
    const earlier = trace.at(back);
    if (byteToOperation(earlier.id) !== operation) {
      break;
    }
    for (const mark of earlier.marks) {
      if (mark.mark === "write" && typeof mark.ref.cell === "number") {
        written.add(mark.ref.cell);
      }
    }
  }
  for (let cell = 0; cell < 16; cell++) {
    if (!written.has(cell)) {
      pending.add(cell);
    }
  }
  return pending;
}

// The name of the operation a step performs, in the words of the UI (the -last suffix is the same
// operation in the last round).
const OPERATION_NAMES: Readonly<Record<string, string>> = {
  ark0: "AddRoundKey",
  ark: "AddRoundKey",
  sub: "SubBytes",
  shift: "ShiftRows",
  mix: "MixColumns",
  "inv-shift": "InvShiftRows",
  "inv-sub": "InvSubBytes",
  "inv-mix": "InvMixColumns",
};

export function operationName(step: Step): string {
  const base = step.line.id.replace(/-last$/, "");
  const name = OPERATION_NAMES[base];
  if (name === undefined) {
    throw new RangeError(`no operation name for ${step.line.id}`);
  }
  return name;
}

// "byte 9", or "bytes 0, 1, 2 and 3". Bytes are named by index (D-35).
function byteList(cells: readonly number[]): string {
  if (cells.length === 1) {
    return `byte ${cells[0] ?? 0}`;
  }
  const head = cells.slice(0, -1).join(", ");
  const last = cells[cells.length - 1] ?? 0;
  return `bytes ${head} and ${last}`;
}

// One plain sentence: which bytes this byte came from in the previous step (the one-step sources, with
// the round key byte when AddRoundKey supplied one). Example: "Byte 5 after ShiftRows came from byte 9
// before it."
export function sourceSentence(
  trace: Trace,
  index: number,
  cell: number,
): string {
  checkIndex(trace, index);
  checkStateCell(cell);
  if (index === 0) {
    return `Byte ${cell} is one of the 16 input bytes, so no earlier step feeds it.`;
  }
  const step = trace.at(index);
  const link = findLink(step.links, { pane: AFTER_PANE, cell });
  if (link === undefined) {
    return `Byte ${cell} is not written by this step, so it came from byte ${cell} before it.`;
  }
  const stateCells = link.from
    .filter((from) => from.pane !== KEY_PANE)
    .map((from) => Number(from.cell));
  const keyCells = link.from
    .filter((from) => from.pane === KEY_PANE)
    .map((from) => Number(from.cell) % 16);
  let sentence = `Byte ${cell} after ${operationName(step)} came from ${byteList(stateCells)} before it`;
  const keyByte = keyCells[0];
  if (keyByte !== undefined) {
    sentence += ` and round key byte ${keyByte}`;
  }
  return `${sentence}.`;
}

// The count line of the card. It names the option, so the number is never shown without its reach.
export function couldAffectLine(
  count: number,
  option: TraceBackOption,
  index: number,
): string {
  if (index === 0) {
    return "Could affect this byte: 1 input byte, itself.";
  }
  const bytes = count === 1 ? "byte" : "bytes";
  if (option === "input") {
    return `Could affect this byte: ${count} input ${bytes}.`;
  }
  if (option === "start-of-round") {
    return `Could affect this byte: ${count} ${bytes} at the start of this round.`;
  }
  return `Could affect this byte: ${count} ${bytes} of the state before this step.`;
}
