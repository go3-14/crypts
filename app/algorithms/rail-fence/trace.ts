// The rail fence encrypt trace on the frozen envelope (app/trace/FORMAT.md). It uses only grid and tape
// panes. The grid has one row per rail and one column per letter, in row order, and its cells are empty
// until a letter is put on its rail.
//
// Steps: one start step, one step per letter that puts the letter on its rail (in text order), then one
// step per output letter that reads the rails from rail 1 to the last rail. Each placing step links the
// input letter to its grid cell, and each reading step links the grid cell to the output tape.
import { PLAYER_CHAR_LIMIT } from "../../engine/limits";
import { railEncrypt, railGrid } from "../../engine/railfence";
import { lettersOf } from "../../engine/vigenere";
import { arrayTrace } from "../../trace/index";
import type { CellRef, Link, Mark, Pane, Step, Trace } from "../../trace/types";
import { RAIL_LISTING_ID } from "./listing";

export interface RailTraceInput {
  text: string;
  // A whole number from 2 to 10. The trace refuses any other count with a RailCountError, as the engine does.
  rails: number;
}

const CHECK_RAN: readonly string[] = ["check"];
const PLACE_RAN: readonly string[] = ["loop", "place"];
const READ_RAN: readonly string[] = ["read", "emit"];

export function buildRailTrace(input: RailTraceInput): Trace {
  // Letters only, capped at the player limit. Each letter is one step, as on the other pages.
  const letters = Array.from(lettersOf(input.text)).slice(0, PLAYER_CHAR_LIMIT);
  const text = letters.join("");
  const rails = input.rails;
  const count = letters.length;

  // The engine refuses a bad count before any work. The trace must agree with it.
  const expected = railEncrypt(text, rails);
  // A grid needs at least one column, so an empty text has no steps. The page shows its empty note instead.
  if (count === 0) {
    return arrayTrace([], []);
  }
  const grid = railGrid(text, rails);

  // The rail of each letter, read from the engine's grid.
  const railOfLetter: number[] = [];
  for (let k = 0; k < count; k++) {
    let found = -1;
    for (let r = 0; r < rails; r++) {
      if ((grid[r]?.[k] ?? null) !== null) {
        found = r;
        break;
      }
    }
    railOfLetter.push(found);
  }

  // The order the rails are read in: rail by rail from the top, left to right along each rail.
  const readOrder: number[] = [];
  for (let r = 0; r < rails; r++) {
    for (let k = 0; k < count; k++) {
      if (railOfLetter[k] === r) readOrder.push(k);
    }
  }
  const outputCells = readOrder.map((k) => letters[k] ?? "");
  if (outputCells.join("") !== expected) {
    throw new Error("rail fence trace diverges from engine");
  }

  const railLabels = Array.from({ length: rails }, (_, r) => `Rail ${r + 1}`);
  const cellOf = (r: number, k: number): number => r * count + k;

  // The grid with the letters 0 to placed - 1 on their rails. The rest are empty.
  const gridCells = (placed: number): (string | null)[] => {
    const cells: (string | null)[] = new Array<string | null>(
      rails * count,
    ).fill(null);
    for (let k = 0; k < placed; k++) {
      const r = railOfLetter[k] ?? 0;
      cells[cellOf(r, k)] = letters[k] ?? null;
    }
    return cells;
  };

  const panes = (placed: number, filled: number): Pane[] => [
    {
      kind: "tape",
      id: "in",
      label: "Plaintext",
      role: "plain",
      format: "char",
      cells: letters,
    },
    {
      kind: "grid",
      id: "grid",
      label: "Zigzag",
      role: "state",
      format: "char",
      rows: rails,
      cols: count,
      order: "row",
      cells: gridCells(placed),
      rowLabels: railLabels,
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
      line: { listing: RAIL_LISTING_ID, id: "check" },
      ran: CHECK_RAN,
      panes: panes(0, 0),
      marks: [],
      links: [],
      note: `The rail count is ${rails}, so the zigzag has ${rails} rows and ${count} columns. No letter is on a rail yet. Press Step forward or Space to begin.`,
    },
  ];

  // Placing steps, in text order.
  for (let k = 0; k < count; k++) {
    const inCell: CellRef = { pane: "in", cell: k };
    const r = railOfLetter[k] ?? 0;
    const gridCell: CellRef = { pane: "grid", cell: cellOf(r, k) };
    const marks: Mark[] = [
      { ref: inCell, mark: "read" },
      { ref: gridCell, mark: "write" },
    ];
    const links: Link[] = [{ to: gridCell, from: [inCell] }];
    steps.push({
      id: `enc/z${k + 1}`,
      line: { listing: RAIL_LISTING_ID, id: "place" },
      ran: PLACE_RAN,
      panes: panes(k + 1, 0),
      marks,
      links,
      note: `${letters[k] ?? ""} is letter ${k + 1} of ${count}. It goes on rail ${r + 1}, in column ${k + 1}.`,
    });
  }

  // Reading steps, rail by rail.
  readOrder.forEach((k, j) => {
    const r = railOfLetter[k] ?? 0;
    const gridCell: CellRef = { pane: "grid", cell: cellOf(r, k) };
    const outCell: CellRef = { pane: "out", cell: j };
    const marks: Mark[] = [
      { ref: gridCell, mark: "read" },
      { ref: outCell, mark: "write" },
    ];
    const links: Link[] = [{ to: outCell, from: [gridCell] }];
    const done = j === count - 1 ? " Done. Every letter has been read." : "";
    steps.push({
      id: `enc/r${j + 1}`,
      line: { listing: RAIL_LISTING_ID, id: "emit" },
      ran: READ_RAN,
      panes: panes(count, j + 1),
      marks,
      links,
      note: `Rail ${r + 1}, column ${k + 1}: output ${letters[k] ?? ""}. ${j + 1} of ${count} letters are read.${done}`,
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
