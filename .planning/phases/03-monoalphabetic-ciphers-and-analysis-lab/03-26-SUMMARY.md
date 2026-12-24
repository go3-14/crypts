---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 26
subsystem: ui
tags: [substitution, search, reliability, measurement, quadgrams, restarts]

requires:
  - phase: 03-24
    provides: substitution search worker, runRestarts engine, quadgram table loader and SearchRunner
  - phase: 03-09
    provides: shared reliability lookup (lookupReliability, bandFor) and the measuring script pattern
provides:
  - scripts/measure-substitution.mjs, a split-able measurement (part and combine modes) of the page's own search
  - app/algorithms/substitution/attacks/reliability.json, measured grid (20 restarts) and restart study (20 and 60 restarts) with source, seed, corpus sha256 and date
  - app/algorithms/substitution/reliability.ts, typed lookup with the UI-SPEC length and restart rules, copy, and the restart study rows
  - Reliability note directly above Run, and the restart study table below Run, in SearchRunner.tsx
affects: [03-27 too-short example, 03-28 replay, 03-29 copy link, 03-30..03-32 catalogue and attack index, substitution page visual review]

actuals:
  tokens: 9752
  tasks: 3
  commits: 4
  plan_head_before: 1542cd306e29cdebae265d6b116a5e7aac2ebb0b
  plan_head_after: 8a1a8cdefbeb183e191928d633892c9f656de56f

tech-stack:
  added: []
  patterns:
    - "Each text draws from its own generator seeded from the run seed, the length and the text index, so equal index parts combine to the same counts as one unsplit run"
    - "The part files are combined only when they tile the texts range exactly and share one corpus sha256, seed and date"
    - "The note reads the 20 restart figures from the grid and the other restart counts from the study, as UI-SPEC 'Search lookup' states"

key-files:
  created:
    - scripts/measure-substitution.mjs
    - app/algorithms/substitution/attacks/reliability.json
    - app/algorithms/substitution/reliability.ts
    - tests/ui/substitution-reliability.test.tsx
  modified:
    - app/algorithms/substitution/ui/SearchRunner.tsx

key-decisions:
  - "Success is an exact decryption of the sample by the best candidate, as the plan asks. The research used at least 95 percent of letters correct, which gives the research figures (see Measured rates)"
  - "The note reads the 20 restart rate from the grid (300 texts a cell) and the other counts from the restart study (200 texts a cell), as UI-SPEC says"
  - "Run stays enabled whatever the note says. The note only reads the file"
  - "The table is read as the shared { rows } shape, with restartStudy beside it, not the { lengths } map the plan's verify command names"
  - "The restart study table sits below Run, so the note stays directly above Run"

patterns-established:
  - "Measured substitution rates are read only from reliability.json, and a test fails if a decimal rate literal appears in SearchRunner.tsx or reliability.ts"

requirements-completed: []
# MONO-04 stays open. This plan measures and shows the rate above Run, but the substitution page is not open
# in the catalogue (its flag is unchanged, as the orchestrator asked), and the rest of the page belongs to
# plans 03-27 to 03-32.

duration: 16min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 26: Measured substitution success rates shown above Run

**The substitution search now reads its expected success rate from a committed measurement: 0.3 percent of 300 texts at 40 letters, 70.0 percent at 200 letters and 89.3 percent at 400 letters, all counted as an exact recovery of the sample.**

## Performance

- **Duration:** 16 min
- **Started:** 2026-12-24T12:35:43Z
- **Completed:** 2026-12-24T12:52Z
- **Tasks:** 3 (4 commits, one of them a copy fix)
- **Files modified:** 5 committed, plus the one new test file

## Accomplishments

- `scripts/measure-substitution.mjs` runs the page's own `runRestarts` with the page's own quadgram table (`app/analysis/data/english-quadgrams.q8`, loaded by `loadQuadgrams`) and the page's own `encryptSubstitution` and `decryptSubstitution`. It has part mode (`--part`, `--of`) and combine mode (`--combine`).
- The committed table has the grid (40, 80, 120, 200 and 400 letters, 20 restarts, 300 texts each) and the restart study (40, 80, 120 and 200 letters, 20 and 60 restarts, 200 texts each), with the source record, the seed (2026), the corpus sha256, the measured date and the restart count.
- `reliability.ts` applies the UI-SPEC "Search lookup" rules: the largest measured length at or below the text (capped at 400 letters), then the largest measured restart count at or below the chosen count. Every rate comes from the file.
- The reliability note sits directly above Run and never disables it. The restart study table sits below Run and reads its rows from `restartStudy`.

