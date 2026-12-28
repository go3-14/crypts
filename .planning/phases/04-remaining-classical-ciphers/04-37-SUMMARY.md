---
phase: 04-remaining-classical-ciphers
plan: 37
subsystem: ui
tags: [enigma, crib-dragging, slider, table, react, ui-test]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: cribPositions and the crib engine (plan 16), Enigma practice text (plan 17)
provides:
  - CribPanel with the crib field, Crib position Slider, strip, position result and Mark every position
  - CribStrip with clash cross, the word Clash and a dotted outline
  - CribMarks with the Possible and Ruled out table, summary, Clear the marks and caption
affects: [Enigma page (plan 30), break source (plan 42)]

key-files:
  created:
    - app/algorithms/enigma/ui/breaks/CribPanel.tsx
    - app/algorithms/enigma/ui/breaks/CribStrip.tsx
    - app/algorithms/enigma/ui/breaks/CribMarks.tsx
    - app/algorithms/enigma/ui/breaks/CribBreaks.css
    - tests/ui/enigma-crib-ui.test.tsx
  modified: []

key-decisions:
  - "The panel root carries id demo-crib-dragging. Marks reset when the crib or the ciphertext length changes, without an effect"
  - "Slider keys use Base UI largeStep 10 for Page Up and Page Down. Home and End go to the ends"
  - "Table Result clash letter is the 1-based ciphertext letter of the first clash"

patterns-established:
  - "Crib mark state is keyed by crib and text length, so a change closes the table"

requirements-completed: []

status: complete
---

# Phase 4 Plan 37: Enigma crib dragging panel Summary

**Crib dragging by hand for the Enigma page: a crib slides along the ciphertext with a Slider, clashes show by shape and word, and Mark every position lists each start as Possible or Ruled out**

## What was built

- `CribPanel.tsx`: heading, intro, crib field (letters only, 26 max, default THE), the THE count from `cribPositions`, Crib position Slider with value text, strip, clash result, Mark every position and the empty and long states.
- `CribStrip.tsx`: two ciphertext and crib rows plus a Clash word row, up to 8 letters each side, each crib letter named for screen readers.
- `CribMarks.tsx`: Position and Result table, summary, Clear the marks, caption.
- `CribBreaks.css`: panel, strip and table styles on the type scale (13, 16, 20 px) and existing tokens.

## Verification

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/enigma-crib-ui.test.tsx`: 16 of 16 passing.
- Keyboard: End and Home move to the ends; PageUp and PageDown move by 10. Keys in the field and slider do not reach the player inside a PlayerProvider.
- The true position of THE in the practice text is listed as Possible, and no three-word run of the hidden plaintext appears on the page.
- Screenshots were taken and checked, not committed: light 1280, dark 1280 with marks, light 320 with marks, dark 320. They are in the scratchpad under enigma-crib-shots. Layout fits at 320px; the strip scrolls inside its box.

## Deviations and copy gaps

- The THE helper says "occurs ... at N places". N is the engine's allowed count (positions still possible), not the count of true occurrences, because the plaintext must not reach the page. The copy overstates this. Plan 37 asks for the allowed count, so the figure follows the plan. The copy needs a decision.
- The strip copy reads "1 clashes here" for one clash. Copy is kept as written in UI-SPEC. Pluralisation needs a copy decision.
- The mark table Collapsible is always open, with no trigger, as UI-SPEC asks for an open table.

## Gaps

- The panel is mounted standalone in tests. The break source control (plan 42) and the page layout are not in this plan.
