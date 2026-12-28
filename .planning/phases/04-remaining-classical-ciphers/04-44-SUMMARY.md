---
phase: 04-remaining-classical-ciphers
plan: 44
subsystem: ui
tags: [columnar-transposition, page, react, step-player, search, share]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar foundation (04-14), ColumnBoard (04-32), ColumnSearchPanel (04-33)
provides:
  - ColumnarPage, the columnar page at /ciphers/columnar-transposition (default export of page.tsx)
  - ColumnarKeyArea, the keyword field with its UI-SPEC sentences
  - loadColumnarTable and loadColumnarScore, the shared quadgram table loader for the hand board and the search
  - COLUMNAR_ATTACK_MAP, the attack map rows read by the page
affects: [04-48 publish step]
status: complete
duration: 90min
completed: 2026-12-28
key-files:
  created:
    - app/algorithms/columnar-transposition/page.tsx
    - app/algorithms/columnar-transposition/page.css
    - app/algorithms/columnar-transposition/attack-map.ts
    - app/algorithms/columnar-transposition/ui/ColumnarKeyArea.tsx
    - app/algorithms/columnar-transposition/ui/ColumnarKeyArea.css
    - app/algorithms/columnar-transposition/ui/quadgramTable.ts
    - tests/ui/columnar-page.test.tsx
  modified:
    - app/algorithms/columnar-transposition/leak/ColumnLeak.tsx
    - app/algorithms/columnar-transposition/manifest.ts
    - app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel.tsx
    - app/ui/input/InputPanel.tsx
key-decisions:
  - "The page passes the current trace step to ColumnBoard in grid mode, so the grid follows the step player. The player has no tape (tapePaneIds is empty)."
  - "The hand board gets its score from the quadgram table, loaded once in an effect. Until it loads, the board shows no score line."
  - "The break reads the practice ciphertext by default. The keyword and width appear only after a matching check or a confirmed give-up."
  - "Share links carry text, keyword, step and section, and never break state."
requirements-completed: []
---

# Phase 4 Plan 44: Columnar transposition page

**The columnar page composes the grid, the leak chart, the hand board with its quadgram score, and the width and order search, with the practice keyword hidden until a check or a give-up.**

## What was built

- `ColumnarPage` in page.tsx: input panel with the keyword field, Overview with facts and two closed notes, How it works (grid picture driven by the step player), What it leaks (ColumnLeak), How it breaks (attack map, break source, practice ciphertext with its source line, hand board, search panel, give-up dialog).
- Keyword field: "Keyword" label, helper, "Use 2 to 12 letters, and letters only." and "Enter a keyword to encrypt. Its length sets the width." An invalid keyword keeps the last valid output.
- Share restore on load (text, keyword, step, section) through the address-link hook, with the same bad-link banners as the affine page.
- Temporary build checked at 1280 and 320, light and dark, steps 0, 25 and 50 of 50: no horizontal overflow, no console errors.

## Deviations

- Summary sentence: the UI-SPEC sentence from the manifest is used, not the plan's paraphrase. The objective asked for UI-SPEC copy word for word.
- Facts: formulas are plain body text (no TeX). Only the general formula is shown: the trace has no decrypt mode.
- Mode: `InputPanel` gained an optional `showDecrypt` prop (default on, so other pages are unchanged). The columnar page turns it off.
- ColumnLeak's own h2 was removed, so the page's section heading is the only one. ColumnLeak keeps its own summary sentences.
- ColumnSearchPanel accepts `practiceKeyword: null`. The input-ciphertext break then shows no check, since there is no practice key to compare with.
- Added copy: "The practice keyword is BINGLEYS, so the width is 8." after a confirmed give-up. Copy link's blocked reason reuses the keyword error sentence.
- Give-up button, dialog and copy are the affine page's strings, reused.
- The catalogue flag for columnar was flipped only for the temporary build and restored byte for byte. Publishing (available flag, subtitle) stays with 04-48.

## Gaps

- No UI test drives a restored share link through the address hook; the payload shape and absence of break state are tested directly.
- The Decrypt choice is not offered, so the trace's encrypt-only scope is the page's scope.
- Lint reports jsx-a11y `role="status"` warnings, the same pattern used on other pages. No errors.

## Checks

- `npm run typecheck`: exit 0
- `npm run lint`: exit 0, 0 errors
- `npm run format:check`: exit 0
- `npx vitest run --project engine`: exit 0, 1453 of 1453 tests in 93 files
- UI files (columnar-page, columnar-search, column-board, attack-runner, affine-page, caesar-practice, page, affine-leak): exit 0, 123 of 123 tests in 8 files

## After review

Each finding from the review, and what was done:

1. Builder copy in the search intro: removed the planner and research sentence. The intro names no width. The widest full-search width is 8, which is this page's practice width, so the review's "Up to width 8" copy would hint at the hidden width before the run. The intro reads "Up to a fixed width it tries every order." Deviation from the review copy, recorded in UI-SPEC section 6. No other builder sentence on either page (the Demo cell no longer quotes the measured file).
2. Section spacing: the sections sit in a `.columnar-page` column with the rail fence gaps (24px, 16px on a phone).
3. Use this key: `RankedTable`'s `onUseKey` is optional. Without it there is no action column. The default is unchanged. The columnar page passes none.
4. Mode control: `InputPanel` draws no Encrypt or Decrypt group when `showDecrypt` is off. Only the columnar page turns it off.
5. Replay: when the top width was tried in full, a note above the replay says so and names the best climb's width. The replay shows that climb. A top width that climbed gets no note.
6. Key numbers sit directly under the keyword letters, and the grid rows move down one.
7. Hand board: the first 15 rows of each column show, with "Show all {n} rows" and "Show first 15 rows". A move still moves the whole column.
8. Demo cell reads "Live, below".

Found while looking at the screenshots:
- At 320px, the replay reading (32 letters with no spaces) ran past the page edge, so the page was 353px wide after a search. The line now breaks anywhere. Measured after the fix: page width 320, nothing past the edge.
- The "What happens" note on each letter read said "Column N is next in the keyword order", which is wrong for the letter just read and reads oddly on the last step. Now "was read next". Test added in `tests/ui/column-board.test.tsx`.

Tests: `tests/ui/reliability-ranked.test.tsx` (no action column), `tests/ui/columnar-search.test.tsx` (intro, replay note), `tests/ui/column-board.test.tsx` (key numbers, 15 rows, the note), `tests/ui/columnar-page.test.tsx` (no mode control, section gaps, Demo cell, no builder words), `tests/ui/input-panel.test.tsx` (showDecrypt off).

Screenshots looked at (temporary build, not committed): search run, whole page at 1280 dark and 320 light (the 320 one before the overflow fix; width re-measured after); How it works at step 0 and 8 at 1280 dark, step 30 and the last step at 320 light.

