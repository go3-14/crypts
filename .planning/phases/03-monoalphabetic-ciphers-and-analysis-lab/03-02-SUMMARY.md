---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 02
subsystem: analysis
tags: [quadgram, n-gram, entropy, index-of-coincidence, autocorrelation, generator, engine]

# Dependency graph
requires:
  - phase: 02 (existing bigram table, scripts/gen-bigram-table.mjs)
    provides: the marker and letter rule that the new generators reuse
provides:
  - committed 8-bit quadgram table (456976 bytes) built from Moby-Dick by a committed script
  - committed English reference measures (entropy, index of coincidence, autocorrelation at lags 1 to 20) for Moby-Dick, Pride and Prejudice and a seeded random text
  - pure engine helpers for digram and trigram counting, top n-grams and quadgram scoring
affects: [03-03, 03-04, substitution search (quadgram worker), text analysis lab, leak charts]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the text files changed)
actuals:
  tokens: 10376   # chars/4 over the 9 text files changed (the 456976-byte binary is excluded)
  tasks: 3
  commits: 4      # MEASURED: git rev-list --count bc254bb..HEAD, before this SUMMARY commit

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Generated data is committed with a source record (source title, publisher, url, licence, retrieved date, sha256 of the input)"
    - "Generators read the source text from a path argument, never copy it into the repository, and take the retrieved date as an argument"
    - "Quantised log10 table: value = lo + q * (hi - lo) / 255, with lo and hi rounded outward to six decimals"

key-files:
  created:
    - scripts/gen-quadgram-table.mjs
    - scripts/gen-english-reference.mjs
    - app/analysis/data/english-quadgrams.q8
    - app/analysis/data/english-quadgrams.meta.json
    - app/analysis/data/english-reference.json
    - app/analysis/ngram.ts
    - tests/engine/gen-quadgram-table.test.ts
    - tests/engine/gen-english-reference.test.ts
    - tests/engine/ngram.test.ts
    - tests/engine/fixtures/english-fixture.txt
  modified: []

key-decisions:
  - "Quadgram scores are the sum of table values over windows, with a count floor of 0.01 (research Q1 choice, not a published constant)"
  - "The quadgram table is not imported by app/analysis/ngram.ts. The search worker reads the bytes and passes them in, so the table stays out of the main bundle"
  - "The generated JSON is formatted with prettier after the generator runs, because format:check covers app/analysis/data"
  - "No trigram reference table is shipped (UI-SPEC C40)"
  - "app/analysis/english.ts is unchanged. The app constant 0.0667 stays as the reference value (C68)"

patterns-established:
  - "Reference values are measured by a committed script from a named source, then tested for byte-identical reruns on a self-written fixture"
  - "Pure n-gram helpers return an empty result (zero matrix, empty map) or null for too-short input, never a value computed from zero windows"

requirements-completed: []
# The plan lists ANLZ-03, ANLZ-04, ANLZ-06 and MONO-04. This plan supplies their data and counting helpers,
# but not the lab views, the search or the text entropy helper, so none is marked complete here.
# The orchestrator decides after the lab and search plans land.

# Metrics
duration: not measured (the plan start timestamp was not recorded at execution start)
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 02: Quadgram table, English reference and n-gram counting helpers

**A committed quadgram table (456976 bytes, from Moby-Dick) and committed English reference measures, both built by scripts with source records, plus pure digram, trigram and quadgram helpers tested on hand-counted cases.**

## Performance

- **Duration:** not measured
- **Started:** not recorded
- **Completed:** 2026-12-24
- **Tasks:** 3 of 3
- **Files created:** 10 (2 generators, 3 data files, 1 engine module, 3 test files, 1 fixture)

## Accomplishments

