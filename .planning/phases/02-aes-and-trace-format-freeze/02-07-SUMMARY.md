---
phase: 02-aes-and-trace-format-freeze
plan: 07
subsystem: testing
tags: [trace-format, trials, sha-256, rc4, ecc, streaming, harness, vitest, format-freeze]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: words and bits pane kinds, the from-reference check in traceViolations, and segment helpers (plan 05)
provides:
  - trials vitest project for tests/trials/**/*.test.ts, outside the engine and ui projects
  - SHA-256, RC4, toy-curve ECC and P-256, and streaming trials with their tests; all four pass
  - trial-only curve pane, its projection for the checker, and the point shape that plan 22 adds
  - harness progress posted inside a slice, with a yield contract on AttackRun and a fake-clock test
  - 02-TRIAL-FINDINGS.md with the result, measured numbers and the orchestrator's format decisions
affects: [format freeze (plan 22), AES views on the trace format, streaming attack progress, existing attacks (yield contract)]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 20783
  tasks: 3
  commits: 7

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Trials build traces with the frozen envelope and check them with traceViolations; the trial-only curve pane is projected to a tape for that check"
    - "A trace shows each value that a link reads in the previous step, so a value revealed in the same step is shown one step earlier"
    - "The harness posts progress at the first yield after the interval, so the gap is bounded by the interval plus one yield; attacks must yield often (AttackRun contract)"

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
    - tests/trials/measure-cold-start.sh
    - .planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md
  modified:
    - vitest.config.ts
    - app/workers/harness.ts
    - app/attacks/types.ts
    - tests/engine/harness.test.ts

key-decisions:
  - "The trials project is separate from engine and ui, as the plan states. The research notes placed the trials in the engine project; the plan was followed"
  - "The harness posts progress at the first yield after each interval, inside the slice (orchestrator decision on the streaming trial). The slice length, throttle, single done or error message and cancel behaviour are unchanged"
  - "The yield contract is stated on AttackRun: an attack must yield often, a few milliseconds of work at most. The trial attack yields once per 2000 candidates"
  - "The 100 ms threshold is judged by the 20-process cold-start measurement (tests/trials/measure-cold-start.sh), not by a real-time assertion in CI"
  - "Format decisions recorded from the orchestrator: B (from names only the previous step), C (constants as shared panes, empty from for constant assignment), words filled and null both stay, ECC counts as a pass under D-27, and the plan 22 point shape is {x, y} bigint, a distinct infinity and null for not computed, read as a label string"
  - "Nothing from the trials is imported by app/, and app/trace/types.ts has no curve kind. The curve kind joins in plan 22"

patterns-established:
  - "Trial traces check every changed cell with a link and every link with a non-empty from list, except the constant assignments in RC4"
  - "A cold-start measurement runs in fresh processes and records each maximum gap and the load average; CI asserts results, not wall-clock maxima"

requirements-completed: [PLAY-05]  # Trial evidence that one player can render the four shapes. The player itself is built in later plans.

# Metrics
duration: approximately 90 min (start time was not recorded)
completed: 2026-12-23
status: complete
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: 9428c7f02bf3db84c28db94ed2ea957085cb76f8
commits: 7
---

# Phase 02: AES and trace format freeze, Plan 07 Summary

**All four trace-format trials pass: SHA-256 and RC4 match their oracles, ECC passes with the trial-only curve pane and a plan 22 point shape that holds the toy curve and 256-bit P-256, and streaming progress meets 100 ms in 20 of 20 fresh cold processes after the harness posts progress inside a slice.**

## Performance

- **Duration:** approximately 90 min (start time was not recorded)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3 planned, plus a harness fix and a measurement follow-up
- **Files modified:** 15 files changed across the plan (1924 insertions, 26 deletions)

## Accomplishments

