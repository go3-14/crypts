---
phase: 01-live-site-and-first-cipher
plan: 06
subsystem: attacks
tags:
  [
    vigenere,
    ciphertext-only,
    bigram,
    reliability,
    known-plaintext,
    brute-force,
    web-worker,
    vitest,
  ]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    plan: 04
    provides: "Analysis modules (candidates, columns, ioc, english) and the public domain example texts"
  - phase: 01-live-site-and-first-cipher
    plan: 05
    provides: "AttackRegistry and AttackProgress vocabulary, and the worker's import.meta.glob registry"
provides:
  - "Bigram counts from Moby-Dick (955169 letters) with a reproducing script and source record"
  - "bigramScore, logProbability and toValues (add-one conditional bigram model)"
  - "Measured reliability table (10 text lengths by 8 key lengths, 200 trials per cell) and reliabilityFor"
  - "ciphertextOnly generator: key length scoring, chi-squared column shifts, period reduction, bigram ranking"
  - "knownPlaintext generator with partial key and coverage reporting"
  - "bruteForce generator for key lengths 1 to 5 with progress every 4096 keys"
  - "attacks registry with vigenere/ciphertext-only, vigenere/known-plaintext and vigenere/brute-force"
affects: [01-09, 01-10, 01-12]

# Actuals (#2632): chars/4 over the 14 files changed by this plan (43084 characters)
actuals:
  tokens: 10771
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Attacks are generators with eager parameter validation, so bad input throws when the attack is created"
    - "Brute force scores keys over a flat pair table and a Uint8Array of ciphertext values, with no string built per key"
    - "Top candidates are kept in a sorted list; a tie keeps the earlier key, which is the smaller key in counter order"
    - "The reliability reading reads only measured cells and uses the next higher tabulated key length"

key-files:
  created:
    - scripts/gen-bigram-table.mjs
    - app/analysis/data/english-bigrams.json
    - app/analysis/bigram.ts
    - tests/engine/bigram.test.ts
    - app/algorithms/vigenere/attacks/reliability.json
    - app/algorithms/vigenere/attacks/reliability.ts
    - app/algorithms/vigenere/attacks/ciphertextOnly.ts
    - tests/engine/vigenere-ciphertext.test.ts
    - app/algorithms/vigenere/attacks/knownPlaintext.ts
    - app/algorithms/vigenere/attacks/bruteForce.ts
    - app/algorithms/vigenere/attacks/index.ts
    - tests/engine/vigenere-known-brute.test.ts
  modified:
    - tsconfig.json
    - tsconfig.engine.json

key-decisions:
  - "Bigram counts are reproduced from a local copy of Moby-Dick (eBook 2701) through scripts/gen-bigram-table.mjs; the total is 955169 letters, as the research recorded"
  - "logProbability is the conditional add-one form ln((count + 1) / (rowTotal + 26)), precomputed once into a flat table"
  - "Reliability uses the measured cell for an exact tabulated key length and the next higher tabulated length otherwise; key lengths above 12 read the length 12 column as an upper limit"
  - "Brute force validates its key length eagerly and returns a generator; known plaintext validates the same way"
  - "Brute force scores keys over a precomputed pair table and sums in the same order as bigramScore, so the reported score equals bigramScore of the decrypted text exactly"
  - "Ties in score are ordered by key ascending: the counter enumerates keys in ascending order and a later equal score never displaces an earlier one"
  - "The final progress report of a brute force run is at the total, so a 5 letter run reports 2901 progress values and a 4 letter run reports 112"

patterns-established:
  - "Each attack module exports a generator and a plain-data result; the registry in attacks/index.ts is the only place that names them for the worker"
  - "Known-answer tests run brute force only up to 4 letters; the 5 letter run is measured once and left to the end-to-end suite"

