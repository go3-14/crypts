---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 24
subsystem: ui
tags: [substitution, web-worker, quadgrams, hill-climb, progress, practice-ciphertext]

requires:
  - phase: 03-23
    provides: runRestarts, hillClimb and the restart results with seeds, in app/engine/substitution-search.ts
  - phase: 03-02
    provides: the committed quadgram table app/analysis/data/english-quadgrams.q8 and its meta record
  - phase: 03-22
    provides: the hand board reducer and HandBoard component
provides:
  - quadgram table loader that refuses a wrong-length table or a meta record without lo and hi
  - search worker that fetches the table from the same origin on the first run and posts throttled progress
  - language-score-search attack id, unique across attack folders
  - run state (pure reducer) that keeps each restart and each live point for the results panel
  - useSearchRun hook: worker made on mount, terminated on Stop, replaced for the next run
  - SearchRunner with Run, Cancel, progress, and the finished, stopped, load-error and unavailable states
  - substitution practice ciphertext: 400 letters, stored hidden key, seeded search that recovers it
  - BreakSource toggle on the substitution break, lifted board state, Check the board, locks sent to the search
affects: [03-25, 03-26, 03-27]

actuals:
  tokens: 18990
  tasks: 4
  commits: 5

plan_head_before: 98b3e0a7c9bcd2c7007981e225a1ef62e88734d9
plan_head_after: b383c5a5fc94a686fc804bd429e83c221cc62018

tech-stack:
  added: []
  patterns:
    - "Job messages carry a jobId; a message from another job never changes the run"
    - "Stop terminates the worker; the next run makes a new one, so two runs cannot mix"
    - "Pure job module (searchJob.ts) takes a clock and hooks, so throttle and stop are tested in Node"
    - "Worker fetches the table with new URL(..., import.meta.url), so the base path and hashing come from the bundler"

key-files:
  created:
    - app/algorithms/substitution/quadgrams.ts
    - app/algorithms/substitution/attacks/searchJob.ts
    - app/algorithms/substitution/attacks/search.worker.ts
    - app/algorithms/substitution/attacks/index.ts
    - app/algorithms/substitution/searchRun.ts
    - app/algorithms/substitution/ui/useSearchRun.ts
    - app/algorithms/substitution/ui/SearchRunner.tsx
    - app/algorithms/substitution/practice.ts
    - app/algorithms/substitution/hand/check.ts
    - tests/engine/quadgram-load.test.ts
    - tests/engine/search-job.test.ts
    - tests/engine/search-run.test.ts
    - tests/engine/substitution-practice.test.ts
    - tests/ui/search-runner.test.tsx
    - e2e/substitution-search.spec.ts
  modified:
    - app/algorithms/substitution/page.tsx
    - app/algorithms/substitution/ui/HandBoard.tsx
    - app/algorithms/substitution/page.css
    - tests/ui/hand-board.test.tsx
    - tests/ui/substitution-page.test.tsx

key-decisions:
  - "The worker, not the page, fetches and decodes the table, so the main thread never reads the 457 KB binary"
  - "Practice text: the Chapter 3 dinner invitation paragraph, first 400 letters at a sentence start; key drawn once, stored literally"
  - "Practice runs use the stored seed 2026, so the stored text always reproduces; own-ciphertext runs take a fresh random seed each press"
  - "Stop is terminate() only. The job's isCancelled hook exists for tests and for a future in-worker cancel; the page never sends a cancel message"
  - "The board state is held by the page and HandBoard is controlled, with a fallback to its own state when no props are given"
  - "Changing the source clears guesses, locks, the check and the search run. A changed break text clears the run"

patterns-established:
  - "Progress is posted at most every 75 ms from the engine's 500-evaluation snapshots"
  - "A stopped run keeps its finished restarts and points in the page state"

requirements-completed: []
# MONO-04 is not finished by this plan. The results panel, the score curve, the ranked restarts, the replay,
# Check the top key and the give-up control (03-25) and the reliability note above Run (03-26) are still to come.

duration: 15 min 34 s
completed: 2026-12-24
---

# Phase 3 Plan 24: Substitution search worker, runner, practice ciphertext and board check Summary

**The substitution search runs in a module worker with throttled progress, Stop by terminate, and a 400 letter practice text the default search recovers, with the break source toggle, Check the board and locks wired to the search.**

## Performance

- **Tasks:** 4 (the three plan tasks, plus the binding practice, break source and board task from the orchestrator)
- **Commits:** 5 (one per task, the UI split into run state and page wiring)
- **Files:** 20 changed (15 created, 5 modified)

## Accomplishments

