import {
  AutokeyPrimerError,
  autokeyEncrypt,
  autokeyKeyStream,
  checkPrimer,
} from "../../engine/autokey";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf } from "../../engine/vigenere";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { AUTOKEY_LISTING_ID } from "./listing";

export interface AutokeyTraceInput {
  // Any text. Only its ASCII letters are encrypted, and the page says so.
  text: string;
  // 1 to 12 letters. A primer the engine refuses throws an AutokeyPrimerError.
  primer: string;
}

const EMPTY_NOTE =
  "Enter letters above to see the key stream. Only letters A to Z are encrypted. Other characters are removed before encryption.";

// Every listing line a letter step executes, in order, for the two kinds of key letter.
const PRIMER_RAN: readonly string[] = ["loop", "primer-part", "shift", "emit"];
const TEXT_RAN: readonly string[] = ["loop", "from-text", "shift", "emit"];

// The 0 to 25 value of a capital letter.
function valueOf(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

// The capital letter for a position from 0 to 25.
function capital(index: number): string {
  return String.fromCharCode(65 + index);
}

// The Autokey encrypt trace on the frozen envelope (app/trace/FORMAT.md). Three tapes: the key
// stream, the plaintext and the ciphertext. The key stream holds the primer first, then each
// plaintext letter in turn. A key letter after the primer appears at the step that uses it, and its
// link points back to the plaintext letter that gave it. The output is limited per step by `filled`,
// as in the affine trace.
export function buildAutokeyTrace(input: AutokeyTraceInput): Trace {
  const check = checkPrimer(input.primer);
  if (!check.ok) {
    throw new AutokeyPrimerError(check.reason, check.message);
  }
  const primer = check.primer;
  const k = primer.length;

  // One step per displayed letter, so the text is capped at the player limit.
  const plain = lettersOf(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const count = plain.length;
  const stream = autokeyKeyStream(primer, plain);
  const cipher = autokeyEncrypt(plain, primer);
  // A primer longer than the text shows only the letters the text uses.
  const primerShown = Math.min(k, count);

  const plainCells: string[] = Array.from(plain);
  const streamCells: string[] = Array.from(stream);
  const cipherCells: string[] = Array.from(cipher);

  // `position` is the number of letters processed so far. The key stream shows the primer from the
  // start, and each later key letter appears at the step that uses it.
  const panes = (position: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: "Plaintext",
      role: "plain",
      format: "char",
      cells: plainCells,
    },
    {
      kind: "tape",
      id: "key",
      label: "Key stream",
      role: "key",
      format: "char",
      cells: streamCells,
      filled: Math.max(primerShown, position),
    },
    {
      kind: "tape",
      id: "out",
      label: "Ciphertext",
      role: "cipher",
      format: "char",
      cells: cipherCells,
      filled: position,
    },
  ];

  const steps: Step[] = [
    {
      id: "enc/start",
      line: { listing: AUTOKEY_LISTING_ID, id: "init-primer" },
      ran: ["init-primer"],
      panes: panes(0),
      marks: [],
      links: [],
      note:
        count === 0
          ? EMPTY_NOTE
          : `Step 0: the key stream starts with the primer ${primer}${
              count < k
                ? `, of which only the first ${count} letters are used, because the text is shorter`
                : ""
            }. No letter has been processed. Press Step forward or Space to begin.`,
    },
  ];

  for (let i = 0; i < count; i++) {
    const position = i + 1;
    const doneSuffix =
      position === count ? " Done. The last letter has been processed." : "";
    const fromText = i >= k;

    const pIndex = valueOf(plain.charAt(i));
    const kIndex = valueOf(stream.charAt(i));
    const cIndex = (pIndex + kIndex) % 26;
    // The trace must agree with the engine. A divergence is a bug, never a display issue.
    if (capital(cIndex) !== cipher.charAt(i)) {
      throw new Error("autokey trace diverges from engine");
    }

    const inCell: CellRef = { pane: "in", cell: i };
    const keyCell: CellRef = { pane: "key", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };

    const worked = `(${pIndex} + ${kIndex}) \\bmod 26 = ${cIndex}`;
    const marks: Mark[] = [
      { ref: inCell, mark: "read" },
      { ref: keyCell, mark: fromText ? "write" : "read" },
      { ref: outCell, mark: "write" },
    ];

    const links: Link[] = [];
    let keyText: string;
    if (fromText) {
      // Key letter i is the plaintext letter k places earlier, so both links start there.
      const sourceCell: CellRef = { pane: "in", cell: i - k };
      const sourceNumber = i - k + 1;
      keyText = `Key letter ${position} is plaintext letter ${sourceNumber}, which is ${capital(kIndex)}.`;
      links.push({
        to: keyCell,
        from: [sourceCell],
        worked: `key letter ${position} is plaintext letter ${sourceNumber}`,
      });
      links.push({ to: outCell, from: [inCell, sourceCell], worked });
    } else {
      keyText = `Key letter ${position} is primer letter ${position}, which is ${capital(kIndex)}.`;
      links.push({ to: outCell, from: [inCell, keyCell], worked });
    }

    const note = `${capital(pIndex)} is plaintext letter ${position} of ${count}. ${keyText} Add: (${pIndex} + ${kIndex}) mod 26 = ${cIndex}, which is ${capital(cIndex)}.${doneSuffix}`;

    steps.push({
      id: `enc/c${position}`,
      line: { listing: AUTOKEY_LISTING_ID, id: "shift" },
      ran: fromText ? TEXT_RAN : PRIMER_RAN,
      panes: panes(position),
      marks,
      links,
      formula: { general: "c_i = (p_i + K_i) \\bmod 26", worked },
      note,
    });
  }

  return arrayTrace(steps, [
    {
      id: "enc",
      title: "Encrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
