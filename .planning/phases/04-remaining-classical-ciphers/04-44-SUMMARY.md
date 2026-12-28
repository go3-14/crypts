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


## After review (part B)

Review part B findings on the columnar page, closed in one commit.

1. **Break follows the text (B-05).** The search panel is keyed on the source and the break ciphertext, so an edit to the input text clears the result, a running search and the replay. Test in `tests/ui/columnar-page.test.tsx`: the search element is replaced after an edit with the input source.
2. **One analysis limit (B-06).** The break, the hand board and the search read the first 4000 letters of the text. The count under the input is "Letters analysed: {n}." with n at most 4000, and the note reads "Only the first 4000 letters are analysed." above that. `ColumnSearchPanel` also caps what it sends, so the job never receives more than 4000 letters (a test sends 4,100 letters and checks the job gets 4,000: `tests/ui/columnar-analysis-limit.test.tsx`). UI-SPEC section 6 updated.
3. **Limit note counts letters (B-11).** "Only the first 400 letters are shown in the step player." The trace cuts letters, so the note counts them. Test in `tests/ui/columnar-page.test.tsx`.
4. **No-op removed (B-12).** `changeText` no longer calls `setExampleId` with its own value.
5. **Search after unmount (B-15).** A table load that ends after the panel unmounts starts no search. Test: `tests/ui/columnar-search-unmount.test.tsx`, which fails without the guard.
6. **Share-style link (B-16).** The wrong-cipher banner link is built with `writeFragmentParams` and `SHARE_PARAM`, as the other pages build theirs.
7. **Empty cells unnamed (B-18).** The `role="img"` and "empty" name on the hand board's empty cells is removed. Tests count empty cells by their class, and check that no cell is named "empty" (`tests/ui/columnar-page.test.tsx`, `tests/ui/column-board.test.tsx`).
8. **Reliability wording above the longest length (B-19).** Above the longest measured length the note says "the longest measured length". The next-shorter wording stays between two lengths. Test: `tests/engine/columnar-reliability-copy.test.ts`. UI-SPEC section 6 updated.
9. **Weak assertions (B-21).** `tests/trials/columnar.test.ts` checks the row's width and letters; `tests/trials/autokey.test.ts` and `tests/trials/railfence.test.ts` check values in the same way.

## Gap closed after the goal check

Roadmap success criterion 4 and TRAN-04 ask that columns can be anagrammed with digram scores. Plan 04-15 scored the columnar search by quadgrams only, although its plan named digrams and quadgrams. The goal check found this gap. This section closes it.

- **Engine.** The letter pair scorer moved to `app/analysis/digramScore.ts` (`digramScore`). Playfair's search imports it, and its results are unchanged (the Playfair engine tests pass). `ColumnarAnagramParams` takes `scorer?: "quadgram" | "digram"`, default quadgram. Any other value is refused with code `scorer`. A quadgram search with no table is refused with code `table`. The result carries `scorer`.
- **Quadgram results are unchanged.** `scripts/measure-columnar.mjs` rebuilt from its 880 quadgram trials reproduces `attacks/reliability.json` byte for byte.
- **Measured file.** `attacks/reliability-digram.json`, from `scripts/measure-columnar.mjs --scorer digram`. It uses the same 44 cells, 20 texts per cell and seed 2026 as the quadgram file, and its own results folder. All 880 trials ran in about half a minute on 13 workers.
- **Rates, quadgram against letter pairs, order exact out of 220 runs per length (widths 2 to 12 together):** 50 letters 163 against 125; 100 letters 186 against 162; 200 letters 200 against 159; 400 letters 204 against 177. Width exact, quadgrams against letter pairs: 216 against 145 at 50 letters, 220 against 214 at 100, 220 against 219 at 200, 220 against 220 at 400. Quadgrams found the order in more runs at every length. The page states this from the two files in code.
- **Practice text (200 letters).** Letter pairs also recover the practice width 8, the practice order and the opening ONSATURDAYMORNINGELIZABETH. The practice run is a probe; no figure is typed into the page.
- **Page.** The search has the same two-way switch as Playfair ("Quadgrams (recommended)" and "Letter pairs only"). Changing it clears the result, the check and the replay, and stops a running search. A table load in flight cannot start the old scorer. The score note, the replay score ("Quadgram score" or "Letter pair score") and the reliability note name the chosen scorer. Letter pairs need no table. A line under the reliability note says which scorer found the order in more runs.
- **Hand board.** The readout shows the quadgram score (once the table loads) and the letter pair score on one line, with one muted line on why pairs help at a join. The letter pair score shows from the first render.
- **Attack map.** The anagram row's exploits text names both scorers.
- **Copy.** UI-SPEC section 6 is updated for the switch, the reliability wording, the comparison line, the score note, the replay step and the hand board line. No dashes.
- **Tests.** `tests/engine/columnar-scorer.test.ts`, `tests/engine/columnar-reliability-copy.test.ts`, `tests/trials/columnar-digram.test.ts`, `tests/ui/columnar-search.test.tsx` (letter pair block), `tests/ui/column-board.test.tsx`, and `e2e/columnar.spec.ts` (one check: the letter pair search runs and shows its own reliability).
- **Checks.** Typecheck, lint (no errors), format:check, the whole engine project (116 files, 1627 tests), the whole trials project (13 files, 108 tests), the columnar and Playfair UI files (9 files, 104 tests), the columnar e2e spec (8 passed), and a production build. Screenshots at 1280 dark and 320 light were looked at for the search after a letter pair run and for the hand board readout.
