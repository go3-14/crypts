---
phase: 02-aes-and-trace-format-freeze
plan: 08
subsystem: ui
status: complete
tags: [grid, keyboard, roving-tabindex, aria, vigenere, aes, player]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: StateGrid (plan 01), Player key scope with the role grid selector (Phase 1)
provides:
  - useRovingGrid, the shared roving-focus keyboard hook for grids of any size
  - StateGrid with typed cells (StateGridCell), D-35 cell names, and optional keyboard props
  - cellName, the accessible-name rule for a StateGrid cell
  - Vigenère tabula recta on the shared hook, with no aria-activedescendant left
  - Phase 1 regression guards for the Vigenère page
affects: [AES state grid plans and the round and key views that reuse StateGrid, Vigenère page]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 12191
  tasks: 3
  commits: 7

# Commit ledger (#3968): measured from git rev-list against the expected base.
commits: 7
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: 1bfec60

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Shared roving grid: the hook owns the tab stop, focus and keys; each component keeps its markup"
    - "Escape consumed only when the grid's handler returns true, so a false return reaches outer listeners"
    - "Cell names follow D-35: rows, columns and bytes named by index with a position counter"

key-files:
  created:
    - app/ui/views/useRovingGrid.ts
    - tests/ui/aes/grid.test.tsx
    - tests/ui/vigenere-regression.test.tsx
  modified:
    - app/ui/views/StateGrid.tsx
    - app/algorithms/aes/page.tsx
    - app/algorithms/vigenere/views/TabulaRecta.tsx
    - tests/ui/aes/tracer.test.tsx
    - tests/ui/tabula-follow.test.tsx

key-decisions:
  - "Cell names follow D-35 (index plus position counter, for example 'byte 4, 5 of 16') rather than the UI spec's 1-based examples. Rows and columns use the same rule, which D-35 states for columns and this plan applies to rows"
  - "Enter and Space are handled, and their default prevented, only when the caller passes onActivate. The Vigenère table passes none, so Space keeps its old page behaviour there"
  - "Cells have no onFocus handler. A pointer focus does not move the current cell, which matches the old Vigenère table, where a click never moved the readout"
  - "The AES page computes each cell's changed flag from the step's before and after values. Nothing is hard-coded, and the AES state has no filler bytes, so filler is false"
  - "Cell values are shown and named in hex (two digits), matching the visible text. The spec example 'value 19' is written in decimal, so the hex form is recorded as a deviation"

patterns-established:
  - "Regression guards for an existing page are written and committed before the component they cover is changed"

requirements-completed: []  # PLAY-04 is covered for keys and the player step. Dependency highlight is for a later plan.

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "useRovingGrid moves one cell with arrows, stops at the edges, handles Home, End, Ctrl+Home and Ctrl+End, activates on Enter and Space, and stops Escape only when consumed"
    requirement: "PLAY-04"
    verification:
      - "tests/ui/aes/grid.test.tsx: arrow, edge, Home/End, Ctrl+Home/End, Enter, Space, Escape cases"
  - id: D2
    description: "Space and arrow keys inside a grid do not change the player step or play state; the same arrow moves the player outside the grid"
    requirement: "PLAY-04"
    verification:
      - "tests/ui/aes/grid.test.tsx: PLAY-04 case with the real PlayerProvider and a control element"
  - id: D3
    description: "StateGrid cell names follow D-35 and the UI spec's changed, filler and not-yet-computed forms"
    verification:
      - "tests/ui/aes/grid.test.tsx: naming case covering changed, filler, pending and plain cells"
      - "tests/ui/aes/tracer.test.tsx: after grid marks changed bytes from the before and after values"
  - id: D4
    description: "Vigenère page behaviour is unchanged by the migration: View toggle, What happens, Keyboard keys map, Escape, Overview, input panel and Replace input confirmation"
    verification:
      - "tests/ui/vigenere-regression.test.tsx: six guards, committed and passing on the unmigrated code before the tabula recta changed"
      - "tests/ui/tabula-follow.test.tsx and tests/ui/page.test.tsx pass after the migration"

# Open items
open:
  - "Grid labels 'Before X' and 'After X' are unchanged. The UI spec's grid name, 'State after SubBytes, round 1, 4 by 4. Column 0 is the first four bytes.', is not done. Not in the coordinator's Task 2 scope."
  - "Escape inside a grid does not reach the player, because PlayerProvider ignores role grid targets. Left for a later plan, as instructed."
