import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  caesarDecrypt,
  caesarEncrypt,
  isValidShift,
  ShiftError,
} from "../../engine/monoalphabetic";
import { characterName } from "../../trace/cellText";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { CAESAR_LISTING_ID } from "./listing";

export interface CaesarTraceInput {
  mode: "encrypt" | "decrypt";
  text: string;
  // One shift from 0 to 25. The trace refuses any other value with a ShiftError.
  shift: number;
}

const EMPTY_NOTE =
  "Enter ciphertext or plaintext above. Letters A to Z are shifted. Other characters pass through unchanged.";
const START_NOTE =
  "Step 0: no letter has been processed. Press Step forward or Space to begin.";

// Every listing line a letter step executes, in order.
const LETTER_RAN: readonly string[] = ["loop", "test", "shift", "emit"];
// Every listing line a passed-through step executes, in order.
const PASS_RAN: readonly string[] = [
  "loop",
  "test",
  "pass-output",
  "pass-continue",
];

// 0 to 25 for an ASCII letter (code units 65 to 90 and 97 to 122), otherwise -1.
// Never String.prototype.toUpperCase: it changes length for some accented letters.
function letterIndex(ch: string): number {
  if (ch.length !== 1) {
    return -1;
  }
  const code = ch.charCodeAt(0);
  if (code >= 97 && code <= 122) {
    return code - 97;
  }
  if (code >= 65 && code <= 90) {
    return code - 65;
  }
  return -1;
}

// The capital letter for a position from 0 to 25.
function capital(index: number): string {
  return String.fromCharCode(65 + index);
}

// The Caesar trace on the frozen envelope (app/trace/FORMAT.md). The input tape and the key tape
// are shared by every step, because the key is one shift for every letter. The key tape repeats
// the shift letter at each letter position, so the key row reads the same at every step. The
// output tape is limited per step by `filled`.
export function buildCaesarTrace(input: CaesarTraceInput): Trace {
  if (!isValidShift(input.shift)) {
    throw new ShiftError(input.shift);
  }
  const shift = input.shift;
  const encrypting = input.mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";

  // One step per displayed character, so the text is capped at the player limit.
  const chars = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const displayed = chars.join("");
  const count = chars.length;
  const shiftLetter = capital(shift);

  const inputCells: string[] = chars;
  const keyCells: string[] = chars.map((ch) =>
    letterIndex(ch) < 0 ? "" : shiftLetter,
  );
  const outputCells: string[] = chars.map((ch) =>
    encrypting ? caesarEncrypt(ch, shift) : caesarDecrypt(ch, shift),
  );

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  const expected = encrypting
    ? caesarEncrypt(displayed, shift)
    : caesarDecrypt(displayed, shift);
  if (outputCells.join("") !== expected) {
    throw new Error("caesar trace diverges from engine");
  }

  const panes = (filled: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: encrypting ? "Plaintext" : "Ciphertext",
      role: encrypting ? "plain" : "cipher",
      format: "char",
      cells: inputCells,
    },
    {
      kind: "tape",
      id: "key",
      label: "Shift",
      role: "key",
      format: "char",
      cells: keyCells,
    },
    {
      kind: "tape",
      id: "out",
      label: encrypting ? "Ciphertext" : "Plaintext",
      role: encrypting ? "cipher" : "plain",
      format: "char",
      cells: outputCells,
      filled,
    },
  ];

  const steps: Step[] = [
    {
      id: `${prefix}/start`,
      line: { listing: CAESAR_LISTING_ID, id: "init-k" },
      ran: ["init-k"],
      panes: panes(0),
      marks: [],
      links: [],
      note: count === 0 ? EMPTY_NOTE : START_NOTE,
    },
  ];

  const lastIsLetter = count > 0 && letterIndex(chars[count - 1] ?? "") >= 0;

  for (let i = 0; i < count; i++) {
    const ch = chars[i] ?? "";
    const inIndex = letterIndex(ch);
    const position = i + 1;
    const isLast = position === count;
    const doneSuffix = isLast
      ? lastIsLetter
        ? " Done. The last letter has been processed."
        : " Done. The last character has been processed."
      : "";

    const inCell: CellRef = { pane: "in", cell: i };
    const keyCell: CellRef = { pane: "key", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };

    if (inIndex >= 0) {
      const outIndex = encrypting
        ? (inIndex + shift) % 26
        : (inIndex - shift + 26) % 26;
      const inLetter = capital(inIndex);
      const outLetter = capital(outIndex);
      const worked = encrypting
        ? `(${inIndex} + ${shift}) \\bmod 26 = ${outIndex}`
        : `(${inIndex} - ${shift}) \\bmod 26 = ${outIndex}`;
      const general = encrypting
        ? "c = (p + k) \\bmod 26"
        : "p = (c - k) \\bmod 26";
      const note = encrypting
        ? `${inLetter} is plaintext letter ${inIndex}. Shift ${shift} moves it ${shift} places on. (${inIndex} + ${shift}) mod 26 = ${outIndex}, which is ${outLetter}.`
        : `${inLetter} is ciphertext letter ${inIndex}. Shift ${shift} moves it back ${shift} places. (${inIndex} - ${shift}) mod 26 = ${outIndex}, which is ${outLetter}.`;
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: keyCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [{ to: outCell, from: [inCell, keyCell], worked }];
      steps.push({
        id: `${prefix}/c${position}`,
        line: { listing: CAESAR_LISTING_ID, id: "shift" },
        ran: LETTER_RAN,
        panes: panes(position),
        marks,
        links,
        formula: { general, worked },
        note: note + doneSuffix,
      });
    } else {
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [{ to: outCell, from: [inCell] }];
      steps.push({
        id: `${prefix}/c${position}`,
        line: { listing: CAESAR_LISTING_ID, id: "pass-output" },
        ran: PASS_RAN,
        panes: panes(position),
        marks,
        links,
        note: `${characterName(ch)} is not a letter from A to Z. It passes through unchanged, and the shift does not change.${doneSuffix}`,
      });
    }
  }

  return arrayTrace(steps, [
    {
      id: prefix,
      title: encrypting ? "Encrypt" : "Decrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
