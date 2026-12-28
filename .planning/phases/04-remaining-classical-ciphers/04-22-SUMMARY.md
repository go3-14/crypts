---
phase: 04-remaining-classical-ciphers
plan: 22
subsystem: algorithms
tags: [columnar-transposition, reliability, measurement, search, trials]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar search (columnarWidthSearch, columnarOrderSearch, keywordForOrder) from plan 04-15
provides:
  - scripts/measure-columnar.mjs, the trial-level measurement with claims, assemble and dry-cells
  - attacks/reliability.json, 44 committed rows with width and order rates and miss causes
  - reliabilityFor(kind, width, letters) in app/algorithms/columnar-transposition/reliability.ts
affects: [04-33 search panel, 04-44 columnar page]
status: complete
duration: 35min
completed: 2026-12-28
key-files:
  created:
    - scripts/measure-columnar.mjs
    - app/algorithms/columnar-transposition/attacks/reliability.json
    - app/algorithms/columnar-transposition/reliability.ts
    - tests/trials/columnar.test.ts
key-decisions:
  - "Measured the product's searches: columnarWidthSearch over widths 2 to 12 and columnarOrderSearch at the true width. Widths above 8 use the product climb (column moves and swaps, 30 restarts)."
  - "Miss causes use the meaning of the definitions: scoringMiss when the searched reading scores above the true plaintext, searchMiss when it scores at most the truth."
  - "The unit of work is one trial (880 in all). Each trial writes its own result file and a worker claims it first, so workers never repeat a trial and a finished trial is never run again."
  - "Each trial's seed comes from the run seed, width, length and index only, so the rates do not depend on how the work was split."
requirements-completed: []
---

# Phase 4 Plan 22: Columnar reliability measurement

**The columnar search was measured on 880 trials (44 cells of 20 texts) on Pride and Prejudice, and the width and order rates with their miss causes are committed.**

## What was built

- `scripts/measure-columnar.mjs` with `--part I --of K` workers, `--assemble`, `--dry-cells`, plus `--only-width W` and `--max-trials N` for timing. The corpus SHA-256 is checked before any trial runs.
- `attacks/reliability.json`: `source`, `seed` 2026, `asOf` 2026-12-28, `measure` (rules, miss causes, the product climb) and 44 `rows` with `widthSuccesses`, `widthRate`, `orderSuccesses`, `orderRate`, `searchMiss` and `scoringMiss`.
- `reliabilityFor(kind, width, letters)` returns `measured` with a band from `bandFor`, or `not-measured` with the note "Not measured for width {w} at {n} letters. The search runs anyway." or "Not measured below 50 letters. The search runs anyway." It types no rate.
- `tests/trials/columnar.test.ts`: 9 cases (44 cells, rates in range, misses add up, hash equals the script constant, product climb named, lookup notes).

## Findings

- Width is exact in 876 of 880 trials. The four misses are width 11 and width 12 at 50 letters.
- Widths 2 to 8: 35 known-width misses, 34 scoringMiss and 1 searchMiss (width 6 at 50 letters).
- Widths 9 to 12: 92 known-width misses, 85 searchMiss and 7 scoringMiss. The climb is the main limit.
- At 200 letters the order is exact in 20 of 20 for widths 2, 4, 5, 7 and 8. It is 14 of 20 at width 3, 18 at width 6 and 15 at width 12.

## Deviations

- The plan's parenthetical labels (above truth = searchMiss) are the reverse of what their own definitions describe. The keys follow the definitions. The data confirms this split (see Findings).
- The plan's `--fresh` flag is not implemented. A finished trial is never run again; delete the trial folder to start over.
- The below-range note uses 50 letters, the measured minimum, as UI-SPEC's `{m}`. Plan 04-33 says 30; that is its too-short example length, not the measured minimum.
- Scratch results live in the worktree git directory and are not committed. No timings are committed.

## Gaps for later plans

- The width rate and order rate are for the practice-style texts of the corpus only, not for the working example.
