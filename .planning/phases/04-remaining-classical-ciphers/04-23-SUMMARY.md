---
phase: 04-remaining-classical-ciphers
plan: 23
subsystem: lab
tags: [identification, profiles, tie-rule, accuracy, trials]
requires:
  - phase: 04-07
    provides: measureStatistics, rankFamilies, rankFamilyCore, guardProfiles, FamilyProfile
provides:
  - profiles.json tuned on Alice in Wonderland, tieRule.ts (R2, TIE_TOL 0.5), accuracy.json, confusion.json, test-samples.json
affects: [04-31 identification page]
key-files:
  created:
    - scripts/measure-identify.mjs
    - app/lab/identify/profiles.json
    - app/lab/identify/tieRule.ts
    - app/lab/identify/accuracy.json
    - app/lab/identify/confusion.json
    - app/lab/identify/test-samples.json
    - tests/trials/identify.test.ts
  modified:
    - .prettierignore
requirements-completed: []
status: complete
---

# Phase 4 Plan 23: Identification profiles, tie rule and test accuracy Summary

**Profiles and tie rule (R2, TOL 0.5) chosen on Alice; Pride and Prejudice scored once: top-1 48.8% to 86.0% from 50 to 1000 letters**

## Built

- `scripts/measure-identify.mjs`: draws 100 samples per family per length with the engines in app/engine, measures the nine statistics with app/lab/identify/statistics.ts, and writes the data. Cells are complete or absent.
- Samples are exactly L letters. Playfair and Hill output is cut to L after encryption.

## Names later plans need

- `tieRule.ts`: `TIE_RULE_NAME = "R2"`, `TIE_TOL = 0.5`, `applyTieRule(candidates, _lengthUsed): FamilyName[]`. Returns `[top]`, or `[top, second]` when their inside counts are equal and distances differ by at most 0.5.
- `accuracy.json`: `byLength[]` rows with `length`, `belowPageLimit`, `samples` (900), `top1`, `top2`, `top1Rate`, `top2Rate`, and for 200 letters and up `tie: {reportedTrue, reportedRate, twoFamilyReports, expectedCreditHalves, expectedCreditRate}`.
- `confusion.json`: `families` and `byLength[{length, counts}]`, rows are the true family, columns the top-1 family.
- `profiles.json`: `{source, fit, lengths, families}`, passes `guardProfiles`.

## Tie rule (tuning text, 2,700 samples at 200, 400 and 1000 letters)

| Rule | TOL | Literal share | Pair reports | Expected credit |
|------|-----|---------------|--------------|-----------------|
| R0 | - | 85.44% | 0.00% | 85.44% |
| R1 | - | 87.33% | 5.70% | 84.67% |
| R2 | 0.25 | 85.78% | 1.00% | 85.48% |
| R2 | 0.50 | 86.11% | 1.85% | 85.59% (chosen) |
| R2 | 1.00 | 86.48% | 3.67% | 85.43% |
| R3 | 0.25 | 87.44% | 6.33% | 84.67% |
| R3 | 0.50 | 87.56% | 6.81% | 84.72% |
| R3 | 1.00 | 87.85% | 8.37% | 84.57% |

The margin over R0 is 0.15 points (about four samples), so the choice is close to flat.

## Test accuracy (Pride and Prejudice, 900 samples per length, scored once)

| Letters | Top-1 | Research top-1 | Top-2 | Research top-2 |
|---------|-------|----------------|-------|----------------|
| 50 | 48.78% | 48.4% | 63.44% | 65.8% |
| 100 | 59.56% | 61.4% | 73.44% | 77.2% |
| 200 | 75.33% | 77.2% | 87.44% | 89.4% |
| 400 | 81.44% | 85.7% | 93.56% | 94.9% |
| 1000 | 86.00% | 88.0% | 93.89% | 95.4% |

The research figures came from 1,800 samples per length with other generators (for example, a different Vigenere key range and permutation-based transpositions). They are a comparison only, not a like-for-like test.

Most confused pairs (top-1, unordered, all lengths): Autokey and Enigma 164; Autokey and Vigenere 123; Enigma and Hill3 109; Enigma and Vigenere 105; Autokey and Hill3 102.

## Deviations

1. **Tie criterion changed.** The plan's criterion (true family inside the reported set) always favours the wider report, so it would pick TOL 1.0 whatever the data. The script scores expected credit instead: a correct single family is worth 1, a correct two-family report 1/2. The literal share is printed beside it. Fixed before the tuning selection ran.
2. **Corpus size.** The shared `checkCorpus` refuses files under 500000 bytes, and Alice is 174 KB. The script pins each book by SHA-256 and does not change measure-common.mjs.
3. **Tie rule and accuracy.** Top-1 and top-2 come from the ranking. The tie rule is applied in the `tie` block and does not change the top-1 count.
4. **No researchReference** in accuracy.json, per the orchestrator note. Research figures appear only in this file.
5. **`.prettierignore`** excludes test-samples.json, which is 4,500 generated samples and would expand to about 70,000 lines.
6. Processes: one per text (tune 2.5 s). No workers were needed.

## Gaps

- No page is built. LERN-04 is partly met here (data and trials test); the page is in plan 31. requirements-completed is empty.

## Self-Check: PASSED

Files exist in the worktree. The trials test re-ranks test-samples.json and matches accuracy.json and confusion.json exactly.

## After review

- C-06: `--assemble --set test` refuses to overwrite app/lab/identify/accuracy.json unless `--rescore` is given. The refusal comes before any corpus is read (test: tests/engine/measure-identify-guard.test.ts). Nothing was re-measured. The tuning cells are still not committed, so the profiles cannot be rebuilt from the repository. That is recorded as open, not fixed here.
