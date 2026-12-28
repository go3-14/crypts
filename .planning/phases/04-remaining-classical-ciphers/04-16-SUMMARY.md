---
phase: 04-remaining-classical-ciphers
plan: 16
subsystem: engine
tags: [enigma, search, ciphertext-only, plugboard, crib-dragging, attacks]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: app/engine/enigma.ts (plan 06), Enigma page data (plan 17)
provides:
  - Stage 1 ranking of 60 rotor orders and 17,576 window starts by index of coincidence
  - Stage 2 plugboard climb (20 restarts, at most 4 pairs) over the top 20 candidates
  - Attack job enigma/staged-search with progress and restart events
  - Crib positions with allowed and eliminated positions and clash counts
affects: [staged search panel (plan 38), crib panel (plan 37), Enigma measurements (plan 20)]

key-files:
  created:
    - app/engine/enigma-search.ts
    - app/algorithms/enigma/attacks/stageSearch.ts
    - app/algorithms/enigma/attacks/cribDrag.ts
    - app/algorithms/enigma/attacks/index.ts
    - tests/engine/enigma-search.test.ts
    - tests/engine/enigma-crib.test.ts
  modified: []

key-decisions:
  - "Stage 1 builds the output table for one order at a time and drops it after scoring, so the 60 tables are never held together"
  - "The climb takes a ScoreFn argument. The engine does not import the quadgram loader; the job loads it with loadQuadgrams"
  - "The job runs the 20 restarts of each candidate one at a time, from one generator seeded with seed plus rank. This matches plugboardClimb with that seed"
  - "Progress counts stage 1 orders and stage 2 candidates (80 units). Restart events carry the candidate and restart number and do not move the count"
  - "Refusals (empty, over 1000 letters) return before any progress is yielded"

patterns-established:
  - "Registry index exports ENIGMA_ATTACKS and the attacks alias the worker reads"

requirements-completed: []

status: complete
---

# Phase 4 Plan 16: Enigma staged search and crib positions Summary

**Staged ciphertext-only Enigma search (stage 1 over all 1,054,560 candidates, stage 2 plugboard climb with 20 restarts and at most 4 pairs) plus crib positions under the no-self-map rule**

## What was built

- `enigma-search.ts`: `ORDERS` (60), `enigmaOrderTable`, `scoreStarts`, `stageOneScores`, `stageOneTop` (ties go to the lower candidate index), `climbRestart` and `plugboardClimb`. The climb is a steepest-ascent step that accepts only moves raising the score by more than 1e-9.
- `stageSearch.ts`: `enigmaStagedSearchJob`. Stage 1 yields per 2048 window starts, stage 2 yields per restart and per candidate. The result holds the 20 candidates, the best settings with rings AAA, and the full decrypt.
- `cribDrag.ts`: `CRIB_MIN` 2, `CRIB_MAX` 26, `cribPositions` (allowed positions, eliminated positions with the first conflicting index and clash count) and `clashIndexes`.
- `index.ts`: `ENIGMA_ATTACKS` with the single key `enigma/staged-search`, plus the `attacks` export the worker reads.

## Verification

- `npx vitest run --project engine tests/engine/enigma-search.test.ts tests/engine/enigma-crib.test.ts`: 19 of 19 passing, about 10 s.
- Stage 1 sampled scores equal the index of coincidence of `enigmaDecrypt` (5 candidates).
- The climb never exceeds 4 pairs, never repeats a letter, and never scores below the empty board.
- The job's restart scores are non-decreasing per candidate; candidates 1 to 20 all report.

## Deviations

- **Job parameters:** the plan lists the ciphertext and a seed. The job also takes `binary` and `meta` (the quadgram table and its meta record), as the substitution search does. A worker cannot fetch the table synchronously.
- **Scorer injection:** `plugboardClimb` and `climbRestart` take a score function. The plan named `loadQuadgrams` inside the climb, which would make the engine import from `algorithms/`.
- **Stage 2 restarts in the job:** each restart is a separate call so the job can yield. The result equals `plugboardClimb` with the same seed and rank.
- **Crib result:** `eliminated` entries carry `clashes` (a count), because plan 37 shows "n clashes here".

## Gaps

- No measured rates are checked here. The stage 2 method matches the research `plugClimb` and `stage1Table` by reading them, not by rerunning them.
- The stage 1 IoC check uses 40 to 120 letters. Long-message timing is not measured in this plan.
