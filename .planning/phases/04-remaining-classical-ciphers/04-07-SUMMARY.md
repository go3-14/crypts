---
phase: 04-remaining-classical-ciphers
plan: 07
subsystem: lab
tags: [identification, statistics, ranking, engine, pure-typescript]

# Dependency graph
requires:
  - phase: 03-classical-ciphers-and-engine
    provides: IoC and English letter-frequency helpers in app/analysis, the engine tsconfig and the engine Vitest project
provides:
  - measureStatistics and STATISTIC_NAMES: the nine identification statistics, ported from the research stats function
  - rankFamilies, rankFamilyCore and guardProfiles: the research ranking rule, the short-text status and the profile guard
  - FAMILY_NAMES, SHORT_TEXT_LIMIT, TIE_BAND_MIN, TIE_BAND_MAX, PROFILE_LENGTHS and the FamilyProfile type
affects: [04-23 (profiles, tie rule, accuracy), 04-31 (lab identification page), trials for identification]

# Actuals (#2632): chars/4 over the three files as they stand after the plan
actuals:
  tokens: 5942
  tasks: 3
  commits: 6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Identification statistics are pure functions of integer letter values, with no file reads"
    - "Profiles are a parameter to the ranking, guarded before any ranking runs"

key-files:
  created:
    - app/lab/identify/statistics.ts
    - app/lab/identify/rank.ts
    - tests/engine/identify.test.ts
  modified: []

key-decisions:
  - "Every statistic except ioc is null below 50 letters (STATISTIC_MIN_LETTERS). The research function returned values below 50; from 50 letters up the arithmetic is identical"
  - "FamilyProfile is { lengths, families: { [family]: { [length as string]: { [stat]: { lo, hi, med, iqr } } } } }. Plan 23 must write profiles.json in this shape"
  - "guardProfiles also refuses an inter-quartile range that is not above zero. The research floors it at 1e-9, so committed profiles pass"
  - "The profile guard runs before the too-short check, so a malformed profile set is named even for a short text"
  - "rankFamilyCore does not guard its profiles. Callers must pass profiles that rankFamilies or guardProfiles has accepted"

patterns-established:
  - "Test passages are literals in the test file, not corpus reads"
  - "Synthetic profiles are built in the test with NARROW and wide ranges, so ranking behaviour is isolated from measured data"

requirements-completed: [LERN-04]  # partial: the statistics and the ranking are done here; the page that reports them is in plans 23 and 31

# Metrics
duration: 6min
completed: 2026-12-28
status: complete
plan_head_before: 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3
plan_head_after: 4ff6e81bdd3ec38cb52a965dcdcf1c3bb8458e26
---

# Phase 4 Plan 07: Identification statistics and family ranking Summary

**The nine identification statistics and the research ranking rule, ported as pure code with a short-text status and a profile guard, and checked against the research function to 10 decimal places**

## Performance

- **Duration:** about 6 min (11:28:53 to 11:34 UTC)
- **Started:** 2026-12-28T11:28:53Z
- **Completed:** 2026-12-28
- **Tasks:** 3 of 3
- **Files:** 3 created, 0 modified in place

## Accomplishments