## Measurement method and success definition

- Corpus: Pride and Prejudice (eBook 1342), 563,924 letters, sha256 `db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883`. The corpus path is not written anywhere.
- Sampling: text i of length L uses its own generator, seeded from the run seed, L and i. It draws a start, a random key (index is the plain letter, value is the cipher letter), and a search seed. The cipher is `encryptSubstitution(plain, key)`.
- Search: `runRestarts(cipher, scoreFn, { seed, restarts })` with the page's quadgram scoring. The candidate is `bestCandidate` (highest score, earliest restart on a tie).
- Success: `decryptSubstitution(cipher, bestCandidate.key) === plain`, exactly. Only letters that occur in the sample can change that decryption, so a letter that never occurs in the text cannot be determined and does not count. The same sentence is on the page.

## Measured rates (committed in reliability.json)

Grid, 20 restarts, 300 texts per length, seed 2026:

| Letters | Recovered | Rate | Band |
|---|---|---|---|
| 40 | 1 of 300 | 0.3 percent | Often fails |
| 80 | 13 of 300 | 4.3 percent | Often fails |
| 120 | 105 of 300 | 35.0 percent | Often fails |
| 200 | 210 of 300 | 70.0 percent | Marginal |
| 400 | 268 of 300 | 89.3 percent | Marginal |

Restart study, 200 texts per row, seed 2026:

| Letters | Restarts | Recovered | Rate | Band |
|---|---|---|---|---|
| 40 | 20 | 1 of 200 | 0.5 percent | Often fails |
| 40 | 60 | 3 of 200 | 1.5 percent | Often fails |
| 80 | 20 | 8 of 200 | 4.0 percent | Often fails |
| 80 | 60 | 21 of 200 | 10.5 percent | Often fails |
| 120 | 20 | 66 of 200 | 33.0 percent | Often fails |
| 120 | 60 | 106 of 200 | 53.0 percent | Marginal |
| 200 | 20 | 146 of 200 | 73.0 percent | Marginal |
| 200 | 60 | 157 of 200 | 78.5 percent | Marginal |

No 60 restart row exists at 400 letters, so the note reads the 20 restart grid row there and says so.

## Why the rates differ from the research targets

The UI-SPEC copy lists research targets (for example 14.0 percent at 80 letters, 60.0 percent at 120, 97.0 percent at 200 and 100 percent at 400). The measured rates above are lower. The cause is the definition, not the engine:

- 03-RESEARCH.md (Q1, method) defines "solved" as the best restart decrypting at least 95 percent of the text's letters correctly. The plan and the orchestrator asked for an exact decryption, which is stricter.
- A diagnostic run (not committed, same sampling and seeds, 300 texts each) counted both definitions on the same texts:

| Letters | Exact (stored) | At least 95 percent of letters (research definition) | Research target |
|---|---|---|---|
| 80 | 13 of 300 | 38 of 300 (12.7 percent) | 14.0 percent |
| 120 | 105 of 300 | 178 of 300 (59.3 percent) | 60.0 percent |
| 200 | 210 of 300 | 282 of 300 (94.0 percent) | 97.0 percent |

With the 95 percent definition, the page's own search reproduces the research figures within sampling error. The stored table keeps the exact definition, because that is what the plan and the page copy say. The research targets are not stored or shown anywhere as measured rates.

The orchestrator's small check (40 texts a length) gave about 10 percent at 80 letters, 55 percent at 150, 68 percent at 250 and 90 percent at 400. The measured 4.3 percent at 80, 70.0 percent at 200 and 89.3 percent at 400 agree within the sampling error of 40 texts.

## Checks run

