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
  - "ColumnHistograms: per-column full-width plots where each ciphertext letter is one bar, sliding with the key letter, with Best fit, Best fit for all columns and Use this key"
  - "LeakSection: composes the three parts, the summary sentences and the statement of limits (no heading, the page renders What it leaks)"
affects: [01-11, 01-12]

# Actuals (#2632): chars/4 over the files this plan created or changed (leak components, leak.css, two browser test files)
actuals:
  tokens: 12400
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Charts are SVG drawn by React, with d3-scale for the scales only (no d3-selection)"
    - "Base UI Collapsible with keepMounted keeps the values table in the DOM while closed"
    - "Sliding histogram: bars are drawn three times per letter, moved by one transform, and clipped to the plot, so a bar that passes A re-enters at Z"
    - "Plot width measured with ResizeObserver so the SVG viewBox matches the drawn pixels (scale 1)"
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
  - "Phone IoC chart keeps the full 720 wide drawing at its 200px height and scrolls sideways inside its wrapper, instead of shrinking. Shrinking to fit a phone width leaves the labels unreadable"
  - "Histogram plots fill the card width at about 140px high (rework from the UI spec's 4px bars and 96px height, as the coordinator directed). Each bar is one ciphertext letter with 75 percent of its slot"
  - "Sliding histogram: a key letter change moves every bar by whole slots (250ms, cubic-bezier(0.2, 0, 0, 1)) by the shorter way round, so A to Z is one step back and the bars re-enter at Z through a clipped copy. Heights change only when the text or column count changes"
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
    description: "Column histograms: Best fit on column 1 of the analysis example sets the key letter to C and the fit goes from 973.98 to 23.71; a bar keeps its height and moves one letter slot on a key letter change; a bar passing A re-enters at Z with all 26 letters visible; the readout names the ciphertext letter and its plaintext guess with one tab stop per plot; key length 1 shows the Caesar note; a single letter shows Nothing to analyse yet with no bars; key length 20 renders 20 histograms without overflow; Use this key after Best fit for all columns passes CIPHER"
    requirement: "POLY-01"
    verification:
      - kind: integration
        ref: "tests/ui/histograms.test.tsx (9 tests)"
        status: pass
      - kind: other
        ref: "screenshots after the rework: all columns at A, after Best fit for all columns (candidate key CIPHER), dark theme, 390px phone (scratchpad shots/01-08/rework)"
        status: pass
    human_judgment: true
    rationale: "Whether the bars visibly line up with the English area at C and not at A, and how the slide reads in motion, need a person to look at the rendered page"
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
commits: 3
plan_head_before: 6f7918c51e203694c6bcd3f4f19ae2085126c6de
plan_head_after: affcdec
---

# Phase 1 Plan 08: Leak Section Components Summary

**Kasiski table with positions from 1, an index of coincidence chart that flags the top length 6, and per-column histograms where each ciphertext letter is a bar that slides with the key letter, so Best fit on column 1 moves the fit from 973.98 at A to 23.71 at C**

## Performance

- **Duration:** not recorded (start time was not captured)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 2 of 2 (plus one rework commit requested by the coordinator)
- **Files:** 7 created, 0 modified

## Accomplishments

- `KasiskiTable` lists up to 10 repeats with the columns Repeated sequence, Length, Positions (from 1), Distances and Factors. The factors are shown as one chip. Show all expands the table in place. An empty list gives the heading No repeats found and the required body text. On phone the rows stack with label and value pairs.
- `IocChart` draws the index of coincidence on a fixed 0.00 to 0.08 scale with 0.02 ticks, with one bar per key length. The top length is solid with a 2px ink outline and the label Top. Multiples of the top are diagonal hatch and the other lengths are outline only. The suggested length has a filled diamond and the label Suggested. Random (0.038, dotted) and English (0.067, dashed) reference lines sit at the right end, and the caption copy is exact. A values table (Length, Mean index of coincidence, Flag) has 20 rows: on desktop it sits in a Collapsible titled Show values, closed by default; on phone it is visible.
- `ColumnHistograms` (reworked as the coordinator asked):
  - Each plot fills its card width and is about 140px high, with the 26 letters below (every fifth letter when the card is narrower than 300px).
  - Each bar is one ciphertext letter and keeps its height. A key letter change moves every bar left by whole letter slots with a 250ms transform, by the shorter way round, so a bar that passes A re-enters at Z through a clipped copy. Instant while dragging and under reduced motion. Heights change only when the text or the column count changes.
  - The English reference is a light filled step area (state tint) behind the bars with a dashed ink top edge. The legend matches.
  - The single focusable plot (one tab stop) shows, on hover or with the arrow keys, a readout such as "ciphertext V, read as T, 14%". The selected bar is outlined in ink.
  - The Key letter value is 20px mono in the key role with a diamond marker. The column summary line is visible.
  - Also: the key length field, Best fit, Best fit for all columns, the candidate key in the state role and Use this key (which calls onUseKey). Phone shows one column at a time with Previous column and Next column.
