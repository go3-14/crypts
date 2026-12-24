---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 01
subsystem: ui
tags: [react, input-panel, ranked-table, icon, slots, vitest-browser]

# Dependency graph
requires:
  - phase: 02-vigenere-and-aes-trace-and-attack-pages
    provides: InputPanel text-and-key shell, RankedTable with the Phase 2 output, Icon map with 21 icons
provides:
  - InputPanel optional keyArea slot and optional actions row
  - RankedTable props scoreNote, direction, limit, sourceColumn and practiceKeyRow
  - lock icon in the Icon map at 16 and 20 pixels
affects: [03-caesar, 03-affine, 03-atbash, 03-substitution, 03-lab, 03-hand-board]

# Actuals (#2632): chars/4 over the six final changed files, same scale as the plan estimate.
actuals:
  tokens: 11021
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Optional props with defaults keep the Vigenere and AES output unchanged"
    - "Key area as a child slot; shared shell keeps mode, example, reset dialog and key messages"

key-files:
  created:
    - tests/ui/icon-lock.test.tsx
  modified:
    - app/ui/input/InputPanel.tsx
    - tests/ui/input-panel.test.tsx
    - app/ui/attacks/RankedTable.tsx
    - tests/ui/reliability-ranked.test.tsx
    - app/ui/Icon.tsx

key-decisions:
  - "InputPanel keyArea replaces only the text key field; the accepted-unverified tag moves beside the slot, and key messages and the live announcement stay shared"
  - "RankedTable practiceKeyRow identifies its row by rank (the same key matchedRank uses), not by array index"
  - "RankedTable Top row and gap follow direction: Top is the best score in the shown rows, and the gap is the margin in the favourable direction. With the Phase 2 data (sorted best first) this is rank 1 and rank 2 as before"
  - "The gap label names the actual ranks of the two top rows; the default text is unchanged"

patterns-established:
  - "Shared shell props are optional; a page passes keyArea or actions only when it needs them"
  - "Icon sizes are set on the wrapper; the svg fills it through base.css"

requirements-completed: [MONO-01, MONO-03, MONO-04]  # Prerequisite slots only. Completion is marked by the orchestrator after the sibling plans (see Issues Encountered).

# Metrics
duration: not measured (start time was not recorded before work began)
completed: 2026-12-24
status: complete

# Commit ledger (#3968): measured with git rev-list --count plan_head_before..HEAD
commits: 4
plan_head_before: bc254bb3681b1c907312e27d1706670ef0a52a34
plan_head_after: ebe5ea15dd67ca13b84cb9d740c990f42a8d1f13
---

# Phase 3 Plan 01: Shared Slots for the Classical Pages Summary

**InputPanel key-area slot, RankedTable scoreNote/direction/limit/sourceColumn/practiceKeyRow props and the lock icon, all with defaults that keep the Vigenere and AES output unchanged**

## Performance

- **Duration:** not measured (no start timestamp was recorded before work began)
- **Started:** not recorded
- **Completed:** 2026-12-24
- **Tasks:** 3 of 3
- **Files modified:** 6 (plus 1 created)

## Accomplishments
- InputPanel accepts an optional `keyArea` node that replaces the text key field, and an optional `actions` node rendered as a third row only when given. Without the new props the rendered DOM is unchanged.
- RankedTable gains five optional props. With none passed it renders the Phase 2 table: ten rows, the Top label on rank 1, the Phase 2 gap line and the default score explanation.
- The Icon map gains `lock` from the installed `@material-symbols/svg-400` package at 16 and 20 pixels (22 entries).
- No package, lockfile or page file changed. Vigenere and AES pages are untouched.

## Task Commits

Each task was committed atomically:

1. **Task 1: Tracer, InputPanel renders a keyArea slot end to end** - `7a8fb5d` (feat)
2. **Task 2: RankedTable gains the props** - RED `20f00fb` (test), GREEN `3afa9d1` (feat)
3. **Task 3: Add the lock icon to the Icon map at 16 and 20 pixels** - `ebe5ea1` (feat)

**Plan metadata:** committed as `docs(03-01): complete shared slots plan` (see final commit; SUMMARY and no STATE.md or ROADMAP.md change)

## Files Created/Modified
- `app/ui/input/InputPanel.tsx` - optional `keyArea` and `actions` props; default branch renders the original key field markup
- `tests/ui/input-panel.test.tsx` - harness accepts `keyArea` and `actions`; three new cases (stub slot with Reset still working, actions node in row three, row absent without it)
- `app/ui/attacks/RankedTable.tsx` - `scoreNote`, `direction`, `limit`, `sourceColumn`, `practiceKeyRow` props with defaults
- `tests/ui/reliability-ranked.test.tsx` - six new cases: default output with markup-like preview as text, limit 26, direction lower, sourceColumn, practiceKeyRow shown and hidden, scoreNote replacement
- `app/ui/Icon.tsx` - `lock` raw import and map entry
- `tests/ui/icon-lock.test.tsx` - renders lock at 16 and 20 pixels and checks the lock path data

