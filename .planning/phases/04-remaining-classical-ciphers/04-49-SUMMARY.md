---
phase: 04-remaining-classical-ciphers
plan: 49
subsystem: lab
tags: [lab, navigation, view-state, reason-links, e2e]
requires:
  - 04-25 (lab views: ViewToggle, letter order, pair and trigram readings)
  - 04-45 (IdentifyPanel, the which-cipher section)
provides:
  - LAB_NAV_SECTIONS with eight entries, the identification entry first (app/lab/navSections.ts)
  - LAB_SECTION_IDS, LabViewLink and the view state helpers (app/lab/viewLinks.ts)
  - LabPage: the identification section first, the views as page state, reason links, a post-hydration hash scroll
requirements-completed: [LERN-04]
status: complete
---

# Phase 4 Plan 49: Lab page order, nav and view state Summary

**The lab opens on the identification section, its nav has eight entries, reason links set the lab views in page state, and the address is never written.**

## Built

- `navSections.ts`: the eight entries in page order. `LabSectionNav` reads them. `SectionNav` scrolls by button, so no fragment is written.
- `viewLinks.ts`: the view types (`LetterOrder`, `PairView`, `TrigramView`), the section ids, `LabViewLink`, and `applyLabViewLink`.
- `LabPage.tsx`: places `IdentifyPanel` after the nav and before Letters. It keeps the three views in state, passes them to the sections as controlled props, and scrolls to a section after a reason link sets its view. On mount, an effect scrolls to a known section id in the address. The render never reads the address, and an unknown fragment is ignored.
- The sections take the view types from `viewLinks.ts` and re-export them.

## Tests

- engine: `lab-nav` (5 cases: eight entries, the order, the labels, ids are lab sections).
- ui: `lab-handoff` (nav expectation changed from seven to eight entries), `lab-reason-links` (2 cases, plus the Largest first caption), `lab-identify`.
- e2e: `lab.spec.ts` gained three checks: the which-cipher section is first with eight nav buttons, no page scroll at 320px, and a reason link sets its view with no fragment. All five lab e2e checks pass on the built site. `a11y.spec.ts -g lab` passes in both themes.

## Deviations

- Nav labels and ids follow UI-SPEC: "Which cipher", Letters, Digrams, Common pairs, Index and entropy, Repeats, Autocorrelation, Key length. The plan's list (Trigrams, Heatmap, Measure) does not match the page.
- A reason link keeps its `#id` href, so it reads as a link, but its click is prevented and it scrolls itself. The address stays the same.
- `LabSectionNav.tsx` re-exports `LAB_NAV_SECTIONS` so an existing test keeps its import.

## Gaps

- The reason-link check of a copied link opening the default views is covered by the view state's default, not by a test that opens a copied address in a fresh page.

## After review

Review part C fix:

- C-12: the lab reads the section id from the address through a guarded decode (safeFragmentId in app/lab/LabPage.tsx). A fragment with a malformed percent escape, such as #%E0%A4%A, is ignored, and the lab renders. Test: tests/ui/lab-page.test.tsx.

## Self-Check: PASSED
