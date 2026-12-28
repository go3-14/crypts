// Pseudocode for columnar transposition encryption. The ids are the lines the trace's steps name in
// their line and ran fields. A step's highlight means the same thing on every step of its kind.

export const COLUMNAR_LISTING_ID = "columnar-transposition";

export interface ListingLine {
  id: string;
  code: string;
}

export const COLUMNAR_LISTING: readonly ListingLine[] = [
  { id: "order", code: "order ← the column order from the keyword letters" },
  {
    id: "loop-write",
    code: "for each letter p of P, left to right, row by row:",
  },
  { id: "write", code: "  write p into the next empty cell of the grid" },
  { id: "loop-read", code: "for each column c in the order of the keyword:" },
  {
    id: "read",
    code: "  for each row r, if the cell at (r, c) holds a letter:",
  },
  { id: "emit", code: "    output that letter" },
];
