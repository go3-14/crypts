// Pseudocode for the Playfair encrypt, following the ids the trace uses: build, prepare, loop, rule,
// shift and emit. A step's highlight names the same line in every trace.

export const PLAYFAIR_LISTING_ID = "playfair";

export interface ListingLine {
  id: string;
  code: string;
}

export const PLAYFAIR_ENCRYPT_LINES: readonly ListingLine[] = [
  { id: "build", code: "square ← the 5 by 5 square made from the keyword" },
  { id: "prepare", code: "digrams ← P split into pairs, with X or Q fillers" },
  { id: "loop", code: "for each digram pq of digrams:" },
  { id: "rule", code: "  find the rule: same row, same column or rectangle" },
  { id: "shift", code: "  c1, c2 ← the letters the rule gives for p and q" },
  { id: "emit", code: "  output c1 c2" },
];
