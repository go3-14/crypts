import {
  decryptStates,
  encryptStates,
  isColumnOperation,
  keySizeForLength,
  replayStates,
  roundKeyBytes,
  shiftSourceIndex,
  type AesByteUnit,
  type AesOpId,
  type AesRun,
  type AesStateStep,
} from "../../engine/aes";
import { arrayTrace } from "../../trace/index";
import type {
  CellRef,
  GridPane,
  Link,
  Mark,
  Segment,
  Step,
  Trace,
} from "../../trace/types";
import { AES_LISTING_ID } from "./listing";
import {
  AFTER_PANE,
  BEFORE_PANE,
  KEY_PANE,
  byteSource,
  mixColumnSources,
  roundKeySource,
} from "./links";

// "operation" gives one step per operation (41 positions for AES-128 encrypt). "byte" gives one step
// per byte, or per column for the mix operations (533 positions for AES-128 encrypt).
export type AesGranularity = "operation" | "byte";

export interface AesTraceInput {
  key: Uint8Array;
  block: Uint8Array;
  // Defaults to "operation", so the plan 01 output is unchanged.
  granularity?: AesGranularity;
}

export type AesEncryptTraceInput = AesTraceInput;

type Direction = "enc" | "dec";

type Note = (round: number) => string;

// Plain sentences, one per operation. Encrypt and decrypt have their own notes, because some ids
// (ark0 and ark-last) mean different things in the two directions.
const ENCRYPT_NOTES: Partial<Record<AesOpId, Note>> = {
  load: () =>
    "The 16 input bytes fill the state column by column, so byte 0 is row 0, column 0.",
  ark0: () =>
    "AddRoundKey XORs the state with round key 0, the first four words of the cipher key.",
  sub: (round) =>
    `Round ${round}: SubBytes replaces each byte with its S-box value.`,
  shift: (round) =>
    `Round ${round}: ShiftRows moves row 1 left by 1 byte, row 2 by 2 bytes and row 3 by 3 bytes.`,
  mix: (round) =>
    `Round ${round}: MixColumns multiplies each column by a fixed matrix over GF(2^8).`,
  ark: (round) =>
    `Round ${round}: AddRoundKey XORs the state with round key ${round}.`,
  "sub-last": (round) =>
    `Round ${round}, the last round: SubBytes replaces each byte with its S-box value.`,
  "shift-last": (round) =>
    `Round ${round}, the last round: ShiftRows moves the rows as before, and MixColumns is left out.`,
  "ark-last": (round) =>
    `Round ${round}, the last round: AddRoundKey XORs the state with round key ${round}, and the result is the ciphertext.`,
};

const DECRYPT_NOTES: Partial<Record<AesOpId, Note>> = {
  load: () =>
    "The 16 input bytes fill the state column by column, so byte 0 is row 0, column 0.",
  ark0: (round) =>
    `Round ${round}, the first step of the inverse cipher: AddRoundKey XORs the state with round key ${round}, the last round key.`,
  "inv-shift": (round) =>
    `Round ${round}: InvShiftRows moves row 1 right by 1 byte, row 2 by 2 bytes and row 3 by 3 bytes. This undoes ShiftRows.`,
  "inv-sub": (round) =>
    `Round ${round}: InvSubBytes replaces each byte with its inverse S-box value. This undoes SubBytes.`,
  ark: (round) =>
    `Round ${round}: AddRoundKey XORs the state with round key ${round}. XOR with the same key undoes the earlier AddRoundKey, so this step is its own inverse.`,
  "inv-mix": (round) =>
    `Round ${round}: InvMixColumns multiplies each column by the inverse matrix over GF(2^8). This undoes MixColumns.`,
  "inv-shift-last": () =>
    "Round 0, the last round: InvShiftRows moves the rows right. Round 0 has no InvMixColumns.",
  "inv-sub-last": () =>
    "Round 0, the last round: InvSubBytes replaces each byte with its inverse S-box value.",
  "ark-last": () =>
    "Round 0, the last round: AddRoundKey XORs the state with round key 0, and the result is the plaintext.",
};

