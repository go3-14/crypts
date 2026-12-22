---
phase: 01-live-site-and-first-cipher
plan: 05
subsystem: attacks
tags: [web-worker, generator, seeded-prng, time-slicing, react-hook, vitest, vite-glob]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    plan: 01
    provides: "Pinned toolchain (TypeScript 7, Vite 8, Vitest 5), the engine tsconfig and the Oxlint engine import rule"
provides:
  - "Attack and attack-map vocabulary: AttackProgress, AttackRun, AttackFactory, AttackRegistry, AttackCause, Feasibility, DemoKind, AttackMapRow"
  - "seededRandom: deterministic sfc32 generator seeded by splitmix32, values in [0, 1)"
  - "Typed page-to-worker and worker-to-page messages keyed by jobId"
  - "runAttackJob: time-sliced generator driver with throttled progress, single done or error message and stop-on-cancel"
  - "Module worker entry that builds its registry by import.meta.glob over algorithms/*/attacks/index.ts"
  - "useAttack hook: one module worker per run, cancel by terminate, stale-message filtering, unsupported status"
affects: [01-06, 01-09, 01-10, 01-12]

# Actuals (#2632): chars/4 over the eight files changed in this plan (17688 characters)
actuals:
  tokens: 4422
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Attacks are generators driven in ~40 ms slices with a yield between slices"
    - "Progress throttled to one message per 50 ms, carrying only the latest value"
    - "Cancel terminates the worker; the job id is bumped so in-flight messages are ignored"
    - "Registry built by import.meta.glob, so a new algorithm adds its attacks without editing the worker"
    - "Object.hasOwn guards registry lookups so inherited names are rejected"

key-files:
  created:
    - app/attacks/types.ts
    - app/engine/rng.ts
    - app/workers/protocol.ts
    - app/workers/harness.ts
    - tests/engine/harness.test.ts
    - app/workers/attack.worker.ts
    - app/workers/useAttack.ts
    - app/env.d.ts
  modified: []

key-decisions:
  - "Registry lookup uses Object.hasOwn, so a name such as toString cannot reach an inherited function (Rule 2, see deviations)"
  - "Cancel is worker.terminate() on the page side; the worker's isCancelled hook is always false"
  - "The job id counter is bumped on both start and cancel, so one comparison ignores every stale message"
  - "The harness drops a pending progress value at the final result, so no progress follows done"

patterns-established:
  - "Attack modules export an AttackRegistry as `attacks`; the worker discovers them by glob"
  - "The worker and harness import no React and no app/ui module; only useAttack.ts imports React"

# Requirement IDs copied verbatim from the plan frontmatter. REQUIREMENTS.md was not edited by this plan (see Next Phase Readiness).
requirements-completed: [ATTK-04]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "seededRandom is deterministic, differs across seeds and stays in [0, 1)"
    requirement: "ATTK-04"
    verification:
      - kind: unit
        ref: "tests/engine/harness.test.ts#seededRandom is deterministic and stays in [0, 1)"
        status: pass
    human_judgment: false
  - id: D2
    description: "runAttackJob slices work, throttles progress and posts exactly one done message with the result"
    requirement: "ATTK-04"
    verification:
      - kind: unit
        ref: "tests/engine/harness.test.ts#throttles progress and ends with one done message carrying the result"
        status: pass
    human_judgment: false
  - id: D3
    description: "A cancelled job posts nothing after the cancel point and no done message"
    requirement: "ATTK-04"
    verification:
      - kind: unit
        ref: "tests/engine/harness.test.ts#stops posting once the job is cancelled"
        status: pass
    human_judgment: false
  - id: D4
    description: "A thrown error is reported once as an error message and no done message follows"
    requirement: "ATTK-04"
    verification:
      - kind: unit
        ref: "tests/engine/harness.test.ts#reports a thrown error once and posts nothing after it"
        status: pass
    human_judgment: false
  - id: D5
    description: "The module worker and the useAttack hook type-check and lint clean; the live worker round trip is not yet exercised"
    requirement: "ATTK-04"
    verification:
      - kind: other
        ref: "npx tsc -p tsconfig.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/workers"
        status: pass
    human_judgment: true
    rationale: "Worker start, progress, cancel and the unsupported fallback run in a real browser only once an algorithm registers attacks (plan 01-06) and the page uses the hook (plans 01-09 and 01-12). No test in this plan runs the worker."

# Metrics
duration: approximately 10 min (start time was not recorded at plan start)
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: 8c716cc83eb463e115ffdaf50423bf01064d38aa
plan_head_after: 792ec6d2575b1ebc92be453fe8f36931a5152add
---

# Phase 1 Plan 05: Attack Harness, Module Worker and Attack Hook Summary

**Time-sliced attack harness with throttled progress and stop-on-cancel, a module worker that builds its registry by glob, and a useAttack hook that owns one worker per run and terminates it on cancel or unmount**

## Performance

- **Duration:** approximately 10 min (start time was not recorded at plan start)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 8 created, 0 pre-existing files modified

