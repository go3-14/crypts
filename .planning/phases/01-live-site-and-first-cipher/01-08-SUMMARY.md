---
phase: 01-live-site-and-first-cipher
plan: 08
subsystem: ui
tags: [vigenere, kasiski, index-of-coincidence, histograms, base-ui, d3-scale, vitest-browser]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Analysis layer (Kasiski, IoC, columns, candidates, English reference values) and the analysis example text from plan 01-04"
  - phase: 01-live-site-and-first-cipher
    provides: "Tokens, base classes and the Icon component from plan 01-03"
provides:
  - "KasiskiTable: repeated sequences with positions counted from 1, Show all, and the No repeats found empty state"
  - "IocChart: index of coincidence SVG with fixed 0.00 to 0.08 scale, Top and multiple flags, Suggested marker, reference lines and values table"
  - "ColumnHistograms: per-column 26-bar histograms with Key letter slider, Best fit, Best fit for all columns and Use this key"
  - "LeakSection: composes the three parts, the summary sentences and the statement of limits (no heading, the page renders What it leaks)"
affects: [01-11, 01-12]

# Actuals (#2632): chars/4 over the files this plan created (leak components, leak.css, two browser test files)
actuals:
  tokens: 11307
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Charts are SVG drawn by React, with d3-scale for the scales only (no d3-selection)"
    - "Base UI Collapsible with keepMounted keeps the values table in the DOM while closed"
    - "Histogram bars change height through a scaleY transform with a 250ms transition, disabled while dragging and under reduced motion"
    - "Browser tests import userEvent from vitest/browser (the @vitest/browser/context path is a stub outside the browser runner)"

key-files:
  created:
    - app/algorithms/vigenere/leak/KasiskiTable.tsx
    - app/algorithms/vigenere/leak/IocChart.tsx
    - app/algorithms/vigenere/leak/ColumnHistograms.tsx
    - app/algorithms/vigenere/leak/LeakSection.tsx
    - app/algorithms/vigenere/leak/leak.css
    - tests/ui/leak-ioc.test.tsx
    - tests/ui/histograms.test.tsx
  modified: []

key-decisions:
  - "Leak styles live in app/algorithms/vigenere/leak/leak.css with token-only colours, because base.css and tokens.css are not to be edited here. Buttons in that file use the 12px corner from the brief"
  - "Phone IoC chart keeps the full 720 wide drawing at its 200px height and scrolls sideways inside its wrapper, instead of shrinking it. Shrinking to fit a phone width leaves the labels unreadable"
  - "Histogram bars change height over 250ms (Motion table: height change on input) rather than sliding horizontally with wrap-around"
  - "The Suggested marker and Top label stack when both fall on the same bar (the example text, where both are length 6)"

# Requirement IDs copied verbatim from the plan frontmatter
requirements: [POLY-01]
# POLY-01 is also declared by plans 01-01, 01-04 and 01-06. Under the shared-ID gate it is not marked complete from this plan alone; the orchestrator's ready-ids gate marks it after the wave.
requirements-completed: []

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Kasiski table shows CIPHERCIPHER as CIPHER with positions 1 and 7, distance 6 and factors 2, 3 and 6; Show all 12 expands the table in place; No repeats found when empty"
    requirement: "POLY-01"
    verification:
      - kind: integration
        ref: "tests/ui/leak-ioc.test.tsx#KasiskiTable (3 tests)"
        status: pass
    human_judgment: false
  - id: D2
    description: "IoC chart flags the top length Top, marks the suggested length Suggested, has one values row per length 1 to 20, and shows Nothing to analyse yet with no bars when every mean is null"
    requirement: "POLY-01"
    verification:
      - kind: integration
        ref: "tests/ui/leak-ioc.test.tsx#IocChart (4 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Column histograms: Best fit on column 1 of the analysis example sets the key letter to C; key length 1 shows the Caesar note; a single letter shows Nothing to analyse yet with no bars; key length 20 renders 20 histograms without overflow; Use this key after Best fit for all columns passes CIPHER"
    requirement: "POLY-01"
    verification:
      - kind: integration
        ref: "tests/ui/histograms.test.tsx (5 tests)"
        status: pass
      - kind: other
        ref: "screenshots of light and dark, before and after Best fit (scratchpad shots/01-08)"
        status: pass
    human_judgment: true
    rationale: "Whether the bars visibly line up with the English line at C and not at A is a visual judgement; the screenshots were checked by the executor and a person should confirm them on the live site"
  - id: D4
    description: "Leak section composes the summary sentences, the three H3 parts and the statement of limits, with the exact copy from the plan"
    requirement: "POLY-01"
    verification:
      - kind: other
        ref: "grep for the exact copy in app/algorithms/vigenere/leak/LeakSection.tsx and IocChart.tsx; desktop screenshot light and dark"
        status: pass
    human_judgment: true
    rationale: "Layout of the composed section at desktop and phone widths needs a person to look at the rendered page"