- `scripts/gen-quadgram-table.mjs` counts all 955,166 quadgram windows of Moby-Dick (eBook 2701) and writes one byte per quadgram. The quantisation range is lo -7.980079 and hi -2.487039. These match the research (Q1) to the printed precision.
- `scripts/gen-english-reference.mjs` measures entropy, the unbiased index of coincidence and autocorrelation at lags 1 to 20 for Moby-Dick, Pride and Prejudice and a seeded uniform random text (mulberry32, seed 42).
- `app/analysis/ngram.ts` provides `digramCounts`, `trigramCounts`, `topNgrams`, `letterValues`, `dequantise`, `dequantiseTable` and `quadgramScore`. It has no DOM or UI imports.
- The quantisation round trip is tested: every dequantised entry is within half a level of its exact log10 value.

## Measured values

Committed in `app/analysis/data/english-reference.json`, produced by `scripts/gen-english-reference.mjs`:

| Text | Letters | Entropy (bits) | IoC | Autocorrelation lag 1, 2, 3 |
|---|---|---|---|---|
| Moby-Dick | 955,169 | 4.175764 | 0.065264 | 0.033186, 0.044127, 0.063529 |
| Pride and Prejudice | 563,924 | 4.181610 | 0.065385 | 0.033850, 0.043103, 0.062599 |
| Uniform random (seed 42) | 955,169 | 4.700413 | 0.038462 | 0.038602, 0.038253, 0.038550 |

These agree with the research measurements in 03-RESEARCH.md Q7 (entropy 4.1758 and 4.1816, IoC 0.0653 and 0.0654, random 4.7004 and 0.0385).

## Size of the quadgram table

- Raw: **456,976 bytes** (`app/analysis/data/english-quadgrams.q8`)
- Gzipped with `gzip -9`: **63,638 bytes** (about 62 KiB). Default `gzip` gives 67,200 bytes. Node's `zlib` gzip level 9 gives 63,228 bytes. Brotli gives 52,779 bytes.
- The research estimated 63 KB gzipped, so the measurement agrees.

## Source records (sha256 of the downloaded inputs, read only, not in the repository)

- Moby-Dick, Project Gutenberg eBook 2701: `b5e88b71a1cda068e9ab1d94344c9d932338ba6da1a66def97a1aecd9cfcc87d`
- Pride and Prejudice, Project Gutenberg eBook 1342: `db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883`

Both were retrieved on 2026-12-24. The generators received that date as an argument. Neither script hard-codes a date.

## Task Commits

1. **Task 1: Tracer, quadgram generator and committed table** - `e2eb8b5` (feat)
   Tracer verify ran end to end and passed (9 tests). The gate had no `blocking-human` attribute, so execution continued.
2. **Task 2: English reference generator and committed measures** - `384290a` (feat)
3. **Task 3: Digram and trigram counting helpers (TDD)** - `2f0df30` (test, RED: 10 of 15 tests failed with "is not a function") and `47314b9` (feat, GREEN: 15 of 15 pass)

## Files Created/Modified

- `scripts/gen-quadgram-table.mjs` - builds the quadgram byte table and its meta record from a source path argument
- `scripts/gen-english-reference.mjs` - builds the English and random reference measures
- `app/analysis/data/english-quadgrams.q8` - 456,976-byte table, one byte per quadgram
- `app/analysis/data/english-quadgrams.meta.json` - source record, floor 0.01, window count, and lo and hi
- `app/analysis/data/english-reference.json` - three references, each with a source or generator record
- `app/analysis/ngram.ts` - counting, ranking and quadgram scoring helpers
- `tests/engine/gen-quadgram-table.test.ts` - 9 tests: reruns, size, date argument, round trip, committed table, English above shuffle
- `tests/engine/gen-english-reference.test.ts` - 10 tests: reruns, lag count, source sha256, entropy and IoC of a hand-built text, committed values
- `tests/engine/ngram.test.ts` - 15 tests: digram, trigram, top n-gram, letter values, quadgram scoring, engine boundary
- `tests/engine/fixtures/english-fixture.txt` - a self-written passage (3,572 letters) with the START and END markers. It is not from either book

## Decisions Made

- The score is the sum of table values over windows, as in research Q1 and Pattern 3.
- `app/analysis/ngram.ts` does not load the table. The search worker (plan 03-24) reads the bytes and passes them in.
- Committed JSON is formatted with prettier after the generator runs. `format:check` covers `app/analysis/data`, and the generator output alone does not match prettier style. The note is in both generator headers.
- `app/analysis/english.ts` is unchanged. The bigram table and its generator are unchanged.

