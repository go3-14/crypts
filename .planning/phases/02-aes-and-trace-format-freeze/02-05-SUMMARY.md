---
phase: 02-aes-and-trace-format-freeze
plan: 05
subsystem: trace
tags: [trace-envelope, pane-kinds, invariants, segments, player]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: tape and grid pane kinds, Adapters mapped type, traceViolations checker, Vigenere trace
provides:
  - WordsPane and BitsPane in the Pane union, with adapters
  - from-reference check in traceViolations (Pitfall 15, threat T-02-09)
  - segmentAt, segmentStartFor and clampToTrace pure helpers (threat T-02-10)
affects: [02-AES trace views, round strip jumps, trial findings file, format freeze plan]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 6941
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Every pane kind has one adapter; the Adapters mapped type and the exhaustive switches fail to compile when a kind is missing one"
    - "Trace checker reads each from reference against the previous step only"

key-files:
  created:
    - app/trace/segments.ts
    - tests/engine/player/segments.test.ts
  modified:
    - app/trace/types.ts
    - app/trace/adapters.ts
    - app/trace/invariants.ts
    - tests/engine/trace-contract.test.ts

key-decisions:
  - "No curve pane kind in this plan (D-27): the Pane union has four members, tape, grid, words and bits"
  - "Bits cells are indexed the same way as grid cells (flat index, cellsOf returns 0 to cells.length minus 1); row and column mapping is left to views"
  - "clampToTrace maps NaN to 0 so a bad jump never reaches the player as NaN"
  - "A from reference on step 0 is a violation, because step 0 has no previous step"

patterns-established:
  - "Each new pane kind ships with a round-trip test through cellsOf and readCell"
  - "Each invariant ships with a test that builds a deliberately broken trace and asserts the message"

requirements-completed: [PLAY-04, PLAY-05]

# Metrics
duration: approximately 8 min (start time was not recorded at the start of execution)
completed: 2026-12-23
status: complete
---

# Phase 02: AES and trace format freeze, Plan 05 Summary

**The shared trace envelope gains words and bits panes, a from-reference check that rejects links to missing panes, cells or step 0, and pure segment helpers for round jumps; the Vigenere traces still pass with zero violations.**

## Performance

- **Duration:** approximately 8 min
- **Started:** not recorded (base commit c2633b0d981a70442d5efdd3e367c8d71580213d)
- **Completed:** 2026-12-23
- **Tasks:** 2 of 2
- **Files modified:** 6 (2 created, 4 modified)

## Accomplishments

- `Pane` union now has four kinds: `tape`, `grid`, `words`, `bits`. No `curve` kind exists (D-27).
- `adapters` covers `words` and `bits`, so `cellsOf` and `readCell` compile only with a case for each kind.
- `traceViolations` checks every `from` reference of every link: the named pane must exist in the previous step, the cell must be one that `cellsOf` returns for that pane, and a `from` reference on step 0 is a violation.
- `segmentAt`, `segmentStartFor` and `clampToTrace` are pure, import only the `Segment` type, and have boundary tests.
- Vigenere encrypt (ATTACKATDAWN, LEMON) and decrypt (LXFOPVEFRNHR, LEMON) traces produce zero violations under the extended checker. No Vigenere file was edited, so no blocker was raised.

## Exact final type definitions

From `app/trace/types.ts` (only the new and changed definitions; everything else is unchanged):

```ts
export interface WordsPane extends PaneBase {
  kind: "words";
  format: Format;
  // Unsigned 32-bit values. null marks a word with no value yet.
  cells: readonly (number | null)[];
  // Output produced so far. Cells at or beyond this index have no value yet.
  filled?: number;
}

export interface BitsPane extends PaneBase {
  kind: "bits";
  rows: number;
  cols: number;
  // How the cells array maps onto rows and columns, as for GridPane.
  order: "row" | "column";
  // null marks a bit with no value yet.
  cells: readonly (0 | 1 | null)[];
}

export type Pane = TapePane | GridPane | WordsPane | BitsPane;
```

`PaneBase` (unchanged): `{ id: string; label: string; role: Role }`. `Role`, `CellRef`, `Link`, `Step`, `Segment`, `Trace` and `Adapters` are unchanged. `Adapters` is the mapped type `{ [K in Pane["kind"]]: PaneAdapter<Extract<Pane, { kind: K }>> }`, so it now requires `words` and `bits` entries.

