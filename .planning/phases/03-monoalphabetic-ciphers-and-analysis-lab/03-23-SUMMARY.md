---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 23
subsystem: engine
tags: [substitution, hill-climb, restarts, search, locks, replay, engine, typed-errors]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-21 (validateKey, inverseKey, SubstitutionKeyError and the encrypt and decrypt maths for the 26 letter key)
provides:
  - Seeded hill climb (mulberry32) with an injected score function, a strict-improvement rule, a 1000 consecutive non-improving stop and a progress snapshot every 500 evaluations
  - Swap log bounded at 500 accepted swaps, with a truncation flag, each swap carrying the score before and after
  - Locks that stay fixed in the start key and through every swap, with refusal of bad lock sets before any scoring
  - Restart driver with bounds 1 to 60 (default 20, refused not clamped), the earliest-restart tie rule and the 400 letter scoring cap with a truncation flag
  - Replay helpers: swapCipherLetters, replaySwaps, scoreKey and rerunRestart, so a restart can be replayed from its swaps or reproduced from its seed
affects: [03-24 worker progress streaming, 03-25 score curve and restart markers, 03-26 success-rate measurement, 03-28 replay of the best restart, MONO-04]

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 9760
  tasks: 3
  commits: 7

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Injected score function over a reused Uint8Array of plain letter indices: the engine never loads the quadgram table, and no string is built per candidate"
    - "Incremental decode: a swap rewrites only the positions of the two cipher letters it exchanges; a reference climb with full scoring proves the result is the same"
    - "Two conventions kept apart: the key (index is plain letter, as everywhere on the site) and the decryption map the search works on (index is cipher letter, as the hand board stores guesses)"
    - "Typed errors that name the value (SearchError with a code) instead of clamping a bad restart count, seed or lock"

key-files:
  created:
    - app/engine/substitution-search.ts
    - tests/engine/substitution-search.test.ts
  modified: []

key-decisions:
  - "The default restart count is 20, the value in UI-SPEC C41, with a range of 1 to 60. The research note that gives 60 as the default is superseded by C41. This is listed for the user to confirm."
  - "The swap log keeps the first 500 accepted swaps, not the last, and sets swapLogTruncated when more were accepted. A replay of a cut log is done by rerunning the restart from its seed (rerunRestart), which the test proves reproduces the restart exactly."
  - "Every restart reports the seed that reproduces it. Restart seeds come from the run seed and the restart index through a murmur3 finaliser, so nearby run seeds do not give nearby restarts."
  - "A lock is a pair of letters (cipher, plain), the same shape the hand board stores. A repeated cipher letter or plain letter among the locks is refused with the duplicate reason of validateKey (SubstitutionKeyError). The repeated letters are named and missing is empty, because a partial lock set has no missing letters to name."
  - "The best candidate is named bestCandidate (key, score, restart). The search never names a result as the true key. The identifier and comment check finds no true-key wording in the module."
  - "The score function receives a reused buffer. The worker in plan 03-24 must score the buffer inside the call and must not keep a reference to it."
  - "Once a swap is accepted the current key is the best key, because only strict improvements are kept. Progress snapshots and the restart result therefore carry one best key and score, not a separate current score."
  - "The score of a locked key that has fewer than two free cipher letters is still reported, once, with noClimb set to fewer-than-two-free and the number of free letters. The page can show that message and that score (UI-SPEC search section)."

patterns-established:
  - "Each restart is one seeded function of (run seed, restart index): start key from the generator, then the climb from the same generator. Same seed, text and locks give the same result, and the test compares whole results."
  - "Replay check for later plans: start key plus accepted swaps gives the final key, and scoreKey on each prefix equals each logged after score."

requirements-completed: []
# MONO-04 is not complete with this plan. The worker (03-24), score curve (03-25), success measurement (03-26) and replay page (03-28) still ship it. The orchestrator marks the requirement when those plans finish.

# Metrics
duration: 9min
completed: 2026-12-24
status: complete
---

# Phase 3 Plan 23: Substitution hill climb and restart engine Summary

**Seeded hill climb with locks, a 1000-stall stop, bounded swap log, restarts 1 to 60 (default 20), earliest-restart tie rule, 400-letter scoring cap and exact replay from start key or seed, all tested in a pure engine module with an injected score function**

## Performance

- **Duration:** about 9 min (started 2026-12-24T11:30:17Z, finished 2026-12-24T11:39Z)
- **Tasks:** 3 of 3 completed
- **Files created:** 2 (the engine module and its test file). No files modified. `package.json` and the lock file are unchanged.

## Accomplishments