# Metrics
duration: not recorded (start time was not captured at plan start)
completed: 2026-12-23
status: complete
commits: 2
plan_head_before: 6f7918c51e203694c6bcd3f4f19ae2085126c6de
plan_head_after: ba48c1f
---

# Phase 1 Plan 08: Leak Section Components Summary

**Kasiski table with positions from 1, an index of coincidence chart that flags the top length 6, and per-column histograms where Best fit on column 1 of the analysis example gives key letter C**

## Performance

- **Duration:** not recorded (start time was not captured)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 2 of 2
- **Files:** 7 created, 0 modified

## Accomplishments

- `KasiskiTable` lists up to 10 repeats with the columns Repeated sequence, Length, Positions (from 1), Distances and Factors. The factors are shown as one chip. Show all expands the table in place. An empty list gives the heading No repeats found and the required body text. On phone the rows stack with label and value pairs.
- `IocChart` draws the index of coincidence on a fixed 0.00 to 0.08 scale with 0.02 ticks, with one bar per key length. The top length is solid with a 2px ink outline and the label Top. Multiples of the top are diagonal hatch and the other lengths are outline only. The suggested length has a filled diamond and the label Suggested. Random (0.038, dotted) and English (0.067, dashed) reference lines sit at the right end, and the caption copy is exact. A values table (Length, Mean index of coincidence, Flag) has 20 rows: on desktop it sits in a Collapsible titled Show values, closed by default; on phone it is visible.
- `ColumnHistograms` shows a Key length for columns Number Field (1 to 20), one 26-bar histogram per column on a shared 0 to 20 percent scale with the English step line, a Key letter slider per column with step buttons, the Fit line, Best fit, Best fit for all columns, the candidate key in the state role, and Use this key. Phone shows one column at a time with Previous column and Next column.
- `LeakSection` composes the summary sentences, the three H3 parts and the statement of limits. It does not render the What it leaks heading.
- Measured on the 300-letter analysis example encrypted with CIPHER: top length 6 (mean 0.06218), suggested length 6, and the 6-length mean is the highest bar. Column 1 of the example has Fit 973.98 at key letter A and Fit 23.71 after Best fit (key letter C).

## Task Commits

Each task was committed atomically:

1. **Task 1: Kasiski table with positions from 1, and the index of coincidence chart** - `0cfa955` (feat)
2. **Task 2: Column histograms with the key letter slider and best fit, and the leak section** - `ba48c1f` (feat)

**Plan metadata:** this SUMMARY is committed separately after these two commits.

_Measured commit count (ledger 6f7918c51e203694c6bcd3f4f19ae2085126c6de): 2 commits before this SUMMARY._

## Files Created/Modified

- `app/algorithms/vigenere/leak/KasiskiTable.tsx` - repeated sequences table, Show all, empty state
- `app/algorithms/vigenere/leak/IocChart.tsx` - index of coincidence SVG, flags, reference lines, values table and caption
- `app/algorithms/vigenere/leak/ColumnHistograms.tsx` - column histograms, key letter sliders, best fit, candidate key
- `app/algorithms/vigenere/leak/LeakSection.tsx` - composed section with the summary and limits copy
- `app/algorithms/vigenere/leak/leak.css` - styles for the leak parts (tokens and role classes only; extra file, see deviations)
- `tests/ui/leak-ioc.test.tsx` - 7 browser tests for the table and the chart
- `tests/ui/histograms.test.tsx` - 5 browser tests for the histograms

## Verification Results

