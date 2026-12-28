import {
  AutokeyPrimerError,
  autokeyDecrypt,
  autokeyKeyStream,
  checkPrimer,
} from "../../engine/autokey";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { lettersOf } from "../../engine/vigenere";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { AUTOKEY_LISTING_ID } from "./listing";

export interface AutokeyDecryptTraceInput {
  // The ciphertext. Only its ASCII letters are decrypted, as in the encrypt trace.
  text: string;
  // 1 to 12 letters. A primer the engine refuses throws an AutokeyPrimerError.
  primer: string;
}

const EMPTY_NOTE =
  "Enter letters above to see the key stream. Only letters A to Z are decrypted. Other characters are removed before decryption.";

const PRIMER_RAN: readonly string[] = ["loop", "primer-part", "shift", "emit"];
const TEXT_RAN: readonly string[] = ["loop", "from-text", "shift", "emit"];

function valueOf(letter: string): number {
  return letter.charCodeAt(0) - 65;
}

function capital(index: number): string {
  return String.fromCharCode(65 + index);
}

// The Autokey decrypt trace on the frozen envelope (app/trace/FORMAT.md). Three tapes: the ciphertext
// (in), the key stream (key) and the recovered plaintext (out). Each recovered letter joins the key
// k places later, so the key row fills as the learner reads. A key letter after the primer is the
// recovered letter k places earlier, and its link points back to that output cell.
export function buildAutokeyDecryptTrace(
  input: AutokeyDecryptTraceInput,
): Trace {
  const check = checkPrimer(input.primer);
  if (!check.ok) {
    throw new AutokeyPrimerError(check.reason, check.message);
  }
  const primer = check.primer;
  const k = primer.length;
  const cipher = lettersOf(input.text).slice(0, PLAYER_CHAR_LIMIT);
  const count = cipher.length;
  const plain = autokeyDecrypt(cipher, primer);
  const stream = autokeyKeyStream(primer, plain);
  const primerShown = Math.min(k, count);
  const cipherCells: string[] = Array.from(cipher);
  const plainCells: string[] = Array.from(plain);
  const streamCells: string[] = Array.from(stream);

  // Key cells filled after `position` letters: the primer, then one key letter per recovered letter.
  const panes = (position: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: "Ciphertext",
      role: "cipher",
      format: "char",
      cells: cipherCells,
    },
    {
      kind: "tape",
      id: "key",
      label: "Key stream",
      role: "key",
      format: "char",
      cells: streamCells,
      filled: Math.min(count, Math.max(primerShown, k + position)),
    },
    {
      kind: "tape",
      id: "out",
      label: "Plaintext",
      role: "plain",
      format: "char",
      cells: plainCells,
      filled: position,
    },
  ];

  const steps: Step[] = [
    {
      id: "dec/start",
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
            }. No letter has been recovered. Press Step forward or Space to begin.`,
    },
  ];

  for (let i = 0; i < count; i++) {
    const position = i + 1;
    const doneSuffix =
      position === count ? " Done. The last letter has been recovered." : "";
    const fromText = i >= k;

    const cIndex = valueOf(cipher.charAt(i));
    const kIndex = valueOf(stream.charAt(i));
    const pIndex = (cIndex - kIndex + 26) % 26;
    // The trace must agree with the engine. A divergence is a bug, never a display issue.
    if (capital(pIndex) !== plain.charAt(i)) {
      throw new Error("autokey decrypt trace diverges from engine");
    }

    const inCell: CellRef = { pane: "in", cell: i };
    const keyCell: CellRef = { pane: "key", cell: i };
    const outCell: CellRef = { pane: "out", cell: i };

    const worked = `(${cIndex} - ${kIndex}) \\bmod 26 = ${pIndex}`;
    const marks: Mark[] = [
      { ref: inCell, mark: "read" },
      { ref: keyCell, mark: "read" },
      { ref: outCell, mark: "write" },
    ];

    const links: Link[] = [];
    let keyText: string;
    if (fromText) {
      // Key letter i is the recovered letter k places earlier, so the link starts at that output cell.
      const sourceCell: CellRef = { pane: "out", cell: i - k };
      const sourceNumber = i - k + 1;
      keyText = `Key letter ${position} is plaintext letter ${sourceNumber}, which is ${capital(kIndex)}.`;
      links.push({
        to: keyCell,
        from: [sourceCell],
        worked: `key letter ${position} is plaintext letter ${sourceNumber}`,
      });
      links.push({ to: outCell, from: [inCell, keyCell], worked });
    } else {
      keyText = `Key letter ${position} is primer letter ${position}, which is ${capital(kIndex)}.`;
      links.push({ to: outCell, from: [inCell, keyCell], worked });
    }

    const joins =
      position + k <= count
        ? ` ${capital(pIndex)} joins the key as key letter ${position + k}.`
        : "";
    const note = `${capital(cIndex)} is ciphertext letter ${position} of ${count}. ${keyText} Subtract: (${cIndex} - ${kIndex}) mod 26 = ${pIndex}, which is ${capital(pIndex)}.${joins}${doneSuffix}`;

    steps.push({
      id: `dec/c${position}`,
      line: { listing: AUTOKEY_LISTING_ID, id: "shift" },
      ran: fromText ? TEXT_RAN : PRIMER_RAN,
      panes: panes(position),
      marks,
      links,
      formula: { general: "p_i = (c_i - K_i) \\bmod 26", worked },
      note,
    });
  }

  return arrayTrace(steps, [
    {
      id: "dec",
      title: "Decrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