- `hillClimb` picks two distinct free cipher letters with the seeded generator, exchanges their plain letters, scores the candidate and keeps it only on a strict improvement. It stops after exactly 1000 consecutive non-improving swaps.
- A progress snapshot is emitted at each multiple of 500 evaluations (evaluations include the start key), so the count is `floor(evaluations / 500)`.
- The swap log keeps at most 500 accepted swaps. Each entry names the two cipher letters and the score before and after the swap.
- Locks are checked before any candidate is scored. A locked cipher letter never changes. Free cipher letters are filled only with plain letters that no lock uses, in a seeded order, and the start key is validated.
- Fewer than two free cipher letters runs no climb. The locked key is scored once and reported with `noClimb: { reason: "fewer-than-two-free", free }`.
- `runRestarts` validates the restart count (integer 1 to 60, default 20) and the seed before any work and throws `SearchError` otherwise. Values are never clamped.
- The best candidate is the highest restart score. On an exact tie, the earliest restart wins, which the test checks with a constant score.
- `prepareText` scores only the first 400 letters and reports `totalLetters`, `scoredLetters` and `truncated`. A text of exactly 400 letters is not truncated.
- Replay: `replaySwaps(startKey, swaps)` gives the restart's final key, and `scoreKey` on each prefix equals each logged `after` score. `rerunRestart(text, scoreFn, seed, locks)` gives the restart exactly, including its swap log.
- A reference climb with full string-based scoring (no typed arrays, no incremental decode) gives the same key, score and swap log as the fast climb for three seeds on two texts.

## Exported names and types

Functions: `mulberry32`, `lockedStartKey`, `hillClimb`, `prepareText`, `scoreKey`, `swapCipherLetters`, `replaySwaps`, `rerunRestart`, `runRestarts`.

Constants: `SEARCH_STALL_LIMIT` (1000), `SEARCH_PROGRESS_EVERY` (500), `SEARCH_LOG_LIMIT` (500), `DEFAULT_RESTARTS` (20), `MIN_RESTARTS` (1), `MAX_RESTARTS` (60), `SEARCH_TEXT_LETTER_LIMIT` (400).

Types: `Rng`, `ScoreFn`, `SearchLock { cipher, plain }`, `NoClimb { reason, free }`, `AcceptedSwap { a, b, before, after }`, `ClimbSnapshot { evaluations, swapsTried, bestKey, bestScore }`, `ClimbOptions { cipher, locks?, onProgress? }`, `ClimbResult`, `PreparedText`, `RestartOptions { seed, restarts?, locks?, onProgress?, onRestart? }`, `SearchProgress { restart, restarts, swapsTried, evaluations, bestKey, bestScore }`, `RestartResult { restart, seed, startKey, startScore, bestKey, bestScore, evaluations, swapsTried, acceptedSwaps, swaps, swapLogTruncated, noClimb }`, `SearchResult { bestCandidate { key, score, restart }, restarts, totalLetters, scoredLetters, truncated }`, `SearchErrorCode`.

Class: `SearchError extends RangeError` with a `code` of `restarts-out-of-range`, `seed-not-integer`, `lock-not-letter` or `start-conflicts-with-lock`. A bad lock set is refused with the existing `SubstitutionKeyError` from `app/engine/substitution.ts`.

## Task Commits

