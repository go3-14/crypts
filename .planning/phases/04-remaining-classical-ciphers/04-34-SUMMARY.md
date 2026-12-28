---
phase: 04-remaining-classical-ciphers
plan: 34
subsystem: ui
tags: [playfair, state-grid, digram, heatmap, accessibility, visuals]

requires:
  - phase: 04-02
    provides: StateGrid with rows and cols
  - phase: 04-05
    provides: app/engine/playfair.ts (square, pair rule, encrypt)
  - phase: 04-10
    provides: Playfair examples and the working ciphertext inputs
provides:
  - app/algorithms/playfair/ui/PlayfairSquare.tsx: 5 by 5 key square, rule words, announcement, PlayfairConventions
  - app/algorithms/playfair/ui/PairReverse.tsx: computed pair and reverse box
  - app/algorithms/playfair/leak/PlayfairLeak.tsx: digram picture, readout, equal-letter count, letter chart, limits, value table
  - StateGrid optional cellText and nameCell props (AES defaults unchanged)
affects: [04-35 (Playfair page composition and breaks)]

status: complete

key-files:
  created:
    - app/algorithms/playfair/ui/PlayfairSquare.tsx
    - app/algorithms/playfair/ui/PlayfairSquare.css
    - app/algorithms/playfair/ui/PairReverse.tsx
    - app/algorithms/playfair/ui/PairReverse.css
    - app/algorithms/playfair/leak/PlayfairLeak.tsx
    - app/algorithms/playfair/leak/PlayfairLeak.css
    - tests/ui/playfair-visuals.test.tsx
  modified:
    - app/ui/views/StateGrid.tsx

requirements-completed: []
---

# Phase 4 Plan 34: Playfair visuals Summary

Playfair square with its rule, the pair and reverse box, and the digram leak picture, all computed from the engine and checked in a real browser.

## Deviations from Plan

- StateGrid only drew hex bytes and named cells by byte. Two optional props, cellText and nameCell, let the Playfair square show letters and its own names. The AES defaults are unchanged, and the state-grid tests still pass.
- PlayfairSquare imports aes.css, because the StateGrid base and the key-role outline are defined there. The page shares that stylesheet.
- Cell tags are "in" and "out" (were "plain" and "cipher"), which clipped inside the 48px cell.
- PairReverse shows "HI becomes EB. IH becomes BE." as the must-have states. The UI-SPEC template reads "The reverse, IH, becomes BE.". The must-have wins.
- The digram caption's letter count is the ciphertext length (310), because the pairs are read from the ciphertext.
- The caption copy contains the words "practice text" as UI-SPEC gives it. A literal grep for "practice" in PlayfairLeak.tsx therefore finds one match. The component imports nothing from the practice data.
- The value table's Collapsible is remounted when the phone state changes, because defaultOpen is read only at mount.

## Gaps and notes

- The dotted line joining the two letters of a pair is not drawn. The pair is marked by outline and by the in and out tags.
- The heatmap scroll cue is a fade at the right edge of the box, which relies on a background variable that may not be set. The cue is weak.
- Not checked in a screenshot: the focus ring sitting in the 4px gap.
- Screenshots looked at (final state): square light 320, square dark 320, leak dark 320 (tall viewport). Earlier passes also looked at square dark 1024 and leak light 320 before the overflow and tag fixes. The leak light 1024 shot was taken but not reviewed.
- Reading order of the square in the DOM is row by row, as the test checks.

## Checks

- npx vitest run --project ui tests/ui/playfair-visuals.test.tsx: 12 passed
- npx vitest run --project ui tests/ui/state-grid.test.tsx: passed (run with the file above, 17 tests in total)
- npm run typecheck: exit 0
- npx prettier --check on the touched files: exit 0

## Self-Check: PASSED
