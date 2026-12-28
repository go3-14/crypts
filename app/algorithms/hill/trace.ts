// The Hill encrypt trace on the frozen envelope (app/trace/FORMAT.md). One step for the start, then one step per
// row of each block, so the picture can follow each row. The key is a
// shared grid of letters (A equal 0) with no links, because it never changes. The input and output are
// tapes of letters. The output tape is limited per step by `filled`. Each output letter links to the input
// letters that have a non-zero key entry for it, so one block's matrix product shows as links.
import {
  hillCheckKey,
  hillEncryptBlocks,
  HillKeyError,
  type HillKey,
} from "../../engine/hill";
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { HILL_LISTING_ID } from "./listing";

const ALPHABET_SIZE = 26;
// The letter X (index 23) pads an odd final block, as the engine does.
const PAD_INDEX = 23;

export interface HillTraceInput {
  text: string;
  // A 2 by 2 or 3 by 3 key. The trace refuses any key that hillCheckKey refuses, with a HillKeyError, and
  // never changes it.
  key: HillKey;
}

function mod26(n: number): number {
  return ((n % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

function letterOf(index: number): string {
  return String.fromCharCode(65 + index);
}

// The formula shown on a block step, with the first row's values as the worked example.
function formulaFor(links: readonly Link[]): {
  general: string;
  worked?: string;
} {
  const general = "\\mathbf{c} = K\\,\\mathbf{p} \\bmod 26";
  const worked = links[0]?.worked;
  return worked === undefined ? { general } : { general, worked };
}

// The letters of the text as indexes, with the same rules as the engine: ASCII letters only, case folded,
// every other character dropped.
function letterIndexesOf(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) out.push(code - 65);
    else if (code >= 97 && code <= 122) out.push(code - 97);
  }
  return out;
}

export function buildHillTrace(input: HillTraceInput): Trace {
  const check = hillCheckKey(input.key);
  if (!check.ok) throw new HillKeyError(check);
  const size = check.size;
  // A copy, so the trace never holds or changes the caller's key.
  const key: number[][] = input.key.map((row) => [...row]);
  const entry = (r: number, c: number): number => key[r]?.[c] ?? 0;

  // One step per block, so the text is capped at the player limit before it is blocked.
  const displayed = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT).join("");
  const plain = letterIndexesOf(displayed);
  while (plain.length % size !== 0) plain.push(PAD_INDEX);
  const blocks = plain.length / size;

  const cipher: number[] = plain.map(() => 0);
  for (let blk = 0; blk < blocks; blk += 1) {
    const start = blk * size;
    for (let r = 0; r < size; r += 1) {
      let sum = 0;
      for (let c = 0; c < size; c += 1) {
        sum += entry(r, c) * (plain[start + c] ?? 0);
      }
      cipher[start + r] = mod26(sum);
    }
  }

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  const cipherText = cipher.map(letterOf).join("");
  if (cipherText !== hillEncryptBlocks(displayed, key)) {
    throw new Error("hill trace diverges from engine");
  }

  const keyCells: string[] = [];
  for (let r = 0; r < size; r += 1) {
    for (let c = 0; c < size; c += 1) keyCells.push(letterOf(entry(r, c)));
  }
  const plainCells = plain.map(letterOf);
  const cipherCells = cipher.map(letterOf);

  const panes = (filled: number): Pane[] => [
    {
      kind: "grid",
      id: "key",
      label: "Key",
      role: "key",
      format: "char",
      rows: size,
      cols: size,
      order: "row",
      cells: keyCells,
    },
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
      id: "out",
      label: "Ciphertext",
      role: "cipher",
      format: "char",
      cells: cipherCells,
      filled,
    },
  ];

  const startNote =
    blocks === 0
      ? "Enter letters above. Other characters are dropped, and the last block is padded with X."
      : `Step 0: the determinant is ${check.determinant}, and gcd(${check.determinant}, 26) = 1, so the key has an inverse mod 26. No block has been processed. Press Step forward or Space to begin.`;

  const steps: Step[] = [
    {
      id: "enc/start",
      line: { listing: HILL_LISTING_ID, id: "check" },
      ran: ["check"],
      panes: panes(0),
      marks: [],
      links: [],
      note: startNote,
    },
  ];

  for (let blk = 0; blk < blocks; blk += 1) {
    const start = blk * size;
    const position = blk + 1;
    const inRefs: CellRef[] = [];
    for (let i = 0; i < size; i += 1) {
      inRefs.push({ pane: "in", cell: start + i });
    }
    const blockText = plain
      .slice(start, start + size)
      .map(letterOf)
      .join("");
    const outputText = cipher
      .slice(start, start + size)
      .map(letterOf)
      .join("");

    // One step per row of the block: the row reads the whole block and writes its output letter.
    for (let r = 0; r < size; r += 1) {
      const row = r + 1;
      const outRef: CellRef = { pane: "out", cell: start + r };
      const marks: Mark[] = [
        ...inRefs.map((ref): Mark => ({ ref, mark: "read" })),
        { ref: outRef, mark: "write" },
      ];
      const from = inRefs.filter((_, c) => mod26(entry(r, c)) !== 0);
      const terms = Array.from({ length: size }, (_, c) => {
        return `${entry(r, c)} \\times ${plain[start + c] ?? 0}`;
      }).join(" + ");
      const value = cipher[start + r] ?? 0;
      const worked = `(${terms}) \\bmod 26 = ${value}`;
      const links: Link[] = [{ to: outRef, from, worked }];
      const letter = letterOf(value);
      const lastRow = row === size;
      const doneSuffix =
        lastRow && position === blocks
          ? " Done. Every block has been processed."
          : "";
      const note = lastRow
        ? `Block ${position} of ${blocks}, row ${row} of ${size}: row ${row} gives ${letter}, so ${blockText} becomes ${outputText}.${doneSuffix}`
        : `Block ${position} of ${blocks}, row ${row} of ${size}: the block is ${blockText}, and row ${row} gives ${letter}.`;

      steps.push({
        id: `enc/b${position}/r${row}`,
        line: { listing: HILL_LISTING_ID, id: "multiply" },
        // The output line runs once per block, when the last row completes the vector. A row before that
        // has not output anything, so it does not mark the line.
        ran: lastRow ? ["loop", "multiply", "emit"] : ["loop", "multiply"],
        panes: panes(start + r + 1),
        marks,
        links,
        formula: formulaFor(links),
        note,
      });
    }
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