- `LeakSection` composes the summary sentences, the three H3 parts and the statement of limits. It does not render the What it leaks heading.
- Measured on the 300-letter analysis example encrypted with CIPHER: top length 6 (mean 0.06218), suggested length 6. Column 1 Fit is 973.98 at key letter A and 23.71 after Best fit (key letter C). After Best fit for all columns the candidate key reads CIPHER.

## Task Commits

Each task was committed atomically:

1. **Task 1: Kasiski table with positions from 1, and the index of coincidence chart** - `0cfa955` (feat)
2. **Task 2: Column histograms with the key letter slider and best fit, and the leak section** - `ba48c1f` (feat)
3. **Rework (coordinator request): full-width sliding histograms** - `affcdec` (fix)

**Plan metadata:** this SUMMARY is committed separately after these commits.

_Measured commit count (ledger 6f7918c51e203694c6bcd3f4f19ae2085126c6de): the three commits above, with the plan-metadata commit 90a7835 before the rework._

## Files Created/Modified

- `app/algorithms/vigenere/leak/KasiskiTable.tsx` - repeated sequences table, Show all, empty state
- `app/algorithms/vigenere/leak/IocChart.tsx` - index of coincidence SVG, flags, reference lines, values table and caption
- `app/algorithms/vigenere/leak/ColumnHistograms.tsx` - full-width sliding histograms, key letter sliders, best fit, readout, candidate key
- `app/algorithms/vigenere/leak/LeakSection.tsx` - composed section with the summary and limits copy
- `app/algorithms/vigenere/leak/leak.css` - styles for the leak parts (tokens and role classes only; extra file, see deviations)
- `tests/ui/leak-ioc.test.tsx` - 7 browser tests for the table and the chart
- `tests/ui/histograms.test.tsx` - 9 browser tests for the histograms

## Verification Results

