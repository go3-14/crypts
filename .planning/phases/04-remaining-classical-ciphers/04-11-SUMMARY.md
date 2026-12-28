---
phase: 04-remaining-classical-ciphers
plan: 11
subsystem: engine
tags: [playfair, simulated-annealing, attack, worker-job, digram, quadgram]

requires:
  - phase: 04-05
    provides: app/engine/playfair.ts (playfairSquare, playfairPrepare, playfairDecrypt, playfairLetterCount)
  - phase: 03
    provides: AttackRun, AttackRegistry and the quadgram table loader (app/algorithms/substitution/quadgrams.ts)
provides:
  - app/engine/playfair-search.ts: seeded annealer over the 5 by 5 square, research temperature schedule and move set
  - app/algorithms/playfair/attacks/searchJob.ts: playfairSearchJob generator with refusals and progress
  - app/algorithms/playfair/attacks/budget.ts: PLAYFAIR_LETTER_ITERATION_BUDGET (provisional)
  - app/algorithms/playfair/attacks/index.ts: PLAYFAIR_ATTACKS with the two prefixed keys
affects: [04-19 (budget measurement), 04-35 (Playfair page breaks), 04-24 (browser budget)]

status: complete

key-files:
  created:
    - app/engine/playfair-search.ts
    - app/algorithms/playfair/attacks/budget.ts
    - app/algorithms/playfair/attacks/searchJob.ts
    - app/algorithms/playfair/attacks/index.ts
    - tests/engine/playfair-search.test.ts
  modified: []

key-decisions:
  - "Temperature at 0-based iteration i of N is T0 times (T1 over T0) to the power i over (N minus 1), so the first iteration has T0 and the last has T1 exactly."
  - "The registry also exports the name attacks, because the attack worker reads that export through import.meta.glob. Both names point at one object."
  - "The registry rebuilds its parameters and drops any budget field, so a page message cannot change the measured budget."
  - "The quadgram key needs the table bytes and meta passed in by the caller. The job throws no-table when they are missing."
  - "Progress is yielded after every chunk of 200 iterations, not once per percent, to keep each slice short. The harness throttles the posted messages."

patterns-established:
  - "PlayfairAnneal is a steppable run (step, best, done, acceptedMoves), so a job can yield between chunks."
  - "Refusals (empty, odd, over 1000 letters, no table) throw PlayfairSearchError on the first next(), before any progress."

requirements-completed: []
---

# Phase 4 Plan 11: Playfair annealing search and job Summary

Seeded simulated annealing over the 5 by 5 Playfair square, scored on the decrypt, with a worker job that streams progress and refuses text over 1000 letters.

## Deviations from Plan

- The temperature exponent uses (N minus 1) rather than N, so the schedule hits T0 and T1 exactly at its ends. The plan's wording would leave the first step at a value above T0.
- The "reverse" move is read as: with equal chance, reverse the order of the five rows, or reverse the order of the five columns. The plan did not say which reversal.
- anneal takes the ciphertext as letter codes (Uint8Array, J written as I), not as digram strings. The test "scores the best square on the same decryption the engine gives" checks that the in-loop decrypt matches playfairDecrypt.
- The budget check is done through playfairJobIterations(letters) against the constant, not by running the full 2000000000 budget in a test.

## Gaps and notes

- The budget is provisional and not measured. Plan 19 replaces it.
- No page or worker wiring yet. The quadgram key needs the caller to fetch the table (plan 35).
- Only the engine project and typecheck were run for this plan. The full suite runs once at the end of the track.

## Self-Check: PASSED
