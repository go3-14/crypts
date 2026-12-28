---
phase: 04-remaining-classical-ciphers
plan: 21
subsystem: algorithms
tags: [rail-fence, reliability, measurement, quadgrams, trials, vitest]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: rankRails and railEncrypt from plans 04-13 and 04-04
provides:
  - scripts/measure-rail-fence.mjs, the measurement of the page's own rail count ranking
  - app/algorithms/rail-fence/attacks/reliability.json with 36 complete cells (counts 2 to 10, lengths 50 to 400, 20 texts each)
  - reliabilityFor(rails, letters) typed lookup with Not measured reasons "count" and "below"
affects: [rail fence page (04-31, 04-43), attack index note]

tech-stack:
  added: []
  patterns:
    - "Cell files in the git directory (not committed), written only when a cell is complete; --assemble writes the committed file"

key-files:
  created:
    - scripts/measure-rail-fence.mjs
    - app/algorithms/rail-fence/attacks/reliability.json
    - app/algorithms/rail-fence/reliability.ts
    - tests/trials/railfence.test.ts
  modified: []

key-decisions:
  - "Success is the first-ranked count equal to the encrypting count; a tie goes to the smaller count, as rankRails orders it."
  - "The corpus sha256 is compared with a constant in the script before any trial runs; the path is never written."
  - "Every cell measured 20 of 20 successes. The research run (m4, rankQuad) gave the same result on counts 2 to 6 and 8."
  - "reliabilityFor refuses a text below the shortest measured length for that count with reason 'below', instead of reading the smallest row, because UI-SPEC asks for Not measured below m letters."

patterns-established:
  - "Rail reliability rows carry rails, letters, texts, successes and rate; the page reads rates only through reliabilityFor."

requirements-completed: []

status: complete
---

# Phase 4 Plan 21: Rail fence rank reliability, measured

**Rail fence rates for every count from 2 to 10 at 50, 100, 200 and 400 letters, measured with the page's own rankRails and quadgram score, and a typed lookup that reads Not measured where no cell exists.**

## Built

- `scripts/measure-rail-fence.mjs`: one process, 36 cells of 20 texts, seeded per cell. `--assemble` writes the committed file only when all 36 cells are complete.
- `attacks/reliability.json`: `source` (corpus sha256, date), `seed` 2026, `asOf` 2026-12-28, `measure` (ranking, success rule, counts, lengths), and `rows` with `rails`, `letters`, `texts`, `successes`, `rate`.
- `reliability.ts`: `reliabilityFor(rails, letters)` returns `status`, `band`, the measured length, the successes and texts, and `reason` (`count` or `below`) with `minLetters`.
- `tests/trials/railfence.test.ts`: six cases (36 cells, 20 texts, rate equals successes over texts, research counts at 0.9 or better, source digest and date, lookup reasons and the length rule).

## Checks

- `node scripts/measure-rail-fence.mjs --date 2026-12-28 --seed 2026 --assemble` with CORPUS_FILE set: exit 0, 36 rows.
- `npx vitest run --project trials tests/trials/railfence.test.ts`: 6 of 6 pass, exit 0.
- `npm run typecheck`: exit 0.

## Measured success rates

All 36 cells: 20 of 20 (rate 1). The research run (m4, 20 texts per length, counts 2, 3, 4, 5, 6 and 8) also ranked the true count first in every text. Counts 7, 9 and 10 were not in the research and are measured here, with the same result.

## Deviations

- The plan's `railFamily` draws the count at random from six values. The plan's cell design fixes the count per cell, so only the start draw of `railFamily` is kept, in the same order.
- The plan asked for per-cell files in `.git/phase4-measure`. They are written under the git directory the worktree reports, because a worktree's `.git` is a file.
- The plan's `measure-autokey.mjs` (plan 18) does not exist in this worktree. The structure follows `measure-affine.mjs` and `measure-common.mjs` instead.

## Gaps

- None for this plan. The rates are for the scorer and file as they stand; a change to the quadgram table or rankRails needs the measurement to be run again.
