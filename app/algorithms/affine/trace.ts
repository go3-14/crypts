import {
  assertAffineKey,
  decryptAffine,
  encryptAffine,
  inverseMultiplier,
} from "../../engine/affine";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { characterName } from "../../trace/cellText";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { AFFINE_LISTING_ID } from "./listing";

export interface AffineTraceInput {
  mode: "encrypt" | "decrypt";
  text: string;
  // a must have no common factor with 26, and b is a whole number from 0 to 25. The trace refuses
  // any other key with an AffineKeyError, as the engine does.
  a: number;
  b: number;
}

const EMPTY_NOTE =
  "Enter ciphertext or plaintext above. Letters A to Z are mapped. Other characters pass through unchanged.";

// Every listing line a letter step executes, in order, for each mode.
const ENCRYPT_LETTER_RAN: readonly string[] = ["loop", "test", "shift", "emit"];
const DECRYPT_LETTER_RAN: readonly string[] = [
  "loop",
  "test",
  "unshift",
  "emit",
];
// Every listing line a passed-through step executes, in order. Both modes share it.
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

// The affine trace on the frozen envelope (app/trace/FORMAT.md). The key is shown as two tapes of
// key cells, one for a and one for b, each holding its number for every letter. The envelope has no
// constant pane, and a cell of about 36px cannot hold "a = 5, b = 8" (plan 03-13, wave 3 note). The
// input tape and the output tape are as on the Caesar page. The output tape is limited per step by
// `filled`.
export function buildAffineTrace(input: AffineTraceInput): Trace {
  assertAffineKey(input.a, input.b);
  const { a, b } = input;
  const encrypting = input.mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";
  // Only the decrypt trace needs the inverse. It is computed once, at the start step.
  const inverse = encrypting ? 0 : inverseMultiplier(a);

  // One step per displayed character, so the text is capped at the player limit.
  const chars = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const displayed = chars.join("");
  const count = chars.length;
  const aText = String(a);
  const bText = String(b);

  const inputCells: string[] = chars;
  const keyACells: string[] = chars.map((ch) =>
    letterIndex(ch) < 0 ? "" : aText,
  );
  const keyBCells: string[] = chars.map((ch) =>
    letterIndex(ch) < 0 ? "" : bText,
  );
  const outputCells: string[] = chars.map((ch) =>
    encrypting ? encryptAffine(ch, a, b) : decryptAffine(ch, a, b),
  );

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  const expected = encrypting
    ? encryptAffine(displayed, a, b)
    : decryptAffine(displayed, a, b);
  if (outputCells.join("") !== expected) {
    throw new Error("affine trace diverges from engine");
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
      id: "key-a",
      label: "Key a",
      role: "key",
      format: "char",
      cells: keyACells,
    },
    {
      kind: "tape",
      id: "key-b",
      label: "Key b",
      role: "key",
      format: "char",
      cells: keyBCells,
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

  const startLine = encrypting ? "check-a" : "inv-a";
  const startRan = encrypting ? ["check-a"] : ["check-a", "inv-a"];
  const startNote =
    count === 0
      ? EMPTY_NOTE
      : encrypting
        ? `Step 0: gcd(${a}, 26) = 1, so a has no common factor with 26 and the key is valid. No letter has been processed. Press Step forward or Space to begin.`
        : `Step 0: gcd(${a}, 26) = 1, so a has an inverse mod 26, which is ${inverse}. No letter has been processed. Press Step forward or Space to begin.`;

  const steps: Step[] = [
    {
      id: `${prefix}/start`,
      line: { listing: AFFINE_LISTING_ID, id: startLine },
      ran: startRan,
      panes: panes(0),
      marks: [],
      links: [],
      note: startNote,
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
    const keyACell: CellRef = { pane: "key-a", cell: i };
    const keyBCell: CellRef = { pane: "key-b", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };

    if (inIndex >= 0) {
      const inLetter = capital(inIndex);
      const outIndex = encrypting
        ? (a * inIndex + b) % 26
        : (inverse * (((inIndex - b) % 26) + 26)) % 26;
      const outLetter = capital(outIndex);
      const worked = encrypting
        ? `(${a} \\times ${inIndex} + ${b}) \\bmod 26 = ${outIndex}`
        : `${inverse} \\times (${inIndex} - ${b}) \\bmod 26 = ${outIndex}`;
      const general = encrypting
        ? "c = (a p + b) \\bmod 26"
        : "p = a^{-1} (c - b) \\bmod 26";
      const note = encrypting
        ? `${inLetter} is plaintext letter ${inIndex}. Multiply by a = ${a} and add b = ${b}: (${a} x ${inIndex} + ${b}) mod 26 = ${outIndex}, which is ${outLetter}.`
        : `${inLetter} is ciphertext letter ${inIndex}. Subtract b = ${b}, then multiply by the inverse of a, ${inverse}: (${inverse} x (${inIndex} - ${b})) mod 26 = ${outIndex}, which is ${outLetter}.`;
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: keyACell, mark: "read" },
        { ref: keyBCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [
        { to: outCell, from: [inCell, keyACell, keyBCell], worked },
      ];
      steps.push({
        id: `${prefix}/c${position}`,
        line: {
          listing: AFFINE_LISTING_ID,
          id: encrypting ? "shift" : "unshift",
        },
        ran: encrypting ? ENCRYPT_LETTER_RAN : DECRYPT_LETTER_RAN,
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
        line: { listing: AFFINE_LISTING_ID, id: "pass-output" },
        ran: PASS_RAN,
        panes: panes(position),
        marks,
        links,
        note: `${characterName(ch)} is not a letter from A to Z. It passes through unchanged, and the key does not change.${doneSuffix}`,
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
