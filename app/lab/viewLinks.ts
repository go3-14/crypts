// The lab's view choices and the links that set them (plan 04-45 and 04-49). Pure types and data, no UI
// imports, so the identification code, the lab page and the lab sections can all read them.
//
// A view is page state, not an address: a reason link sets it in LabPage and then scrolls to the section.
// A copied link to a section therefore opens the default view.

// The order of the letter bars (plan 04-25, "Order of bars").
export type LetterOrder = "alphabetical" | "largest-first";

// The digram heatmap's reading (plan 04-25, "Read pairs as").
export type PairView = "every" | "blocks-from-1" | "blocks-from-2";

// The common digrams and trigrams reading (plan 04-25, "Read trigrams as").
export type TrigramView = "every" | "blocks-from-1";

// The section ids of the lab, in page order. The first is the identification section (D-07). Every id is
// public, so none changes after release.
export const LAB_SECTION_IDS = [
  "which-cipher",
  "letters",
  "digrams",
  "common-pairs",
  "index-entropy",
  "repeats",
  "autocorrelation",
  "key-length",
] as const;

export type LabSectionId = (typeof LAB_SECTION_IDS)[number];

// A link to a lab section and, where the section has one, the view it sets.
export type LabViewLink =
  | { section: "letters"; order: LetterOrder }
  | { section: "digrams"; pairs: PairView }
  | { section: "common-pairs"; trigrams: TrigramView }
  | { section: "index-entropy" }
  | { section: "key-length" };

// The views the page keeps. The defaults are the Phase 3 views (Open Item 31).
export interface LabViews {
  letters: LetterOrder;
  pairs: PairView;
  trigrams: TrigramView;
}

export const DEFAULT_LAB_VIEWS: LabViews = {
  letters: "alphabetical",
  pairs: "every",
  trigrams: "every",
};

// Applies a link to the page's views. Sections without a view leave the views as they are.
export function applyLabViewLink(
  views: LabViews,
  link: LabViewLink,
): LabViews {
  switch (link.section) {
    case "letters":
      return { ...views, letters: link.order };
    case "digrams":
      return { ...views, pairs: link.pairs };
    case "common-pairs":
      return { ...views, trigrams: link.trigrams };
    case "index-entropy":
    case "key-length":
      return views;
  }
}

// The section id a link points to, for the scroll after the view is set.
export function sectionIdOf(link: LabViewLink): LabSectionId {
  return link.section;
}
