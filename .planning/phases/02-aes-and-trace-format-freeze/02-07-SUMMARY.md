---
phase: 02-aes-and-trace-format-freeze
plan: 07
subsystem: testing
tags: [trace-format, trials, sha-256, rc4, ecc, streaming, vitest, format-freeze]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: words and bits pane kinds, the from-reference check in traceViolations, and segment helpers (plan 05)
provides:
  - trials vitest project for tests/trials/**/*.test.ts, outside the engine and ui projects
  - SHA-256, RC4, toy-curve ECC and P-256 and streaming trials with their tests
  - trial-only curve pane and the projection that lets the frozen checker read it
  - 02-TRIAL-FINDINGS.md with the result, measured numbers and format changes for each trial
affects: [format freeze (plan 22), AES views on the trace format, streaming attack progress]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 14966
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Trials build traces with the frozen envelope and check them with traceViolations; the trial-only curve pane is projected to a tape for that check"
    - "A trace shows each value that a link reads in the previous step, so a value revealed in the same step is shown one step earlier"

key-files:
  created:
    - tests/trials/traces/curvePane.ts
    - tests/trials/traces/sha256Trace.ts
    - tests/trials/traces/rc4Trace.ts
    - tests/trials/traces/eccTrace.ts
    - tests/trials/sha256.test.ts
    - tests/trials/rc4.test.ts
    - tests/trials/ecc.test.ts
    - tests/trials/streaming.test.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md
  modified:
    - vitest.config.ts

key-decisions:
  - "The trials project is separate from engine and ui, as the plan states. The research notes placed the trials in the engine project; the plan was followed"
  - "The curve kind stays trial-only (D-27). Nothing in app/trace/types.ts changed. The ECC trial passes, but the frozen checker cannot read a curve pane, so it does not join the format in this plan"
  - "The streaming trial failed its cold-start gap assertion and is recorded as a failure. The harness was not changed to pass it (app/workers/harness.ts is outside this plan)"
  - "The streaming candidate cost is MIX_ROUNDS = 64, so the run lasts longer than the 313 ms window. The plan's 3,000,000 candidates and 200,000 report interval are unchanged"

patterns-established:
  - "Trial traces check every changed cell with a link and every link with a non-empty from list, except the constant resets in RC4"
  - "A run-length guard keeps the progress window meaningful: a run shorter than the window would count nothing"

requirements-completed: []  # PLAY-05 is NOT completed: its trial (streaming) fails. Not claimed here.

# Metrics
duration: approximately 60 min (start time was not recorded)
completed: 2026-12-23
status: blocked
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: e45154293fdbe13945f9e0f469c77b8ca8be8224
commits: 3
---

# Phase 02: AES and trace format freeze, Plan 07 Summary

**Three of four trace-format trials pass (SHA-256, RC4, ECC with a trial-only curve pane); the streaming trial fails its cold-start progress gap (128 to 147 ms against 100 ms), so the format is not frozen and plan 22 is blocked.**

## Performance

- **Duration:** approximately 60 min (start time was not recorded)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3 executed, committed
- **Files modified:** 10 (9 created, 1 modified)

## Accomplishments

- The `trials` vitest project runs `tests/trials/**/*.test.ts` in the node environment. The engine and ui projects are unchanged.
- SHA-256: the compression trace for abc gives digest `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`, matching node:crypto. traceViolations returns 0 on abc and on 200 fixed messages of 0 to 55 bytes.
- RC4: the trace for key 0102030405 gives the RFC 6229 keystream `b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8` for offsets 0 to 15. traceViolations returns 0 on the 16-byte and the 3000-byte traces. A 3000-byte trace builds in 14 to 20 ms.
- ECC: 2G = (6, 3), 3G = (10, 6) and 19G = infinity on the toy curve, with each of the 18 additions checked against the curve equation. P-256 3G matches the published coordinates and the node:crypto ECDH public key.
- Streaming: the progress and cancel behaviour of runAttackJob is measured. The cold-start gap fails, the warm gap passes, and cancel passes.
- The trial curve pane is confined to `tests/trials/traces/curvePane.ts`. No file under `app/` imports from `tests/trials`, and `app/trace/types.ts` has no curve kind.
- 02-TRIAL-FINDINGS.md records each trial's result, oracle, measured numbers and format changes. It names the 100 ms threshold as ASSUMED.

## Task Commits

1. **Task 1: Trials project, curve pane, SHA-256 and RC4 traces with their tests** - `3825a68` (feat)
2. **Task 2: Toy-curve and P-256 ECC trial** - `b168c5b` (feat)
3. **Task 3: Streaming trial and the findings file** - `e451542` (test)

The plan metadata commit (this SUMMARY) follows these three and is not counted above.

## Files Created/Modified

- `vitest.config.ts` - adds the `trials` project
- `tests/trials/traces/curvePane.ts` - trial-only `CurvePane`, `TrialStep`, and `projectForChecker` (curve pane to tape of point labels)
- `tests/trials/traces/sha256Trace.ts` - `buildSha256Trace`, 130 steps, words panes for the schedule, working variables, constants and input block
- `tests/trials/traces/rc4Trace.ts` - `buildRc4Trace`, 16 by 16 grid state, registers, key and keystream tapes
- `tests/trials/traces/eccTrace.ts` - `buildToyEccTrace`, `addPoints`, `p256MultiplyG`, `isOnCurve`; no node:crypto import
- `tests/trials/sha256.test.ts`, `tests/trials/rc4.test.ts`, `tests/trials/ecc.test.ts` - named trial assertions, all passing
- `tests/trials/streaming.test.ts` - synthetic `stream` attack through `runAttackJob`; cold gap test (fails), warm gap test, result test, cancel test
- `.planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md` - the four trial records

