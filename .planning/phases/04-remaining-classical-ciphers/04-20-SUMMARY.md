---
phase: 04-remaining-classical-ciphers
plan: 20
subsystem: algorithms
tags: [enigma, search, measurement, reliability, facts, trials]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: staged Enigma search and crib engine (plan 16), Enigma machine core (plan 06), Enigma page data (plan 17)
provides:
  - scripts/measure-enigma.mjs with work, assemble, facts and dry-cells modes
  - app/algorithms/enigma/attacks/reliability.json with the eleven measured cells
  - app/algorithms/enigma/facts.json with engine-computed check values
  - reliabilityFor and ENIGMA_FACTS in app/algorithms/enigma/reliability.ts
affects: [Enigma page (plan 30), Enigma visuals (plan 36), break source (plan 42)]

key-files:
  created:
    - scripts/measure-enigma.mjs
    - app/algorithms/enigma/attacks/reliability.json
    - app/algorithms/enigma/facts.json
    - app/algorithms/enigma/reliability.ts
    - tests/trials/enigma.test.ts
  modified: []

key-decisions:
  - "Work units are single trials, claimed one at a time, so any number of workers can run side by side. Each trial writes one result file"
  - "A trial's success needs the true rotor order, window and plugboard pairs. Rings are assumed AAA by the search"
  - "The facts mode also writes repeatOfA: the first repeat of A in 26 presses, from the engine. The Enigma visuals need it for the repeat sentence"

patterns-established:
  - "Measured Enigma rows are keyed by group, pairs and letters. reliabilityFor returns not-measured for any other combination"

requirements-completed: [POLY-03]

status: complete
---

# Phase 4 Plan 20: Enigma staged search measurement Summary

**Rates of the staged Enigma search at each text length, plugboard size and ring setting, measured on the product engine, plus engine check values for the page copy**

## What was built

- `scripts/measure-enigma.mjs`: eleven cells, 230 trials on the Pride and Prejudice text. `--work` runs one or more workers; `--assemble` writes `reliability.json`; `--facts` writes `facts.json`; `--dry-cells` lists the cells. The corpus SHA-256 is checked against the expected value before use.
- `attacks/reliability.json`: rows by group (four-pairs, more-pairs, random-rings), pairs, letters, texts, successes, rate and median milliseconds, with the source block, seed 2026, date 2026-12-28 and restarts 20.
- `facts.json`: `pressFiveA` BDZGO, `repeatOfA` (B at presses 1 and 13), `selfMapCount` 0 over 17,576 windows.
- `reliability.ts`: `reliabilityFor(group, pairs, letters)` returns the band from `bandFor` for a measured row, or the not-measured note. It types no rate.

## Results

| Cell | Texts | Successes | Rate |
|---|---|---|---|
| four pairs, 100 letters | 20 | 3 | 0.150 |
| four pairs, 200 letters | 20 | 17 | 0.850 |
| four pairs, 300 letters | 20 | 20 | 1.000 |
| four pairs, 500 letters | 20 | 19 | 0.950 |
| six pairs, 300 and 500 letters | 20 each | 0 | 0.000 |
| eight pairs, 300 and 500 letters | 20 each | 0 | 0.000 |
| ten pairs, 300 and 500 letters | 20 each | 0 | 0.000 |
| four pairs, random rings, 300 letters | 30 | 0 | 0.000 |

The six, eight and ten pair rows are zero by design: the search caps at four pairs. Random rings fail because the search assumes AAA rings.

## Verification

- `node scripts/measure-enigma.mjs --assemble`: exit 0, 11 cells.
- `npx vitest run --project trials tests/trials/enigma.test.ts`: 9 of 9 passing.
- The facts mode refuses to write unless `selfMapCount` is 0 (it is 0).

## Deviations

- **Parts:** the run used a claim queue of single trials, not `--part I --of K`, at the coordinator's request. Each trial is one file, and every cell has its full texts count.
- **Facts:** `repeatOfA` was added (see key decisions), because the Enigma visuals need the first repeat of A.
- **Restarts:** the 20 restarts apply per stage 2 candidate, and `reliability.json` records that rule.

## Gaps

- The browser timings come from plan 04-24, not this plan. The medians here are the engine's milliseconds on this machine.
