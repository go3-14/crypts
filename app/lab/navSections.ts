// The lab's section navigation entries, in page order (UI-SPEC, Site Header, Home and Lab Navigation). Plain
// data with no UI import, so the engine tests can read it. The first entry is the identification section.
// The shape SectionNav reads. It is declared here, not imported, so this module needs no JSX config.
export type LabNavItem = { readonly id: string; readonly label: string };

export const LAB_NAV_SECTIONS: readonly LabNavItem[] = [
  { id: "which-cipher", label: "Which cipher" },
  { id: "letters", label: "Letters" },
  { id: "digrams", label: "Digrams" },
  { id: "common-pairs", label: "Common pairs" },
  { id: "index-entropy", label: "Index and entropy" },
  { id: "repeats", label: "Repeats" },
  { id: "autocorrelation", label: "Autocorrelation" },
  { id: "key-length", label: "Key length" },
];
