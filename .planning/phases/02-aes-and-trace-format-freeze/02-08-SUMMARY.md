---
phase: 02-aes-and-trace-format-freeze
plan: 08
subsystem: ui
tags: [grid, keyboard, roving-tabindex, aria, vigenere, aes, player]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: StateGrid (plan 01), Player key scope with the role grid selector (Phase 1)
provides:
  - useRovingGrid, the shared roving-focus keyboard hook for grids of any size
  - StateGrid with optional keyboard props (current, onCurrentChange, onActivate, onEscape)
  - Vigenère tabula recta on the shared hook, with no aria-activedescendant left
  - Phase 1 regression guards for the Vigenère page
affects: [AES state grid plans that show the grid names and props from the UI spec, Vigenère page]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 7178
  tasks: 3
  commits: 5

# Commit ledger (#3968): measured from git rev-list against the expected base.
commits: 5
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: d30a524

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Shared roving grid: the hook owns the tab stop, focus and keys; each component keeps its markup"
    - "Escape consumed only when the grid's handler returns true, so a false return reaches outer listeners"

key-files:
  created:
    - app/ui/views/useRovingGrid.ts
    - tests/ui/aes/grid.test.tsx
    - tests/ui/vigenere-regression.test.tsx
  modified:
    - app/ui/views/StateGrid.tsx
    - app/algorithms/vigenere/views/TabulaRecta.tsx
    - tests/ui/tabula-follow.test.tsx

key-decisions:
  - "Enter and Space are handled, and their default prevented, only when the caller passes onActivate. The Vigenère table passes none, so Space keeps its old page behaviour there"
  - "Cells have no onFocus handler. A pointer focus does not move the current cell, which matches the old Vigenère table, where a click never moved the readout"
  - "StateGrid keeps its number[] cells and its Row r, column c, value hh names, because page.tsx and the AES tracer test depend on both"

patterns-established:
  - "Regression guards for an existing page are written and committed before the component they cover is changed"

requirements-completed: []  # PLAY-04 is partly covered: Space and arrows in the grid do not move the player. The UI spec names and StateGridCell props are not done (see Deferred).

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "useRovingGrid moves one cell with arrows, stops at the edges, handles Home, End, Ctrl+Home and Ctrl+End, activates on Enter and Space, and stops Escape only when consumed"
    requirement: "PLAY-04"
    verification:
      - "tests/ui/aes/grid.test.tsx: arrow, edge, Home/End, Ctrl+Home/End, Enter, Space, Escape cases (13 tests in the file, all passing)"
  - id: D2
    description: "Space and arrow keys inside a grid do not change the player step or play state; the same arrow moves the player outside the grid"
    requirement: "PLAY-04"
    verification:
      - "tests/ui/aes/grid.test.tsx: PLAY-04 case with the real PlayerProvider and a control element"
  - id: D3
    description: "Vigenère page behaviour is unchanged by the migration: View toggle, What happens, Keyboard keys map, Escape, Overview, input panel and Replace input confirmation"
    verification:
      - "tests/ui/vigenere-regression.test.tsx: six guards, committed and passing on the unmigrated code before the tabula recta changed"
      - "tests/ui/tabula-follow.test.tsx and tests/ui/page.test.tsx pass after the migration"

# Deferred and open items
deferred:
  - "UI spec accessible names for StateGrid cells (byte N of 16, changed in this step, not yet computed) and the typed StateGridCell props (value, changed, filler), plus the exports StateGridCell and StateGridProps. These need changes to app/algorithms/aes/page.tsx and tests/ui/aes/tracer.test.tsx, which are not in this plan's files_modified. Not done."
---

# Phase 2 Plan 8: Shared roving grid for the AES state grid and the Vigenère tabula recta

The shared keyboard model for grids is in place. The Vigenère tabula recta uses it, and the AES state grid has it too. The AES grid's UI-spec names and typed props are not done, because they need two files outside this plan.

## Performance

- **Tasks:** 3 of 3 started. Task 1 and Task 3 are complete. Task 2 is complete for the keyboard model and partial for the UI-spec names and props (see Deferred).
- **Commits:** 5 before this summary (`e6d91f7`, `182a7f9`, `de7557b`, `2463c50`, `d30a524`), plus this summary's commit.
- **Files changed:** 6 (3 created, 3 modified)

## Accomplishments

- `app/ui/views/useRovingGrid.ts` exports `useRovingGrid`, `RovingGridOptions`, `RovingGridFrameProps` and `RovingGridCellProps`. It owns the roving tab stop, focus and keys, imports nothing from the algorithms or the engine, and reads no window or document at render time.
- `StateGrid` runs on the hook. It keeps its `label` and `cells: readonly number[]` props, and gains optional `current` (flat index), `onCurrentChange`, `onActivate` and `onEscape`. With no `current` it keeps its own cell, starting at index 0.
- The Vigenère tabula recta uses the hook with 26 by 26 size. No `aria-activedescendant` remains. Its classes, readout, step-follow rule and visuals are unchanged.
- Six regression guards pin the Vigenère page before the migration (View toggle, What happens, Keyboard keys map and its rows, Escape closing the map with focus returned, Overview, input panel with the Replace input confirmation).

## Exported names later plans need

- `app/ui/views/useRovingGrid.ts`: `useRovingGrid(options)` returns `{ frameProps, cellProps(row, col) }`. `frameProps` carries `role: "grid"`, `aria-readonly: "true"` and `onKeyDown`. `cellProps` carries `role: "gridcell"`, `tabIndex` (0 for the current cell, -1 otherwise) and a `ref`.
- `app/ui/views/StateGrid.tsx`: `StateGrid({ label, cells, current?, onCurrentChange?, onActivate?, onEscape? })`. `current` and `onCurrentChange` use the flat index `row + 4 * column`.