## Decisions Made
- `keyArea` replaces the key field's input, label, helper and wrapper head only. The accepted-unverified tag sits beside the slot, and key validation messages and the polite announcement stay in the shared shell (UI-SPEC Input panel, Open Item 4).
- `practiceKeyRow` takes a `rank`, not an array index. The plan wording said "row index", but `matchedRank` already uses rank, so rank keeps the two consistent.
- Top and the gap follow `direction`. For the default case with rows sorted best first this is identical to the Phase 2 rule.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Markup test row placement (test-side, found during RED)**
- **Found during:** Task 2 (RED)
- **Issue:** The first draft put the markup-like preview on rank 12, which the ten-row limit hides, so the assertion could never pass.
- **Fix:** Put the markup preview on rank 1 so it is in the visible rows.
- **Files modified:** `tests/ui/reliability-ranked.test.tsx`
- **Verification:** Test passes on the RED source as well, which is correct because it guards the Phase 2 default.
- **Committed in:** `20f00fb` (before the RED run was recorded)

### Method deviations (no behaviour change)

**2. Icon test checks the wrapper size, not svg attributes**
- The plan asked for "an svg element with the matching width and height". `Icon` sets the size on its `.icon` wrapper through inline style and the svg fills the wrapper through `base.css`. The test therefore checks the wrapper's width and height, that an svg path is present, and that the lock path data (`M220-80q-24.75`) appears. The last check stops a different icon from passing.

**3. The practiceKeyRow test "marks nothing while revealed is false" passes on the RED source.** This is expected for a negative check. It is kept because it guards the revealed gate.

**Total deviations:** 1 auto-fixed (test-side), 2 method notes.
**Impact on plan:** None on behaviour or scope.

## Issues Encountered

- **TDD classifier did not validate the RED record.** `gsd_run check tdd-red-evidence` returned `INVALID_RED` (`invalid_record`) for the Task 2 RED run. The `tap-flat` report contains Vitest's browser failure diagnostics (ARIA tree and HTML dumps) at column 0, which the TAP adapter reports as non-TAP data. The `tap` reporter collapses the run to one file-level result (`1..1`), so the target test is no longer an individual entry. The RED run itself was real: with the pre-change RankedTable (`bc254bb`) restored for the run, five of the six new behaviour tests failed on their assertions, and the target `limit 26 shows all 26 rows` failed on `expected 10 to be 26`. The record is at `.gsd/tdd-evidence/03-01/red-limit-26.json` (git-ignored). **GREEN (`3afa9d1`) was committed without an `RED_EVIDENCE_OK` verdict.** The orchestrator should decide whether this is accepted or the task is redone.
- **Requirements not marked complete.** MONO-01, MONO-03 and MONO-04 are listed in the plan frontmatter, but this plan only supplies shared slots. The `requirements ready-ids` gate and `requirements mark-complete` were not run, per the instruction not to write state outside SUMMARY.md. The orchestrator should run them after the sibling plans finish.
- **Actions row has no styling yet.** `input.css` is not in this plan's `files_modified`, so `.input-panel__actions` has no rules. The page plans that pass `actions` need to add the row styling.
- **Duration not measured.** No start timestamp was recorded before work began.

## User Setup Required

None. No new packages, no environment variables and no external services.

## Known Stubs

None.

## Threat Flags

None. No new network endpoints, auth paths or file access patterns. Mitigation T-03-01 is in place: every table value is a React text node, and `dangerouslySetInnerHTML` appears in neither changed component nor test. T-03-SC is satisfied: `package.json` and `package-lock.json` are unchanged.

## Checks Run

| Check | Command | Exit | Result |
|-------|---------|------|--------|
| Install | `npm ci --prefer-offline` | 0 | 0 vulnerabilities |
| Typegen | `npm run typegen` | 0 | ok |
| Input panel | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/input-panel.test.tsx` | 0 | 13 passed |
| RankedTable RED (old source) | same runner, `tests/ui/reliability-ranked.test.tsx`, with `bc254bb` RankedTable | 1 | 5 failed on their assertions (expected) |
| RankedTable GREEN | same runner, `tests/ui/reliability-ranked.test.tsx` | 0 | 20 passed |
| Lock icon | `tests/ui/icon-lock.test.tsx` | 0 | 2 passed |
| Typecheck | `npm run typecheck` | 0 | ok |
| Lint | `npm run lint` | 0 | No warnings in touched files; pre-existing warnings only in Vigenere files |
| Format | `npm run format:check` | 0 | ok |
| Full UI project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 | 47 files, 650 tests passed (includes Vigenere regression and AES input tests) |
| TDD classifier | `gsd_run check tdd-red-evidence .gsd/tdd-evidence/03-01/red-limit-26.json --raw` | 0 (process) | Verdict `INVALID_RED`, see Issues Encountered |

Not run: E2E (`npx playwright test`). This plan's verification list does not include it.

## Next Phase Readiness

- The Caesar, affine, Atbash and substitution pages can pass `keyArea`, `actions`, and the RankedTable props without editing the shared shells again.
- Before the Caesar page can use the RankedTable with 26 rows, the Caesar candidates must be sorted by the chi-squared score with the direction set to `lower`.

## Self-Check: PASSED

- Created and modified files exist: `app/ui/input/InputPanel.tsx`, `app/ui/attacks/RankedTable.tsx`, `app/ui/Icon.tsx`, `tests/ui/input-panel.test.tsx`, `tests/ui/reliability-ranked.test.tsx`, `tests/ui/icon-lock.test.tsx`.
- Commits exist: `7a8fb5d`, `20f00fb`, `3afa9d1`, `ebe5ea1`.
- Working tree was clean before this SUMMARY was written. `.gsd/` is git-ignored.
