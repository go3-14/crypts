import {
  encryptStates,
  type AesEncryptRun,
  type AesOpId,
  type AesStateStep,
} from "../../engine/aes";
import { arrayTrace } from "../../trace/index";
import type { GridPane, Step, Trace } from "../../trace/types";
import { AES_LISTING_ID } from "./listing";

export interface AesEncryptTraceInput {
  key: Uint8Array;
  block: Uint8Array;
}

const SEGMENT_ID = "enc";

// Plain sentences, one per operation. "Last" operations are the final round, which has no MixColumns.
const NOTES: Record<AesOpId, (round: number) => string> = {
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
  "inv-shift": (round) =>
    `Round ${round}: InvShiftRows moves row 1 right by 1 byte, row 2 by 2 bytes and row 3 by 3 bytes. This undoes ShiftRows.`,
  "inv-sub": (round) =>
    `Round ${round}: InvSubBytes replaces each byte with its inverse S-box value. This undoes SubBytes.`,
  "inv-mix": (round) =>
    `Round ${round}: InvMixColumns multiplies each column by the inverse matrix over GF(2^8). This undoes MixColumns.`,
  "inv-shift-last": (round) =>
    `Round ${round}, the last round: InvShiftRows moves the rows right. Round 0 has no InvMixColumns.`,
  "inv-sub-last": (round) =>
    `Round ${round}, the last round: InvSubBytes replaces each byte with its inverse S-box value.`,
};

// The step id of the start is enc/start. Every operation is enc/r{round}/{op}, where the op is
// the listing id without its "-last" suffix, so the last round uses the same ids as the others.
function stepIdOf(step: AesStateStep): string {
  if (step.id === "load") {
    return `${SEGMENT_ID}/start`;
  }
  const op = step.id.replace(/-last$/, "");
  return `${SEGMENT_ID}/r${step.round}/${op}`;
}

// The state is column-major, so index is row + 4 * column and the grid reads down each column.
function stateGrid(id: "before" | "after", bytes: Uint8Array): GridPane {
  return {
    kind: "grid",
    id,
    label: id === "before" ? "Before" : "After",
    role: "state",
    format: "hex",
    rows: 4,
    cols: 4,
    order: "column",
    cells: Array.from(bytes),
  };
}

function stepOf(step: AesStateStep): Step {
  return {
    id: stepIdOf(step),
    line: { listing: AES_LISTING_ID, id: step.id },
    ran: [step.id],
    panes: [stateGrid("before", step.before), stateGrid("after", step.after)],
    marks: [],
    links: [],
    note: NOTES[step.id](step.round),
  };
}

// The encrypt trace, built in full up front. It is derived from encryptStates, so every grid
// is the engine's own state and no value is written by hand.
export function buildAesEncryptTrace(input: AesEncryptTraceInput): Trace {
  const run: AesEncryptRun = encryptStates(input.key, input.block);
  const steps = run.steps.map(stepOf);
  return arrayTrace(steps, [
    {
      id: SEGMENT_ID,
      title: "Encrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
