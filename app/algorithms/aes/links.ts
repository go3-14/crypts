import type { CellRef } from "../../trace/types";

// Pane ids of the AES traces. Later plans read these ids, so they are named here once.
// "before" holds the state an operation starts from. It changes only at an operation boundary.
// "after" holds the state as the step leaves it. In byte mode it is partly new, with the bytes the
// operation has not reached still at their input values.
// "key" holds every round key as bytes, the same array in every step, so it is a constant pane.
export const BEFORE_PANE = "before";
export const AFTER_PANE = "after";
export const KEY_PANE = "key";

function checkIndex(value: number, limit: number, name: string): void {
  if (!Number.isInteger(value) || value < 0 || value >= limit) {
    throw new RangeError(`${name} must be 0 to ${limit - 1}, found ${value}`);
  }
}

// The cell of the previous step that holds one state byte. The after pane is the default. The
// before pane is the operation input, which ShiftRows reads inside one operation (see trace.ts).
export function byteSource(
  index: number,
  pane: typeof BEFORE_PANE | typeof AFTER_PANE = AFTER_PANE,
): CellRef {
  checkIndex(index, 16, "state index");
  return { pane, cell: index };
}

// The four bytes of one state column in the previous step's after pane. MixColumns writes each of its
// output bytes from all four, so every output byte of the column links to these four cells.
export function mixColumnSources(column: number): CellRef[] {
  checkIndex(column, 4, "column");
  return [0, 1, 2, 3].map((row) => ({
    pane: AFTER_PANE,
    cell: 4 * column + row,
  }));
}

// The byte of a round key that AddRoundKey XORs in at one state index. The key pane holds round r at
// indices 16 * r to 16 * r + 15, in the same layout as the state.
export function roundKeySource(round: number, index: number): CellRef {
  if (!Number.isInteger(round) || round < 0) {
    throw new RangeError(`round must be a whole number from 0, found ${round}`);
  }
  checkIndex(index, 16, "state index");
  return { pane: KEY_PANE, cell: 16 * round + index };
}
