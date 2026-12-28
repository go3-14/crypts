// Pseudocode for the rail fence, encrypt mode. The ids are the ones the zigzag trace names in its steps.
// The page's pseudocode panel is not part of this plan, so the wording is the trace's own.

export const RAIL_LISTING_ID = "rail-fence";

export interface ListingLine {
  id: string;
  code: string;
}

export const RAIL_LISTING_LINES: readonly ListingLine[] = [
  { id: "check", code: "check the rail count is a whole number from 2 to 10" },
  { id: "loop", code: "for each letter p at position k, in order:" },
  { id: "place", code: "  put p on rail r(k), in column k" },
  {
    id: "read",
    code: "for each rail from rail 1 to the last rail, left to right:",
  },
  { id: "emit", code: "  output the letter on that rail" },
];
