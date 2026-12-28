---
phase: 04-remaining-classical-ciphers
plan: 18
subsystem: testing
tags: [autokey, measurement, reliability, primer-hill-climb, probable-word, per-chain, trials]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Autokey attacks (primerHillClimb, probableWordAttack, perChainChi) from plan 09
provides:
  - scripts/measure-autokey.mjs, the measurement with cells, --part/--of, --assemble and --dry-cells
  - app/algorithms/autokey/attacks/reliability.json, 132 measured cells of the product attacks
  - reliabilityFor(method, primerLength, letters), the exact typed lookup with no rate typed in
  - tests/trials/autokey.test.ts, which checks the file against the script
  - Too-short Autokey example now the first 50 letters of the working example, with a three-word check
affects: [autokey breaks (04-27), autokey page (04-39)]

key-files:
  created:
    - scripts/measure-autokey.mjs
    - app/algorithms/autokey/attacks/reliability.json
    - app/algorithms/autokey/reliability.ts
    - tests/trials/autokey.test.ts
  modified:
    - app/algorithms/autokey/examples.ts
    - tests/engine/autokey-foundation.test.ts

key-decisions:
  - "Cell count is 132, not 128. The plan's own cell rules give 48 + 4 + 48 + 32 cells, so the rules were followed and the count was not forced to 128."
  - "Try-all texts take primer length (t mod 12) + 1, so each length appears in the 20 texts. The plan did not say how the true length is drawn."
  - "Samples are seeded by text length, primer label and text index, so hill-climb, probable-word and per-chain cells at the same length and primer share their texts."
  - "reliabilityFor is an exact lookup: a length the file does not hold is not-measured, and no rate is borrowed from a neighbour."
  - "Too-short example: the first 50 letters of the working example (chapter 1), not of the practice passage, which would show its opening. Its source note names chapter 1."
  - "The 4000-letter progress gap of the climb was measured once outside the repo: 240 events, longest gap 47 ms, under the 250 ms limit. The climb was not changed."

patterns-established:
  - "Measurement cells run whole and are appended to a scratch file in the git directory, one JSON line per cell; assemble checks every cell id once with 20 texts before writing."
  - "The trials test reads the script's CORPUS_SHA256 constant from the script text and compares it with the committed source block."

requirements-completed: []

actuals:
  tokens: 13858
  tasks: 3
  commits: 1
---

# Phase 4 Plan 18: Measured Autokey attack rates Summary

**The Autokey attacks were measured with the product code on 20 random Pride and Prejudice samples per cell, giving 132 committed cells that the typed lookup reads.**

## Built

- **scripts/measure-autokey.mjs** builds the cells in a fixed order, runs one part (index mod K equals I minus 1) or assembles the complete cells, and refuses any corpus whose sha256 differs from the committed constant. The corpus path is never written.
- **reliability.json** holds the source block (corpus sha256 db9ada26...883, 563924 letters), asOf and measured 2026-12-28, seed 2026, 20 restarts, the measure definitions per method, and 132 rows.
- **reliabilityFor(method, primerLength, letters)** returns the band and row figures for a held cell, or not-measured with the copy "Not measured for primer P at N letters. The search runs anyway." It has no literal rate.

## Checks

- `node scripts/measure-autokey.mjs --dry-cells` prints 132 cells: exit 0.
- Six parts ran side by side (`--of 6`), 22 cells each, no errors. `--assemble`: exit 0.
- `npx vitest run --project trials tests/trials/autokey.test.ts`: 6 of 6 passed, exit 0.
- `npx vitest run --project engine tests/engine/autokey-foundation.test.ts`: 16 of 16 passed, exit 0.
- `npm run typecheck`: exit 0. `prettier --check` on the five changed or new source files: exit 0.

## Deviations from Plan

- **Cell count 132, not 128.** The plan's cell rules are 48 hill-climb, 4 try-all, 48 probable-word and 32 per-chain cells. The stated 128 does not match those rules, so the rules were kept.
- **Try-all primer length** is (t mod 12) + 1 for text t. The plan did not say how the true length is drawn.
- **Too-short example** changed from the practice passage to the working example, as the track rules require. The three-word test covers every example against the practice passage.

## Measured rates (20 texts per cell)

Successes out of 20 texts per cell.

| Method | Primer length | 50 letters | 100 letters | 200 letters | 400 letters |
|---|---|---|---|---|---|
| hill climb, known length | 1 to 7 | 20 each | 20 each | 20 each | 20 each |
| hill climb, known length | 8, 9, 10, 11, 12 | 19, 17, 12, 6, 7 | 20 each | 20 each | 20 each |
| try every length | mixed 1 to 12 | 20 | 20 | 20 | 20 |
| probable word | 1 to 11 | 20 each | 20 each | 20 each | 20 each |
| probable word | 12 | 0 (all 20 refused) | 0 (all refused) | 0 (all refused) | 0 (all refused) |
| per-chain | 1, 2 | 20, 19 | 20, 20 | 20, 20 | 20, 20 |
| per-chain | 4, 5 | 5, 3 | 16, 13 | 20, 19 | 20, 20 |
| per-chain | 7, 8 | 0, 0 | 5, 4 | 15, 14 | 20, 19 |
| per-chain | 11, 12 | 0, 0 | 0, 0 | 7, 7 | 16, 16 |

The probable word cells fail only at primer 12, because the 11-letter word cannot fix 12 primer letters. The per-chain row for 400 letters is the research contrast the page reads as toy-only.

## Gaps

- The 128 vs 132 cell count needs the plan author's decision. The committed file follows the cell rules.
- Per-chain at 400 letters succeeds at primer 12 in 16 of 20 runs, so the page must not claim per-chain always fails above primer 9. Plan 27 reads the grid as toy-only.
- Plan 27 names a 400-letter practice run, but the practice passage is 200 letters. Plan 27 must address it.