## Accomplishments

- The attack vocabulary (`AttackProgress`, `AttackRun`, `AttackFactory`, `AttackRegistry`, `AttackCause`, `Feasibility`, `DemoKind`, `AttackMapRow`) lives in `app/attacks/types.ts` with no imports from the catalogue or the UI.
- `seededRandom` (sfc32 seeded by splitmix32) returns the same sequence for the same seed and values in [0, 1). It uses no `Math.random` and no crypto module.
- `runAttackJob` drives a generator in slices of about 40 ms, yields to the event loop between slices, posts at most one progress message per 50 ms, posts exactly one done or error message, and posts nothing after a cancel.
- The worker entry builds its registry from every `app/algorithms/*/attacks/index.ts` module through `import.meta.glob`. An unknown name posts an error with the text `unknown attack: <name>`.
- `useAttack` creates `new Worker(new URL("./attack.worker.ts", import.meta.url), { type: "module" })` inside `start`, terminates the previous worker on each start, ignores messages whose jobId is not current, keeps the last progress snapshot on cancel, and terminates on unmount.
- Five engine tests pass: seeded generator, progress throttle, cancel, thrown error and immediate return.

## Task Commits

Each task was committed atomically:

1. **Task 1: Attack vocabulary and seeded generator** - `606c2d1` (feat)
2. **Task 2: Protocol, time-sliced harness and its tests** - `181276a` (feat)
3. **Task 3: Module worker entry, React hook, and Vite types** - `792ec6d` (feat)

**Plan metadata:** recorded in the docs commit that adds this file (the hash is not known while the file is written).

_Measured commit count (ledger 8c716cc83eb463e115ffdaf50423bf01064d38aa): 3 task commits._

## Files Created/Modified

- `app/attacks/types.ts` - Attack and attack-map vocabulary (no imports)
- `app/engine/rng.ts` - `seededRandom`, sfc32 seeded by splitmix32
- `app/workers/protocol.ts` - `StartMessage`, `ToWorker`, `ProgressMessage`, `DoneMessage`, `ErrorMessage`, `FromWorker`
- `app/workers/harness.ts` - `runAttackJob`, `HarnessHooks`, `HarnessOptions`, `DEFAULT_HARNESS_OPTIONS` (sliceMs 40, progressIntervalMs 50)
- `tests/engine/harness.test.ts` - Five vitest cases on a fake clock
- `app/workers/attack.worker.ts` - Module worker entry; registry from `import.meta.glob("../algorithms/*/attacks/index.ts", { eager: true })`
- `app/workers/useAttack.ts` - `useAttack`, `AttackState`, `AttackStatus`, `AttackProgressState`
- `app/env.d.ts` - `/// <reference types="vite/client" />`

## Measurements