Shared `Segment` shape, used by the helpers (unchanged): `{ id: string; title: string; start: number; length: number }`.

Exported names later plans need:

| Module | Export | Signature |
|--------|--------|-----------|
| `app/trace/types.ts` | `WordsPane`, `BitsPane`, `Pane` | as above |
| `app/trace/adapters.ts` | `wordValue` | `(pane: WordsPane, index: number): number \| null \| undefined` |
| `app/trace/adapters.ts` | `cellsOf` | `(pane: Pane): CellId[]` (words and bits return indices 0 to length minus 1) |
| `app/trace/adapters.ts` | `readCell` | `(pane: Pane, cell: CellId): Value \| null \| undefined` |
| `app/trace/invariants.ts` | `traceViolations` | `(trace: Trace, lineIds: ReadonlySet<string>): string[]` (signature unchanged) |
| `app/trace/segments.ts` | `segmentAt` | `(segments: readonly Segment[], index: number): Segment \| undefined` |
| `app/trace/segments.ts` | `segmentStartFor` | `(segments: readonly Segment[], id: string): number` (-1 when absent) |
| `app/trace/segments.ts` | `clampToTrace` | `(index: number, length: number): number` (0 to length minus 1; 0 for empty or NaN) |

`app/trace/index.ts` does not re-export `segments.ts`. Import the helpers from `app/trace/segments` directly. This plan did not change `index.ts`.

## New messages from traceViolations

For the new from-reference check, the messages are:

- `step N (id): link L from pane[cell] has no previous step` (step 0 only)
- `step N (id): link L from pane[cell] names a pane that is not in the previous step`
- `step N (id): link L from pane[cell] names a cell that is not in pane pane of the previous step`

The existing to-cell message wording is unchanged.

## Proof that each check catches a broken trace

Each mutation was applied to one source file at a time, the targeted tests were run, and the file was restored from a saved copy (checked byte for byte with `cmp`). The restored engine suite then passed 202 of 202.

| Mutation | Source | Result |
|----------|--------|--------|
| A. from check disabled (`for (const ref of [] as typeof link.from)`) | invariants.ts | 3 tests fail: missing pane, out-of-range cell, from on step 0 |
| B. from cell check disabled (`else if (false)`) | invariants.ts | 1 test fails: out-of-range cell |
| C. words `cellsOf` returns `[]` | adapters.ts | 1 test fails: words pane read (the bits round trip still passes, as expected) |
| D. `segmentAt` end made inclusive (`<=`) | segments.ts | 3 tests fail: segment start, next start, past the last segment |
| E. `clampToTrace` off by one (`Math.max(length, 0)`) | segments.ts | 1 test fails: past the end |
| F. `segmentStartFor` returns 0 for an unknown id | segments.ts | 2 tests fail: unknown id, empty list |

The three from-check tests build a deliberately broken Vigenere trace (step 1 with a missing pane, step 1 with cell 999, step 0 with a from reference) and assert the message text. The words and bits tests assert read values, null for an empty word, and undefined past `filled`.

## Vigenere regression guard (PLAY-04)

The existing tests `builds ATTACKATDAWN with key LEMON in encrypt mode with no violations` and `decrypts LXFOPVEFRNHR with key LEMON back to ATTACKATDAWN with no violations` both assert `traceViolations(...)` equals `[]` under the extended checker. The property test over random text of up to 120 characters also passes. The Vigenere trace has zero violations in both modes.

## Task Commits

1. **Task 1: Words and bits pane kinds, adapters, and the from-reference check** - `2cc81d4` (feat)
2. **Task 2: Segment helpers and their boundary tests** - `8d4ef26` (feat)

**Plan metadata:** this SUMMARY is committed as a separate docs commit after the two task commits.

## Files Created/Modified

- `app/trace/types.ts` - WordsPane and BitsPane added to the Pane union; header comment says four kinds and provisional until the freeze
- `app/trace/adapters.ts` - `wordValue` helper; words and bits adapters; cases in `cellsOf` and `readCell`
- `app/trace/invariants.ts` - from-reference check for every link of every step
- `app/trace/segments.ts` - new: `segmentAt`, `segmentStartFor`, `clampToTrace`
- `tests/engine/trace-contract.test.ts` - five new tests: three broken-trace from checks, bits round trip, words read
- `tests/engine/player/segments.test.ts` - new: 13 boundary tests for the segment helpers

