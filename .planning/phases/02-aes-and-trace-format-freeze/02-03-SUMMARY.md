---
phase: 02-aes-and-trace-format-freeze
plan: 03
subsystem: ui
tags: [react, vitest, browser-tests, web-worker, attack-hook, vigenere, section-nav]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: section navigation, the Vigenere reliability note, and the attack worker hook carried into Phase 2
provides:
  - useAttack().preload(), which creates the attack worker ahead of the first run
  - a deterministic section navigation test with no fixed wait
  - the reliability note names the next longer measured length
affects: [02-AES attack pages that call preload from an effect, Vigenere attack page]

# Actuals (#2632), chars/4 over the full contents of the files changed
actuals:
  tokens: 7206
  tasks: 3
  commits: 3
plan_head_before: c2633b0d981a70442d5efdd3e367c8d71580213d
plan_head_after: 8aa2b3466db13aad596fc79c4f6ed9c72b71fe47

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Worker pre-creation from an effect: preload creates the module worker, posts nothing, and start reuses it"
    - "Browser tests start each case from the top of the shared document, so scroll left by one case cannot change the next"

key-files:
  created:
    - .planning/phases/02-aes-and-trace-format-freeze/02-03-SUMMARY.md
  modified:
    - app/workers/useAttack.ts
    - app/algorithms/vigenere/ui/ReliabilityHint.tsx
    - tests/ui/section-nav.test.tsx
    - tests/ui/reliability-ranked.test.tsx
    - tests/ui/attack-runner.test.tsx

key-decisions:
  - "The section navigation flake was caused by scroll position carried from one test into the next, not by timing alone. The fix resets the scroll before each test."
  - "preload() is a no-op when a worker is already stored, and cancel leaves a preloaded worker in place because no run is active."
  - "The reliability note says next longer measured length, because the lookup picks the smallest measured key length that is at least the key length."

patterns-established:
  - "preload(): created from an effect, posts no message, and is reused by the next start() once"

requirements-completed: [ATTK-03]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The attack worker can be created ahead of the first run, and the first start reuses it without a second Worker"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/ui/attack-runner.test.tsx#preload creates one worker and posts nothing, and the first start reuses it"
        status: pass
      - kind: unit
        ref: "tests/ui/attack-runner.test.tsx#cancel terminates the running worker, and the next start creates a new one"
        status: pass
    human_judgment: false
  - id: D2
    description: "The section navigation test passes repeatedly and under parallel load"
    verification:
      - kind: integration
        ref: "tests/ui/section-nav.test.tsx (20 sequential runs and 9 parallel runs, all passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The reliability note names the next longer measured length for key lengths 9 and 11"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/ui/reliability-ranked.test.tsx#ReliabilityHint for key length 9 names the next longer measured length, 10"
        status: pass
      - kind: unit
        ref: "tests/ui/reliability-ranked.test.tsx#ReliabilityHint for key length 11 names the next longer measured length, 12"
        status: pass
    human_judgment: false

# Metrics
duration: not measured
completed: 2026-12-23
status: complete
---

# Phase 02: Attack worker preload, deterministic section navigation test and reliability wording Summary

**The attack worker can be created before the first Run, the section navigation test no longer depends on earlier scroll state, and the reliability note names the next longer measured length.**

## Performance

- **Duration:** not measured
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 5

## Accomplishments
- `useAttack` returns `preload()`. It creates the module worker, posts nothing, and the next `start()` reuses that worker. The Vigenere page does not call it, so its behaviour is unchanged.
- The section navigation test failed in 3 of 10 isolated runs at the start of the baseline. The cause was scroll position left by the previous test. After the fix it passed 20 of 20 sequential runs and 9 of 9 parallel runs.
- The reliability note says "next longer measured length" for key lengths the table does not hold. Tests cover key lengths 9 (maps to 10) and 11 (maps to 12).

## Task Commits

Each task was committed atomically:

1. **Task 1: Reproduce the section navigation flake and make the test independent of earlier scroll** - `94de0c5` (fix)
2. **Task 2: Name the next longer measured length in the reliability note** - `6252335` (fix)
3. **Task 3: Add preload() to the attack hook, with a backstop test** - `8aa2b34` (feat)

