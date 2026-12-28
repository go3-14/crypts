// Example text for the rail fence page. The working example is the standard worked example for the rail
// fence, not a passage from a book, so its source line says so (UI-SPEC rail fence page). With 3 rails it
// encrypts to WECRLTEERDSOEEFEAOCAIVDEN.
import type { ExampleSource } from "../caesar/examples";

export type RailExample = {
  id: string;
  label: string;
  plaintext: string;
  // The number of rails the example is encrypted with. The page opens with this value in its key field.
  rails: number;
  source: ExampleSource;
};

export const RAIL_WORKED_TEXT = "WEAREDISCOVEREDFLEEATONCE";
export const RAIL_WORKED_RAILS = 3;

export const RAIL_EXAMPLE: RailExample = {
  id: "analysis",
  label: "Analysis example (default)",
  plaintext: RAIL_WORKED_TEXT,
  rails: RAIL_WORKED_RAILS,
  source: {
    title: "Rail fence worked example",
    author: "Standard textbook example",
    publisher: "Not a book passage",
    url: null,
    licence: "Not applicable",
    retrieved: "Not applicable",
    note: "The standard worked example for the rail fence. It is not a passage from a book.",
  },
};

// The order of the Select options in the UI. Practice texts are added with the break in a later plan.
export const RAIL_EXAMPLES: readonly RailExample[] = [RAIL_EXAMPLE];
