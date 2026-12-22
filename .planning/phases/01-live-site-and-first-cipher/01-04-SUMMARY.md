---
phase: 01-live-site-and-first-cipher
plan: 04
subsystem: analysis
tags: [vigenere, kasiski, index-of-coincidence, chi-squared, frequency, public-domain-text, vitest]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Pure Vigenere engine (checkKey, encrypt, lettersOf) and PLAYER_CHAR_LIMIT from plan 01-01"
provides:
  - "Letter counts, percentages and most common letter (app/analysis/frequency.ts)"
  - "Index of coincidence, null below two letters (app/analysis/ioc.ts)"
  - "English reference values: Lewand frequencies, ENGLISH_IOC 0.0667, RANDOM_IOC 0.0385 (app/analysis/english.ts)"
  - "Kasiski repeated sequences with distances and factors (app/analysis/kasiski.ts)"
  - "Column split, chi-squared fit, best shift, key reduction and key-to-letters (app/analysis/columns.ts)"
  - "Mean IoC by key length, top, suggested and multiple flags, SUGGESTED_TOLERANCE 0.01 (app/analysis/candidates.ts)"
  - "Analysis, worked and too-short example texts with recorded sources (app/algorithms/vigenere/examples.ts)"
affects: [01-06, 01-08, 01-09, 01-10, 01-12]

# Actuals (#2632): chars/4 over the ten files this plan created
actuals:
  tokens: 6258
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Analysis functions are pure, ASCII A to Z only, and return null or empty results for empty input"
    - "Kasiski reports each maximal repeat once, found from 3-letter seeds extended to the right"
    - "Length scores are null when a length has fewer than two letters per column"

key-files:
  created:
    - app/analysis/frequency.ts
    - app/analysis/ioc.ts
    - app/analysis/english.ts
    - app/analysis/kasiski.ts
    - app/analysis/columns.ts
    - app/analysis/candidates.ts
    - app/algorithms/vigenere/examples.ts
    - tests/engine/analysis-basic.test.ts
    - tests/engine/analysis-kasiski-columns.test.ts
    - tests/engine/examples.test.ts
  modified: []

key-decisions:
  - "keepTopLengths returns the lengths in ranking order (highest mean first, ties to the smaller length)"
  - "WORKED_EXAMPLE carries a source record with url null (a textbook convention) so that every example records its source, as the plan's truths require"
  - "bestShift is tested on the letters of the pangram sentence repeated three times, shifted by 4"

patterns-established:
  - "Each analysis module is a pure function set with its own known-answer tests under the engine Vitest project"
  - "Example passages are kept at 300 letters with their spaces and punctuation, and their source is recorded beside the text"

# Requirement IDs copied verbatim from the plan frontmatter
requirements-completed: [POLY-01, ATTK-06]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Letter counts, percentages and most common letter count only ASCII A to Z and return zeros or null for empty input"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-basic.test.ts#letterCounts, letterPercentages, mostCommon"
        status: pass
    human_judgment: false
  - id: D2
    description: "Index of coincidence matches the known answers AABB 1/3, AAAA 1, ABCD 0 and returns null below two letters"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-basic.test.ts#indexOfCoincidence"
        status: pass
    human_judgment: false
  - id: D3
    description: "English reference values ENGLISH_IOC 0.0667, RANDOM_IOC 0.0385 and 26 Lewand percentages summing to about 100"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-basic.test.ts#English reference values"
        status: pass
    human_judgment: false
  - id: D4
    description: "Kasiski repeats report CIPHER at positions 0 and 6 with distance 6 and factors 2, 3 and 6, drop contained repeats and return empty for no repeat"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-kasiski-columns.test.ts#repeatedSequences"
        status: pass
    human_judgment: false
  - id: D5
    description: "Column split, key reduction and the shift-4 best-shift recovery over a repeated English sentence"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-kasiski-columns.test.ts#columnsOf, reduceKey, chiSquared and bestShift"
        status: pass
    human_judgment: false
  - id: D6
    description: "Mean IoC by key length, top and suggested length, the five kept lengths and the top and multiple flags"
    requirement: "ATTK-06"
    verification:
      - kind: unit
        ref: "tests/engine/analysis-kasiski-columns.test.ts#candidate length scores"
        status: pass
    human_judgment: false
  - id: D7
    description: "Analysis example is 300 letters of public domain Pride and Prejudice with its Gutenberg source record, worked and too-short examples are correct"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/examples.test.ts"
        status: pass
    human_judgment: false

# Metrics
duration: approximately 30 min (start time was not recorded at plan start)
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: 8c716cc83eb463e115ffdaf50423bf01064d38aa
plan_head_after: 6e4d06ad92f5d8f8a9eb97ac7303cac06aa1f71f
---

# Phase 1 Plan 04: Vigenere Analysis Statistics and Public Domain Examples Summary

**Pure analysis layer for the Vigenere leak and attack (index of coincidence, Kasiski repeats, column chi-squared fit and key-length scores) plus a 300-letter Pride and Prejudice analysis passage with its Gutenberg source record**

## Performance

- **Duration:** approximately 30 min (start time was not recorded at plan start)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 10 created, 0 pre-existing files modified

## Accomplishments

