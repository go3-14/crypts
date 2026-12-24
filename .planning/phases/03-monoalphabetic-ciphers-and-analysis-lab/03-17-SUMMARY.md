---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 17
subsystem: analysis
tags: [lab, text-analysis, index-of-coincidence, entropy, autocorrelation, kasiski, reference, engine]

# Dependency graph
requires:
  - phase: 03-02
    provides: English reference file (app/analysis/data/english-reference.json), digram and trigram counting, top n-grams
provides:
  - labModel(text) view model for the text lab: letter counts and percentages, 26 by 26 digram matrix, top digrams and trigrams, index of coincidence, entropy, autocorrelation at distances 1 to 20, key-length table, repeated sequences, empty-copy flags
  - letterEntropyBits and autocorrelation helpers (the text entropy helper that plan 03-02 left out)
  - reference accessors over the committed English and random reference file, validated when loaded
affects: [03-18 lab page, substitution and leak views that read the lab measures]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the files changed)
actuals:
  tokens: 6216    # chars/4 over the 5 files changed (model.ts, reference.ts, two test files, tsconfig.engine.json)
  tasks: 3
  commits: 3      # MEASURED: git rev-list --count bf5fc7c..HEAD, before this SUMMARY commit

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The lab measures come from one letter stream (A to Z, uppercase) so every measure counts the same letters"
    - "Empty input gives null, or an empty-copy flag, never a value computed from zero letters or zero pairs"
    - "Reference values are read from the committed file through a validating accessor that throws on a missing or malformed field"

key-files:
  created:
    - app/lab/model.ts
    - app/lab/reference.ts
    - tests/engine/lab-model.test.ts
    - tests/engine/lab-reference.test.ts
  modified:
    - tsconfig.engine.json

key-decisions:
  - "The lab model keeps the text entropy helper (letterEntropyBits) and the autocorrelation helper in app/lab/model.ts, not in app/analysis, so the files list of this plan holds. Both are new code, so there is no second version of an existing function"
  - "labModel reuses indexOfCoincidence, meanIocByLength, flagFor, topLength, suggestedLength, repeatedSequences, topNgrams and digramCounts from app/analysis instead of writing new versions"
  - "Autocorrelation is an array of 20 values where index k - 1 holds distance k, and null where a distance has no pairs (n minus k is zero or less)"
  - "Repeated sequences are returned in full (maxRows is unbounded). The page shows 10 rows and the Show all control reads the same list"
  - "The model documents that the page enforces the 4,000 character limit. It does not cut the text"
  - "The lab folder is added to tsconfig.engine.json so the typecheck with no DOM library covers it"

patterns-established:
  - "Lab tests check measures against hand-worked values and against the defining formulas, and the reference test checks accessors against the committed JSON"
  - "emptyCopy flags are set at the thresholds: fewer than 1 letter for letters, fewer than 2 for digrams, index and entropy, autocorrelation and key length, fewer than 3 for trigrams, and no repeats"

requirements-completed: []
# The plan lists ANLZ-01, ANLZ-03, ANLZ-04, ANLZ-05 and ANLZ-06. This plan supplies the engine view model and its
# reference accessors, but not the lab page, the copy, the digram heatmap or the key-length and repeats views.
# The orchestrator decides after plan 03-18 (the page) lands.

# Metrics
duration: 4 min
completed: 2026-12-24
---

# Phase 3 Plan 17: Text lab engine view model and reference accessors Summary

**labModel builds every text-lab measure from one A to Z letter stream, and matches the committed Moby-Dick and Pride and Prejudice references exactly**

## Performance

- **Duration:** about 4 min (wall time, including dependency install)
- **Tasks:** 3
- **Files created:** 4
- **Files modified:** 1

## Accomplishments

- `labModel(text)` returns the letter stream, 26 letter counts and percentages (null for no letters), the 26 by 26 digram matrix, top 10 digrams and trigrams with alphabetical ties, the unbiased index of coincidence, Shannon entropy in bits per letter, autocorrelation at distances 1 to 20, the key-length table with top and suggested lengths, and every repeated sequence of 3 or more letters.
- Empty-copy flags for letters, digrams, trigrams, index and entropy, autocorrelation, key length and repeats, set at the thresholds in the plan.
- Reference accessors (`englishReferences`, `randomReference`, `referenceById`, `REFERENCE_LAGS`, `ENGLISH_IOC_REFERENCE`, `RANDOM_IOC_REFERENCE`) read the committed JSON and throw a RangeError when a field, source record or lag count is missing or malformed.
- Check against the full books: running `labModel` on the Moby-Dick and Pride and Prejudice bodies (the same START and END rule as `scripts/gen-english-reference.mjs`) gives exactly the committed letter counts, entropy, index of coincidence and all 20 autocorrelation values (maximum difference 0). The check was a temporary test file, deleted before the commits, and the books are not in the repository.