# Requirement IDs copied verbatim from the plan frontmatter
requirements-completed: [ATTK-05, ATTK-06, POLY-01]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Bigram counts reproduce the 955169 letter Moby-Dick total and the bigram score is the conditional add-one mean"
    requirement: "ATTK-05"
    verification:
      - kind: unit
        ref: "tests/engine/bigram.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "The ciphertext-only attack ranks CIPHER first on the 300 letter analysis example, with a score above rank 2"
    requirement: "ATTK-05"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-ciphertext.test.ts#ciphertextOnly on the analysis example"
        status: pass
    human_judgment: false
  - id: D3
    description: "The reliability reading matches the measured table, marks unmeasured lengths and uses the next higher tabulated key length"
    requirement: "ATTK-06"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-ciphertext.test.ts#reliabilityFor"
        status: pass
    human_judgment: false
  - id: D4
    description: "The 31 letter example is not recovered at rank 1, suggests key length 13, and reads as often fails with the long key reason and no probability"
    requirement: "ATTK-06"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-ciphertext.test.ts#ciphertextOnly on the too-short example"
        status: pass
    human_judgment: false
  - id: D5
    description: "Known plaintext recovers LEMON from ATTACK and reports the partial key LEM?? from ATT, with coverage and RangeError validation"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-known-brute.test.ts#knownPlaintext"
        status: pass
    human_judgment: false
  - id: D6
    description: "Brute force recovers CIPH from the analysis example over 456976 keys, reports progress every 4096 keys and refuses key lengths above 5"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-known-brute.test.ts#bruteForce"
        status: pass
    human_judgment: false
  - id: D7
    description: "The registry exposes the three Vigenere attacks by their names in order for the worker"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere-known-brute.test.ts#attack registry"
        status: pass
    human_judgment: false

# Metrics
duration: approximately 90 min (start time was not recorded at plan start; includes one stop for plan value decisions)
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: 6f7918c51e203694c6bcd3f4f19ae2085126c6de
plan_head_after: 6ed6a5f44895baa9312c2f7a147bfb0a97168ec2
---

# Phase 1 Plan 06: Vigenere Attacks, Bigram Model and Measured Reliability Summary

**Ciphertext-only, known-plaintext and brute-force (to five letters) Vigenere attacks, ranked by a Moby-Dick bigram model, with the measured reliability reading and a worker registry**

## Performance

- **Duration:** approximately 90 min (start time was not recorded at plan start)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 12 created, 2 modified

## Accomplishments

- Bigram counts from Moby-Dick (Project Gutenberg eBook 2701) are reproduced by `scripts/gen-bigram-table.mjs` from a local copy. The total is 955169 letters and 955168 pairs, as the research recorded.
- `bigramScore` is the mean of the conditional add-one log probability over consecutive pairs, null below two letters.
- The reliability table is the measured 10 by 8 table from the research. `reliabilityFor` marks lengths below 31 letters as not-measured (short), reads key lengths above 12 from the length 12 column as an upper limit (long-key), and otherwise uses the largest tabulated text length not greater than the letter count and the smallest tabulated key length that is at least the key length.
- `ciphertextOnly` scores lengths 1 to 20, keeps the five highest, picks each column's shift by chi-squared, reduces keys to their shortest repeating unit, removes duplicates, and ranks by bigram score (ties by key ascending).
- `knownPlaintext` reports the partial key with ? for uncovered positions, the covered positions, complete, a 32 letter preview and the coverage label.
- `bruteForce` enumerates every key of 1 to 5 letters, keeps the ten best, yields progress every 4096 keys with thousands separators, and throws RangeError for key lengths above 5.
- `attacks` in `app/algorithms/vigenere/attacks/index.ts` registers the three attacks under `vigenere/ciphertext-only`, `vigenere/known-plaintext` and `vigenere/brute-force`.

## Observed Results (measured, not from the plan)

| Case                                                                             | Observed                                                                                                                             |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 300 letter analysis example, key CIPHER                                          | Rank 1 CIPHER (score -2.4872), rank 2 CIPHERCIPHERCIFHER (-2.5718). Top length 6, suggested length 6, reliability usually-works 0.99 |
| 31 letter example, key CIPHER                                                    | Rank 1 DBUSEGPJPGULS (not CIPHER). Top length 13, suggested length 13, reliability often-fails, reason long-key, probability null    |
| Worked example LXFOPVEFRNHR                                                      | Rank 1 preview has 12 letters, as the test expects                                                                                   |
| Brute force, 4 letters, analysis example with CIPH                               | Rank 1 CIPH, 456976 keys, progress label "Trying keys: 4,096 of 456,976"                                                             |
| Brute force, 5 letters, analysis example with CIPHE (one run, outside the suite) | Rank 1 CIPHE (score -2.4872), 11,881,376 keys tried, complete, 2901 progress values, **6795 ms** in the Node 26 engine project       |