function operationNote(direction: Direction, op: AesStateStep): string {
  const note = (direction === "enc" ? ENCRYPT_NOTES : DECRYPT_NOTES)[op.id];
  if (note === undefined) {
    throw new RangeError(`no ${direction} note for operation ${op.id}`);
  }
  return note(op.round);
}

// The note of one step. In byte mode it names the byte or column the step writes, with its position.
function stepNote(
  direction: Direction,
  op: AesStateStep,
  unit: AesByteUnit,
  granularity: AesGranularity,
): string {
  const base = operationNote(direction, op);
  if (granularity === "operation") {
    return base;
  }
  if (isColumnOperation(op.id)) {
    return `${base} This step does column ${unit.unit}, ${unit.unit + 1} of 4.`;
  }
  return `${base} This step does byte ${unit.unit}, ${unit.unit + 1} of 16.`;
}

// The step id. The start is <dir>/start. An operation is <dir>/r{round}/{op}, where op is the listing id
// without its -last suffix, so the last round shares ids with the others. A byte step adds /b{k} and a
// column step adds /c{j}, which keeps the operation id as a prefix of every byte id.
function stepIdOf(
  direction: Direction,
  op: AesStateStep,
  unit: AesByteUnit,
  granularity: AesGranularity,
): string {
  if (op.id === "load") {
    return `${direction}/start`;
  }
  const base = `${direction}/r${op.round}/${op.id.replace(/-last$/, "")}`;
  if (granularity === "operation") {
    return base;
  }
  return isColumnOperation(op.id)
    ? `${base}/c${unit.unit}`
    : `${base}/b${unit.unit}`;
}

// Where each output byte of a step comes from, in the previous step. This is the dependency data.
// `sameOperation` is true for a byte after the first byte of its operation. The previous step then
// has the same before pane, which is the operation input, and ShiftRows reads that input.
function sourcesFor(
  op: AesStateStep,
  target: number,
  sameOperation: boolean,
): CellRef[] {
  switch (op.id) {
    case "sub":
    case "sub-last":
    case "inv-sub":
    case "inv-sub-last":
      // A byte is untouched until its own step, so the previous after pane still holds its input.
      return [byteSource(target)];
    case "ark0":
    case "ark":
    case "ark-last":
      return [byteSource(target), roundKeySource(op.round, target)];
    case "shift":
    case "shift-last":
      return [
        byteSource(
          shiftSourceIndex(target, false),
          sameOperation ? BEFORE_PANE : AFTER_PANE,
        ),
      ];
    case "inv-shift":
    case "inv-shift-last":
      return [
        byteSource(
          shiftSourceIndex(target, true),
          sameOperation ? BEFORE_PANE : AFTER_PANE,
        ),
      ];
    case "mix":
    case "inv-mix":
      return mixColumnSources(target >>> 2);
    default:
      throw new RangeError(`operation ${op.id} has no sources`);
  }
}

// At an operation boundary the before pane takes the new input. Each input byte is copied from the
// previous step's after pane, so the before pane never changes without a link.
function beforeLinks(): Link[] {
  return Array.from({ length: 16 }, (_, cell) => ({
    to: { pane: BEFORE_PANE, cell },
    from: [{ pane: AFTER_PANE, cell }],
  }));
}

function stateGrid(id: string, label: string, cells: number[]): GridPane {
  return {
    kind: "grid",
    id,
    label,
    role: "state",
    format: "hex",
    rows: 4,
    cols: 4,
    order: "column",
    cells,
  };
}

// The round keys, one array shared by every step (D-38). Round r is at indices 16 * r to 16 * r + 15.
function keyPaneOf(run: AesRun): GridPane {
  return {
    kind: "grid",
    id: KEY_PANE,
    label: "Round keys",
    role: "key",
    format: "hex",
    rows: 4,
    cols: 4 * (run.nr + 1),
    order: "column",
    cells: roundKeyBytes(run.words),
  };
}

// One unit per operation in operation mode: the whole operation, writing all 16 bytes.
function operationUnits(run: AesRun): AesByteUnit[] {
  const units: AesByteUnit[] = [];
  run.steps.forEach((op, operation) => {
    if (op.id !== "load") {
      units.push({
        operation,
        unit: 0,
        writes: Array.from({ length: 16 }, (_, index) => index),
        state: op.after,
      });
    }
  });
  return units;
}