---

# Phase 2 Plan 8: Shared roving grid for the AES state grid and the Vigenère tabula recta

The shared keyboard model for grids is in place. The Vigenère tabula recta uses it, and the AES state grid has the same model, typed cells and D-35 cell names.

## Performance

- **Tasks:** 3 of 3 complete.
- **Commits:** 7 code and docs commits on the branch (`e6d91f7`, `182a7f9`, `de7557b`, `2463c50`, `d30a524`, `6ab27ea`, `1bfec60`), plus this summary's commit.
- **Files changed:** 8 (3 created, 5 modified). Diff about 12,200 tokens on the estimate scale.

## Accomplishments

- `app/ui/views/useRovingGrid.ts` exports `useRovingGrid`, `RovingGridOptions`, `RovingGridFrameProps` and `RovingGridCellProps`. It owns the roving tab stop, focus and keys, imports nothing from the algorithms or the engine, and reads no window or document at render time.
- `StateGrid` runs on the hook. Its props are `label`, `cells: readonly StateGridCell[]` (16 cells), and the optional `current` (flat index), `onCurrentChange`, `onActivate` and `onEscape`. Without `current` it keeps its own cell.
- `cellName(row, col, cell)` builds each cell's accessible name (see the naming rule below).
- The AES page passes typed cells. It works out each cell's `changed` flag from the step's before and after values, so nothing is hard-coded.
- The Vigenère tabula recta uses the hook with 26 by 26 size. No `aria-activedescendant` remains. Its classes, readout, step-follow rule and visuals are unchanged.
- Six regression guards pin the Vigenère page. They were committed and passed before the migration.

## Exported names later plans need

- `app/ui/views/useRovingGrid.ts`: `useRovingGrid(options)` returns `{ frameProps, cellProps(row, col) }`. `frameProps` carries `role: "grid"`, `aria-readonly: "true"` and `onKeyDown`. `cellProps` carries `role: "gridcell"`, `tabIndex` (0 for the current cell, -1 otherwise) and a `ref`.
- `app/ui/views/StateGrid.tsx`:
  - `StateGridCell { value: number | null; changed: boolean; filler: boolean }`
  - `StateGridProps { label; cells: readonly StateGridCell[]; current?: number; onCurrentChange?: (index) => void; onActivate?: (index) => void; onEscape?: () => boolean }`, where `current` and the callbacks use the flat index `row + 4 * column`
  - `StateGrid(props)`
  - `cellName(row, col, cell): string`

## Cell naming rule

Rows, columns and bytes are named by index with a position counter, as D-35 sets. The parts that do not apply are left out.

- Changed byte: `row 0, 1 of 4, column 1, 2 of 4, byte 4, 5 of 16, value 13, changed in this step`
- Plain byte: `row 0, 1 of 4, column 0, 1 of 4, byte 0, 1 of 16, value 00`
- Filler byte: `row 3, 4 of 4, column 0, 1 of 4, filler byte, value 00`
- Not computed: `row 3, 4 of 4, column 3, 4 of 4, not yet computed`

Deviations from the UI spec wording, recorded here:
- The spec's examples number rows, columns and bytes from 1 (for example "row 1, column 1, byte 1 of 16"). D-35 numbers them from 0 with a position counter ("Byte 0, 1 of 16"), so the D-35 form is used.
- The spec's "value 19" is decimal. The cell shows and names the byte in hex, to match its visible text, so the same byte reads "value 13".
- The grid's own label is unchanged (see Open items).

## Task Commits

1. **Task 1: shared roving-focus grid hook** - `e6d91f7` (feat)
2. **Task 2: StateGrid keyboard model and PLAY-04 tests** - `182a7f9` (feat)
3. **Task 3a: Vigenère regression guards, committed before the migration** - `de7557b` (test). The six guards pass on the unmigrated tabula recta.
4. **Task 3b: migrate the tabula recta to the shared hook** - `2463c50` (feat)
5. **Fix: longer waits in the regression guards** - `d30a524` (test)
6. **Plan summary** - `6ab27ea` (docs)
7. **Task 2 completion: D-35 cell names and typed cells** - `1bfec60` (feat)

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] Regression guard (a) queried the wrong thing**
- **Found during:** Task 3a, first run against the old code
- **Issue:** The guard looked up the View toggles by role. The toggle group sits in a container that is hidden in the test environment, so role lookup never finds it. The DOM does contain the toggle with `aria-pressed="true"`.
- **Fix:** The guard reads the toggles from the DOM by their text, and reads the chosen view from the `views--tabula` or `views--shift` class on `.views`. It waits for the player to mount first.
- **Commit:** `de7557b`. This was done before the migration, so the guard still passes on the old code.