- Quadgram loader (`quadgrams.ts`): takes the committed binary and its meta record as values. Refuses a table that is not 456,976 bytes, and a meta record without finite lo and hi, with a `QuadgramLoadError` code.
- Search job (`attacks/searchJob.ts`): runs `runRestarts` with a score function, posts progress at most once per 75 ms, posts each finished restart, and ends with exactly one of `done`, `stopped` or `error`. A stop unwinds the engine and keeps the restarts already finished.
- Search worker (`attacks/search.worker.ts`): fetches the table from `new URL("../../../analysis/data/english-quadgrams.q8", import.meta.url)` on the first start message, caches it, and forgets a failed load so the next Run tries again.
- Registry (`attacks/index.ts`): `language-score-search` is registered once; a test checks ids across every `attacks/index.ts` folder.
- Run state (`searchRun.ts`): a pure reducer. A message from any other job is ignored. Restarts (with seed, start key, start score, accepted swaps, final score) and live points (swaps, score, restart) are kept in order.
- Hook (`ui/useSearchRun.ts`): creates the worker in an effect on mount, so Run never waits for it and it is never created during render. Stop and a new run terminate the worker. A worker error during a run ends that run with the worker-stopped copy.
- Runner (`ui/SearchRunner.tsx`): Restarts field (1 to 60, default 20), Run search, Running and Cancel search, the progress line and bar, and the empty, starting, finished, stopped, load-error and unavailable states. The UI-SPEC copy is used as written.
- Practice text (`practice.ts`): 400 letters from Pride and Prejudice, Chapter 3 (the dinner invitation), plain ASCII. Encrypted with a stored key. The source line names the chapter only.
- Board check (`hand/check.ts`): "{k} of {n} guessed letters match the practice key." It names no letter and never shows the key.
- Break source (page): `BreakSource` above the board, defaulting to the practice ciphertext. The practice source line shows. The own-ciphertext note shows in Encrypt mode with the input source.
- Board state is lifted to the page. Locks (cipher letter and plain guess, for rows that are locked and have a guess) are sent to the search.
- Practice runs send `PRACTICE_SEARCH_SEED` (2026). Own-ciphertext runs send a fresh random seed each time.

## Measured results

- The default search (20 restarts, seed 2026) on the practice text recovers the practice key on all 23 letters the passage uses. Tested with 5 key seeds and 8 search seeds in a scratch run (40 runs): every run matched 23 of 23, and every run gave the same best score (-1693.9).
- J, X and Z do not occur in the passage, so no search can recover them. The test checks the 23 letters that occur.
- The built bundle (`npm run build`): the worker chunk `assets/search.worker-I7SkmG_i.js` is 8,462 bytes. The table `assets/english-quadgrams-QRlcIC3f.q8` is 456,976 bytes, served as `/crypts/assets/english-quadgrams-QRlcIC3f.q8`. Only the worker chunk refers to the table, so it is not in the page or main bundle.
- `runRestarts` is referenced by no UI file (`grep` count 0). It runs only in `searchJob.ts`, called from the worker.

## What a learner sees

- A run that finishes in well under a second shows Starting the search, then one progress line (the first progress message is never throttled), then "Finished. 20 restarts, N swaps tried." with the bar full. The finished state is set by the `done` message, so a fast run never sticks on its progress line.
- A longer run shows "Restart r of R. Swaps tried: n." and "Best score so far: s.", updated at most about 13 times a second.
- Stop shows "The search stopped: Stop was pressed. Your input is unchanged. Run it again." The worker is terminated, and the next Run uses a new worker, so the stopped run cannot reach it.

## Where the data for plan 03-25 lives

- Page state `search.run` (from `useSearchRun`, in `SubstitutionPage`):
  - `restarts`: the finished `RestartResult` list. Each has `seed`, `startKey`, `startScore`, `bestKey`, `bestScore`, `swaps` (accepted swaps, at most 500), `swapLogTruncated`, `acceptedSwaps`, `swapsTried`.
  - `points`: the live curve points `{ swaps, score, restart }`, one per progress message, not decimated yet. 03-25 decimates to 500.
  - `progress`: the latest progress, including `bestKey` and `bestScore`.
  - `finished`: the best candidate, restart count, letter totals and the truncation flag.
  - `text` and `locks`: the ciphertext and locks the run used.
- For a replay past the 500-swap log, `rerunRestart(text, scoreFn, seed, locks)` in the engine reproduces a restart from its seed.

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 3 - Blocking] The worker cannot resolve a relative `?url` import**
- **Found during:** Task 2 typecheck
- **Issue:** `vite/client` types `*?url` only for non-relative module names, so the relative import of the `.q8` file did not typecheck.
- **Fix:** `new URL("../../../analysis/data/english-quadgrams.q8", import.meta.url).href`. Vite emits the asset and rewrites the URL under the base. Verified on the built site.
- **Commit:** 01ac51a

**2. [Rule 1 - Bug] `MessageEvent` and `self` are not available in this tsconfig**
- **Found during:** Task 2 typecheck
- **Fix:** typed the event by hand and used `globalThis`, as `attack.worker.ts` does.
- **Commit:** 01ac51a

