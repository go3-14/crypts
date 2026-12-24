import { SectionNav, type SectionItem } from "../ui/algorithm/SectionNav";

// The lab's sticky section links, in UI-SPEC order. Each id is the id of a section in LabPage.
// The heatmap and the text alternatives sit inside these sections, so they have no link of their own.
export const LAB_NAV_SECTIONS: readonly SectionItem[] = [
  { id: "letters", label: "Letters" },
  { id: "digrams", label: "Digrams" },
  { id: "common-pairs", label: "Common pairs" },
  { id: "index-entropy", label: "Index and entropy" },
  { id: "repeats", label: "Repeats" },
  { id: "autocorrelation", label: "Autocorrelation" },
  { id: "key-length", label: "Key length" },
];

export function LabSectionNav() {
  return <SectionNav sections={LAB_NAV_SECTIONS} />;
}
