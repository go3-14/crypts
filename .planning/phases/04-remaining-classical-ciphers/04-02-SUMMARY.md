---
phase: 04-remaining-classical-ciphers
plan: 02
subsystem: ui
tags: [react, stategrid, roving-focus, testing, vitest-browser]

# Dependency graph
requires:
  - phase: 03-aes-and-the-player
    provides: StateGrid (fixed 4 by 4 byte grid) and its AES regression tests
provides:
  - StateGrid with rows and cols props (default 4 by 4), shared by the AES state and the Phase 4 matrix pages
  - tests/ui/state-grid.test.tsx covering 4 by 4, 2 by 3 and 3 by 3 sizes and the AES default
affects: [04-playfair, 04-hill, 04-columnar, 04-rail-fence, 04-enigma]

# Actuals (#2632) - same estimateTokens scale as the plan estimate (chars/4 over the realized diff).
actuals:
  tokens: 3032
  tasks: 2
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Grid size comes from rows and cols props; the cell index is row + rows * column (column-major)"
    - "The AES default keeps its column template in aes.css; other sizes set --state-cols inline"

key-files:
  created:
    - tests/ui/state-grid.test.tsx
  modified:
    - app/ui/views/StateGrid.tsx

key-decisions:
  - "StateGrid generalised to rows and cols instead of a separate MatrixGrid, as UI-SPEC C99 recommends, so one grid serves the AES state and the Phase 4 matrices"
  - "Default 4 by 4 leaves the AES markup unchanged: no inline style is set unless cols differs from 4"
  - "The fixed SIDE constant is now DEFAULT_SIZE, and a grid size must be a whole number of at least 1, else a RangeError is thrown"
  - "cellName takes the grid shape as an optional fifth argument, so the 'current byte, n of N' cue uses rows times cols"

patterns-established:
  - "Non-default grid sizes: pass rows and cols, and cells must hold rows times cols bytes"
  - "Axis labels for a non-default grid: the column template gets a 40px axis column first"

requirements-completed: []

coverage:
  - id: D1
    description: "StateGrid accepts rows and cols with a default of 4 by 4, and renders each size with the right row and cell counts"
    requirement: "POLY-02"
    verification:
      - kind: unit
        ref: "tests/ui/state-grid.test.tsx#the default render has 16 cells in 4 rows of 4"
        status: pass
      - kind: unit
        ref: "tests/ui/state-grid.test.tsx#rows 2 and cols 3 renders 6 cells in 2 rows of 3"
        status: pass
      - kind: unit
        ref: "tests/ui/state-grid.test.tsx#rows 3 and cols 3 renders 9 cells"
        status: pass
    human_judgment: false
  - id: D2
    description: "The AES state grid renders as before: same cell count, header order and class names, with no inline column template"
    requirement: "POLY-02"
    verification:
      - kind: unit
        ref: "tests/ui/state-grid.test.tsx#with no props the grid matches the AES state grid: 16 cells, header order and class names"
        status: pass
      - kind: unit
        ref: "tests/ui/aes/grid.test.tsx"
        status: pass
    human_judgment: false

# Metrics
duration: 4min
completed: 2026-12-28
status: complete
---

# Phase 4 Plan 02: StateGrid rows and cols Summary

**StateGrid now takes rows and cols (default 4 by 4), so the AES state is unchanged and the Phase 4 matrix pages can share one byte grid**

## Performance

- **Duration:** about 4 min (wall clock, 11:30 to 11:33 UTC, including dependency install and checks)
- **Started:** 2026-12-28T11:30:00Z
- **Completed:** 2026-12-28T11:33:21Z
- **Tasks:** 2
- **Files modified:** 2 (1 created, 1 modified)

## Accomplishments

- `StateGrid` lost its fixed `SIDE = 4` constant. It takes `rows` and `cols`, both defaulting to 4, and every loop, index and keyboard callback uses them.
- A cell count that does not equal `rows * cols` is refused with a `RangeError`, as before for the 16-byte case.
- The AES callers (`DependencyCard`, `AddRoundKeyGrids`, `BeforeAfterPair`, `OperationPicture`) and `tests/ui/aes/grid.test.tsx` are unchanged. The AES suite passes as written.
- New test file `tests/ui/state-grid.test.tsx` has five cases: the three sizes from the plan, the AES default regression, and an axis-label case for a non-default size.

## Task Commits

Each task was committed atomically. Task 1 and Task 2 are TDD tasks, so each has its own test commit.