- `measureStatistics` returns the nine keys in research order. The arithmetic matches the research `stats` function. A temporary parity test compared all nine against it on random inputs of 50, 51, 100, 200, 333, 1000 and 4000 letters and found them equal to 10 decimal places. The temporary test was deleted and not committed.
- `rankFamilies` returns `too-short` with no family list under 200 letters (D-11). It applies the research score (count of statistics inside each family's 10th to 90th range, then distance to the median in IQR units). It reports the length it used, which is the nearest profile length at or below the text length.
- `guardProfiles` refuses a missing family, length or statistic, and any non-finite or non-positive-IQR value. `rankFamilies` returns `profile-invalid` with the first failing path.
- The ranking keeps all nine statistics (D-12). Tie logic is not in this plan; it belongs to plan 23.

## Task Commits

Each task was committed atomically. Tasks 1 and 2 were test-first (RED before GREEN).

1. **Task 1: The nine statistics** - `999d31a` (test, RED), `74c8ac3` (feat, GREEN)
2. **Task 2: Ranking with the research rule and the short-text status** - `b6665b4` (test, RED), `dbe7cbb` (fix, strict index typing in the block counts), `38099a3` (feat, GREEN)
3. **Task 3: Input limits and malformed profile guard** - `4ff6e81` (test). The guard code itself landed in `38099a3` with the task 2 feature commit, because `rankFamilies` calls it and the module cannot compile without it. Its tests were added after, in `4ff6e81`.

**Plan commit ledger:** 6 commits from `6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3` to `4ff6e81bdd3ec38cb52a965dcdcf1c3bb8458e26`. The count is measured with `git rev-list --count`.

## Files Created/Modified

- `app/lab/identify/statistics.ts` - STATISTIC_NAMES, Measurements, STATISTIC_MIN_LETTERS and measureStatistics. The IoC reuses `app/analysis/ioc.ts`. The English shares reuse `app/analysis/english.ts`. The pair table is built from `app/analysis/data/english-bigrams.json`, using the research form log10(max(count, 0.01) / pairs). This is not the conditional table in `bigram.ts`, which is a different formula.
- `app/lab/identify/rank.ts` - FAMILY_NAMES, PROFILE_LENGTHS, SHORT_TEXT_LIMIT, TIE_BAND_MIN, TIE_BAND_MAX, StatRange, LengthProfile, FamilyProfile, Candidate, RankingResult, guardProfiles, rankFamilyCore and rankFamilies. It reads no file. The profiles are a parameter.
- `tests/engine/identify.test.ts` - 15 cases: the nine names, the English band, the spread bound, the 20-letter null rule, finite-or-null values, the family list and band constants, the 199-letter too-short result, the inside count, the tie-break order, candidate shape, the length used, the 50-letter core, and the three guard cases.

## Decisions Made

- The null rule and the profile shape are listed under key-decisions in the frontmatter. Plan 23 depends on the profile shape, so the orchestrator should check it when reading 23.
- The FamilyProfile type is the whole profile file, not one family. Its name follows the plan's artifact list.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Strict index typing in the block counts**
- **Found during:** Task 2, typecheck after the ranking commit
- **Issue:** `counts[index]++` on a `Float64Array` with `noUncheckedIndexedAccess` failed `tsc` (TS2532) in both block functions.
- **Fix:** Read the value with `?? 0`, then write it back. The arithmetic is unchanged.
- **Files modified:** `app/lab/identify/statistics.ts`
- **Verification:** `npm run typecheck` exits 0. The parity test and the full suite passed before and after.
- **Committed in:** `dbe7cbb`

### Plan Deviations (not auto-fixes)

**2. English passage is a literal excerpt, not a repeated sentence (Task 1)**
- **Plan said:** a fixed public-domain sentence repeated to 1000 letters.
- **Why changed:** the 92-letter sentence repeated to 1000 letters misses most of the alphabet, and its sorted spread is about 21, so it does not test prose. The test now uses a 1075-letter literal from the opening chapter of Pride and Prejudice (public domain), written as ASCII prose. It measures IoC 0.0660 and sorted spread 8.5.

**3. Sorted-spread bound is 10, not 6 (Task 1)**
- **Plan said:** `sortedL1` below 6 percent for the 1000-letter English passage.
- **Measured:** real 1000-letter windows of Pride and Prejudice (29 windows across the book) gave 4.3 to 12.7, with a median near 7.4. The 6 bound is not met by ordinary English at this length. The excerpt measures 8.5.
- **Done:** the test asserts below 10 and records the reason in a comment. The planner should not treat 6 as a property of English text. Plan 23 and the page should use the research profiles, not this bound.

**4. Null below 50 letters (Task 1)**
- **Plan said:** return null for every statistic that needs at least 50 letters, and a number for IoC.
- **Done:** every statistic except IoC is null below `STATISTIC_MIN_LETTERS` (50). The research function returned values below 50. From 50 letters up, the arithmetic is identical (parity checked).

**5. Stricter profile guard (Task 3)**
- **Plan said:** finite numbers for lo, hi, med and iqr, all nine keys at all five lengths, and no missing family.
- **Done:** the guard also refuses an IQR that is not above zero. Division by a zero IQR would make a distance infinite. The research floors IQR at 1e-9, so committed profiles pass.

### Auto-added Critical Functionality

None beyond the IQR check above.

**Total deviations:** 1 auto-fixed (Rule 1), 4 plan deviations recorded above.
**Impact on plan:** No change to the research arithmetic. Two test-data choices and one bound differ from the plan. The bound is the one a reader should check.

## Verification

Commands run, with exit codes:

- `npx vitest run --project engine tests/engine/identify.test.ts -t "statistics"`: exit 0, 5 passed, 10 skipped
- `npx vitest run --project engine tests/engine/identify.test.ts`: exit 0, 15 passed
- `npx vitest run --project engine` (whole engine project): exit 0, 73 files and 1131 tests passed
- `npm run typegen`: exit 0
- `npm run typecheck`: exit 0
- `npx oxlint --type-aware --config .oxlintrc.json app/lab/identify tests/engine/identify.test.ts`: exit 0
- `npx prettier --check app/lab/identify tests/engine/identify.test.ts`: exit 0 (after `--write` on these three files)
- Temporary parity test against the research `stats` function on random inputs (50 to 4000 letters): passed, then deleted, not committed
- Worktree branch check (`wtcheck.sh` at 6e169928): exit 0

## Stub Tracking

None. The module has no UI and no data sources.

## Threat Flags

None. The module reads no files and makes no network calls. The page limit of 4000 characters is enforced by the page plan, and the JSDoc on `rankFamilies` says so.

## UI-SPEC Check

This plan owns no UI-SPEC items. Its files are pure code. The strings and layout in UI-SPEC section 7 are for plans 23 and 31.

## Issues Encountered

- No blocking issues.
- Scratch and log files were written under `/tmp/claude-1000/` instead of the session scratchpad. Nothing from that location is committed.

## Next Phase Readiness

- Plan 23 can import `measureStatistics`, `rankFamilies`, `rankFamilyCore`, `guardProfiles` and the constants. It must write `profiles.json` in the FamilyProfile shape above.
- The tie rule (D-10, D-11) is not in this plan. TIE_BAND_MIN and TIE_BAND_MAX are exported for it.
- STATE.md and ROADMAP.md were not updated, as instructed. The orchestrator owns them.

## Self-Check: PASSED

Checked after writing this file:
- `app/lab/identify/statistics.ts`, `app/lab/identify/rank.ts` and `tests/engine/identify.test.ts` exist in the worktree.
- Commits `999d31a`, `74c8ac3`, `b6665b4`, `dbe7cbb`, `38099a3` and `4ff6e81` are all ancestors of HEAD.
