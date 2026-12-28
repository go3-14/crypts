---
phase: 04-remaining-classical-ciphers
plan: 32
subsystem: ui
tags: [columnar-transposition, react, base-ui, css, accessibility, vitest-browser]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar engine, practice text and examples (04-04, 04-14), the search engine (04-15)
provides:
  - ColumnBoard with a static grid mode (How it works) and a hand mode (How it breaks)
  - ColumnLeak with the two identical letter charts, the hidden summary and the limits
affects: [04-33 search panel, 04-44 columnar page]
status: complete
duration: 35min
completed: 2026-12-28
key-files:
  created:
    - app/algorithms/columnar-transposition/ui/ColumnBoard.tsx
    - app/algorithms/columnar-transposition/ui/ColumnBoard.css
    - app/algorithms/columnar-transposition/leak/ColumnLeak.tsx
    - app/algorithms/columnar-transposition/leak/ColumnLeak.css
    - tests/ui/column-board.test.tsx
key-decisions:
  - "Two modes. grid: plaintext in rows, reading = columns in key order, static. hand: ciphertext cut into columns, reading = rows across the columns in their current order, which matches the search's columnarDecrypt."
  - "In hand mode a block's length is the grid-column length of the slot it sits in, so each move cuts the ciphertext again. The arrangement is slot to block; the order handed to keywordForOrder is its inverse."
  - "A pending move (pointer drag, pick-up, arrows) is shown at its slot but not committed. The readout and its live region change only on a commit, so arrow presses do not announce it."
  - "The pointer drag keeps its target in the listeners it adds at pointer-down, so the drop never reads a stale target."
  - "The board takes scoreFn as a prop. The page loads the table; without it the readout has no score line."
requirements-completed: []
---

# Phase 4 Plan 32: Columnar hand board and letter-count leak

**Columnar board with a static grid and a hand board the learner moves by pointer, keyboard or Move buttons, plus the letter-count leak. 17 browser tests pass.**

## What was built

- `ColumnBoard({ mode, text, keyword?, initialWidth?, scoreFn? })`. `mode="grid"`: keyword letters above, key numbers below, `empty` cells for the short row, the ciphertext reading and the caption. `mode="hand"`: heading, intro, "Try a width" NumberField (2 to 12, default 5), recut and short-text sentences, one header per column (pointer drag, Space pick-up with Left/Right/Space/Enter/Escape, Move left and Move right), Reset the order, readout and score.
- Exported pure helpers: `identityArrangement`, `gridColumnLengths`, `stripsFor`, `readingFor`.
- `ColumnLeak({ plaintext, ciphertext })`: "What it leaks" heading, summary, two `LetterBars` charts on a shared scale, the visually hidden "Plaintext and ciphertext have the same letter counts.", and the limits sentence.

## Verification

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/column-board.test.tsx`: 17 passed.
- Covered: ZEBRAS grid (6 by 5, 5 empty cells, key numbers 6 3 2 4 1 5, reading EVLNAC...); width field error and range; recut sentence only off multiples; keyboard, pointer and Move button give the same order and readout; Escape cancels; pick-up announcement; picked column keeps Space and Enter from the window; letters conserved; Reset; score line; 200ms transition; overflow box; leak charts.
- `npm run typecheck`, `oxlint --type-aware` (warnings only: `role` prop name on LetterBars, same as the affine leak), `prettier --check` on the new files: exit 0.

## Screenshots looked at

Taken with the global tokens and base styles, under the ignored `.vitest/` folder, not committed: grid light, grid dark, hand light (width 8), hand dark (width 6), hand at 320px (width 8, board scrolls inside its box), leak at 320px. The header clipping seen at 52px was fixed by widening columns to 64px (72px phone) after the last shot, so the 320px hand board was not re-shot after that change.

## Gaps against 04-UI-SPEC.md

- Pointer drag: the column does not follow the pointer, and no separate drop marker is drawn. The column jumps to its pending slot.
- Drop does not slide: the column is already in its slot. The 200ms slide runs on Move button presses only.
- Hand board group name has no keyword (the keyword is hidden there): "Columnar grid, width {w}, {rows} rows, {n} letters."
- Empty column header name ("no letters in this column") is my wording; UI-SPEC gives none.
- The page must not repeat the "What it leaks" heading, because ColumnLeak renders it.
- The score line is shown only when the page passes `scoreFn`. The page loads the table (plan 04-44).
- The 30-letter too-short example conflicts with the 25-letter working example; reported with the 04-14 fix.
- Screen reader pass for the pick-up method is not done here (the phase-wide pass is later).
