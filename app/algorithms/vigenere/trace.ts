import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { checkKey, decrypt, encrypt } from "../../engine/vigenere";
import { characterName } from "../../trace/cellText";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { VIGENERE_LISTING_ID } from "./listing";

export interface VigenereTraceInput {
  mode: "encrypt" | "decrypt";
  text: string;
  key: string;
  // Reserved for later variants. Phase 1 defines none.
  variants?: Record<string, never>;
}

const EMPTY_NOTE =
  "Enter ciphertext or plaintext above. Letters A to Z are analysed. Other characters pass through unchanged.";
const START_NOTE =
  "Step 0: no letter has been processed. Press Step forward or Space to begin.";

// Every listing line a letter step executes, in order.
const LETTER_RAN: readonly string[] = [
  "loop",
  "test",
  "key",
  "shift",
  "emit",
  "advance",
];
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

interface LetterWork {
  inIndex: number;
  keyIndex: number;
  keyLetter: string;
  outIndex: number;
}

export function buildVigenereTrace(input: VigenereTraceInput): Trace {
  const checked = checkKey(input.key);
  if (!checked.ok) {
    throw new RangeError(`Invalid key: ${checked.error.code}`);
  }
  const key = checked.key;
  const encrypting = input.mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";

  // One step per displayed character, so the text is capped at the player limit.
  const chars = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const displayed = chars.join("");
  const count = chars.length;

  // Tapes shared by every step. The output tape is limited per step by `filled`.
  const inputCells: string[] = chars;
  const keyCells: string[] = [];
  const outputCells: string[] = [];
  const work: (LetterWork | null)[] = [];

  let j = 0;
  for (let i = 0; i < count; i++) {
    const ch = chars[i] ?? "";
    const inIndex = letterIndex(ch);
    if (inIndex < 0) {
      keyCells.push("");
      outputCells.push(ch);
      work.push(null);
      continue;
    }
    const keyLetter = key.charAt(j % key.length);
    const keyIndex = keyLetter.charCodeAt(0) - 65;
    const outIndex = encrypting
      ? (inIndex + keyIndex) % 26
      : (inIndex - keyIndex + 26) % 26;
    keyCells.push(keyLetter);
    outputCells.push(String.fromCharCode(65 + outIndex));
    work.push({ inIndex, keyIndex, keyLetter, outIndex });
    j += 1;
  }

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  const expected = encrypting
    ? encrypt(displayed, key)
    : decrypt(displayed, key);
  if (outputCells.join("") !== expected) {
    throw new Error("vigenere trace diverges from engine");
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
      label: "Key",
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
      line: { listing: VIGENERE_LISTING_ID, id: "init-j" },
      ran: ["init-m", "init-j"],
      panes: panes(0),
      marks: [],
      links: [],
      note: count === 0 ? EMPTY_NOTE : START_NOTE,
    },
  ];

  const lastIsLetter = count > 0 && work[count - 1] !== null;

  for (let i = 0; i < count; i++) {
    const ch = chars[i] ?? "";
    const w = work[i] ?? null;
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

    if (w !== null) {
      const inLetter = String.fromCharCode(65 + w.inIndex);
      const outLetter = String.fromCharCode(65 + w.outIndex);
      const keyLetter = w.keyLetter;
      const worked = encrypting
        ? `(${w.inIndex} + ${w.keyIndex}) \\bmod 26 = ${w.outIndex}`
        : `(${w.inIndex} - ${w.keyIndex}) \\bmod 26 = ${w.outIndex}`;
      const general = encrypting
        ? "c = (p + k) \\bmod 26"
        : "p = (c - k) \\bmod 26";
      const note = encrypting
        ? `${inLetter} is plaintext letter ${w.inIndex}. The key letter at this position is ${keyLetter} (${w.keyIndex}). The ciphertext is (${w.inIndex} + ${w.keyIndex}) mod 26 = ${w.outIndex}, which is ${outLetter}.`
        : `${inLetter} is ciphertext letter ${w.inIndex}. The key letter at this position is ${keyLetter} (${w.keyIndex}). The plaintext is (${w.inIndex} - ${w.keyIndex}) mod 26 = ${w.outIndex}, which is ${outLetter}.`;
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: keyCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [{ to: outCell, from: [inCell, keyCell], worked }];
      steps.push({
        id: `${prefix}/c${position}`,
        line: { listing: VIGENERE_LISTING_ID, id: "shift" },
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
        line: { listing: VIGENERE_LISTING_ID, id: "pass-output" },
        ran: PASS_RAN,
        panes: panes(position),
        marks,
        links,
        note: `${characterName(ch)} is not a letter from A to Z. It passes through unchanged, and the key does not advance.${doneSuffix}`,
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