1. **Task 1: hill climb tracer** - `98c1a11` (feat, tests and code in one commit: the five tracer tests were written first and failed with no module, then passed)
2. **Task 2: locks, free letters and the fewer-than-two rule** - `1951420` (test, failing) then `ad363c7` (feat)
3. **Task 3: restart bounds, tie rule, 400 letter cap and replay** - `99db73a` (test, failing) then `287b4ed` (feat)
4. **Extra: reference equivalence test** - `d2df9f6` (test, passes on the Task 3 code before the change below)
5. **Extra: incremental decode** - `d9558e3` (perf, climb rewrites only the two swapped cipher letters' positions; the reference test still passes)

The commit count from the base commit 9474264 (`git rev-list --count`) is 7. The per-plan commit ledger file was not written before the first commit, so this count was measured from the base commit, not from the ledger.

## Files Created/Modified

- `app/engine/substitution-search.ts` - search engine: generator, locks, hill climb, replay helpers, restart driver and typed errors. No DOM types, no worker code, no UI imports. The scoring function is injected.
- `tests/engine/substitution-search.test.ts` - 26 tests: tracer (5), locks and the fewer-than-two rule (7), restart bounds, tie, cap and progress (8), replay and reproduction (5), fast path equals reference (1).

## Timing (note for plan 03-26)

Measured with the real quadgram scorer (the table from `app/analysis/data/english-quadgrams.q8`, dequantised with `dequantiseTable`) on a 400 letter passage of Pride and Prejudice, encrypted with the working key, seed 1, 20 restarts. The timing was taken on a machine that other executors were also using, and these are medians:

- Before the incremental decode: median 298 ms over 3 runs (57,249 candidate evaluations).
- After the incremental decode: median 63 ms over 5 runs (same 57,249 evaluations, same best score of -1657.204, so the same result).

This is about 3.2 ms per restart at 400 letters. A 60 restart run was not timed directly. The research note's figure of 4.0 ms per restart is a different machine and an earlier measurement. The timing is not a committed result file and no number from it is on the site.

## Decisions Made

- The default restart count is 20 (UI-SPEC C41). The research note that gives 60 as the default is superseded by C41. **The user is asked to confirm this.**
- The swap log keeps the first 500 accepted swaps and sets `swapLogTruncated`. A restart whose log was cut is replayed by `rerunRestart` from its seed.
- Each restart reports its own seed, so any restart can be reproduced exactly.
- Locks are pairs of letters in the hand board's shape. A repeated lock letter is refused with the `duplicate` reason of `validateKey`.
- The engine names its result `bestCandidate`. Nothing in the module calls a result the true key.
- Plan 03-24 must score the buffer inside the score call and must not keep a reference to it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Test for the lock-letter refusal could pass with no module**
- **Found during:** Task 2, red step
- **Issue:** Until `SearchError` was exported, `toThrow(undefined)` accepts any thrown value, so the lock-letter refusal test passed for the wrong reason.
- **Fix:** The class was added in the Task 2 implementation. The refusal test now checks the class, and it passes for the right reason.
- **Files modified:** `tests/engine/substitution-search.test.ts`
- **Commit:** `ad363c7` (with the implementation)

**2. [Rule 1 - Bug] Lock letters were folded by a Unicode case mapping**
- **Found during:** Task 3 implementation review
- **Issue:** `letterIndex` used `toUpperCase()`, so a non-ASCII character that some font folds to A to Z could be accepted as a lock letter. The text scorer had the same risk.
- **Fix:** Both now accept ASCII letters only, in either case. The check is part of the Task 3 commit.
- **Commit:** `287b4ed`

**3. [Rule 1 - Performance, within the plan's permission] Incremental decode**
- **Found during:** Task 3 timing
- **Issue:** Each candidate rewrote all text positions, which made 20 restarts on 400 letters take a median 298 ms.
- **Fix:** The plan allows a delta decode only when a test proves the result equals the plain full score. A reference climb with full string-based scoring was written first (`d2df9f6`) and passes on the earlier code. The incremental change (`d9558e3`) then gives the same evaluations and best score, and the reference test still passes. The median is now 63 ms.
- **Commit:** `d9558e3`

### Plan details that differ

- The plan wrote `hillClimb(start, scoreFn, rng, options)`. The options also carry the cipher letters (`cipher`), because the scorer needs the text. The optional `locks` are in the options too.
- The plan said the generator is `mulberry32`. The engine has its own copy of the measuring scripts' `mulberry32`, because `app/engine/rng.ts` holds a different generator (`seededRandom`).
- The plan said "keeps at most 500 entries". The log keeps the first 500 accepted swaps and sets a flag, and it does not keep the last 500.
- The plan's lock example was ambiguous about the input shape. The lock input is a list of `{ cipher, plain }` pairs, not a 26 letter string. Partial lock sets cannot be validated as a 26 letter key, so duplicates are reported with the `duplicate` reason and `missing` is empty.
- The plan asked for `hillClimb` to refuse a lock set "with a KeyError from validateKey". The lock check throws `SubstitutionKeyError` with the same `duplicate` reason. Lock letters that are not A to Z throw `SearchError`.

## Verification

Each task's verify command was run, and the final state was checked as a whole:

| Check | Command | Exit | Result |
|---|---|---|---|
| Worktree branch check | `wtcheck.sh 94742641...` | 0 | ok, at the expected base |
| Install and typegen | `npm ci --prefer-offline`, `npm run typegen` | 0, 0 | installed, no package changed |
| Task 1 verify (tracer) | `npx vitest run --project engine tests/engine/substitution-search.test.ts` | 0 | 5 of 5 |
| Task 2 verify (locks) | same command | 0 | 12 of 12 with the lock tests |
| Task 3 verify (restarts) | same command | 0 | 25 of 25 |
| Final file, with reference test | same command | 0 | 26 of 26 |
| Engine typecheck | `npx tsc -p tsconfig.engine.json --noEmit` | 0 | clean |
| Typecheck, whole project | `npm run typecheck` | 0 | clean |
| Lint, whole project | `npm run lint` | 0 | no warnings in the two new files. Warnings exist in other files only |
| Format check, whole project | `npm run format:check` | 0 | clean |
| Engine test project | `npx vitest run --project engine` | 0 | 58 files, 950 tests passed |
| True-key identifier check | `grep -v '^\s*//' ... \| grep -ci 'truekey'` | 0 | 0 matches, and 0 matches for "true key" anywhere in the module |

## Requirements

MONO-04 is not finished by this plan. The worker stream (03-24), the score curve (03-25), the success measurement (03-26) and the replay page (03-28) complete it. `requirements-completed` is empty for that reason.

## Known Stubs

None.

## Threat Flags

None. The plan's threat register is covered: T-03-37 by the restart bounds (refused, not clamped) and the 400 letter cap (tests in Task 3); T-03-38 by the locks (tests in Task 2 and in the restart test with five locks); T-03-SC because no package was added.

## Self-Check

Checked after writing this file: the module and test file exist in the worktree, and commits `98c1a11`, `1951420`, `ad363c7`, `99db73a`, `287b4ed`, `d2df9f6` and `d9558e3` are ancestors of HEAD.

## Self-Check: PASSED
