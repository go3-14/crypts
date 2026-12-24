import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  decryptSubstitution,
  encryptSubstitution,
  inverseKey,
  SubstitutionKeyError,
  validateKey,
} from "../../engine/substitution";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { SUBSTITUTION_LISTING_ID } from "./listing";

export interface SubstitutionTraceInput {
  mode: "encrypt" | "decrypt";
  text: string;
  // A rearrangement of A to Z. A key that is not one is refused with a SubstitutionKeyError, and the
  // trace is never built from a repaired key.
  key: string;
}

const EMPTY_NOTE =
  "Enter ciphertext or plaintext above. Letters A to Z are mapped through the key. Other characters pass through unchanged.";

// The start step builds the lookup table. Encrypt uses the key as it is. Decrypt builds the inverse
// first, so the table is the cipher letter for each plaintext letter, read the other way.
const START_NOTE_ENCRYPT =
  "Step 0: the key is the cipher letter for each of A to Z. Press Step forward or Space to begin.";
const START_NOTE_DECRYPT =
  "Step 0: the inverse key gives the plaintext letter for each cipher letter. Press Step forward or Space to begin.";

// Every listing line a letter step executes, in order.
const LETTER_RAN: readonly string[] = ["check-key", "map", "emit"];
// Every listing line a passed-through step executes. The check line outputs the character unchanged.
const PASS_RAN: readonly string[] = ["check-key"];

const CODE_A = 65;

// 0 to 25 for an ASCII letter, folded to capitals, otherwise -1. Never String.prototype.toUpperCase:
// it changes length for some accented letters.
function letterIndex(ch: string): number {
  const code = ch.codePointAt(0) ?? -1;
  if (code >= 97 && code <= 122) return code - 97;
  if (code >= CODE_A && code <= 90) return code - CODE_A;
  return -1;
}

// The capital letter for a position from 0 to 25.
function capital(index: number): string {
  return String.fromCharCode(CODE_A + index);
}

// The mapped character, in the case of the input character.
function matchCase(input: string, mapped: string): string {
  const code = input.codePointAt(0) ?? 0;
  return code >= 97 && code <= 122 ? mapped.toLowerCase() : mapped;
}

// The substitution trace on the frozen envelope (app/trace/FORMAT.md). The key pane is a constant
// tape of 26 letters that every step shares, so it needs no link. The input tape is shared too. The
// output tape is limited per step by `filled`, and each letter step links its output cell to the
// input cell and to the key cell it read.
export function buildSubstitutionTrace(input: SubstitutionTraceInput): Trace {
  const check = validateKey(input.key);
  if (!check.valid) {
    throw new SubstitutionKeyError(check);
  }
  const key = check.key;
  const encrypting = input.mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";

  // The table is indexed by the letter position of the input, in both modes. Encrypt reads the key
  // by plaintext letter, and decrypt reads the inverse by cipher letter.
  const table = encrypting ? key : inverseKey(key);
  const tableCells: string[] = Array.from(table);

  // One step per displayed character, so the text is capped at the player limit.
  const chars = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const displayed = chars.join("");
  const count = chars.length;

  const inputCells: string[] = chars;
  const outputCells: string[] = chars.map((ch) => {
    const index = letterIndex(ch);
    return index < 0 ? ch : matchCase(ch, table.charAt(index));
  });

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  const expected = encrypting
    ? encryptSubstitution(displayed, key)
    : decryptSubstitution(displayed, key);
  if (outputCells.join("") !== expected) {
    throw new Error("substitution trace diverges from engine");
  }

  const panes = (filled: number): Pane[] => [
    {
      kind: "tape",
      id: "key",
      label: encrypting ? "Cipher alphabet" : "Inverse key",
      role: "key",
      format: "char",
      cells: tableCells,
    },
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
      line: { listing: SUBSTITUTION_LISTING_ID, id: "init-key" },
      ran: ["init-key"],
      panes: panes(0),
      marks: [],
      links: [],
      note:
        count === 0
          ? EMPTY_NOTE
          : encrypting
            ? START_NOTE_ENCRYPT
            : START_NOTE_DECRYPT,
    },
  ];

  const lastIsLetter = count > 0 && letterIndex(chars[count - 1] ?? "") >= 0;

  for (let i = 0; i < count; i++) {
    const ch = chars[i] ?? "";
    const index = letterIndex(ch);
    const position = i + 1;
    const isLast = position === count;
    const doneSuffix = isLast
      ? lastIsLetter
        ? " Done. The last letter has been processed."
        : " Done. The last character has been processed."
      : "";

    const inCell: CellRef = { pane: "in", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };

    if (index >= 0) {
      const keyCell: CellRef = { pane: "key", cell: index };
      const inLetter = capital(index);
      const outChar = outputCells[i] ?? "";
      const outLetter = table.charAt(index);
      const worked = encrypting
        ? `key[${inLetter}] = ${outLetter}`
        : `inv[${inLetter}] = ${outLetter}`;
      const general = encrypting ? "c = key[p]" : "p = inv[c]";
      const note = encrypting
        ? `Plaintext ${inLetter} takes the cipher letter ${outLetter} from the key, so ${ch} becomes ${outChar}.`
        : `Ciphertext ${inLetter} takes the plaintext letter ${outLetter} from the inverse key, so ${ch} becomes ${outChar}.`;
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: keyCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [{ to: outCell, from: [inCell, keyCell], worked }];
      steps.push({
        id: `${prefix}/c${position}`,
        line: { listing: SUBSTITUTION_LISTING_ID, id: "map" },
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
        line: { listing: SUBSTITUTION_LISTING_ID, id: "check-key" },
        ran: PASS_RAN,
        panes: panes(position),
        marks,
        links,
        note: `${ch} is not a letter from A to Z. It passes through unchanged, and the key does not change.${doneSuffix}`,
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