- The `trials` vitest project runs `tests/trials/**/*.test.ts` in the node environment. The engine and ui projects are unchanged.
- SHA-256: the compression trace for abc gives digest `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`, matching node:crypto. traceViolations returns 0 on abc and on 200 fixed messages of 0 to 55 bytes.
- RC4: the trace for key 0102030405 gives the RFC 6229 keystream `b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8` for offsets 0 to 15. traceViolations returns 0 on the 16-byte and the 3000-byte traces. A 3000-byte trace builds in 14 to 20 ms.
- ECC: 2G = (6, 3), 3G = (10, 6) and 19G = infinity on the toy curve, with each of the 18 additions checked. P-256 3G matches the published coordinates and the node:crypto ECDH public key. The plan 22 point shape reads back exactly for the toy curve and for 256-bit P-256 coordinates held as labels in a tape cell.
- Streaming: the harness posts progress at the first yield after each 50 ms interval. A fake-clock test proves the bound (interval plus one yield) and fails on the previous harness. The measured cold maximum gap is 50.2 to 50.3 ms in 20 of 20 fresh processes.
- The curve pane is confined to `tests/trials/traces/curvePane.ts`. No file under `app/` imports from `tests/trials`, and `app/trace/types.ts` has no curve kind.
- 02-TRIAL-FINDINGS.md records each trial's result, oracle, measured numbers, the format points, and the orchestrator's format decisions.

## Task Commits

1. **Task 1: Trials project, curve pane, SHA-256 and RC4 traces with their tests** - `3825a68` (feat)
2. **Task 2: Toy-curve and P-256 ECC trial** - `b168c5b` (feat)
3. **Task 3: Streaming trial and the findings file** - `e451542` (test)
4. **Summary for the trial plan** - `0adc195` (docs)
5. **Harness: post progress at the first yield after each interval** - `ac99cc0` (fix)
6. **Streaming trial yields often; cold-start measurement** - `e25e04a` (test)
7. **ECC trial checks the plan 22 point shape** - `9428c7f` (feat)

The plan metadata commit (this SUMMARY) follows these seven and is not counted above.

## Files Created/Modified

- `vitest.config.ts` - adds the `trials` project
- `app/workers/harness.ts` - progress is posted at the first yield after the interval, inside the slice
- `app/attacks/types.ts` - comment only: the yield contract on AttackRun
- `tests/engine/harness.test.ts` - adds a fake-clock cadence test; the five existing tests are unchanged
- `tests/trials/traces/curvePane.ts` - trial-only `CurvePane`, `TrialStep`, and `projectForChecker`
- `tests/trials/traces/sha256Trace.ts` - `buildSha256Trace`, 130 steps, words panes for the schedule, working variables, constants and input block
- `tests/trials/traces/rc4Trace.ts` - `buildRc4Trace`, 16 by 16 grid state, registers, key and keystream tapes
- `tests/trials/traces/eccTrace.ts` - `buildToyEccTrace`, `addPoints`, `p256MultiplyG`, `isOnCurve`, `PointValue`, `pointLabel`, `parsePointLabel`; no node:crypto import
- `tests/trials/sha256.test.ts`, `tests/trials/rc4.test.ts`, `tests/trials/ecc.test.ts` - named trial assertions, all passing
- `tests/trials/streaming.test.ts` - stream attack through `runAttackJob` with a yield every 2000 candidates; cold and warm runs recorded; deterministic result and cancel checks
- `tests/trials/measure-cold-start.sh` - runs N fresh vitest processes and gives the verdict
- `.planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md` - the four trial records and the format decisions

## Decisions Made

- The harness fix is the orchestrator's decision for the streaming trial. The cause was that progress was posted only at the end of each 40 ms slice, and a generator yield was never split.
- The plan 22 curve kind is decided in shape but not added now. Points are `{ x, y }` in bigint, a distinct infinity value, and `null` for not computed yet. The adapter reads a point as `"(x,y)"` or `"O"`.
- Format decisions recorded in the findings: `from` names only the previous step (B); constants are shared panes, and a constant assignment may have an empty `from` (C); `filled` and `null` both stay.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] RC4 generator started with the key-schedule i and j**
- **Found during:** Task 1
- **Issue:** The keystream was wrong (first byte 151, expected 178). The generator must start with i = 0 and j = 0.
- **Fix:** Added a `prga-reset` step whose two links assign the constants (no source cell). The test allows the empty `from` for that step only.
- **Commit:** `3825a68`

**2. [Rule 1 - Bug] Trace step counts were miscounted in an assertion**
- **Found during:** Task 1
- **Issue:** The RC4 length assertion left out the reset step.
- **Fix:** Corrected the expected count to `1 + 256 + 1 + 3000`. The assertion was not weakened.
- **Commit:** `3825a68`

