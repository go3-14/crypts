---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 09
subsystem: testing
tags: [caesar, reliability, measurement, chi-squared, pride-and-prejudice, vitest]

# Dependency graph
requires:
  - phase: 03-08
    provides: the Caesar page, rankShifts and the Rank all 26 shifts break
provides:
  - shared reliability lookup (bands, next shorter measured length, belowRange) for the monoalphabetic breaks
  - committed measurement script for the Caesar ranking, with a source record and a --check mode
  - measured Caesar success table, read by the Caesar page before the break runs
affects: [03-11, 03-12, 03-19, 03-22]

# Actuals (#2632), chars/4 over the git diff of this plan
actuals:
  tokens: 8959
  tasks: 3
  commits: 3
# Measured from the plan's commit ledger (#3968): commits = plan_head_before..plan_head_after
plan_head_before: 054380495476d01b81f025816b86293905db4f93
plan_head_after: 6d0a114b7435c21e15594a3384f87e2e058de38e

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "measured tables are committed JSON with a source record, produced by a script and read at build time"
    - "measuring scripts load the app's TypeScript through Vite's runnerImport, so the page's own functions are measured"

key-files:
  created:
    - app/attacks/reliabilityLookup.ts
    - tests/engine/reliability-lookup.test.ts
    - scripts/measure-common.mjs
    - scripts/measure-caesar.mjs
    - tests/engine/measure-common.test.ts
    - app/algorithms/caesar/attacks/reliability.json
    - app/algorithms/caesar/reliability.ts
    - tests/ui/caesar-reliability.test.tsx
  modified:
    - app/algorithms/caesar/page.tsx

key-decisions:
  - "The Caesar note sits in How it breaks, directly before the break block, so it is above the Rank all 26 shifts button and before any run (CONTEXT D-10, plan 03-09)."
  - "The note reads the length from the letters of the break text, which is the text the ranking is run on."
  - "Bands use the thresholds of UI-SPEC C63: 0.9 or more is Usually works, 0.5 to 0.89 is Marginal, under 0.5 is Often fails."
  - "The corpus is the Pride and Prejudice text between its START and END markers; only its sha256 is recorded."

patterns-established:
  - "Measuring script refusals: a bad corpus exits 1 with a named message and writes no file"
  - "--check recomputes the 10 letter row with the stored seed and exits 1 on any difference, writing nothing"

requirements-completed: []
# MONO-01 is listed in the plan. This plan delivers the measured reliability note and its measurement only.
# The orchestrator decides whether MONO-01 is complete after the other Caesar plans.

# Metrics
duration: 8min
completed: 2026-12-24
status: complete
---

# Phase 3 Plan 09: Measured Caesar success rate shown before the break

**Caesar success rates measured by a committed script (1000 texts per length, seed 2026) and shown from the committed table above the Rank all 26 shifts button**

## Performance

- **Duration:** about 8 min of execution
- **Started:** 2026-12-24T11:09:12Z
- **Completed:** 2026-12-24T11:17:00Z
- **Tasks:** 3 of 3
- **Files modified:** 9 (8 created, 1 modified)

## Accomplishments

- Shared lookup `lookupReliability` reads the largest measured length not above the text length, with the three bands and a `belowRange` flag for texts shorter than every row.
- `scripts/measure-common.mjs` refuses an unset, missing, too small (under 500000 bytes) or unmarked corpus with a named message and writes nothing. It is the only file that calls `runnerImport`.
- `scripts/measure-caesar.mjs` measures the page's own `rankShifts` and `caesarEncrypt` at 10, 20, 30, 40, 60, 80, 120, 200 and 400 letters, 1000 texts each, and writes `reliability.json` with the source record, the corpus sha256 and the seed. Its `--check` mode reproduces the 10 letter row.
- The Caesar page renders the note from `reliability.json` before the break. No rate is typed in the page or in `reliability.ts`.

## Measured Caesar success rates

Corpus: Pride and Prejudice (Project Gutenberg eBook 1342), retrieved 2026-12-24. Corpus sha256 `db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883`, 563924 letters between the markers. Seed 2026. Ranking: `rankShifts`, chi-squared. Success: the top-ranked shift equals the shift used.