function stepAt(steps: readonly AesStateStep[], index: number): AesStateStep {
  const step = steps[index];
  if (step === undefined) {
    throw new RangeError(`no operation at index ${index}`);
  }
  return step;
}

function startStep(
  direction: Direction,
  load: AesStateStep,
  keyPane: GridPane,
): Step {
  return {
    id: `${direction}/start`,
    line: { listing: AES_LISTING_ID, id: load.id },
    ran: [load.id],
    panes: [
      stateGrid(BEFORE_PANE, "Before", Array.from(load.before)),
      stateGrid(AFTER_PANE, "After", Array.from(load.after)),
      keyPane,
    ],
    marks: [],
    // The start assigns the input bytes, so each link has an empty from.
    links: Array.from(load.after, (_, cell): Link => ({
      to: { pane: AFTER_PANE, cell },
      from: [],
    })),
    note: operationNote(direction, load),
  };
}

// Segments are the rounds, r0 to rNr, in the order the trace runs them. The start belongs to round 0 in
// encrypt and to round Nr in decrypt, so there is no separate start segment (UI spec C3).
function segmentsOf(rounds: readonly number[]): Segment[] {
  const segments: Segment[] = [];
  rounds.forEach((round, index) => {
    const last = segments[segments.length - 1];
    if (last !== undefined && last.id === `r${round}`) {
      last.length += 1;
    } else {
      segments.push({
        id: `r${round}`,
        title: `Round ${round}`,
        start: index,
        length: 1,
      });
    }
  });
  return segments;
}

function buildTrace(
  direction: Direction,
  run: AesRun,
  granularity: AesGranularity,
): Trace {
  const load = stepAt(run.steps, 0);
  const keyPane = keyPaneOf(run);
  const units =
    granularity === "byte" ? replayStates(run) : operationUnits(run);

  const steps: Step[] = [startStep(direction, load, keyPane)];
  const rounds: number[] = [load.round];

  for (const unit of units) {
    const op = stepAt(run.steps, unit.operation);
    // Only a byte after the first one has the same operation in the previous step.
    const sameOperation = granularity === "byte" && unit.unit > 0;
    const links: Link[] = [];
    if (unit.unit === 0) {
      links.push(...beforeLinks());
    }
    for (const target of unit.writes) {
      links.push({
        to: { pane: AFTER_PANE, cell: target },
        from: sourcesFor(op, target, sameOperation),
      });
    }
    const marks: Mark[] = unit.writes.map((cell): Mark => ({
      ref: { pane: AFTER_PANE, cell },
      mark: "write",
    }));
    steps.push({
      id: stepIdOf(direction, op, unit, granularity),
      line: { listing: AES_LISTING_ID, id: op.id },
      ran: [op.id],
      panes: [
        stateGrid(BEFORE_PANE, "Before", Array.from(op.before)),
        stateGrid(AFTER_PANE, "After", Array.from(unit.state)),
        keyPane,
      ],
      marks,
      links,
      note: stepNote(direction, op, unit, granularity),
    });
    rounds.push(op.round);
  }

  return arrayTrace(steps, segmentsOf(rounds));
}

function checkInput(input: AesTraceInput): void {
  if (keySizeForLength(input.key.length) === null) {
    throw new RangeError(
      `AES key must be 16, 24 or 32 bytes, found ${input.key.length}`,
    );
  }
  if (input.block.length !== 16) {
    throw new RangeError(
      `AES block must be 16 bytes, found ${input.block.length}`,
    );
  }
}

// The encrypt trace, built in full up front (D-29). Every grid value comes from the engine.
export function buildAesEncryptTrace(input: AesTraceInput): Trace {
  checkInput(input);
  return buildTrace(
    "enc",
    encryptStates(input.key, input.block),
    input.granularity ?? "operation",
  );
}

// The decrypt trace with the straightforward inverse cipher (D-06), built the same way.
export function buildAesDecryptTrace(input: AesTraceInput): Trace {
  checkInput(input);
  return buildTrace(
    "dec",
    decryptStates(input.key, input.block),
    input.granularity ?? "operation",
  );
}
