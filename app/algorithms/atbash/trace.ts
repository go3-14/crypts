import { atbash } from "../../engine/affine";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { characterName } from "../../trace/cellText";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { ATBASH_LISTING_ID } from "./listing";

export interface AtbashTraceInput {
  mode: "encrypt" | "decrypt";
  text: string;
}

const EMPTY_NOTE =
  "Enter ciphertext or plaintext above. Letters A to Z are mirrored. Other characters pass through unchanged.";

// Every listing line a letter step executes, in order. Both modes share it.
const LETTER_RAN: readonly string[] = ["loop", "test", "reflect", "emit"];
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

// The Atbash trace on the frozen envelope (app/trace/FORMAT.md). There is no key, so the key tape has no
// letters: its one label reads "Fixed rule", as the UI-SPEC asks, and the cells stay empty. A text in each
// cell would not fit a 36px cell, so the label sits beside the row (plan 03-13, wave 3 note). Each output
// letter is the mirror of its input letter, 25 minus its index, and the engine's atbash makes every output.
export function buildAtbashTrace(input: AtbashTraceInput): Trace {
  const encrypting = input.mode === "encrypt";
  const prefix = encrypting ? "enc" : "dec";

  // One step per displayed character, so the text is capped at the player limit.
  const chars = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const displayed = chars.join("");
  const count = chars.length;

  const inputCells: string[] = chars;
  const keyCells: string[] = chars.map(() => "");
  const outputCells: string[] = chars.map((ch) => atbash(ch));

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  if (outputCells.join("") !== atbash(displayed)) {
    throw new Error("atbash trace diverges from engine");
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
      label: "Fixed rule",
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

  const startNote =
    count === 0
      ? EMPTY_NOTE
      : encrypting
        ? "Step 0: the mirror is a fixed rule, so there is no key to check. No letter has been processed. Press Step forward or Space to begin."
        : "Step 0: decryption uses the same mirror, so there is no key to check. No letter has been processed. Press Step forward or Space to begin.";

  const steps: Step[] = [
    {
      id: `${prefix}/start`,
      // Step 0 stands on the loop header before the first character, so that line is the one it ran.
      line: { listing: ATBASH_LISTING_ID, id: "loop" },
      ran: ["loop"],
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
    const outCell: CellRef = { pane: "out", cell: i };

    if (inIndex >= 0) {
      const inLetter = capital(inIndex);
      const outIndex = 25 - inIndex;
      const outLetter = capital(outIndex);
      const worked = `25 - ${inIndex} = ${outIndex}`;
      const general = encrypting ? "c = 25 - p" : "p = 25 - c";
      const note = encrypting
        ? `${inLetter} is plaintext letter ${inIndex}. Its mirror is 25 - ${inIndex} = ${outIndex}, which is ${outLetter}.`
        : `${inLetter} is ciphertext letter ${inIndex}. Its mirror is 25 - ${inIndex} = ${outIndex}, which is ${outLetter}. Applying the mirror again gives 25 - ${outIndex} = ${inIndex}, the letter you started with.`;
      const marks: Mark[] = [
        { ref: inCell, mark: "read" },
        { ref: outCell, mark: "write" },
      ];
      const links: Link[] = [{ to: outCell, from: [inCell], worked }];
      steps.push({
        id: `${prefix}/c${position}`,
        line: { listing: ATBASH_LISTING_ID, id: "reflect" },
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
        line: { listing: ATBASH_LISTING_ID, id: "pass-output" },
        ran: PASS_RAN,
        panes: panes(position),
        marks,
        links,
        note: `${characterName(ch)} is not a letter from A to Z. It passes through unchanged.${doneSuffix}`,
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