The 5 letter timing was first measured at 40 seconds with a per-key function call and modulo arithmetic. The inner loop was then changed to a flat pair table with compare-and-subtract indexing, which brought it to 6.8 seconds. The research measured 8.6 seconds in Node for the same run, and the plan expected about nine seconds.

## Task Commits

Each task was committed atomically:

1. **Task 1: Bigram counts from the public domain source and the scoring function** - `4911d7b` (feat)
2. **Task 2: Reliability table and lookup, ciphertext-only attack, and the known-answer tests** - `484142e` (feat)
3. **Task 3: Known plaintext, brute force up to five letters, and the attack registry** - `6ed6a5f` (feat)

**Plan metadata:** recorded in the docs commit that adds this file (see the orchestrator's completion report).

## Files Created/Modified

- `scripts/gen-bigram-table.mjs` - reproduces the counts file from a local copy of eBook 2701 (Node built-ins only)
- `app/analysis/data/english-bigrams.json` - pair counts with the source record and the letter total
- `app/analysis/bigram.ts` - BIGRAM_COUNTS, logProbability, bigramScore, toValues
- `tests/engine/bigram.test.ts` - counts shape and total, log probability, score and mapping tests
- `app/algorithms/vigenere/attacks/reliability.json` - measured table with source and as-of date
- `app/algorithms/vigenere/attacks/reliability.ts` - RELIABILITY_TRIALS, Reliability type, reliabilityFor
- `app/algorithms/vigenere/attacks/ciphertextOnly.ts` - ciphertextOnly generator and result types
- `tests/engine/vigenere-ciphertext.test.ts` - analysis, too-short, edge, 4000 letter and reliability tests
- `app/algorithms/vigenere/attacks/knownPlaintext.ts` - knownPlaintext generator with validation
- `app/algorithms/vigenere/attacks/bruteForce.ts` - BRUTE_FORCE_MAX_LENGTH, bruteForce generator, pair table
- `app/algorithms/vigenere/attacks/index.ts` - registry of the three attacks
- `tests/engine/vigenere-known-brute.test.ts` - known plaintext, brute force (up to 4 letters) and registry tests
- `tsconfig.json`, `tsconfig.engine.json` - `resolveJsonModule: true`

## Decisions Made

- The reliability reading follows the measured table exactly. Key length 7 is a tabulated column, so it reads column 7 (see Deviations, plan error 1).
- Brute force reports the same number that `bigramScore` gives for the decrypted text, because the pair table is summed in the same order. A test checks the equality for the top candidate.
- Eager validation in `knownPlaintext` and `bruteForce`: bad parameters throw when the attack is created, so the worker reports them as an error before any run starts.
- The tie order is score descending, then key ascending. The enumeration order makes an earlier key the smaller key, so a later equal score never displaces an earlier one. This is implemented in `bruteForce` by the insertion rule and in `ciphertextOnly` by the comparator. The tie-break is not tested with two equal scores; this is the ATTK-05 probe-row assumption recorded in the plan.

## Deviations from Plan

### Plan errors (corrected by the coordinator, recorded here as plan errors)

**1. [Plan error - expected values] Key length 7 is a tabulated column, not an alias for 8**

- **Found during:** Task 2 (reliability tests)
- **Plan said:** reliabilityFor(300, 7) is usually-works at 0.94 with columnM 8; reliabilityFor(200, 7) is marginal at 0.71; key length 7 maps to 8.
- **Evidence:** The plan's own m list is `[3, 4, 5, 6, 7, 8, 10, 12]`, which contains 7. The plan's rule is "the smallest tabulated m that is at least keyLength", which maps 7 to 7. The measured table gives 0.97 at (300, 7) and 0.78 at (200, 7). The research's own note gives 0.97 to 1.00 for key lengths 5 to 7.
- **Resolution:** The coordinator decided the code is right. Tests now assert reliabilityFor(300, 7) = usually-works 0.97 with columnM 7, and reliabilityFor(200, 7) = marginal 0.78 with columnM 7. Two tests cover the next-higher rule on tabulated gaps: reliabilityFor(300, 9) = marginal 0.76 with columnM 10, and reliabilityFor(300, 11) = marginal 0.52 with columnM 12.
- **Files modified:** tests/engine/vigenere-ciphertext.test.ts

**2. [Plan error - 31 letter example] The suggested length for 31 letters is 13, not 20**

- **Found during:** Task 2 (too-short example)
- **Plan said:** the 31 letter example has suggested length 20, and its reliability is often-fails at 0.29 for the cell 31 letters by key length 3.
- **Evidence:** `meanIocByLength` (plan 01-04) returns null for any length with fewer than two letters per column, so with 31 letters no length above 15 is scored. The observed suggested length is 13 (the only length within 0.01 of the top mean). Its reliability reads often-fails with reason long-key, and the probability is null, because 13 is above the measured key length of 12. The 0.29 cell is still correct as a pure lookup (reliabilityFor(31, 3)), but the example does not produce it.
- **Resolution:** The coordinator decided the code is right. The test asserts suggestedLength 13, band often-fails, reason long-key and probability null. The rank 1 assertion (not CIPHER) is kept.
- **Files modified:** tests/engine/vigenere-ciphertext.test.ts

### Auto-fixed and planned-behaviour deviations

**3. [Rule 2 - Missing Critical] Brute force runs its inner loop over a flat pair table**

- **Found during:** Task 3 (timing the 5 letter run)
- **Issue:** The first version called `logProbability` per pair with a fallback check, and a modulo per letter. The 5 letter run took 40 seconds, against the plan's expectation of about nine seconds.
- **Fix:** A 26 by 26 Float64Array of the same log probabilities, compare-and-subtract indexing, and a key counter that wraps instead of a modulo. The sum order is unchanged, so the score is identical to `bigramScore`.
- **Verification:** The 5 letter run dropped to 6795 ms. The 4 letter test asserts that the top candidate's score equals `bigramScore` of the decrypted text.
- **Files modified:** app/algorithms/vigenere/attacks/bruteForce.ts
- **Committed in:** 6ed6a5f

**4. [Planned variation] Progress count and eager validation**

- The plan wrote the final progress report as one per 4096 keys. A run of 456,976 keys therefore reports 112 values: 111 full chunks and a final report at the total. Each report is at most 4096 keys after the previous one.
- Parameter validation runs when the attack is created, not on the first step. Tests use the same `run` helper, so they observe the same throws.

**Total deviations:** 2 plan errors (expected values, corrected by the coordinator), 1 auto-fixed performance correction (Rule 2), 1 planned variation.
**Impact on plan:** No scope creep. Expected values follow the measured table and the coordinator's decisions. The inner loop change keeps the plan's bigram scoring.

## Issues Encountered

- The first brute force inner loop was 40 seconds for 5 letters (see deviation 3). Resolved.
- The first Task 2 test run failed on the key length 7 expectations, which were plan errors (see deviation 1). The stop-and-report step was followed; the coordinator then decided the expectations.

## Requirement and Stub Notes

- `requirements-completed` is ATTK-05, ATTK-06 and POLY-01, copied from the plan. ATTK-05 is served by the bigram ranking and the CIPHER test. ATTK-06 is served by the reliability reading, the not-measured rules and the 31 letter example. POLY-01 is served by known plaintext and the brute force CIPH recovery.
- `.planning/WINDOWS.md` and `.planning/REQUIREMENTS.md` were not edited, as the parallel-wave rule requires. The orchestrator marks the requirement IDs after the wave.
- Known Stubs: none.
- Threat flags: none. The brute force limit at five letters (T-01-10) and the complete flag (T-01-11) follow the threat model. The bigram counts record their source (T-01-SC).

## Next Phase Readiness

- Plans 01-09 and 01-10 can use `attacks` through `useAttack` and the three result types. Results are plain data.
- The 5 letter run is available to the end-to-end suite in plan 01-12 (about 6.8 seconds in Node). The runner must show the count and never start a run above five letters.
- Browser speed for the 5 letter run is not measured here. The research measured 8.8 seconds in headless Chromium.

## Self-Check: PASSED

- Files: all 12 created files and the 2 modified tsconfig files exist (verified with git status and the test runs).
- Commits: 4911d7b, 484142e and 6ed6a5f are ancestors of HEAD.
- Checks: `npx vitest run --project engine` passes 149 of 149 tests across 12 files; `npx tsc -p tsconfig.engine.json --noEmit` exits 0; `npx oxlint --type-aware --config .oxlintrc.json` on the changed files exits 0.
- Policy: no em dashes and no personal or home-directory paths in the files or commit messages.

---

_Phase: 01-live-site-and-first-cipher_
_Completed: 2026-12-23_