| Check | Command | Result |
|---|---|---|
| Typecheck (after each task) | `npx tsc -p tsconfig.json --noEmit` | exit 0 |
| Task 1 UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx` | 7 passed |
| Task 2 UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/histograms.test.tsx` | 5 passed |
| Both files together (final) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx tests/ui/histograms.test.tsx` | 2 files, 12 passed |
| Lint | `npx oxlint --type-aware --config .oxlintrc.json app/algorithms/vigenere/leak tests/ui` | exit 0 |
| Format | `npx prettier --write` on every file written | applied before commit |
| Dash and path check | grep for em dashes and home-directory paths in the new files | none found |
| IoC by key length (recomputed independently from the example text) | node script over the 300 letters encrypted with CIPHER | 1: 0.04290, 2: 0.04586, 3: 0.05199, 4: 0.04396, 5: 0.04102, 6: 0.06218, 12: 0.06139, 18: 0.06144; top 6, suggested 6 |

Browser used: Chromium at /usr/bin/chromium through Vitest browser mode with Playwright. The path is set in the environment only and is not written into any file.

Screenshots (not committed) are in the scratchpad at `/tmp/claude-1000/s/209790210433/scratchpad/shots/01-08/`: desktop light and dark leak section, histograms at key letter A and at key letter C, and the phone leak section. They were viewed before this SUMMARY was written.

## Decisions Made

- Leak styles are in `leak.css` next to the components. Colours come from the existing tokens and role classes, and the corners follow the brief (12px buttons, 16px panels, 4px chips and cells).
- The phone IoC chart keeps its full drawing size and scrolls sideways, so the labels stay legible at the 200px height. The values table is visible on phone.
- Histogram bars change height over 250ms, as in the UI spec motion table, instead of sliding sideways.
- The empty-factor cell reads None. The plan did not give copy for that case.
- The candidate key row has the label Candidate key. The plan did not give copy for that label either.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Browser test import path**
- **Found during:** Task 2 test run
- **Issue:** `@vitest/browser/context` is a stub that throws outside the browser runner, so the test files failed to import
- **Fix:** Import `userEvent` from `vitest/browser`, the same path `vitest-browser-react` uses
- **Files modified:** tests/ui/leak-ioc.test.tsx, tests/ui/histograms.test.tsx
- **Commit:** 0cfa955, ba48c1f

**2. [Rule 2 - Missing critical] Visual layout fixes found in screenshots**
- **Found during:** screenshot review
- **Issue:** The table's factors column and the histogram cards needed explicit layout; the IoC chart on phone would be unreadable if shrunk to 200px height
- **Fix:** Phone chart keeps its full size and scrolls sideways inside `leak-ioc__scroll`; cards use a fixed 154px histogram width at the specified bar size
- **Files modified:** app/algorithms/vigenere/leak/IocChart.tsx, leak.css
- **Commit:** 0cfa955

### Scope notes

- **Extra file:** `app/algorithms/vigenere/leak/leak.css` was added, as the brief allows (styles next to the component in a file the plan does not name).
- **Not edited (as required):** `app/ui/base.css`, `app/ui/tokens.css`, `.planning/WINDOWS.md`, `.planning/REQUIREMENTS.md`, `STATE.md`, `state.json`, `ROADMAP.md`.
- **Phone histograms not verified in a screenshot:** the phone screenshot was taken at 2600px high and cut off before the histogram section, so the one-column histogram layout on phone was checked only through the CSS rules, not by eye. The per-column Previous and Next controls and the hidden columns are in the DOM and the desktop tests pass.

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical), plus the extra CSS file and the phone chart sizing decision above. **Impact:** no change to the analysis results or to the plan's behaviour truths.

## Issues Encountered

- The first run of the browser tests failed on the `@vitest/browser/context` import (fixed above).
- `npx prettier --write` reflowed some JSX after the first test run. The tests passed again after reformatting.

## Known Stubs

None. The Candidate key label and the None factors cell are new copy, not stubs. No `WINDOWS.md` entries were needed. This executor did not edit `WINDOWS.md`.

## Requirement Notes

- POLY-01 is declared by plans 01-01, 01-04, 01-06 and 01-08. Under the shared-ID gate it is not marked complete from this plan alone. The orchestrator runs the ready-ids gate after the wave. `REQUIREMENTS.md` was not edited.

## Next Phase Readiness

- Plan 01-11 can import `LeakSection` with `letters`, `repeats`, `scores`, `suggested`, `top`, `keyLength`, `onUseKey` and `narrow` from `app/algorithms/vigenere/leak/LeakSection.tsx`. It should pass `keyLength` as the suggested length (or 1 if none) and `narrow` from its phone breakpoint.
- The page should render the What it leaks heading itself.
- Phone histogram layout is unverified visually; the check belongs in the 01-12 browser pass.

## Self-Check

- Created files: all seven files listed above exist in the worktree.
- Commits: `0cfa955` and `ba48c1f` are ancestors of HEAD.
- Tests: 12 browser tests pass in Chromium.
- Typecheck and lint exit 0.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