## Task Commits

1. **Task 1: shared roving-focus grid hook** - `e6d91f7` (feat)
2. **Task 2: StateGrid keyboard model and PLAY-04 tests** - `182a7f9` (feat)
3. **Task 3a: Vigenère regression guards, committed before the migration** - `de7557b` (test). The six guards pass on the unmigrated tabula recta.
4. **Task 3b: migrate the tabula recta to the shared hook** - `2463c50` (feat)
5. **Fix: longer waits in the regression guards** - `d30a524` (test)

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] Regression guard (a) queried the wrong thing**
- **Found during:** Task 3a, first run against the old code
- **Issue:** The guard looked up the View toggles by role. The toggle group sits in a container that is hidden in the test environment, so role lookup never finds it. The DOM does contain the toggle with `aria-pressed="true"`.
- **Fix:** The guard reads the toggles from the DOM by their text, and reads the chosen view from the `views--tabula` or `views--shift` class on `.views`. It waits for the player to mount first.
- **Files modified:** tests/ui/vigenere-regression.test.tsx
- **Commit:** `de7557b`. This was done before the migration, so the guard still passes on the old code.

**2. [Rule 1 - Bug] Regression waits too short under full-suite load**
- **Found during:** the first full ui run
- **Issue:** The default one-second `vi.waitFor` timed out while other suites loaded the machine. The guard was correct in isolation.
- **Fix:** Waits in guards (a) and (d) use a 10-second timeout. No assertion changed.
- **Commit:** `d30a524`

### Scope and interface deviations

**3. [Plan conflict - not done] UI-spec names and typed StateGrid props**
- **Found during:** Task 2
- **Issue:** The plan asks for `StateGrid` cells as `StateGridCell` objects (`value`, `changed`, `filler`), and for names such as `row 1, column 2, byte 5 of 16, value 19, changed in this step`. Those need the flags, which only `app/algorithms/aes/page.tsx` can compute. The existing `tests/ui/aes/tracer.test.tsx` asserts the current names exactly (`Row 0, column 0, value 32`). Both files are outside this plan's `files_modified`.
- **Decision:** I did not edit either file. `StateGrid` keeps its props and names, so both files still pass. The keyboard model is complete. The names and typed props are a blocker for a follow-up that may change `page.tsx` and `tracer.test.tsx`.
- **Files modified:** none for this item

**4. [Plan deviation] No onFocus in the cell props**
- **Issue:** The plan lists `onFocus` among the cell props. It is omitted. A pointer focus does not move the current cell. This keeps the old Vigenère behaviour, where a click never moved the readout. The keyboard origin is always the current cell, which is also what the old table did.

**5. [Plan deviation] Enter and Space are handled only with onActivate**
- **Issue:** The hook prevents the default for Enter and Space only when `onActivate` is provided. The Vigenère table passes none, so Space keeps its old page behaviour there. `StateGrid` always supplies `onActivate`, so Space does not scroll the AES page.

**6. [Vigenère keyboard model change, as specified by Choice C13]** The tabula recta gains Home, End, Ctrl+Home, Ctrl+End, Enter and Space as grid keys, and its tab stop moves to the current cell. The focus target changed from the table to the current cell. Visuals and readout are unchanged.

### Auth gates

None.

## Test changes in tests/ui/tabula-follow.test.tsx

The only change is the focus target. `grid.element().focus()` on the table became `currentCell().focus()`, which focuses the one cell with `tabindex="0"`. The assertions are unchanged: the readout contains "Key K (10)" after two ArrowDowns, and does not contain it after two steps.

## Known issues and open items

- **Escape inside a grid does not reach the player.** `PlayerProvider` ignores key events whose target matches `OWN_KEYS_SELECTOR`, which includes `role="grid"`. So Escape in a grid cannot pause playback, although the UI spec says it should when nothing is pinned. The grid's side of the rule works: `onEscape` returning false lets the event propagate. The player-side fix is outside this plan.
- **Test control with tabIndex.** The PLAY-04 test uses a focusable `div` as the control outside the grid. A `button` would be excluded by the player's selector, so the div is needed. Lint reports a `no-noninteractive-tabindex` warning for it. This is a test-only warning and no lint rule is disabled.
- **Lint warning on StateGrid rows.** The `prefer-tag-over-role` warning for `role="row"` was present since plan 01. It is unchanged.

## Test results

- `npm run typecheck`: exit 0 (run after the migration and again after the last test-only change).
- `npm run lint`: exit 0. It reports 11 warnings, all in files outside this plan except the two described above.
- `npx prettier --check` on the six files this plan touched: clean.
- `tests/ui/aes/grid.test.tsx`: 13 tests pass.
- `tests/ui/vigenere-regression.test.tsx`: 6 tests pass on the unmigrated code (first run, after the guard (a) fix) and still pass after the migration.
- `tests/ui/tabula-follow.test.tsx`, `tests/ui/page.test.tsx`, `tests/ui/aes/tracer.test.tsx`: pass.
- Full `npx vitest run --project ui`: 15 files, 133 tests pass (second and final full run).
- Engine tests not run. This plan changed no engine code.

## Self-Check

- Created files exist: `app/ui/views/useRovingGrid.ts`, `tests/ui/aes/grid.test.tsx`, `tests/ui/vigenere-regression.test.tsx`.
- Commits exist and are on the worktree branch: `e6d91f7`, `182a7f9`, `de7557b`, `2463c50`, `d30a524`.
- `aria-activedescendant` count in `app/algorithms/vigenere/views/TabulaRecta.tsx`: 0.
- `style=` count in `app/ui/views/StateGrid.tsx`: 0.

## Self-Check: PASSED
