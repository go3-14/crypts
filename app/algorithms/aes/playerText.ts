// Header, counter, explanation, output and names for the AES cipher player. Pure functions of the
// trace and the listing, so the page and the tests read the same values. Nothing here reads the page,
// storage or the DOM.
import type { Trace } from "../../trace/types";
import {
  explanationFor,
  operationNameFor,
  type AesDirection,
  type Sentences,
} from "./copy";

// The direction word in the header and the round count, which comes from the key size.
function directionWord(direction: AesDirection): string {
  return direction === "encrypt" ? "Encrypt" : "Decrypt";
}

// The round of a step, read from its id (enc/r1/sub is round 1). The start has no round segment.
export function roundOfId(id: string): number | null {
  const match = /\/r(\d+)\//.exec(id);
  return match?.[1] === undefined ? null : Number(match[1]);
}

// The operation of a step, read from its id. The id is <dir>/r{round}/{op}, with an optional /b{k}
// or /c{j} unit suffix, so the operation is the segment before that suffix.
function operationOfId(id: string): string {
  const parts = id.split("/");
  const last = parts[parts.length - 1] ?? id;
  const isUnit = /^[bc]\d+$/.test(last);
  return (isUnit ? parts[parts.length - 2] : last) ?? id;
}

// The header line of the player: "Encrypt, start" at step 0, and "Encrypt, round r of Nr, operation"
// otherwise. Decrypt uses the same pattern with its own word.
export function headerFor(
  direction: AesDirection,
  step: { id: string },
  nr: number,
): string {
  const word = directionWord(direction);
  if (step.id.endsWith("/start")) {
    return `${word}, start`;
  }
  const round = roundOfId(step.id);
  if (round === null) {
    throw new RangeError(`step ${step.id} has no round`);
  }
  const operation = operationNameFor(direction, operationOfId(step.id));
  return `${word}, round ${round} of ${nr}, ${operation}`;
}

// The counter under the header. It follows the Phase 1 convention, with the last step index, and a
// byte or column step adds its index and its position (D-35): "Byte 0, 1 of 16" or "Column 0, 1 of 4".
export function counterFor(index: number, last: number, id: string): string {
  const base = `Step ${index} of ${last}`;
  const byte = /\/b(\d+)$/.exec(id);
  if (byte?.[1] !== undefined) {
    const k = Number(byte[1]);
    return `${base}, byte ${k}, ${k + 1} of 16`;
  }
  const column = /\/c(\d+)$/.exec(id);
  if (column?.[1] !== undefined) {
    const j = Number(column[1]);
    return `${base}, column ${j}, ${j + 1} of 4`;
  }
  return base;
}

export interface PlayerSentence {
  happens: string;
  purpose: string | null;
  // The round-level pair on the last AddRoundKey of a round that has no MixColumns, or null.
  round: Sentences | null;
}

// The sentences for a step. The round is 0 for the encrypt start and Nr for the decrypt start, as
// the UI spec gives. An operation step reads its round from its id. A step with no explanation keeps
// the note the trace gives it, so the panel never shows an empty sentence.
export function explainStep(
  direction: AesDirection,
  step: { id: string; line: { id: string }; note: string },
  nr: number,
): PlayerSentence {
  const round = step.id.endsWith("/start")
    ? direction === "encrypt"
      ? 0
      : nr
    : (roundOfId(step.id) ?? 0);
  const explanation = explanationFor(direction, step.line.id, round, nr);
  if (explanation === null) {
    return { happens: step.note, purpose: null, round: null };
  }
  return {
    happens: explanation.happens,
    purpose: explanation.purpose,
    round: explanation.round,
  };
}

// The output of the trace: the 16 bytes of the after pane on the last step, in column-major order.
// Returns null when any cell is not yet computed, so a partial value is never carried forward.
export function outputOf(trace: Trace): number[] | null {
  const last = trace.at(trace.length - 1);
  const pane = last.panes.find((candidate) => candidate.id === "after");
  if (pane === undefined || pane.kind !== "grid") {
    return null;
  }
  const bytes: number[] = [];
  for (const cell of pane.cells) {
    if (typeof cell !== "number") {
      return null;
    }
    bytes.push(cell);
  }
  return bytes;
}

// The operation name for each listing line that is an operation. Lines that are not operations (the
// loop and the output) get no name, so the panel shows nothing beside them.
export function namesFor(
  direction: AesDirection,
  listing: readonly { id: string }[],
): Record<string, string> {
  const names: Record<string, string> = {};
  for (const line of listing) {
    const name = operationNameFor(direction, line.id);
    if (name !== line.id) {
      names[line.id] = name;
    }
  }
  return names;
}
