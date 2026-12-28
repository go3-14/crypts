---
phase: 04-remaining-classical-ciphers
plan: 25
subsystem: lab
tags: [lab, digram, trigram, letter-frequency, key-length, identification-readouts]
requires:
  - phase: 04-07
    provides: measureStatistics and STATISTIC_NAMES in app/lab/identify/statistics.ts
  - phase: 04-51
    provides: the shared LetterBars and ScoreCurve components (LetterBars is extended here)
provides:
  - English digram reference in app/lab/data/english-digram-reference.json (numbers only)
  - Block counts of two and three in app/lab/sections/digramBlocks.ts
  - ViewToggle, a single-choice group for the lab views
  - Lab views for the digram heatmap, the trigram list, the letter order and the key-length peak
affects: [04-49 (LabPage owns view state for reason links), 04-23, 04-31]
status: complete
key-files:
  created:
    - scripts/gen-english-digram-reference.mjs
    - app/lab/data/english-digram-reference.json
    - app/lab/sections/digramBlocks.ts
    - app/lab/sections/viewStats.ts
    - app/lab/sections/ViewToggle.tsx
    - app/lab/sections/views.css
    - tests/engine/english-digram-reference.test.ts
    - tests/engine/digram-blocks.test.ts
    - tests/ui/lab-views.test.tsx
    - tests/ui/__snapshots__/lab-views.test.tsx.snap
  modified:
    - app/lab/sections/HeatmapSection.tsx
    - app/lab/sections/DigramSection.tsx
    - app/lab/sections/LetterSection.tsx
    - app/lab/sections/MeasureSection.tsx
    - app/ui/analysis/LetterBars.tsx
decisions:
  - "The mean pair score is measureStatistics().digPer (log10, joint pair share), so the lab readout and the identification section agree. bigram.ts bigramScore is a different formula and is not used."
  - "The English reference is the same statistic run on Moby-Dick through CORPUS_REF_FILE. The file keeps numbers and source metadata only, with the corpus SHA-256."
  - "Heatmap26 is unchanged. The block diagonal is outlined from CSS selectors on the existing data-cell attribute."
  - "Views are optional view and onViewChange props with internal state as the default, so LabPage needs no change in this plan."
requirements-completed: []
---

# Phase 4 Plan 25: Lab views for the nine measurements Summary

**Lab views for the digram heatmap, trigram list, letter order and key-length peak, each reading its number from measureStatistics, with the English pair-score reference committed as numbers.**

## What was built

- `scripts/gen-english-digram-reference.mjs` writes the English reference from `CORPUS_REF_FILE` (Moby-Dick). Run once, it gives meanPairScore -2.3410 with the block statistics.
- `digramBlocks.ts`: `blockPairCounts(letters, start)`, `blockPairTotal`, `blockTripleCounts`, `blockTripleTotal`, `topBlocks`.
- `viewStats.ts`: `measureLetters(letters)`, `statLine(value, digits, sentence)` and the short-text copy.
- `ViewToggle.tsx`: a generic single-choice group over Base UI ToggleGroup.
- Heatmap "Read pairs as" (every pair, blocks from letter 1, blocks from letter 2).
- Trigram "Read trigrams as" (every trigram, ten most common blocks of three with blk3).
- Letter "Order of bars" (A to Z, Largest first with sorted English line and two readouts).
- Key-length readout for lengths 2 to 20 (`keyLengthPeak`, length 1 excluded).

## Deviations from Plan

- **Heatmap location.** The heatmap is rendered by `HeatmapSection.tsx`, not `DigramSection.tsx`. Its changes are there. `DigramSection.tsx` holds the trigram view.
- **LetterBars.** It gained an optional `letters` prop (default A to Z), needed so sorted bars carry the right letters. Default output is unchanged.
- **Pair readout.** The default view adds the UI-SPEC mean-pair-score line below the unchanged cell readout. The grid, cell names and cell readout match the Phase 3 snapshot.
- **Copy not in UI-SPEC.** Short texts show "Needs at least 50 letters." for null statistics. Block views drop the "Counts overlap" paragraph, which does not apply to them.
- **Extra test file.** `tests/engine/digram-blocks.test.ts` was added for the pure block functions.
- **Type scale.** The toggle label uses 16px to pass the engine type-size check.

## Gaps

- Reason links and copied-link checks depend on LabPage state (plan 04-49), which is not in this plan. Only the props exist.
- The cipher pages that use Heatmap26 are not snapshot-tested here. Heatmap26 is unchanged.
- Screenshots were taken of the real `/lab` route. The harness did not apply the dark theme, and the frames show the page without its normal styling. Only the largest-first frame was checked for layout and labels. Dark theme and 320px styling are not verified visually.
- E2E was not run.

## After review

Review part C fixes, lab sections:

- C-01: the heatmap readout belongs to the text and the view it was made for. A changed text or view hides the old count (HeatmapSection, test in tests/ui/lab-sections.test.tsx). The readout is not cleared on pointer leave: it describes the current text correctly.
- C-03: the autocorrelation axis grows to the largest match rate, the English line included, so no bar is drawn short of its value. It still starts at 0.10 and the ticks come from the scale. Checked on a 50 letter repeated text (axis to 1.00) and a 300 letter Autokey text (axis to 0.10).
- C-04: an index of coincidence outside the picture's 0.03 to 0.08 scale is held at the edge, with an arrow that points outward. The number above the picture stays the reading. Checked on the 50 letter repeated text.
- C-07: the English reference copy names Moby-Dick as the book it is measured on, the book the pair table comes from. UI-SPEC section 2 says the same, and says the reference is not a held-out measurement.
- C-09: the LetterSection comment now reads "one bar with height, and one table row", as the code and the test have it.
- Screenshots looked at, 1280 dark: the lab's autocorrelation and index sections for the 300 letter Autokey text and the 50 letter repeated text.
