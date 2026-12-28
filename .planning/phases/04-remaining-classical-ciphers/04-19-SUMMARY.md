---
phase: 04-remaining-classical-ciphers
plan: 19
subsystem: engine
tags: [playfair, budget, measurement, reliability, annealing]

requires:
  - phase: 04-11
    provides: PlayfairAnneal, anneal, ciphertextCodes, playfairIterations (app/engine/playfair-search.ts); provisional budget
provides:
  - scripts/measure-playfair.mjs: parts, --select, --assemble (with --length rewrite and --override), --dry-cells
  - app/algorithms/playfair/attacks/reliability.json: 30 rows (quadgram 4 budgets by 6 lengths, digram at the chosen budget), chosenBudget, chosenBy
  - app/algorithms/playfair/reliability.ts: reliabilityFor(scorer, letters, budget)
  - tests/trials/playfair.test.ts: committed-file trial (6 cases)
affects: [04-24 (single-length re-measure with --length --budget), 04-35 (Playfair page)]

status: complete

key-files:
  created:
    - scripts/measure-playfair.mjs
    - app/algorithms/playfair/attacks/reliability.json
    - app/algorithms/playfair/reliability.ts
    - tests/trials/playfair.test.ts
  modified:
    - app/algorithms/playfair/attacks/budget.ts

key-decisions:
  - "No candidate meets the 15 second column rule in full. 2000000000 is the closest candidate (5 of 6 lengths match), so it is committed with chosenBy recording the override. The 300 letter band is Marginal (17 of 20), not Usually works, and the page must show the stored band."
  - "The budget is a fixed count of letter-iterations W. A text of L letters runs ceil(W / L) iterations, the same count the product uses."
  - "Each cell is 20 texts of exactly L ciphertext letters (research trial m1 seed rule). The same texts are used at every budget."

requirements-completed: []

metrics:
  duration: n/a
  completed: 2026-12-28
---

# Phase 4 Plan 19: Playfair budget measurement Summary

The Playfair budget is measured and committed. Quadgram rates are given at four budgets, and the digram scorer at the chosen one. No budget meets the column rule in full, so the closest candidate is committed and the rule is not bent.

## Measured successes (of 20 texts)

| Budget | 100 | 200 | 300 | 400 | 600 | 1000 |
|--------|-----|-----|-----|-----|-----|------|
| 500000000 | 6 | 7 | 15 | 19 | 18 | 20 |
| 1000000000 | 2 | 13 | 16 | 19 | 19 | 20 |
| 1500000000 | 6 | 13 | 16 | 19 | 20 | 18 |
| 2000000000 (chosen) | 7 | 18 | 17 | 19 | 20 | 20 |
| Digram at 2000000000 | 1 | 10 | 16 | 17 | 20 | 20 |

Lengths matching the column (100 below 0.5, others at least 0.9): 4 of 6 at 500000000, 1000000000 and 1500000000; 5 of 6 at 2000000000.

## Deviations from Plan

- **No candidate met the column rule.** The plan's Task 2 says to stop when no candidate matches. The coordinator instructed a best honest choice with real rates recorded, so 2000000000 was committed with `chosenBy` naming the override. The trial test checks this override rule.
- **Cell count.** The plan's "300 cells" does not match its own arithmetic. Revised scope gives 24 quadgram cells plus 6 digram cells, 600 runs in total.
- **Parts are 1-based**, as the plan says ("--part 1 to 4 of 4"). Runs are split by single run, longest first, not by cell.
- **Single-length re-measure** (`--length L --budget W --fresh`, then `--assemble --length L`) is implemented. Re-running 300 letters at 2000000000 reproduced identical rows.
- **Formatting.** Prettier rewrote reliability.json (whitespace only).

## Gaps and notes

- The timing run was about 5 ns per letter-iteration, below the 7.3 ns estimate. The browser time is plan 24's job.
- Bands come from 20 texts, so a 17 of 20 result has a wide interval. The 300 letter band is sensitive to sampling noise.
- TRAN-01 is not listed as complete, because the 300 letter claim depends on the chosen budget being accepted.
