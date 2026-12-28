---
phase: 04-remaining-classical-ciphers
plan: 14
subsystem: algorithms
tags: [columnar-transposition, trace, share, manifest, typescript, vitest]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar engine (columnarOrderFromKeyword, columnarGrid, columnarEncrypt, columnarDecrypt, ColumnarError) from plan 04-04
provides:
  - Columnar manifest, listing, working example and 200-letter practice text with its hidden keyword
  - Columnar encrypt trace (grid written row by row, output read by columns, one link per output cell)
  - Columnar share payload builder and checker (keyword in k, letters only)
  - Attack row anagram-columns (technique column-anagramming)
affects: [04-15 search, 04-32 hand board and leak, columnar page plan]
status: complete
duration: 15min
completed: 2026-12-28
key-files:
  created:
    - app/algorithms/columnar-transposition/manifest.ts
    - app/algorithms/columnar-transposition/listing.ts
    - app/algorithms/columnar-transposition/examples.ts
    - app/algorithms/columnar-transposition/practice.ts
    - app/algorithms/columnar-transposition/trace.ts
    - app/algorithms/columnar-transposition/share.ts
    - app/algorithms/columnar-transposition/attack-rows.ts
    - tests/engine/columnar-foundation.test.ts
key-decisions:
  - "Practice text is chapter 38, 200 letters, cut at the end of the word that reaches 200. Its ciphertext begins OAGTOTKW, as UI-SPEC C108 states."
  - "The hidden keyword BINGLEYS lives only on COLUMNAR_PRACTICE. practiceDefaultView() copies ciphertext, letters and source, so the default view has no hiddenKeyword and no width."
  - "The trace has a write phase (steps enc/w1 to enc/wN fill the grid cells row by row) and a read phase (steps enc/o1 to enc/oN fill the output in column order). Each output cell links to its grid cell."
  - "The trace shows at most PLAYER_CHAR_LIMIT letters, as the affine trace does."
  - "Encrypt only. The columnar page reorders by hand, so no decrypt trace is built here."
requirements-completed: []
---

# Phase 4 Plan 14: Columnar data, trace, share and attack row

**Columnar page data: the ZEBRAS working example traces with zero violations, the 200-letter chapter 38 practice text keeps BINGLEYS hidden, and the share link carries the keyword only**

## What was built

- `COLUMNAR_MANIFEST` (slug `columnar-transposition`, facts, two notes closed by default in the page). Its summary is the UI-SPEC overview sentence. The catalogue entry is unchanged and stays `available: false`.
- `COLUMNAR_LISTING_ID` and `COLUMNAR_LISTING` (ListingLine[]). Line ids: `order`, `loop-write`, `write`, `loop-read`, `read`, `emit`.
- `COLUMNAR_EXAMPLE` `{ id, label, plaintext, keyword, sourceNote }` and `COLUMNAR_EXAMPLES`. Plaintext WEAREDISCOVEREDFLEEATONCE, keyword ZEBRAS.
- `COLUMNAR_PRACTICE` `{ ciphertext, hiddenKeyword, letters, source }`, plus `COLUMNAR_PRACTICE_PASSAGE`, `COLUMNAR_PRACTICE_CIPHERTEXT`, `COLUMNAR_PRACTICE_SOURCE` (with `sourceLine`), `practiceDefaultView()` and `ColumnarPracticeView`.
- `buildColumnarTrace(text, keyword): Trace`. Panes: tape `in` (plaintext, constant), grid `grid` (rows by width, row order, `colLabels` = keyword letters, null for unwritten and short-row cells), tape `out` (column order, `filled` grows). Segment `enc`. Throws `ColumnarError` for a refused keyword before any step.
- `buildColumnarPayload({ stepId, text, keyword, sectionId })` writes `a: "columnar"`, `m: "e"`, `i` text, `k` keyword. `applyColumnarPayload(payload)` returns `{ ok: true, state }`, `{ ok: false, reason: "wrong-cipher" }` or `{ ok: false, reason: "cannot-read" }` for a keyword the engine refuses. `COLUMNAR_SHARE_TEXT_LIMIT` is 2000.
- `COLUMNAR_ATTACK_ROWS`: one row, id `anagram-columns`, technique `{ id: "column-anagramming", name: "Column anagramming" }`, algorithm, practical, `live-below-limited`, demo anchor `demo-anagram-columns`.

## Verification

- `npx vitest run --project engine tests/engine/columnar-foundation.test.ts tests/engine/columnar.test.ts`: 34 passed.
- Checked: the ZEBRAS trace has zero `traceViolations`; the grid is 6 by 5 with five empty cells in the last row; the practice ciphertext equals `columnarEncrypt` of the passage with BINGLEYS; the practice grid at width 8 is 25 rows of 8 full cells; the default view has no `hiddenKeyword` and no keyword text; a share payload never carries the keyword in `i`.
- `npm run typecheck`, `prettier --check` and `oxlint --type-aware` on the new files: all exit 0.

## Deviations

- The plan asked for "one grid pane written by rows". The trace has a write phase so the learner sees the letters go into the grid. The plan's wording allows this.
- Listing lines are plain wording of my own. UI-SPEC gives no listing copy for columnar.
- `formulaGeneral` and `formulaDecrypt` are wrapped in `\text{}`, because the overview renders facts with KaTeX display mode.
- The practice source's retrieval date is 2026-12-24, the same as the affine practice text from the same eBook.
- The attack row's `needs`, `exploits`, `causeNote`, `feasibilityNote` and `demoNote` are my wording. UI-SPEC gives the row's columns but not these notes. Gap for the page plan to review.

## Deferred

- The catalogue entry, the page, the registry key and the hand board are not in this plan. Plans 04-15 and 04-32 use the exports above.
