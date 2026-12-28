// The Playfair encrypt trace on the frozen envelope (app/trace/FORMAT.md). One grid pane holds the key
// square, and two tapes hold the prepared plaintext and the ciphertext. Each step encrypts one digram, and
// each output letter is linked to the input letter pair and to the square cell that produced it.
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import {
  playfairEncrypt,
  playfairPairRule,
  playfairPrepare,
  playfairSquare,
} from "../../engine/playfair";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { PLAYFAIR_LISTING_ID } from "./listing";

export interface PlayfairTraceInput {
  text: string;
  keyword: string;
}

// The three rule words and the sentences the UI-SPEC gives for them.
const RULE_WORDS = {
  row: "Same row",
  column: "Same column",
  rectangle: "Rectangle",
} as const;

const RULE_SENTENCES = {
  row: "Each letter moves one place to the right, and the square wraps at its edge.",
  column: "Each letter moves one place down, and the square wraps at its edge.",
  rectangle:
    "Each letter takes the letter in its own row, in the other letter's column.",
} as const;

// Lines a pair step executes, in order. The main line is the rule line.
const PAIR_RAN: readonly string[] = ["loop", "rule", "shift", "emit"];

type RuleKind = keyof typeof RULE_WORDS;

// The rule for a pair of positions in the square. Same row, then same column, otherwise a rectangle.
function ruleKind(a: number, b: number): RuleKind {
  if (Math.floor(a / 5) === Math.floor(b / 5)) return "row";
  if (a % 5 === b % 5) return "column";
  return "rectangle";
}

// Builds the encrypt trace for a plaintext and a keyword. The keyword is checked by the engine first, so a
// keyword with a non-letter throws its PlayfairError and no trace is built.
export function buildPlayfairTrace(input: PlayfairTraceInput): Trace {
  const square = playfairSquare(input.keyword);
  // The player shows at most PLAYER_CHAR_LIMIT characters, as the other pages do.
  const text = Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT).join("");
  const digrams = playfairPrepare(text);
  const outputs = digrams.map((pair) => playfairPairRule(square, pair, true));

  // The trace must agree with the engine. A divergence is a bug, never a display issue.
  if (outputs.join("") !== playfairEncrypt(text, input.keyword)) {
    throw new Error("playfair trace diverges from engine");
  }

  const inputCells = digrams.join("").split("");
  const outputCells = outputs.join("").split("");

  const panes = (filled: number): Pane[] => [
    {
      kind: "grid",
      id: "square",
      label: "Key square",
      role: "key",
      format: "char",
      rows: 5,
      cols: 5,
      order: "row",
      cells: square,
    },
    {
      kind: "tape",
      id: "in",
      label: "Plaintext digrams",
      role: "plain",
      format: "char",
      cells: inputCells,
    },
    {
      kind: "tape",
      id: "out",
      label: "Ciphertext",
      role: "cipher",
      format: "char",
      cells: outputCells,
      filled,
    },
  ];

  const steps: Step[] = [
    {
      id: "enc/start",
      line: { listing: PLAYFAIR_LISTING_ID, id: "prepare" },
      ran: ["build", "prepare"],
      panes: panes(0),
      marks: [],
      links: [],
      note:
        digrams.length === 0
          ? "Enter text above. The square is made from the keyword. Letters A to Z are used."
          : "Step 0: the square is made from the keyword. The text is split into pairs. No pair has been encrypted yet. Press Step forward or Space to begin.",
    },
  ];

  digrams.forEach((pair, index) => {
    const first = pair.charAt(0);
    const second = pair.charAt(1);
    const a = square.indexOf(first);
    const b = square.indexOf(second);
    const out1 = outputs[index]?.charAt(0) ?? "";
    const out2 = outputs[index]?.charAt(1) ?? "";
    const kind = ruleKind(a, b);
    const outCell1: CellRef = { pane: "out", cell: index * 2 };
    const outCell2: CellRef = { pane: "out", cell: index * 2 + 1 };
    const inCell1: CellRef = { pane: "in", cell: index * 2 };
    const inCell2: CellRef = { pane: "in", cell: index * 2 + 1 };
    const sourceCell1: CellRef = { pane: "square", cell: square.indexOf(out1) };
    const sourceCell2: CellRef = { pane: "square", cell: square.indexOf(out2) };
    const worked = `${first}${second} is ${RULE_WORDS[kind].toLowerCase()}: ${out1}${out2}`;
    const links: Link[] = [
      {
        to: outCell1,
        from: [inCell1, inCell2, sourceCell1],
        worked,
      },
      {
        to: outCell2,
        from: [inCell1, inCell2, sourceCell2],
        worked,
      },
    ];
    const marks: Mark[] = [
      { ref: inCell1, mark: "read" },
      { ref: inCell2, mark: "read" },
      { ref: { pane: "square", cell: a }, mark: "read" },
      { ref: { pane: "square", cell: b }, mark: "read" },
      { ref: outCell1, mark: "write" },
      { ref: outCell2, mark: "write" },
    ];
    const isLast = index === digrams.length - 1;
    steps.push({
      id: `enc/p${index + 1}`,
      line: { listing: PLAYFAIR_LISTING_ID, id: "rule" },
      ran: PAIR_RAN,
      panes: panes((index + 1) * 2),
      marks,
      links,
      formula: {
        general: "c_1 c_2 = \\text{rule}(p_1, p_2)",
        // Words go in \text so the spaces survive the maths renderer ("IT is rectangle: DN").
        worked: `\\text{${worked}}`,
      },
      note: `${first}${second} is ${RULE_WORDS[kind].toLowerCase()}. ${RULE_SENTENCES[kind]} Output ${out1}${out2}.${isLast ? " Done. The last pair has been processed." : ""}`,
    });
  });

  return arrayTrace(steps, [
    {
      id: "enc",
      title: "Encrypt",
      start: 0,
      length: steps.length,
    },
  ]);
}