## Decisions Made

- No `curve` kind (D-27). The Pane union has four members.
- Bits use flat indices, like grid cells. Row and column mapping is for the views to do. This keeps `Adapters` uniform.
- `clampToTrace(NaN, n)` returns 0. The plan did not specify this case; it is an extra guard.
- `wordValue` is exported from adapters.ts so later views can read a word with the filled rule. The plan did not list it as an export; it follows the `tapeValue` pattern.

## Deviations from Plan

### Auto-fixed Issues

None of Rules 1 to 3 were needed. No code was broken in a way that required a deviation fix.

### Other notes

- The plan's must-have "no reference may point at the same or a later step" cannot be expressed by the current `CellRef` type, because `CellRef` has no step field. The `from` list is defined as cells of the previous step, so the checker enforces the previous-step rule only. It cannot detect a reference that is intended to point at a later step. Nothing in the current trace code can produce such a reference. Closing this gap would need a step field on `CellRef`, which is a format change for the freeze plan to decide.
- Plan acceptance grep checks: `kind: "words"` = 1, `kind: "bits"` = 1, `kind: "curve"` = 0, `case "words"` = 2 in adapters.ts, `link.from` = 1 in invariants.ts, `export function clampToTrace` = 1, `export function segmentStartFor` = 1.
- Engine test count went from 184 to 202: 5 new trace-contract tests and 13 new segment tests. The plan's "fewer than 184 plus the new tests" check is met.

**Total deviations:** 0 auto-fixed. Extra behaviour: NaN guard in `clampToTrace`, and `wordValue` export.
**Impact on plan:** None on scope. All work is inside the plan's `files_modified`.

## Issues Encountered

- The `from` forward-reference gap is recorded above under Other notes. It is open for the freeze plan.
- `segments.ts` is not imported by any module yet. The round strip and the reducer still use their own clamp (`clampIndex`, private to `app/player/reducer.ts`). Wiring the helpers into the round strip is a later plan. PLAY-05 is therefore satisfied at the helper level only: the jump logic is tested, and the UI does not call it yet.
- `npm run lint` exits 0 with 9 warnings. All of them are in files this plan did not touch (`app/algorithms/vigenere/leak/ColumnHistograms.tsx`, `app/ui/attacks/AttackRunner.tsx`), so they are not caused by this plan.

## Verification Results

- `npm run typecheck` (tsconfig.json and tsconfig.engine.json): exit 0, after both task commits.
- `npm run lint`: exit 0, 9 pre-existing warnings outside this plan's files.
- `npx prettier --check` on the six changed files: pass.
- `npx vitest run --project engine`: 15 files, 202 of 202 tests pass (baseline 184).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: 12 files, 106 of 106 tests pass. Run because a shared type file changed.
- Mutation proof: see the table above.
- Not run: `npm run test:e2e` (Playwright). The plan did not require it.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None.

## Threat Flags

None. Threats T-02-09 (link references) and T-02-10 (round jump past the end) are mitigated by the from check and `clampToTrace`, both tested. T-02-SC does not apply: this plan installs no package.

## Next Phase Readiness

- The four pane kinds and their adapters are ready for the AES state and key schedule views (words and bits).
- The from check now applies to every trace, including the AES trace built in later plans.
- The segment helpers are ready for the round strip. Wiring them into the reducer and strip is the next step for PLAY-05.
- The curve pane is still absent, as D-27 requires, until the ECC trial passes.
- Open for the freeze plan: whether `CellRef` gets a step field to express the forward-reference rule.

## Self-Check: PASSED

- Files exist: `app/trace/types.ts`, `app/trace/adapters.ts`, `app/trace/invariants.ts`, `app/trace/segments.ts`, `tests/engine/trace-contract.test.ts`, `tests/engine/player/segments.test.ts`.
- Commits exist: `2cc81d4`, `8d4ef26`.
- STATE.md and ROADMAP.md were not touched, as the orchestrator asked.
