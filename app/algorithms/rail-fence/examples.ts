// Example text for the rail fence page. The working example is the standard worked example for the rail
// fence, not a passage from a book, so it has no book to cite (UI-SPEC rail fence page). With 3 rails it
// encrypts to WECRLTEERDSOEEFEAOCAIVDEN.
import type { ExampleSource } from "../caesar/examples";

// The source line of the working example. It is a textbook example, so it is not given a book, edition or
// retrieval date.
export const RAIL_WORKED_SOURCE_LINE =
  "A standard textbook example, not a passage from a book.";

export type RailExample = {
  id: string;
  label: string;
  plaintext: string;
  // The number of rails the example is encrypted with. The page opens with this value in its key field.
  rails: number;
  // The book the example comes from, or null for the textbook working example.
  source: ExampleSource | null;
};

export const RAIL_WORKED_TEXT = "WEAREDISCOVEREDFLEEATONCE";
export const RAIL_WORKED_RAILS = 3;

export const RAIL_EXAMPLE: RailExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: RAIL_WORKED_TEXT,
  rails: RAIL_WORKED_RAILS,
  source: null,
};

// The first 30 letters of Pride and Prejudice, chapter 1: the opening the Caesar page uses. The working
// example has only 25 letters, so it cannot give a 30 letter text. The text is cut at the 30th letter, which
// falls inside the word "acknowledged". It is below every measured length, so its reliability reads Not measured.
export const RAIL_TOO_SHORT_TEXT = "It is a truth universally acknowled";

export const RAIL_TOO_SHORT_EXAMPLE: RailExample = {
  id: "too-short",
  label: "Too-short example, 30 letters",
  plaintext: RAIL_TOO_SHORT_TEXT,
  rails: RAIL_WORKED_RAILS,
  source: {
    title: "Pride and Prejudice",
    author: "Jane Austen",
    publisher: "Project Gutenberg, eBook 1342",
    url: "https://www.gutenberg.org/ebooks/1342",
    licence: "Public domain in the United States",
    retrieved: "2026-12-24",
    note: "Chapter 1, the first 30 letters of the opening",
  },
};

// The order of the Select options in the UI: the working example, then the too-short example.
export const RAIL_EXAMPLES: readonly RailExample[] = [
  RAIL_EXAMPLE,
  RAIL_TOO_SHORT_EXAMPLE,
];