### Other deviations

- **SHA-256 step layout:** 130 steps, not one step per round. A `from` may only name the previous step (decision B).
- **SHA-256 additions:** done as a sum followed by `>>> 0`. Math.imul multiplies, so it does not apply to additions as the plan's note suggested.
- **ECC checker input:** `traceViolations` runs on `projectForChecker(step)`, because the checker cannot read a curve pane. Plan 22 replaces the projection with the adapter.
- **Streaming yield interval:** the attack yields once per 2000 candidates, not once per 200000 as the plan states. The total work (3000000 candidates) and the candidate cost (`MIX_ROUNDS = 64`) are unchanged. The yield contract requires it.
- **Streaming workload cost:** the first version used 4 rounds per candidate, and the whole run finished inside one slice, so the harness never posted progress. The cost was raised to 64 rounds.
- **Streaming assertions:** the real-time gap assertions of the first version are not in CI. The 100 ms verdict is taken from the 20-process measurement, because a wall-clock maximum can flake on a loaded machine.
- **SHA-256 extra test:** 200 fixed-seed messages checked against node:crypto, because the research pass criterion asks for random messages and the plan named abc only.

## Issues Encountered

- **Streaming trial failed in the first version (resolved).** The cold-start maximum gap was 128 to 147 ms against the 100 ms threshold. The cause was the harness posting only at slice ends, with one generator yield of about 200000 candidates per chunk. The harness now posts at the first yield after each interval, and the attack yields every 2000 candidates. The measured cold maximum gap is 50.2 to 50.3 ms in 20 of 20 fresh processes, at load averages of 4.0 to 4.9.
- **Measurement limits:** the machine is shared, so the load average was above 4 during the runs. The 100 ms threshold stays ASSUMED until a browser measurement exists (PLAY-05 long-task measurement has not been run).
- **Existing attacks not audited:** the attacks under `app/algorithms/*/attacks/` were not checked against the new yield contract in this plan.

## Verification Results

| Check | Result |
|-------|--------|
| `npx vitest run --project trials` | pass: 4 files, 28 tests |
| `npx vitest run --project engine` | pass: 277 tests, including the new fake-clock cadence test and the five existing harness tests |
| `npx vitest run --project ui` | pass: 13 files, 114 tests |
| Fake-clock cadence test on the previous harness | fails: `expected 84 to be less than or equal to 57` (as required; the new harness passes) |
| `tests/trials/measure-cold-start.sh 20 <file>` | PASS: 20 of 20 fresh processes; cold maximum gap min 50.2, median 50.3, max 50.3 ms; 0 vitest failures |
| `npm run typecheck` | pass |
| `npm run lint` | exit 0; 11 warnings, all pre-existing (none in tests/trials or in the harness changes) |
| `npx prettier --check app tests scripts e2e` | pass |
| `grep -c 'name: "trials"' vitest.config.ts` | 1 |
| `grep -c 'kind: "curve"' tests/trials/traces/curvePane.ts` | 1 |
| `grep -c 'kind: "curve"' app/trace/types.ts` | 0 |
| `grep -rl 'tests/trials' app \| wc -l` | 0 |
| `grep -c 'from "node:crypto"' tests/trials/traces/eccTrace.ts` | 0 |
| Dash and home-path scan of tests/trials, the findings file and this SUMMARY | none |

## Known Stubs

None. The trial traces are built from real values and checked by traceViolations and by independent oracles.

## Threat Flags

None. The trials are test code, and nothing from them is imported by `app/`.

## Next Phase Readiness

- The four trials pass, so plan 22 may freeze the format with the decisions in 02-TRIAL-FINDINGS.md.
- Plan 22 adds the curve kind with the decided point shape, replaces the trial projection with the adapter, and documents the `filled` and `null` contract.
- The existing attacks should be checked against the yield contract before their progress is shown to learners.

## Self-Check

Checked after writing: the files listed above exist in the worktree, the commits `3825a68`, `b168c5b`, `e451542`, `0adc195`, `ac99cc0`, `e25e04a` and `9428c7f` are ancestors of HEAD, and the trial results above are from the runs listed.
