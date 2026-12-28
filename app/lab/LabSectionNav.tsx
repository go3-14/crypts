import { SectionNav } from "../ui/algorithm/SectionNav";
import { LAB_NAV_SECTIONS } from "./navSections";

export { LAB_NAV_SECTIONS };

// The lab's sticky section links. The entries and their order are in navSections.ts. The nav writes no
// fragment and no history entry: SectionNav scrolls the section into view itself.
export function LabSectionNav() {
  return <SectionNav sections={LAB_NAV_SECTIONS} />;
}