**Plan metadata:** committed separately as `docs(02-03): add plan summary` (SUMMARY only; STATE.md and ROADMAP.md were not touched, per the orchestrator's instruction).

## Files Created/Modified
- `app/workers/useAttack.ts` - adds `preload()` and a `preloadedRef`; `start()` reuses a preloaded worker; `cancel()` leaves a preloaded worker in place; `reset()`, unmount and finished runs still terminate the stored worker.
- `app/algorithms/vigenere/ui/ReliabilityHint.tsx` - "nearest measured length" becomes "next longer measured length". The lookup is unchanged.
- `tests/ui/section-nav.test.tsx` - each test starts at scroll position 0. The 60 ms timer wait is removed. The hash check waits for the active item first.
- `tests/ui/reliability-ranked.test.tsx` - two new tests for key lengths 9 and 11, and a check that "nearest" no longer appears.
- `tests/ui/attack-runner.test.tsx` - two hook tests that use a recording stand-in for `Worker`: preload then start builds one worker, and cancel then start builds a second.

## Measured data (UI spec Open Item 5)
`app/algorithms/vigenere/attacks/reliability.json` has the measured key-length columns `m: [3, 4, 5, 6, 7, 8, 10, 12]`, as the plan expected. Key lengths 1 and 2 map to 3 through the `Math.max(keyLength, 3)` rule.

## Decisions Made
- **Cause of the section navigation flake.** The plan named the fixed 60 ms wait as the cause. Reproduction showed a different one. The failure happened at the first assertion of the second test, which checks that "Overview" is active on mount, and it read `null` for the whole retry window. The first test leaves the window scrolled into its sections, and whether the browser clamps that offset before the next render depends on timing. The second test passes when run alone (10 of 10). The fix resets the scroll to 0 in `beforeEach` and waits for `window.scrollY` to be 0.
- **Frame wait kept in place of the timer.** The second test still needs to wait for the scroll handler before it asserts that "Overview" is still active at 125 px. Without a wait that assertion passes before the handler runs, so it proves nothing. The wait is now two animation frames, with no timer. Two frames are needed because the handler schedules its own frame for the update.
- **cancel on a preloaded worker.** There is no run to cancel, so `cancel()` returns without terminating. The next `start()` reuses the worker.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Section navigation test inherited scroll position between tests**
- **Found during:** Task 1
- **Issue:** Under repetition the second test failed 3 of 10 times in isolation, at its first assertion (`aria-current` on "Overview" at mount, received `null`). It passed 10 of 10 when run alone.
- **Fix:** `beforeEach` scrolls to the top and waits for `scrollY` to be 0. The fixed-time settle helper is removed.
- **Files modified:** `tests/ui/section-nav.test.tsx`
- **Verification:** 20 of 20 sequential runs passed. 9 of 9 parallel runs (three rounds of three jobs) passed.
- **Committed in:** `94de0c5`

**2. [Plan deviation] Frame wait kept in the second test**
- **Found during:** Task 1
- **Issue:** The plan asked to remove the settle call in the second test and rely on a retrying check. That check asserts that "Overview" is still active, so it passes before the scroll handler has run and proves nothing.
- **Fix:** The settle call is replaced by a two-frame wait with no timer. The retrying checks are kept everywhere else, as the plan asked.
- **Committed in:** `94de0c5`

**Total deviations:** 1 auto-fixed bug (Rule 1), 1 plan deviation with the reason recorded above.
**Impact on plan:** The flake is fixed at its cause. The one deviation keeps a negative assertion meaningful. No production behaviour changed except the added `preload()`.

## Acceptance check results
- `grep -c settle tests/ui/section-nav.test.tsx` = 0 (was 3 at base `c2633b0`). Met.
- `expect.poll` as a single-line grep matches 2. The plan's expected count of 1 did not match the base file, which has `expect` and `.poll` on separate lines (prettier format). This is a count mismatch in the plan, not a missed requirement.
- `grep -c nearest app/algorithms/vigenere/ui/ReliabilityHint.tsx` = 0. Met.
- `grep -c "next longer measured length" app/algorithms/vigenere/ui/ReliabilityHint.tsx` = 1. Met.
- `grep -c preload app/workers/useAttack.ts` returns more than 2 matches. Met.
- `grep -c preload tests/ui/attack-runner.test.tsx` = 2. Met.
- The Vigenere page is unchanged (`git diff c2633b0 HEAD -- app/algorithms/vigenere/page.tsx` is empty). Met.

## Test results

**Section navigation flake, reproduction (before the fix, `c2633b0`):**
- Isolated file, 10 runs: 7 passed, 3 failed. All 3 failures were in "scrolling so How it works is under the margin makes it the active item".
- That test alone, 10 runs: 10 passed.
- Full ui project, 3 sequential runs: all passed. The flake did not show in these runs.

**After the fix (final tree `8aa2b34`):**
- Isolated `section-nav.test.tsx`, 20 sequential runs: 20 passed.
- `section-nav.test.tsx`, 3 rounds of 3 parallel runs: 9 passed.
- Full ui project, 3 parallel runs: 3 passed (110 tests each).
- Full run (engine and ui, `npx vitest run`): 26 files, 294 tests passed. The engine project has 184 of these, matching the baseline. The ui project has 110.

**Checks:**
- `npm run typecheck` (both tsconfigs): exit 0.
- `npm run lint`: exit 0. It reports 9 warnings, all in files this plan does not touch (`app/ui/attacks/AttackRunner.tsx`, `app/algorithms/vigenere/leak/ColumnHistograms.tsx`). None are in the changed files.
- `prettier --check` on all five changed files: pass.

**Not run:** the end-to-end Playwright suite and the production build. The plan did not ask for them.

## Issues Encountered
- Failure screenshots written by the reproduction runs created an untracked `.vitest/` directory. It was deleted and not committed.

## Threat Flags
None. The change adds no network, auth, file or schema surface. The worker still runs the same-origin attack module.

## Known Stubs
None.

## Next Phase Readiness
- Phase 02 attack pages can call `preload()` from an effect so that the first Run does not wait for the worker module.
- The section navigation test can be extended without depending on the scroll position left by earlier tests.

## Self-Check: PASSED