1. **Task 1 (red): StateGrid cases for rows and cols** - `8e215ff` (test)
2. **Task 1 (green): generalise StateGrid to rows and cols** - `9edc716` (feat)
3. **Task 2: AES default regression case for StateGrid** - `6dd04b5` (test)

**Plan metadata:** committed separately with this SUMMARY (docs). STATE.md and ROADMAP.md were not edited, as the task asked.

_Commits measured from the plan ledger: `plan_head_before` 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3, `plan_head_after` 6dd04b536ec161ece753c94e063d0b3851860275, count 3._

## Files Created/Modified

- `app/ui/views/StateGrid.tsx` - rows and cols props, column-major index `row + rows * column`, size check, inline column template only for non-default sizes, grid shape passed to `cellName`
- `tests/ui/state-grid.test.tsx` - the five cases described above

## Decisions Made

- Generalise `StateGrid` rather than add a `MatrixGrid`, as UI-SPEC C99 recommends.
- No inline `style` is set for the default 4 by 4, so the AES grid markup and class names are unchanged.
- The fixed `SIDE` constant became `DEFAULT_SIZE`, so that no `SIDE` identifier remains in the file (the plan's acceptance check).
- A size that is not a whole number of at least 1 is refused with a `RangeError`, so a bad `rows` or `cols` cannot draw an empty or broken grid.

## Deviations from Plan

None that change behaviour. Two additions within the plan's scope:

- Task 2 also includes a second case for a 2 by 3 grid with axis labels, to guard the inline column template that a non-default size now sets.
- A size guard (whole number of at least 1) was added beside the cell-count check. The plan did not ask for it.

## Issues Encountered

- `npm run lint` reports one `jsx-a11y(prefer-tag-over-role)` warning on `role="row"` in `StateGrid.tsx`. That line was already in the file before this plan and is not new. It is left alone, as the rest of the grid markup depends on it.
- Lint also reports warnings in files this plan does not touch (`affine/page.tsx`, `OperationPicture.tsx`, two test files, one e2e spec). Out of scope, not changed.

## Checks Run

| Check | Command | Exit |
|---|---|---|
| Task 1 verify (red, before implementation) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/state-grid.test.tsx` | 1 (2 of 3 failed, as intended) |
| Task 1 verify (green) | same command | 0 (5 of 5 passed) |
| Task 2 verify | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/state-grid.test.tsx tests/ui/aes/grid.test.tsx` | 0 (24 of 24 passed) |
| Plan verification | `npm run typecheck` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (72 files, 1116 tests) |
| Lint | `npm run lint` | 0 (warnings only, listed above) |
| Format | `npm run format:check` | 0 |
| AES UI suites and player keys | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes tests/ui/player-keys.test.tsx tests/ui/state-grid.test.tsx` | 0 (25 files, 427 tests) |
| Acceptance: `grep -c SIDE app/ui/views/StateGrid.tsx` | - | 0 matches |
| Acceptance: `tests/ui/aes/grid.test.tsx` unchanged | `git diff <base> -- tests/ui/aes/grid.test.tsx` | empty |
| Acceptance: package files unchanged | `git diff <base> -- package.json package-lock.json` | empty |
| No attribution lines in commits | grep over commit messages | 0 matches |

Not run: `npm run build` and the Playwright e2e suite. The plan names neither, and this change does not touch routes or pre-rendering.

## UI-SPEC Check

- C99 (`StateGrid` generalised to rows and cols, 4 and 4 as defaults, AES output unchanged, regression test on the AES grid): met.
- "Shared moves and the grid change" (item 9): the grid part is this plan. The ScoreCurve, SearchRunner and ReplayPanel moves belong to plan 04-51, so they are not done here.
- No visible copy was added, as the plan requires.

## Threat Flags

None. The change touches a view and tests only. No new endpoints, auth paths or schema changes. `npm ci` ran from the existing lockfile only; no package was added, removed or upgraded.

## Known Stubs

None.

## Self-Check: PASSED

- Created file present: `tests/ui/state-grid.test.tsx`, and `app/ui/views/StateGrid.tsx` modified.
- Commits present in history: `8e215ff`, `9edc716`, `6dd04b5`.

## Next Phase Readiness

- Plans that draw non-4 by 4 grids (Playfair 5 by 5, Hill 2 by 2 and 3 by 3, the rail zigzag and the columnar grid) can pass `rows` and `cols` to `StateGrid` now.