| Letters | Texts | Successes | Rate  | Band          |
|---------|-------|-----------|-------|---------------|
| 10      | 1000  | 775       | 0.775 | Marginal      |
| 20      | 1000  | 926       | 0.926 | Usually works |
| 30      | 1000  | 977       | 0.977 | Usually works |
| 40      | 1000  | 988       | 0.988 | Usually works |
| 60      | 1000  | 999       | 0.999 | Usually works |
| 80      | 1000  | 1000      | 1.000 | Usually works |
| 120     | 1000  | 1000      | 1.000 | Usually works |
| 200     | 1000  | 1000      | 1.000 | Usually works |
| 400     | 1000  | 1000      | 1.000 | Usually works |

The research targets in UI-SPEC (76.4, 93.8, 98.5, 98.9, 99.6, 99.9, 100 percent) are close to these. The largest gap is at 60 letters (0.3 points), about two standard errors at 1000 texts. The site shows only the measured values from the committed file.

The measurement run takes under one second. `--check` with seed 2026 returns `check ok: 10 letters, 775 of 1000 (0.775), matches the stored row`.

## Task Commits

1. **Task 1: Tracer, the lookup returns the note for a measured length and Not measured without data** - `2c9910d` (feat)
2. **Task 2: Shared measurement helper, committed Caesar measurement script, and the measured Caesar table** - `3fc4586` (feat)
3. **Task 3: Caesar reliability note above the ranking button** - `6d0a114` (feat)

The tracer gate ran after Task 1 in interactive mode: the automated `<verify>` was re-run and passed, so the expansion continued. The plan has no `gate="blocking-human"` task.

## Files Created/Modified

- `app/attacks/reliabilityLookup.ts` - shared lookup and bands for the three monoalphabetic breaks (pure, no DOM)
- `tests/engine/reliability-lookup.test.ts` - six tests: exact row, next shorter row, 0.9, 0.5, 0.49 boundaries, missing table, below range
- `scripts/measure-common.mjs` - corpus refusals, marker-bounded letters, seeded generator, sha256, `loadEngine` (the only `runnerImport` call), output writer
- `scripts/measure-caesar.mjs` - the Caesar measurement with `--check`
- `tests/engine/measure-common.test.ts` - four spawned cases, one per refusal, each asserting the message and that no file is written
- `app/algorithms/caesar/attacks/reliability.json` - measured table with source record, sha256 and seed
- `app/algorithms/caesar/reliability.ts` - loads the table, runs the lookup, builds the note copy
- `app/algorithms/caesar/page.tsx` - renders the note in How it breaks, before the break block
- `tests/ui/caesar-reliability.test.tsx` - four browser tests: 200 letters reads the stored row, 150 letters uses the 120 row, absent table reads Not measured (at copy level), note precedes the button and the button stays enabled

## Decisions Made

- The note's position follows this plan ("above the Rank all 26 shifts button", and D-10 "before the run"). UI-SPEC item 6 and C56 place it under the ranking, after the press. See Deviations.
- The lead word of the note is "Reliability", and the body carries "Band: {band}." as the copy row does. Texts shorter than the smallest measured length use the smallest row and say so.
- The lookup's table shape is `{ rows: [{ letters, texts, successes, rate }] }`. The plan did not fix a shape, so this one is recorded here.
- The measurement counts successes per length on a sample set fixed by the seed (the generator is reset per length), so every run with seed 2026 gives the same table.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Output folder did not exist for the first write**
- **Found during:** Task 2
- **Issue:** `writeResult` wrote into `app/algorithms/caesar/attacks/`, which was not yet a folder.
- **Fix:** `writeResult` creates the output folder before writing. The write still happens only after every computation succeeds.
- **Files modified:** scripts/measure-common.mjs
- **Verification:** the measurement run wrote `reliability.json`, and `--check` read it back.
- **Committed in:** 3fc4586

**2. [Rule 1 - Bug] Default parameter hid an explicit undefined**
- **Found during:** Task 3
- **Issue:** `caesarReliability(200, undefined)` in the test picked up the default (the real table), so the test did not model an absent table.
- **Fix:** the test passes `null`, which is what the absent-table path means. The default applies only when the argument is omitted.
- **Files modified:** tests/ui/caesar-reliability.test.tsx
- **Verification:** the test passes and reads "Not measured".
- **Committed in:** 6d0a114

