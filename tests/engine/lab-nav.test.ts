// The lab section navigation (plan 04-49, UI-SPEC "Site Header, Home and Lab Navigation"). The nav has eight
// entries, the identification entry first, and every entry targets a section id of the lab page. The nav
// buttons write no fragment, so the address never changes when a section is chosen.
import { describe, expect, test } from "vitest";
import { LAB_NAV_SECTIONS } from "../../app/lab/navSections";
import { LAB_SECTION_IDS } from "../../app/lab/viewLinks";

describe("lab section navigation", () => {
  test("has exactly eight entries", () => {
    expect(LAB_NAV_SECTIONS).toHaveLength(8);
  });

  test("the first entry is the identification section, labelled Which cipher", () => {
    expect(LAB_NAV_SECTIONS[0]).toEqual({
      id: "which-cipher",
      label: "Which cipher",
    });
  });

  test("the entries follow the page order, with their labels", () => {
    expect(LAB_NAV_SECTIONS).toEqual([
      { id: "which-cipher", label: "Which cipher" },
      { id: "letters", label: "Letters" },
      { id: "digrams", label: "Digrams" },
      { id: "common-pairs", label: "Common pairs" },
      { id: "index-entropy", label: "Index and entropy" },
      { id: "repeats", label: "Repeats" },
      { id: "autocorrelation", label: "Autocorrelation" },
      { id: "key-length", label: "Key length" },
    ]);
  });

  test("every entry is a section id of the lab, and no id repeats", () => {
    const ids = LAB_NAV_SECTIONS.map((section) => section.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(LAB_SECTION_IDS).toContain(id);
    }
  });

  test("an entry id is a plain anchor name, with no query, path or second fragment", () => {
    for (const section of LAB_NAV_SECTIONS) {
      expect(section.id).toMatch(/^[a-z-]+$/);
    }
  });
});