- **Smoke (task 1):** `CORPUS_FILE=<pride> node scripts/measure-substitution.mjs --corpus "$CORPUS_FILE" --out /dev/null --date 2026-12-24 --seed 2026 --texts 3 --length 40`: exit 0, prints "40 letters, 20 restarts, part 0 of 1 ...", 0.035 s.
- **Table check (task 2, adapted to the `rows` shape):** every grid length has at least 300 texts, successes at most texts, rate equal to successes over texts to three decimals; the restart study has 20 and 60 rows at 40, 80, 120 and 200 letters with at least 200 texts each. Exit 0.
- **Combine and unsplit:** 200 letters, one unsplit run of 300 texts gave 210 of 300, equal to the two parts (111 + 99 = 210). Also the first 200 texts of the grid at 200 letters gave 146, equal to the study's 20 restart row at 200 letters.
- **Second seed (not committed):** 120 letters, seed 2027, 300 texts: 90 of 300 (30.0 percent), against 105 of 300 (35.0 percent) with seed 2026. Both are in the Often fails band, and the difference is within sampling error (95 percent interval about plus or minus 5.4 points for 300 texts at this rate).
- **Reliability tests:** `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/substitution-reliability.test.tsx`: 10 of 10 pass. The six plan behaviours are each covered, plus the restart count above the measured counts, the restart count below the lowest count, a text under 40 letters, and a text over 400 letters.
- **Literal check:** `grep -cE '\b0?\.[0-9]{2,3}\b'` on SearchRunner.tsx and reliability.ts: 0 and 0. The same check runs as a vitest test on the source (`?raw`).
- **Whole projects:** `npm run typecheck` exit 0. `npm run lint` exit 0 (58 warnings, none in the files changed here). `npm run format:check` exit 0. `npx vitest run --project engine`: 68 files, 1006 tests, exit 0. `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: 69 files, 898 tests, exit 0 on the final run.
- **Load-dependent failure (not caused by this plan):** one ui run failed `tests/ui/aes/layout.test.tsx` ("on phone at the last step the slider thumb stays clear of the step counter") while other executors were loading the machine. Run alone, the file passes 45 of 45, and the next full ui run passed 898 of 898.
- **Build:** `npm run build` exit 0 on the built site used for the screenshot, before the last copy fix. The e2e suite was not run (not in the plan).

## Part timings

Each part is a separate process. Wall time is the measured loop only, in seconds.

| Cell | Parts | Wall time per part |
|---|---|---|
| Grid 40 letters | 1 | 2.568 |
| Grid 80 letters | 1 | 4.358 |
| Grid 120 letters | 1 | 6.125 |
| Grid 200 letters | 2 | 5.024 and 4.945 |
| Grid 400 letters | 2 | 9.178 and 8.737 |
| Study 40 letters, 20 and 60 restarts | 1 each | 1.796 and 5.138 |
| Study 80 letters, 20 and 60 restarts | 1 each | 3.000 and 8.586 |
| Study 120 letters, 20 and 60 restarts | 1 each | 4.168 and 12.271 |
| Study 200 letters, 20 and 60 restarts | 1 each | 6.634 and 19.752 |

One text takes about 0.01 s at 40 letters and about 0.06 s at 400 letters with 20 restarts. The `of` values were not raised, because every part finished in well under a minute. The 200 and 400 letter grid cells were split in two so they ran side by side with the others, and at most six processes ran at once.

## Task Commits

1. **Task 1: measuring script with part and combine modes** - `79e1e70` (feat)
2. **Task 2: measured reliability table with source** - `f4a2d41` (feat)
3. **Task 3: note above Run and restart study table below it** - `a2d25b9` (feat)
4. **Copy fix: state what counts as recovered on the note** - `8a1a8cd` (fix)

## Files Created/Modified

- `scripts/measure-substitution.mjs` - part and combine measurement of the page's own search (new)
- `app/algorithms/substitution/attacks/reliability.json` - measured grid and restart study with source (new)
- `app/algorithms/substitution/reliability.ts` - typed lookup, note copy, restart study rows (new)
- `app/algorithms/substitution/ui/SearchRunner.tsx` - note above Run, restart study table below Run, imports `leak.css` for the shared table style
- `tests/ui/substitution-reliability.test.tsx` - ten tests for the note, the table, the placement and the absence of typed rates (new)

`scripts/measure-common.mjs` is listed in the plan's `files_modified`, but it did not need a change: the script uses the `REPO_ROOT`, `checkCorpus`, `corpusLetters`, `loadEngine`, `mulberry32`, `parseOptions`, `runMain` and `writeResult` exports it already has.

## Decisions Made

- Exact decryption is the success rule, as the plan asks. The research's 95 percent rule is recorded above as the reason for the difference from its targets.
- The note's 20 restart figure comes from the grid. The restart study's 20 row at 200 letters (146 of 200) and the grid's first 200 texts agree, but at other lengths the two are separate samples. The table caption says so.
- The restart count range follows UI-SPEC: below the lowest measured count at a length, the note says Not measured. Above the highest, it uses the next lower measured count and says so.
- The success definition sentence was added to the end of the note body. It is not in the UI-SPEC copy table.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical information] Success definition on the page**
- **Found during:** Task 3 review, against the orchestrator's note that success be stated in the script, the result file and on the page
- **Issue:** The note said "recovered the key" without saying what counts as recovered
- **Fix:** Appended "A text counts as recovered when the best key decrypts every letter of it exactly. A letter that never occurs in the text cannot be determined, so it does not count." Tested.
- **Commit:** `8a1a8cd`

### Plan verify command and table shape

- The plan's verify command reads a `lengths` map, but the shared lookup (wave 4) takes `{ rows: [...] }`. The file uses `rows` and `restartStudy.rows`. The same checks were run against that shape (see Checks run). The plan's `lengths` command would not pass as written, and nothing was changed to make it pass.

### Copy not in UI-SPEC

- The restart study table has no heading or caption wording in UI-SPEC. The caption ("Restart study, {n} texts a row. The 20 restart rows here are a separate sample from the main table, so they can differ from the note above.") and the column headings (Letters, Restarts, Recovered, Rate, Band) are new copy. They need a copy review.
- The note's length and restart sentences use the Caesar and affine wording ("Measured at N letters, the next shorter measured length, because this text has M letters."; "Measured with N restarts, the next lower measured count, because M restarts were not measured at this length."). UI-SPEC has one combined sentence, "Measured at {rowN} letters with {rowR} restarts ...", which is not used as written.

### Sampling choices

- Parts: the 200 and 400 letter grid cells were split in two. `of` was not otherwise changed.
- Test 6 of the plan (no rate literal) is a vitest test that reads the two source files with `?raw`, plus the grep command above.

### Not committed

- The second-seed rerun (seed 2027, 120 letters) and the unsplit and diagnostic runs are in the scratchpad only, as the plan asks. The diagnostic script is not in the repository.

## Issues Encountered

- The first run of the ui project after task 3 failed one AES layout test under machine load. It passed alone and in the next full run (see Checks run).
- The catalogue entry for the substitution page is still closed in this build, so the built site shows the planned placeholder (`ciphers/substitution`, 0 console errors, one h1). The flag was not changed, as the orchestrator asked. See Open UI-SPEC items.

## Open UI-SPEC items for this part

These were compared with UI-SPEC "Simple substitution page" and "Search lookup" for the reliability note and the restart table. The page could not be viewed in the real build, so the layout items are unverified.

1. **Not verified visually on the page.** The only screenshot is a component harness with no site stylesheets (`/tmp/claude-1000/s/499901115786/scratchpad/shots-26/runner-200.png`). It showed the note icon overlapping the text and the table cells stacked. The production stylesheet for `.leak-table` is correct on the built lab page (`display: table`, cells `table-cell`), but the note and table placement at 1280 and 360 px still needs a look once the page is open.
2. **Restart table copy and headings** are not in UI-SPEC (see Deviations).
3. **Note wording:** the single UI-SPEC sentence "Measured at {rowN} letters with {rowR} restarts" is not used. The length and restart sentences follow the Caesar and affine pattern instead.
4. **The 400 letter, 60 restart case** is read from the 20 restart grid row and says so, as UI-SPEC step 2 asks.
5. **Owned by later plans:** the too-short example (03-27), the replay (03-28) and the page's catalogue entry and final layout (03-29 to 03-32).

## Known Stubs

None. The note and the table read only the committed file.

## Threat Flags

None. The script reads a corpus from a path the user supplies, never writes it, and writes only the output path it is given. It adds no network endpoint, auth path or schema change.

## Self-Check

- Files exist: `scripts/measure-substitution.mjs`, `app/algorithms/substitution/attacks/reliability.json`, `app/algorithms/substitution/reliability.ts`, `tests/ui/substitution-reliability.test.tsx`, `app/algorithms/substitution/ui/SearchRunner.tsx` (checked with `git status` and the commit list).
- Commits exist: `79e1e70`, `f4a2d41`, `a2d25b9`, `8a1a8cd` (checked with `git log`).
- STATE.md and ROADMAP.md are not changed.

## Self-Check: PASSED
