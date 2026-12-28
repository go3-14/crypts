// The Hill picture for one trace step. Everything the picture shows comes from the step's panes and marks: the key
// grid, the block the step reads, how many output letters of that block are written, and the row the step computes.
// No DOM and no React, so the same reading serves the player and the tests.
import type { HillKey } from "../../engine/hill";
import type { Step } from "../../trace/types";

export interface HillStepPicture {
  // The key of the trace, row by row.
  matrix: HillKey;
  // The block the step is on, as letters: the first block at the start, then the block the row reads.
  block: string;
  // How many letters of this block are written by this step (0 at the start, the row number on a row step).
  filled: number;
  // The row the step computes (0 to size minus 1), or null at the start.
  activeRow: number | null;
}

// The index of a key letter, 0 to 25. A cell that is not a letter reads as A.
function letterIndex(cell: unknown): number {
  return typeof cell === "string" ? cell.charCodeAt(0) - 65 : 0;
}

// The picture of a step, or null when the step has no key grid and tapes (the trace is not a Hill trace).
export function hillPictureOf(step: Step): HillStepPicture | null {
  const keyPane = step.panes.find((pane) => pane.id === "key");
  const inPane = step.panes.find((pane) => pane.id === "in");
  const outPane = step.panes.find((pane) => pane.id === "out");
  if (
    keyPane === undefined ||
    keyPane.kind !== "grid" ||
    inPane === undefined ||
    inPane.kind !== "tape" ||
    outPane === undefined ||
    outPane.kind !== "tape"
  ) {
    return null;
  }
  const size = keyPane.rows;
  const matrix: HillKey = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) =>
      letterIndex(keyPane.cells[r * size + c]),
    ),
  );
  const reads: number[] = [];
  const writes: number[] = [];
  for (const mark of step.marks) {
    if (typeof mark.ref.cell !== "number") continue;
    if (mark.mark === "read") reads.push(mark.ref.cell);
    if (mark.mark === "write") writes.push(mark.ref.cell);
  }
  const blockStart = reads.length > 0 ? Math.min(...reads) : 0;
  const block = inPane.cells.slice(blockStart, blockStart + size).join("");
  const written = (outPane.filled ?? 0) - blockStart;
  const filled = Math.min(size, Math.max(0, written));
  const activeRow =
    writes.length === 1 && writes[0] !== undefined
      ? writes[0] - blockStart
      : null;
  return { matrix, block, filled, activeRow };
}