- **Progress message rate (harness, fake clock):** a 500-call generator that advances the clock 10 ms per call produces 63 progress messages over 5,000 simulated ms, about 12.6 per second. The cap is 20 per second (one per 50 ms), so the throttle holds. The test asserts the bound `ceil(5000 / 50) + 1` = 101 and that done values increase.
- **Registry glob pattern:** `../algorithms/*/attacks/index.ts`, eager. No algorithm registers attacks yet, so the registry is empty until plan 01-06 adds `app/algorithms/vigenere/attacks/index.ts`. Until then every start posts `unknown attack`.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Vocabulary exports | `grep -c "export type AttackRegistry\|export interface AttackMapRow\|..." app/attacks/types.ts` | 8 (need at least 8) |
| No Math.random or crypto in rng | `grep -c "Math.random\|crypto" app/engine/rng.ts` | 0 |
| Engine typecheck | `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| Harness exports and throttle constants | `grep -c "export async function runAttackJob"`, `progressIntervalMs: 50`, `sliceMs: 40` | 1, 1, 1 |
| Five test blocks | `grep -c "^\s*it(" tests/engine/harness.test.ts` | 5 (need at least 5) |
| Harness tests | `npx vitest run --project engine tests/engine/harness.test.ts` | 5 passed, exit 0 |
| Engine project, full | `npx vitest run --project engine` | 27 passed (22 from plan 01-01, 5 new), exit 0 |
| App typecheck | `npx tsc -p tsconfig.json --noEmit` | exit 0 |
| Lint workers | `npx oxlint --type-aware --config .oxlintrc.json app/workers` | exit 0 |
| Worker glob and module URL | `grep -c "import.meta.glob"`, `grep -c 'type: "module"'`, `grep -c "attack.worker.ts"` in useAttack.ts | 1, 1, 1 |
| Stale-job filter | `grep -c "jobId" app/workers/useAttack.ts` | 6 (need at least 3) |
| Vite types | `grep -c "vite/client" app/env.d.ts` | 1 |
| No React outside the hook | `grep -l "from \"react\"" app/workers/*.ts` | only useAttack.ts |
| No ui imports, no dangerouslySetInnerHTML | `grep` over app/workers and app/env.d.ts | none |

## Decisions Made

- **Object.hasOwn for the registry lookup.** A plain `registry[name]` lookup returns inherited members such as `toString`, which the worker would then call. The check rejects them as unknown attacks.
- **Cancel by terminate, not by message.** The worker's `isCancelled` hook is always false. A busy loop cannot read a cancel message, so the page terminates the worker.
- **One job counter.** The counter is bumped on both start and cancel, so one jobId comparison in `onmessage` discards every stale message.
- **No progress after done.** A progress value still pending when the generator finishes is dropped, which keeps the final message the done message.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing Critical] Inherited names rejected by the registry lookup**
- **Found during:** Task 3 (worker entry)
- **Issue:** A plain lookup of `registry[message.attack]` would return `Object.prototype` members such as `toString` for a crafted start message, and the worker would call them.
- **Fix:** Check `Object.hasOwn(registry, message.attack)` before the lookup, and post the same `unknown attack` error for any name that fails it.
- **Files modified:** app/workers/attack.worker.ts
- **Verification:** `npx tsc -p tsconfig.json --noEmit` and `npx oxlint --type-aware --config .oxlintrc.json app/workers` exit 0. The runtime path is exercised once plan 01-06 registers attacks.
- **Committed in:** 792ec6d

**2. [Rule 2 - Missing Critical] Synchronous factory errors reported as error messages**
- **Found during:** Task 3 (worker entry)
- **Issue:** `factory(params)` runs before the harness starts, so an invalid parameter would throw out of the message handler and post nothing, leaving the page stuck at running.
- **Fix:** Wrap the factory call and post a single error message with the exception text.
- **Files modified:** app/workers/attack.worker.ts
- **Verification:** Type check and lint pass. The message path matches the harness error contract tested in `tests/engine/harness.test.ts`.
- **Committed in:** 792ec6d

**3. [Rule 2 - Missing Critical] Worker constructor failure sets the unsupported status**
- **Found during:** Task 3 (useAttack)
- **Issue:** A `new Worker(...)` call can throw when a content security policy blocks the worker. The plan requires that start never throws.
- **Fix:** Wrap the constructor in try and set status `unsupported` with the UI-SPEC copy when it throws.
- **Files modified:** app/workers/useAttack.ts
- **Verification:** Type check and lint pass. The end-to-end unsupported path is verified in plan 01-12, as the plan specifies.
- **Committed in:** 792ec6d

**4. [Rule 2 - Missing Critical] Stale worker errors ignored**
- **Found during:** Task 3 (useAttack)
- **Issue:** `onerror` is not keyed by jobId, so an error from a terminated worker could overwrite the state of a newer run.
- **Fix:** `onerror` returns early unless the worker is still the current one.
- **Files modified:** app/workers/useAttack.ts
- **Committed in:** 792ec6d

**Total deviations:** 4 auto-fixed (4 missing critical). **Impact:** all four are correctness or safety requirements, and none adds a feature or changes the plan's contract. No scope creep.

## Issues Encountered

- None. `npm ci` completed from the lockfile, `npm run typegen` ran after it as the brief requires, and every check passed on the first run.
- The worker and hook have no runtime test in this plan. Their behaviour is covered by typecheck and lint here, and by the end-to-end checks in plans 01-06, 01-09 and 01-12.

## Known Stubs

None in the files created by this plan.

## Threat Flags

None. The page-to-worker and worker-to-page boundaries match the plan's threat model:
- T-01-08 (busy loop freezes the page): slices of 40 ms with a yield, terminate on cancel, progress throttled to 50 ms.
- T-01-09 (stale messages applied to a new run): every message carries a jobId, and the hook ignores any id other than the current one.
- T-01-SC (npm install): this plan installed nothing; `npm ci` used the lockfile from plan 01-01.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-06 adds `app/algorithms/vigenere/attacks/index.ts` exporting `attacks: AttackRegistry`. The worker picks it up by glob without edits here.
- Plan 01-09 builds the runner UI on `useAttack`. The hook exposes `start(attack, params)` and `cancel()`, and `state` holds status, progress, result and message.
- Plan 01-10 wires cancel on input change (the hook exposes cancel for that).
- Plan 01-12 covers the end-to-end worker round trip and the browser test that removes Worker support.
- `REQUIREMENTS.md` and `WINDOWS.md` were not edited, as the parallel-wave rule requires. ATTK-04 is listed in `requirements-completed` above. The orchestrator's ready-ids gate decides whether it is marked complete, since another plan may also declare it.

## Self-Check

- Files: all eight created files exist on disk (`app/attacks/types.ts`, `app/engine/rng.ts`, `app/workers/protocol.ts`, `app/workers/harness.ts`, `tests/engine/harness.test.ts`, `app/workers/attack.worker.ts`, `app/workers/useAttack.ts`, `app/env.d.ts`).
- Commits: `606c2d1`, `181276a` and `792ec6d` are ancestors of HEAD.
- Policy: no em dashes and no home-directory paths in the files or in the commit messages.

## Self-Check: PASSED

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