## Task Commits

1. **Task 1: letter counts and digrams for a passage (tracer)** - `2e92112` (feat)
2. **Task 2: index of coincidence, entropy, autocorrelation, key length, repeats and reference accessors** - `1f61cb3` (feat)
3. **Task 3: edge rules for empty, one-letter and tied input** - `e3c6637` (test)

Task 3 adds tests for the edge rules. Its empty-copy flags were written with the Task 2 model, so that commit holds the flag logic and this one holds only the tests.

## Files Created/Modified

- `app/lab/model.ts` - the lab view model, `labLetters`, `letterEntropyBits`, `autocorrelation`
- `app/lab/reference.ts` - reference accessors and the file validator
- `tests/engine/lab-model.test.ts` - 18 tests: counts, digrams, percentages, IoC, entropy, autocorrelation, key length, repeats, empty input, ties, accents, 4,000 character timing
- `tests/engine/lab-reference.test.ts` - 9 tests: accessors against the committed JSON, research values, malformed-file rejection
- `tsconfig.engine.json` - adds `app/lab/**/*.ts` to the engine typecheck (not in the plan's files list, see Deviations)

## Timing

`labModel` on a 4,000 character passage (the page limit) takes about 4 ms per call after warm-up (seven runs: 3.7, 4.3, 4.1, 6.9, 4.8, 4.5, 4.4 ms, measured in vitest on this machine). The full Moby-Dick body (955,169 letters) takes about 1.1 s, and Pride and Prejudice (563,924 letters) about 1.0 s. Neither is a page path, because the page limit is 4,000 characters.

## Decisions Made

See `key-decisions` in the frontmatter. The main one: the entropy and autocorrelation helpers live in `app/lab/model.ts`, not `app/analysis/entropy.ts`, so the plan's files list holds.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Lab folder added to the engine typecheck**
- **Found during:** Task 2
- **Issue:** `app/lab` was not in `tsconfig.engine.json`, so the typecheck with no DOM library did not cover the lab model. The plan requires the model to have no DOM or UI imports.
- **Fix:** Added `"app/lab/**/*.ts"` to the include list, next to `app/analysis/**/*.ts`.
- **Files modified:** `tsconfig.engine.json`
- **Commit:** `1f61cb3`

### Other choices recorded

- **Key-length null rule:** the plan says "null for any length with fewer than two letters per column". The implementation uses `meanIocByLength` as it stands: a length is null when the text has fewer than two letters per column on average (`n < 2 * length`), and a column with fewer than two letters is left out of that length's mean. The two rules agree for every length whose columns all have at least two letters. The difference is recorded here, not changed.
- **Extra empty-copy flags:** the plan lists four flags (letters, indexEntropy, autocorrelation, keyLength). The model also sets `digrams`, `trigrams` and `repeats`, because the UI-SPEC empty copy for the pairs and repeats sections needs them. This is additive.
- **Ties:** equal-count digrams and trigrams sort alphabetically through `topNgrams`, as ANLZ-03 requires. No change to that helper was needed.

## Issues Encountered

- The plan commit ledger (protocol 0c) was not written before the first commit. The base was then recorded from the worktree check value (`bf5fc7c`), which is the commit HEAD had before any commit in this plan, and `commits` is measured from that base.

## Known Stubs

None.

## Threat Flags

None. No network calls, no new endpoints and no storage.

## Deferred Issues

- `npm run lint` exits 0 with existing jsx-a11y and react warnings in `app/ui/analysis/ColumnHistograms.tsx` and `app/algorithms/vigenere/page.tsx`. They are outside this plan and were left alone.

## Verification run

| Check | Command | Exit code |
|-------|---------|-----------|
| Lab model and reference tests | `npx vitest run --project engine tests/engine/lab-model.test.ts tests/engine/lab-reference.test.ts` | 0 (27 tests) |
| Engine typecheck | `npm run typecheck` (both configs) | 0 |
| Lint | `npm run lint` | 0 (warnings only, none in the lab files) |
| Format | `npm run format:check` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (47 files, 787 tests) |
| Full books against committed references | temporary test, deleted | 0 (exact match) |

## Self-Check

Files exist: `app/lab/model.ts`, `app/lab/reference.ts`, `tests/engine/lab-model.test.ts`, `tests/engine/lab-reference.test.ts`, `tsconfig.engine.json` (changed). Commits `2e92112`, `1f61cb3` and `e3c6637` are on the branch.

## Self-Check: PASSED

## Next Steps

- Plan 03-18 builds the lab page on `labModel`. It must enforce the 4,000 character limit, render only the values this model returns, and use `emptyCopy` for the empty copy.
- The requirements (ANLZ-01, ANLZ-03, ANLZ-04, ANLZ-05, ANLZ-06) stay open until the page exists. The orchestrator marks them.
