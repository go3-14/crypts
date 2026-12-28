// Pseudocode for the Hill encrypt trace. The ids are the line ids the trace checker reads, so every
// step's `ran` list must name lines from this list only.

export const HILL_LISTING_ID = "hill";

export interface ListingLine {
  id: string;
  code: string;
}

export const HILL_LISTING_LINES: readonly ListingLine[] = [
  {
    id: "check",
    code: "check that the determinant of K has no factor in common with 26",
  },
  { id: "loop", code: "for each block p of the text:" },
  { id: "multiply", code: "  c ← K p mod 26" },
  { id: "emit", code: "  output the letters of c" },
];

export const HILL_LINE_IDS: ReadonlySet<string> = new Set(
  HILL_LISTING_LINES.map((line) => line.id),
);