**3. [Rule 3 - Blocking] Browser mode cannot mock an already imported JSON file**
- **Found during:** Task 3
- **Issue:** the planned test mocks `reliability.json` as absent and renders the page. Vitest in browser mode refuses (`Cannot mock ... The module was already imported before vi.mock was registered`).
- **Fix:** the absent-table case is tested at the copy function with a `null` table (`caesarReliabilityCopy(caesarReliability(200, null))`). The page-level check that the button stays enabled is in the same file.
- **Files modified:** tests/ui/caesar-reliability.test.tsx
- **Verification:** the test passes; the button-enabled assertion runs on the real page.
- **Committed in:** 6d0a114

### Choices against the UI-SPEC (not a plan change)

**4. [Placement] The note sits before the break block, not under the ranking**
- **Found during:** Task 3
- **Issue:** UI-SPEC item 6 and C56 put the Caesar note under the ranking, after the press. The plan and D-10 put it above the Rank button, before any run. The two cannot both hold, and D-10 is the locked decision.
- **Fix:** the note is rendered in How it breaks, directly before the frequency break block. It is above the chart and the button in document order and is shown before any run. A note directly beside the button would need a prop in `CaesarLeak.tsx`, which this plan does not list, so that file was not changed.
- **Decision for the orchestrator:** confirm this placement, or allow a small prop in `CaesarLeak.tsx` to move the note directly above the button.

## Issues Encountered

- Browser-mode mocking limitation (deviation 3 above). Covered at the copy function.
- The e2e suite was not run, because this plan does not list e2e checks. The production build (`npm run build`) passes, including the pre-render.

## Checks run

| Check | Command | Exit |
|-------|---------|------|
| Worktree branch check | `wtcheck.sh 054380495476d01b81f025816b86293905db4f93` | 0 |
| Lookup tests (Task 1 verify) | `npx vitest run --project engine tests/engine/reliability-lookup.test.ts` | 0 (6 passed) |
| Refusal tests | `npx vitest run --project engine tests/engine/measure-common.test.ts` | 0 (4 passed) |
| Measurement run | `node scripts/measure-caesar.mjs --corpus "$CORPUS_FILE" --out app/algorithms/caesar/attacks/reliability.json --date 2026-12-24 --seed 2026 --texts 1000` | 0 |
| Measurement check (Task 2 verify) | same with `--check` | 0 (`check ok`, file unchanged, md5 verified) |
| Missing corpus | `node scripts/measure-caesar.mjs --out /x` with CORPUS_FILE unset | 1, "corpus path is not set" |
| runnerImport count | `grep -l runnerImport scripts/*.mjs \| wc -l` | 1 |
| Note UI tests (Task 3 verify) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/caesar-reliability.test.tsx` | 0 (4 passed) |
| Rate literals in page and reliability.ts | `grep -v '^//' ... \| grep -cE '0\.[0-9]{2,3}'` | 0 matches |
| Typegen | `npm run typegen` | 0 |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 (warnings only in aes/page.tsx and vigenere/page.tsx, not in changed files) |
| Format | `npm run format:check` | 0 |
| Engine project (whole) | `npx vitest run --project engine` | 0 (55 files, 891 tests) |
| UI project (whole, alone) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 (56 files, 725 tests) |
| Production build | `npm run build` | 0 |

## User Setup Required

None. No new packages. `CORPUS_FILE` must point at a local copy of the Pride and Prejudice text when the measurement is re-run. The path is never committed.

## Known Stubs

None.

## Threat Flags

None. The script reads one local file outside the repository and writes one committed JSON file.

## Next Phase Readiness

- The lookup is ready for the affine and substitution notes (plans 03-12 and 03-22 use the same bands and the next shorter length rule).
- `scripts/measure-common.mjs` is ready for the affine and substitution measuring scripts.
- The affine note still reads "Not measured" until its bigram measurement is stored (UI-SPEC C33).
- Open for the orchestrator: the note placement (deviation 4), and whether MONO-01 is complete after the remaining Caesar plans.

## Self-Check

- Files created: all present in the worktree (checked with `git status` and the commit list).
- Commits: `2c9910d`, `3fc4586`, `6d0a114` exist on `worktree-agent-a82c91c3fcf637cb6`.
- STATE.md and ROADMAP.md: not changed.

## Self-Check: PASSED