**2. [Rule 1 - Bug] Regression waits too short under full-suite load**
- **Found during:** the first full ui run
- **Issue:** The default one-second `vi.waitFor` timed out while other suites loaded the machine. The guard was correct in isolation.
- **Fix:** Waits in guards (a) and (d) use a 10-second timeout. No assertion changed.
- **Commit:** `d30a524`

### Scope and interface changes

**3. [Resolved] Typed cells and UI-spec names**
- An earlier pass left these undone, because they needed `app/algorithms/aes/page.tsx` and `tests/ui/aes/tracer.test.tsx`. The coordinator then put both files in scope for this plan. Both are changed now.
- In `tracer.test.tsx`, only the cell-name lookups changed. A cell is found by its place and D-35 byte index, and the checks still read the cell text (for example `"32"`, `"34"`, `"39"`).
- Added checks: the naming rules in `grid.test.tsx`, and a tracer check that the after grid names at least one changed byte after a step.

**4. [Plan deviation] No onFocus in the cell props**
- The plan lists `onFocus`. It is omitted. A pointer focus does not move the current cell. This keeps the old Vigenère behaviour, where a click never moved the readout.

**5. [Plan deviation] Enter and Space are handled only with onActivate**
- The hook prevents the default for Enter and Space only when `onActivate` is provided. The Vigenère table passes none. `StateGrid` always supplies it, so Space does not scroll the AES page.

**6. [Vigenère keyboard model change, as specified by Choice C13]** The tabula recta gains Home, End, Ctrl+Home, Ctrl+End, Enter and Space as grid keys, and its tab stop moves to the current cell. The focus target changed from the table to the current cell. Visuals and readout are unchanged.

### Auth gates

None.

## Test changes in tests/ui/tabula-follow.test.tsx

The only change is the focus target. `grid.element().focus()` on the table became `currentCell().focus()`, which focuses the one cell with `tabindex="0"`. The assertions are unchanged: the readout contains "Key K (10)" after two ArrowDowns, and does not contain it after two steps.

## Test changes in tests/ui/aes/tracer.test.tsx

Only the cell-name lookups changed (see deviation 3). The value checks on the cell text are the same three checks, with the same expected values. One test was added.

## Known issues and open items

- **Grid labels are unchanged.** The UI spec gives the grid the name "State after SubBytes, round 1, 4 by 4. Column 0 is the first four bytes." The page still uses "Before X" and "After X". This was not in the coordinator's Task 2 scope.
- **Escape inside a grid does not reach the player.** `PlayerProvider` ignores key events whose target matches `OWN_KEYS_SELECTOR`, which includes `role="grid"`. So Escape cannot pause playback from a grid. The grid side works: `onEscape` returning false lets the event propagate. Left for a later plan, as instructed.
- **Test control with tabIndex.** The PLAY-04 test uses a focusable `div` as the control outside the grid. A `button` would be excluded by the player's selector, so the div is needed. Lint reports a `no-noninteractive-tabindex` warning for it. This is a test-only warning and no lint rule is disabled.
- **Lint warning on StateGrid rows.** The `prefer-tag-over-role` warning for `role="row"` was present since plan 01. It is unchanged.

## Test results (final)

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0, 11 warnings across the repo. Two are in this plan's files: the StateGrid row role (pre-existing) and the focusable test div.
- `npx prettier --check` on every file this plan touched: clean.
- AES and Vigenère ui tests, plus `tabula-follow` and `page`: 57 tests pass across 5 files.
- Full `npx vitest run --project ui`: 15 files, 135 tests pass.
- Engine tests not run. This plan changed no engine code.

## Self-Check

- Created files exist: `app/ui/views/useRovingGrid.ts`, `tests/ui/aes/grid.test.tsx`, `tests/ui/vigenere-regression.test.tsx`.
- Commits exist on the worktree branch: `e6d91f7`, `182a7f9`, `de7557b`, `2463c50`, `d30a524`, `6ab27ea`, `1bfec60`.
- `aria-activedescendant` count in `app/algorithms/vigenere/views/TabulaRecta.tsx`: 0.
- `style=` count in `app/ui/views/StateGrid.tsx`: 0.

## Self-Check: PASSED