## Deviations from Plan

### Corrected expectations in the plan

**1. [Rule 1 - Bug] Digram expectations for THETHE were wrong in the plan**
- **Found during:** Task 3 (writing the RED tests)
- **Issue:** The plan says `digramCounts("THETHE")` gives H to E 1 and H to T 1. The pairs are TH, HE, ET, TH, HE, so the correct counts are TH 2, HE 2, ET 1, and H to T is 0.
- **Fix:** The test asserts the hand-counted values (TH 2, HE 2, ET 1, H to T 0, total 5).
- **Files modified:** tests/engine/ngram.test.ts
- **Commit:** 2f0df30

**2. [Rule 1 - Bug] "A B" pairing expectation contradicted the plan's own rule**
- **Found during:** Task 3
- **Issue:** The plan says `"A B"` gives zero pairs, but the same plan says pairs can span a removed space. The bigram table (scripts/gen-bigram-table.mjs) pairs across spaces. The letters are A and B, so the one pair is AB.
- **Fix:** The test asserts one pair, AB, which follows the bigram convention.
- **Files modified:** tests/engine/ngram.test.ts
- **Commit:** 2f0df30

**3. [Plan wording] Fixture length**
- The plan asks for a fixture of "about 2000 letters". The written passage has 3,572 letters. The tests only need a deterministic input, so the length was kept.

**Total deviations:** 3 (2 corrected expectations, 1 fixture length). None changes an interface or a file list.

## Issues Encountered

- None blocking. `npm run typecheck`, `npm run format:check` and `npm run lint` all exit 0. Lint shows 30 existing warnings in files this plan does not touch.

## Gate and check results

- `npx vitest run --project engine tests/engine/gen-quadgram-table.test.ts`: 9 passed, exit 0
- `npx vitest run --project engine tests/engine/gen-english-reference.test.ts`: 10 passed, exit 0
- `npx vitest run --project engine tests/engine/ngram.test.ts`: 15 passed, exit 0 (before implementation: 10 failed, exit 1)
- `npx vitest run --project engine` (whole project): 43 files, 745 tests passed, exit 0
- `npm run typecheck`: exit 0
- `npm run format:check`: exit 0
- `npm run lint`: exit 0 (30 warnings, none in files from this plan)
- The ui and trials projects are not affected by these engine-only changes, so they were not run.
- Generator reruns: the quadgram and reference generators give byte-identical output on repeated runs (tested on fixtures). Regenerating `english-reference.json` from the two books gave the same bytes as the first run. Prettier then reformatted that JSON file only, as the header note in the generator describes.

## Not Done or Not Verified

- **Text entropy helper:** the plan's must-have says the entropy helpers return null for fewer than two letters. No text-side entropy helper is in this plan's tasks, so none was written here. The lab plan has to add it. The reference values are in place.
- **Requirements not marked complete:** ANLZ-03, ANLZ-04, ANLZ-06 and MONO-04 need the lab views and the search, which come in later plans.
- **Quadgram scoring speed and success:** the research measures these. They were not re-measured here, because the search worker is not part of this plan.
- **Book text:** the new files hold numbers and a self-written fixture only. The phrase "It is a truth universally acknowledged" already appears in `app/algorithms/vigenere/examples.ts` and `tests/engine/examples.test.ts`. Those files predate this plan and are not changed here.
- No STATE.md or ROADMAP.md change was made, as instructed.

## Next Phase Readiness

- The quadgram table, its meta record and `quadgramScore` are ready for the search worker (plan 03-24).
- The English reference values are ready for the lab's leak charts (plans 03-04 and the lab plan), each with its source record.
- Plan 03-03 is independent of this plan's files.

## Self-Check: PASSED

- All 10 created files exist in the worktree.
- All four task commits (`e2eb8b5`, `384290a`, `2f0df30`, `47314b9`) are ancestors of HEAD.
- No STATE.md or ROADMAP.md change is in the diff.