- Letter counts, percentages and the most common letter count only ASCII A to Z. Accented letters are not counted. Empty input gives zeros or null.
- Index of coincidence gives 1/3 for AABB, 1 for AAAA and 0 for ABCD, and null below two letters.
- Kasiski repeats find each maximal repeat once. CIPHERCIPHER reports CIPHER at positions 0 and 6 with distance 6 and factors 2, 3 and 6. Contained repeats such as HER are dropped.
- The column fit recovers a shift of 4 from a repeated English sentence. Key reduction gives LEMONLEMON to LEMON, [1,2,1,2] to [1,2] and [1,2,3] to itself.
- Mean IoC by key length, top and suggested length (tolerance 0.01), the five kept lengths and the top and multiple flags are implemented and tested with constructed score lists.
- The analysis passage is the first 300 ASCII letters of Pride and Prejudice (374 characters with spaces and punctuation, within PLAYER_CHAR_LIMIT 400). It starts "It is a truth universally acknowledged," and ends "...of their daughte". The worked example ATTACKATDAWN with LEMON gives LXFOPVEFRNHR. The too-short example is the first 31 letters of the passage, ending "acknowledg", with key CIPHER.

## Task Commits

Each task was committed atomically:

1. **Task 1: Letter counts, index of coincidence and English reference values** - `7f778c4` (feat)
2. **Task 2: Kasiski repeats, columns, chi-squared fit, key reduction and candidate length scores** - `02bc171` (feat)
3. **Task 3: Public domain example texts with recorded source, and their tests** - `6e4d06a` (feat)

**Plan metadata:** recorded in the docs commit that adds this file (see the orchestrator's completion report).

_Note: TDD tasks may have multiple commits (test → feat or fix → refactor)_

## Files Created/Modified
- `app/analysis/frequency.ts` - letterCounts, letterPercentages, mostCommon
- `app/analysis/ioc.ts` - indexOfCoincidence (null below two letters)
- `app/analysis/english.ts` - ENGLISH_FREQUENCY_PERCENT (Lewand), ENGLISH_IOC 0.0667, RANDOM_IOC 0.0385
- `app/analysis/kasiski.ts` - repeatedSequences and the Repeat type
- `app/analysis/columns.ts` - columnsOf, chiSquared, bestShift, reduceKey, keyToString
- `app/analysis/candidates.ts` - meanIocByLength, topLength, suggestedLength, keepTopLengths, flagFor, SUGGESTED_TOLERANCE, CANDIDATE_LENGTHS
- `app/algorithms/vigenere/examples.ts` - ANALYSIS_EXAMPLE, WORKED_EXAMPLE, SHORT_EXAMPLE, EXAMPLES with source records
- `tests/engine/analysis-basic.test.ts` - known answers for counts, IoC and the English values
- `tests/engine/analysis-kasiski-columns.test.ts` - Kasiski, columns, key reduction, shift recovery and length scores
- `tests/engine/examples.test.ts` - letter counts, worked vector, key rules, player limit and source checks

## Decisions Made
- `keepTopLengths` returns the lengths in ranking order (highest mean first, ties to the smaller length). The plan did not fix the order, and the ranking order is the one the leak section needs to show the strongest candidates first.
- `WORKED_EXAMPLE` has a source record with `url: null`. The plan said it has no source, but its truths say every example records its source. The record names the example as a traditional textbook exercise, which carries no copyright.
- The bestShift test uses the letters of "the quick brown fox jumps over the lazy dog" repeated three times and shifted by 4. It recovers shift 4.

## Deviations from Plan

### Auto-fixed Issues

None - plan executed as written. The source text was taken from the verified local copy of the Project Gutenberg file pg1342.txt named in the orchestrator's notes, not downloaded again, as the executor brief instructs. Nothing from that file was copied into the repository beyond the 300-letter passage.

**Total deviations:** 0 auto-fixed
**Impact on plan:** None. The worked example source record is a reconciliation of two plan statements (see Decisions Made), not a change to any value.

## Issues Encountered
- One fixture in `tests/engine/analysis-kasiski-columns.test.ts` was mis-written before the first run (a length-2 mean of 0.058 would have been the suggested length, not 3). It was corrected to 0.05 before the test first ran. The expected value 3 and the rule are unchanged.
- No other issues. `npm ci` completed with 0 vulnerabilities, and `npm run typegen` ran before the first type check.

## User Setup Required

None - no external service configuration required.

## Requirement and Stub Notes

- `requirements-completed` is `POLY-01` and `ATTK-06`, copied from the plan. ATTK-06 is served here by the length scores and the suggested-length rule. The reliability band itself belongs to plan 01-06, so ATTK-06 is only partly complete in this plan.
- `.planning/WINDOWS.md` and `.planning/REQUIREMENTS.md` were not edited, as the parallel-wave rule requires. The orchestrator should mark the requirement IDs after the wave.
- Known Stubs: none.

## Next Phase Readiness
- Plans 01-06 (attack runner and reliability band), 01-08 (leak section) and 01-10 (input controls, using the example texts) can import the modules from `app/analysis/` and `app/algorithms/vigenere/examples.ts`.
- `ANALYSIS_EXAMPLE` is ready for the default page. Its `source` record carries the title, author, publisher, URL, licence and retrieval date that the page needs to show.

## Self-Check: PASSED

- All ten created files exist on disk.
- Commits 7f778c4, 02bc171 and 6e4d06a are ancestors of HEAD.
- `npx vitest run --project engine` passes 61 of 61 tests across 5 files.
- `npx tsc -p tsconfig.engine.json --noEmit` exits 0.
- `npx oxlint --type-aware --config .oxlintrc.json app/analysis app/algorithms/vigenere` exits 0.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