## Decisions Made

- The curve kind is not added to the frozen format. The ECC trial passes with the trial-only pane (D-27), but the checker has no curve adapter, and `Value` cannot hold a point. Joining the format is the orchestrator's decision.
- The streaming trial is recorded as a failure rather than made to pass. A warm-up test is kept beside it, clearly labelled, so the cold and steady-state results are both visible.
- The streaming candidate cost is set by the run length (about 600 ms), not by the gap assertion. The sensitivity table is in the findings file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] RC4 generator started with the key-schedule i and j**
- **Found during:** Task 1
- **Issue:** The keystream was wrong (first byte 151, expected 178). The generator must start with i = 0 and j = 0.
- **Fix:** Added a `prga-reset` step whose two links assign the constants (no source cell). The test allows the empty `from` for that step only.
- **Files modified:** `tests/trials/traces/rc4Trace.ts`, `tests/trials/rc4.test.ts`
- **Commit:** `3825a68`

**2. [Rule 1 - Bug] Trace step counts were miscounted in an assertion**
- **Found during:** Task 1
- **Issue:** The RC4 length assertion left out the reset step (expected 3257, the trace has 3258).
- **Fix:** Corrected the expected count to `1 + 256 + 1 + 3000`. The assertion was not weakened.
- **Commit:** `3825a68`

### Other deviations (planned behaviour adjusted for the format or the measurement)

- **SHA-256 step layout:** 130 steps, not one step per round. A from reference may only name the previous step, so each message word is revealed in its own step before its round. Constants and the input block are shown in every step.
- **SHA-256 additions:** done as a sum followed by `>>> 0`. Math.imul multiplies, so it does not apply to additions as the plan's note suggested.
- **ECC checker input:** `traceViolations` runs on `projectForChecker(step)`, because the checker cannot read a curve pane. The geometry is checked by the trial's own tests.
- **Streaming workload:** `MIX_ROUNDS = 64` sets the cost of one candidate. With the first version (4 rounds) the whole run finished inside one 40 ms slice, so the harness never posted progress. The plan's counts are unchanged.
- **Streaming tests added:** a warm-up run followed by the steady-state gap check (labelled diagnostic), a guard that the run lasts past the 313 ms window, and a cancel check taken from the research pass criteria.
- **SHA-256 extra test:** 200 fixed-seed messages checked against node:crypto, because the research pass criterion asks for random messages and the plan named abc only.

## Issues Encountered

- **Streaming trial fails (BLOCKER).** `reports progress with a largest gap of at most 100 ms` fails on the cold start: 146.6 ms in the first full run, 130.1 and 128.5 ms in later full runs, and 128 to 135 ms in isolated runs. The same attack, warm, has gaps of 50 to 52 ms in timing probes. A probe in a cold process showed two generator chunks of about 93 ms against 25 ms for the rest. The harness checks its 50 ms interval only at the end of each 40 ms slice, so a slow chunk sets the gap. The fix is outside this plan (`app/workers/harness.ts`, the attack's yield schedule, or the threshold), so nothing was changed to make it pass.
- The trials project is therefore red: `npx vitest run --project trials` exits 1, and only the cold-start streaming assertion is the cause. The other 25 trial tests pass.
- Plan 22 may not start until the orchestrator resolves this blocker and the format decisions in 02-TRIAL-FINDINGS.md.

## Verification Results

| Check | Result |
|-------|--------|
| `npx vitest run --project trials tests/trials/sha256.test.ts tests/trials/rc4.test.ts` | pass (8 + 5 tests) |
| `npx vitest run --project trials tests/trials/ecc.test.ts` | pass (9 tests) |
| `npx vitest run --project trials` | FAIL: 1 of 26 (streaming cold-start gap, 128 to 147 ms against 100 ms) |
| `npx vitest run --project engine` | pass (18 files, 276 tests, including the Vigenere suites) |
| `npx vitest run --project ui` | pass (13 files, 114 tests) |
| `npm run typecheck` | pass (tsconfig.json includes tests/trials) |
| `npm run lint` | exit 0; no warnings in tests/trials (11 pre-existing warnings in app/ and tests/engine) |
| `npx prettier --check tests/trials vitest.config.ts` | pass |
| `grep -c 'name: "trials"' vitest.config.ts` | 1 |
| `grep -c 'kind: "curve"' tests/trials/traces/curvePane.ts` | 1 |
| `grep -c 'kind: "curve"' app/trace/types.ts` | 0 |
| `grep -rl 'tests/trials' app \| wc -l` | 0 |
| `grep -c 'from "node:crypto"' tests/trials/traces/eccTrace.ts` | 0 |
| `grep -c "result: " 02-TRIAL-FINDINGS.md` | 4 |
| Dash and home-path scan of tests/trials and the findings file | none |

## Known Stubs

None. The trial traces are built from real values and checked by traceViolations and by independent oracles.

## Threat Flags

None. The trials are test code, and nothing from them is imported by `app/`.

## Next Phase Readiness

- **Not ready for the freeze.** The streaming trial fails, so the format cannot be frozen (plan 22 depends on all four trials passing).
- **Format decisions needed:** the same-step citation rule and constant form (SHA-256 and RC4), the curve kind (ECC), and the P-256 representation. Each is listed in 02-TRIAL-FINDINGS.md.
- **Harness decision needed:** the progress cadence and the 100 ms threshold (A-trial-threshold).

## Self-Check: PASSED

Checked after writing: the files listed above exist in the worktree, and the commits `3825a68`, `b168c5b` and `e451542` are ancestors of HEAD. The trial result itself is a FAILED assertion and is reported above, not hidden by this check.