**3. [Test infrastructure] `import.meta.glob` is not typed in tests**
- **Fix:** the registry test scans `app/algorithms/*/attacks/index.ts` with `readdirSync` and dynamic `import()`. The same assertions are kept.
- **Commit:** 01ac51a

### Plan adjustments

**4. [Plan text] The Stop test asked for a stop message to the worker**
- The research rule is that a busy loop cannot read a message, so the page stops a run with `terminate()`. The job takes an `isCancelled` hook, and the test uses it to check that a stop returns the restarts finished so far with the `stopped` message. The page never sends a cancel message.

**5. [Plan text] One test file for the loader and the job**
- The plan named `tests/engine/quadgram-load.test.ts` for both Task 1 and Task 2. The loader tests stay in that file. The job and registry tests are in `tests/engine/search-job.test.ts`, so each commit passes on its own.

**6. [Scope] Registry entry runs in one step**
- `language-score-search` in `attacks/index.ts` runs the whole search in one synchronous step, then yields one progress message per restart. The page does not use this entry: it runs the search in `search.worker.ts`, which streams progress. The entry exists so the id is registered and unique. This is a degraded path, and it is not used by any page.

### Existing tests changed on purpose

**7. `tests/ui/hand-board.test.tsx`: "the page board breaks the output"** now clicks "Ciphertext from the input" first. The page opens on the practice ciphertext, so the test's ciphertext letter has to come from the learner's own output. The test's purpose is unchanged.

**8. `tests/ui/substitution-page.test.tsx`: "How it breaks has its heading, the hand board, and no search or attack rows yet"** is renamed and asserts 32 buttons (2 source options, 26 lock toggles, 2 restart step buttons, Run search and, in practice mode, Check the board). It also asserts that Run search is present and Cancel search is absent. The old test asserted that no search existed yet, which is no longer true.

**9. `HandBoard.tsx` is controlled, with a fallback.** `state` and `onStateChange` are optional. Without them the board keeps its own state, so the standalone board test needs no change.

### Built-site check and the catalogue

**10. The built-site check needed a temporary catalogue flip.** The route shows the real page only when the catalogue entry is `available: true`. The substitution entry is `available: false` until a later plan flips it, so the built site shows the planned notice. To check the worker on the built site, `available` was set to true for substitution in `app/catalogue/catalogue.json`, the site was built, and `e2e/substitution-search.spec.ts` passed (no table request before Run, one same-origin request for the table on Run, no console errors, Finished shown). The catalogue file was then restored with `git checkout`, and it is not in any commit. The committed spec skips while the page is planned, with the reason shown. The skip should go once the entry is flipped.

## Not built in this plan (later plans)

- The score curve, the best text and best key panel, the ranked restarts, the replay, Check the top key, and Give up and show the practice key (03-25). The data they need is in place (see above).
- The reliability note above Run (03-26).
- The Partial copy for a cancelled run. This plan uses the stopped copy with its reason.
- The too-short comparison (03-27).
- The substitution attack map rows (03-25).

## Issues Encountered

- The first run of the page UI test with the page at its new default (practice) failed on the old board test. That was the intended change in item 7.
- `npm ci` was run in the worktree once, and `npm run typegen` after it. No package was added, removed or upgraded.

## Broken-window entries for WINDOWS.md (for the orchestrator to record)

- `deviation`: the registry entry `language-score-search` runs in one step and is not used by the page (`app/algorithms/substitution/attacks/index.ts`).
- `deviation`: practice text letters J, X and Z do not occur in the passage, so the search cannot recover them. Any 03-25 or 03-26 check must count only letters that occur.
- `unrun-verify`: none. The built-site check ran with the temporary catalogue flip described in item 10.

## Checks run

| Check | Result |
|---|---|
| worktree branch check (`wtcheck.sh`) | exit 0 |
| `npm ci --prefer-offline`, `npm run typegen` | exit 0, exit 0 |
| `npx vitest run --project engine` (whole) | exit 0, 64 files, 989 tests |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole) | exit 0, 63 files, 816 tests |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 48 warnings across the repository, none new from the changed files |
| `npx prettier --check app tests scripts e2e` | exit 0 |
| `npm run build` (committed state) | exit 0 |
| `env -u CHROME_EXE CHROME_EXE=<headless shell> npx playwright test e2e/substitution-search.spec.ts` (committed state) | 1 skipped (page planned) |
| same spec, built with the temporary catalogue flip | 1 passed |
| full e2e suite | not run. Only the new spec was run on the built site |

## Self-Check

- Created files: all present (checked during the commits).
- Commits: ee6ebd3, 01ac51a, fe9dca2, 993161d, b383c5a. All are ancestors of HEAD.
- `STATE.md` and `ROADMAP.md`: not touched.

## Self-Check: PASSED