| Check | Command | Result |
|---|---|---|
| Typecheck | `npx tsc -p tsconfig.json --noEmit` | exit 0 (after the rework) |
| IoC and Kasiski UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx` | 7 passed |
| Histogram UI tests (after the rework) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/histograms.test.tsx` | 9 passed |
| Both files together (final) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx tests/ui/histograms.test.tsx` | 2 files, 16 passed |
| Lint | `npx oxlint --type-aware --config .oxlintrc.json app/algorithms/vigenere/leak tests/ui` | exit 0, 3 jsx-a11y warnings (see Issues) |
| Format | `npx prettier --write` on every file written | applied before commit |
| Dash and path check | grep for em dashes and home-directory paths in the new files | none found |
| IoC by key length (recomputed independently from the example text) | node script over the 300 letters encrypted with CIPHER | 1: 0.04290, 2: 0.04586, 3: 0.05199, 4: 0.04396, 5: 0.04102, 6: 0.06218, 12: 0.06139, 18: 0.06144; top 6, suggested 6 |

Browser used: Chromium at /usr/bin/chromium through Vitest browser mode with Playwright. The path is set in the environment only and is not written into any file.

Screenshots (not committed) are in the scratchpad at `/tmp/claude-1000/s/209790210433/scratchpad/shots/01-08/`:
- `rework/shot-desktop-light-A.png`: all six columns at key letter A
- `rework/shot-desktop-light-bestfit-all.png`: all columns after Best fit for all columns, candidate key CIPHER
- `rework/shot-desktop-dark-A.png`: dark theme at A
- `rework/shot-phone-light-hist.png`: 390px phone histogram section, one column at a time
- earlier, pre-rework captures are in the same folder root (`shot-desktop-light-hist-A.png` and `-C.png`)

## Decisions Made

- Leak styles are in `leak.css` next to the components. Colours come from the existing tokens and role classes, and the corners follow the brief (12px buttons, 16px panels, 4px chips and cells).
- The phone IoC chart keeps its full drawing size and scrolls sideways, so the labels stay legible at the 200px height. The values table is visible on phone.
- The histogram slide uses the shorter way round, so a single step from A to Z moves the bars one slot back, not 25 slots across the plot.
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
- **Found during:** screenshot review of Task 1 and Task 2
- **Issue:** the IoC chart on phone would be unreadable if shrunk to 200px height
- **Fix:** Phone chart keeps its full size and scrolls sideways inside `leak-ioc__scroll`
- **Files modified:** app/algorithms/vigenere/leak/IocChart.tsx, leak.css
- **Commit:** 0cfa955

### Rework (coordinator request, commit affcdec)

The coordinator asked for these changes to the histograms. The earlier pre-rework deviation (bars changing height rather than sliding) is withdrawn: the bars now slide, as requested.
- Full-width plots about 140px high, scaled through a viewBox that matches the measured card width. Replaces the UI spec's 4px bars and 96px height.
- Sliding bars with wrap through a clipped copy; heights animate only when the text or count changes.
- English reference as a filled step area with a dashed ink edge (state tint); legend updated to match.
- All 26 letters at card widths of 300px and above, otherwise every fifth letter.
- Hover and arrow-key readout on one focusable plot.
- Key letter at 20px mono with a diamond marker; visible column summary line.

### Scope notes

- **Extra file:** `app/algorithms/vigenere/leak/leak.css` was added, as the brief allows (styles next to the component in a file the plan does not name).
- **Not edited (as required):** `app/ui/base.css`, `app/ui/tokens.css`, `.planning/WINDOWS.md`, `.planning/REQUIREMENTS.md`, `STATE.md`, `state.json`, `ROADMAP.md`.
- **Phone histograms now verified:** the 390px screenshot shows the one-column histogram section, the Previous and Next column controls, the key letter and the readout.

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical), the rework above, plus the extra CSS file and the phone chart sizing decision. **Impact:** no change to the analysis results or to the plan's behaviour truths.

## Issues Encountered

- The first run of the browser tests failed on the `@vitest/browser/context` import (fixed above).
- `npx prettier --write` reflowed some JSX after test runs. The tests passed again after reformatting.
- Lint reports three jsx-a11y warnings on the focusable histogram plot (`role="group"` with a tabIndex and keyboard handler). The plot must stay focusable for the one-tab-stop readout, so the warnings are accepted and left for a later accessibility pass. `npm run lint` still exits 0.
- The earlier throwaway screenshot runs left `.vitest/` attachment folders in the worktree; they were removed and are not committed.

## Known Stubs

None. The Candidate key label and the None factors cell are new copy, not stubs. No `WINDOWS.md` entries were needed. This executor did not edit `WINDOWS.md`.

## Requirement Notes

- POLY-01 is declared by plans 01-01, 01-04, 01-06 and 01-08. Under the shared-ID gate it is not marked complete from this plan alone. The orchestrator runs the ready-ids gate after the wave. `REQUIREMENTS.md` was not edited.

## Next Phase Readiness

- Plan 01-11 can import `LeakSection` with `letters`, `repeats`, `scores`, `suggested`, `top`, `keyLength`, `onUseKey` and `narrow` from `app/algorithms/vigenere/leak/LeakSection.tsx`. It should pass `keyLength` as the suggested length (or 1 if none) and `narrow` from its phone breakpoint.
- The page should render the What it leaks heading itself.
- The plot's three jsx-a11y warnings are a known item for the 01-12 accessibility pass.

## Self-Check

- Created files: all seven files listed above exist in the worktree.
- Commits: `0cfa955`, `ba48c1f` and `affcdec` are ancestors of HEAD.
- Tests: 16 browser tests pass in Chromium.
- Typecheck exits 0. Lint exits 0 with three warnings.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
