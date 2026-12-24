---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 19
subsystem: ui
tags: [lab, text-analysis, heatmap, svg, roving-grid, autocorrelation, index-of-coincidence, kasiski, accessibility, timing]

# Dependency graph
requires:
  - phase: 03-17
    provides: labModel, labLetters, letterEntropyBits, autocorrelation and the reference accessors
  - phase: 03-18
    provides: the /lab route, the input panel, the hand-off reader and the seven-link section nav
provides:
  - Heatmap26, the reusable 26 by 26 SVG roving heatmap with props for Phase 4
  - The seven lab sections filled with measures, each with its text alternative
  - The over-limit rule for the lab: the first 4,000 characters are analysed, the whole text stays in the box, and the UI-SPEC copy names the cut
  - e2e/lab-timing.spec.ts, which measures the 4,000 letter text and the working example on the built site
affects: [phase 4 grids (Heatmap26 reuse), 03-20 lab hand-off, 03-25 mapping pictures (no shared code)]

# Actuals (#2632): chars/4 over the realized files, the same scale as the plan estimate.
actuals:
  tokens: 19807
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The heatmap is one roving grid (useRovingGrid), with the readout and the cell names supplied by the caller"
    - "A section body shows the empty copy for an empty box, otherwise the measure, so every measure has one empty path"
    - "Text alternatives: a visually hidden summary per chart and a values disclosure (closed on desktop, open on phone)"

key-files:
  created:
    - app/ui/analysis/Heatmap26.tsx
    - app/ui/analysis/Heatmap26.css
    - app/lab/sections/TextAlternatives.tsx
    - app/lab/sections/LetterSection.tsx
    - app/lab/sections/DigramSection.tsx
    - app/lab/sections/MeasureSection.tsx
    - app/lab/sections/RepeatSection.tsx
    - app/lab/sections/AutocorrelationSection.tsx
    - app/lab/sections/HeatmapSection.tsx
    - tests/ui/heatmap26.test.tsx
    - tests/ui/lab-sections.test.tsx
    - e2e/lab-timing.spec.ts
  modified:
    - app/lab/LabPage.tsx
    - app/lab/lab.css
    - app/share/routerState.ts
    - tests/ui/lab-handoff.test.tsx
    - tests/engine/share/lab-handoff.test.ts

key-decisions:
  - "Over 4,000 characters the lab keeps the whole text in the box and analyses only the first 4,000 code points, with the UI-SPEC copy 'The lab analyses the first 4,000 characters, so the figures below use only those.' (orchestrator decision, UI-SPEC C46). This replaces the 03-18 refusal."
  - "A carried (router state) text over 4,000 characters is kept whole in the same way. The hand-off reader no longer refuses on length, so the lab names the cut instead of silently loading the example."
  - "No worker. The 4,000 letter text and the working example each take about 25 to 37 ms in the built site (see Timing), well under 100 ms, so app/lab/analysis.worker.ts is not created."
  - "The autocorrelation English line comes from the Moby-Dick entry of the committed reference file, drawn per distance. The random line is the flat 0.0385 reference constant."
  - "The IoC by key length mark reads 'Candidate key length' (the lab wording), and the summary sentence uses the same words."
  - "A single typed letter shows one bar, the summary for that letter, and one values row. The other 25 letters are not listed, so no percentage is shown for them (UI row 40)."
  - "The heatmap readout is the caller's. Keyboard focus updates a polite live readout; pointer hover updates it with aria-live off."

patterns-established:
  - "Section bodies: LabPage renders each section shell and its body; the body is the empty copy when the box is empty and the measure otherwise."
  - "Measures are computed once in LabPage with useMemo over the analysed text and passed to every section."

requirements-completed: [ANLZ-01, ANLZ-02, ANLZ-03, ANLZ-04, ANLZ-05, ANLZ-06]
# The orchestrator marks requirements. This plan finishes the six lab requirements: the counting and limit
# (ANLZ-01), the heatmap (ANLZ-02), the common pairs (ANLZ-03), the index and entropy (ANLZ-04), the repeats
# (ANLZ-05) and the autocorrelation and key length (ANLZ-06).

coverage:
  - id: D1
    description: "Heatmap26 is an SVG 26 by 26 roving grid with one tab stop, arrow keys, Home, End and Ctrl+Home/End, and props for Phase 4"
    requirement: "ANLZ-02"
    verification:
      - kind: automated
        ref: "tests/ui/heatmap26.test.tsx (5 tests)"
        status: pass
  - id: D2
    description: "The focus ring is drawn in the 4px gap and never overlaps a neighbouring cell"
    requirement: "ANLZ-02"
    verification:
      - kind: automated
        ref: "tests/ui/heatmap26.test.tsx#the focus ring is drawn in the gap"
        status: pass
  - id: D3
    description: "The heatmap readout names the pair and its exact count on keyboard focus (polite), and hover does not announce it"
    requirement: "ANLZ-02"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the heatmap names the pair and its exact count; a pointer hover updates the readout without a polite announcement"
        status: pass
  - id: D4
    description: "Common digrams and trigrams from labModel, ties alphabetical, with the empty copy for too few letters"
    requirement: "ANLZ-03"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the digram and trigram lists show their empty copy for a single letter; two letters make one digram"
        status: pass
  - id: D5
    description: "Index of coincidence and entropy with the reference values, reference wording and limits, and no cipher identifier or proof wording"
    requirement: "ANLZ-04"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the measure section shows the index and entropy; no lab measure calls the index ... a cipher identifier"
        status: pass
  - id: D6
    description: "Repeats through the shared KasiskiTable with the lab wording, first 10 rows and Show all, empty copy, distances named as evidence"
    requirement: "ANLZ-05"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the repeats section lists the first 10 repeats; names distances as evidence"
        status: pass
  - id: D7
    description: "Autocorrelation lags 1 to 20 with the English per-distance line and the flat random line; a lag with no pairs says not enough letters"
    requirement: "ANLZ-06"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the autocorrelation chart shows lags 1 to 20; a lag with no pairs has no bar"
        status: pass
  - id: D8
    description: "Key length through the shared IocChart with the candidate key length mark and 20 lengths in the table"
    requirement: "ANLZ-06"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#the key length chart uses the candidate key length mark"
        status: pass
  - id: D9
    description: "Over 4,000 characters the whole text stays in the box, the first 4,000 are analysed and the UI-SPEC copy names the cut"
    requirement: "ANLZ-01"
    verification:
      - kind: automated
        ref: "tests/ui/lab-handoff.test.tsx#a typed text of 4001 characters keeps the whole text"; "an over-long carried text is kept whole"
        status: pass
  - id: D10
    description: "A 4,000 letter text with no spaces wraps and keeps the input panel and sections within 320 pixels"
    requirement: "ANLZ-01"
    verification:
      - kind: automated
        ref: "tests/ui/lab-sections.test.tsx#a 4,000 letter text with no spaces wraps ... at 320 pixels"
        status: pass
      - kind: e2e
        ref: "e2e/lab-timing.spec.ts#the lab does not widen the page at 360 pixels (scrollWidth <= clientWidth on the built site)"
        status: pass
  - id: D11
    description: "The 4,000 letter text and the working example are each analysed and shown in under 100 ms on the built site"
    requirement: "ANLZ-01"
    verification:
      - kind: e2e
        ref: "e2e/lab-timing.spec.ts (run alone, one worker)"
        status: pass
  - id: D12
    description: "The lab has no axe violation of any impact in light or dark theme at 1280 pixels"
    verification:
      - kind: e2e
        ref: "temporary spec on /lab in light and dark (removed afterwards, not committed)"
        status: pass

# Duration
metrics:
  duration: 16 min
  completed: 2026-12-24
  started: 2026-12-24T11:09:34Z

plan_head_before: 054380495476d01b81f025816b86293905db4f93
plan_head_after: 0012077fa3b341613516449306a262d8e6a3b76d
commits: 4
status: complete
---

# Phase 3 Plan 19: Text analysis lab sections Summary

The text lab now has all seven measures: letter frequencies, the 26 by 26 digram heatmap, the most common digrams and trigrams, the index of coincidence and entropy with their reference values, the repeated sequences, the autocorrelation at lags 1 to 20, and the index of coincidence by key length. Each chart has a text alternative. Text over 4,000 characters is analysed to its first 4,000 characters, and the copy says so.

## Performance

- **Duration:** about 16 minutes (started 2026-12-24T11:09:34Z)
- **Tasks:** 3 (plus one small follow-up commit)
- **Commits:** 4

## Accomplishments

- `Heatmap26` is an SVG roving grid built on `useRovingGrid`. It has 676 named cells, one tab stop, arrow keys, Home and End, Ctrl+Home and Ctrl+End. Cells are 20px squares with a 4px gap (24px pitch). The focus ring is drawn in the gap. The fill is a square-root ramp from `surface-1` to `text-2`, and zero cells use `surface-2`. Its props (`values`, `labels`, `cellName`, `cellPitch`, `onFocus`, `ariaLabel`) are what Phase 4 needs.
- The letter section shows bars with the dashed English line and a values table. One typed letter shows one bar and one row.
- The common pairs section shows the digram and trigram tables from `labModel`, with the empty copy for too few letters.
- The index and entropy section shows both measures with their reference values. The reference numbers are read from `reference.ts`, and the copy says they are reference values, not a cipher identifier.
- The repeats section uses the shared `KasiskiTable` with the lab wording. Distances are described as evidence, not a result.
- The autocorrelation chart shows 20 bars, the English line per distance (from the Moby-Dick reference) and the flat random line at 0.0385. A lag with no pairs has no bar and shows "Not enough letters".
- The key-length section uses the shared `IocChart` with the "Candidate key length" mark.
- Over 4,000 characters the box keeps the whole text, the measures use the first 4,000 code points, and the UI-SPEC over-limit copy is shown. A carried text over the limit is handled the same way.
- A 4,000 letter text with no spaces wraps inside the input panel and the tables, and the page stays within 360px.

## Timing

Measured on the built site with `e2e/lab-timing.spec.ts`, run alone with one worker (chrome-headless-shell 1255):

| Case | Runs (ms) | Worst (ms) |
|------|-----------|-----------|
| 4,000 letter text, three different texts | 26.4, 23.0, 21.8 | 26.4 |
| Working example (300 letters), after clearing the box | 24.3 | 24.3 |

Both are well under 100 ms, so no worker was needed and `app/lab/analysis.worker.ts` was not created. The first measurement taken while other suites ran in parallel was 71 ms, which is why the timing suite runs alone. The timing is taken from the input event to the frame in which the count line shows the new text. The working example is measured by clearing the box and typing the example in, because the example on load is computed during hydration.

## Task Commits

1. **Task 1: the reusable SVG heatmap** - `89bf6e4` (feat)
2. **Task 2: letter, common pairs, index, repeats and key-length sections** - `8f9b630` (feat)
3. **Task 3: digram heatmap section, autocorrelation, text alternatives, timing spec** - `1b85d4e` (feat)
4. **Follow-up: four text rows for the box on phone** - `0012077` (fix)

## Files Created/Modified

- `app/ui/analysis/Heatmap26.tsx`, `Heatmap26.css` - the reusable grid and its styles
- `app/lab/sections/TextAlternatives.tsx` - `useNarrow` and the values disclosure shared by the sections
- `app/lab/sections/LetterSection.tsx`, `DigramSection.tsx` (common pairs), `MeasureSection.tsx` (index and entropy, and key length), `RepeatSection.tsx`, `AutocorrelationSection.tsx`, `HeatmapSection.tsx` (digram heatmap)
- `app/lab/LabPage.tsx` - the section shells, the analysed text, the over-limit rule, four text rows on phone
- `app/lab/lab.css` - section, chart and heatmap styles, and the wrapping rules for long text
- `app/share/routerState.ts` - the hand-off reader no longer refuses on length (see Deviations)
- `tests/ui/heatmap26.test.tsx` (5 tests), `tests/ui/lab-sections.test.tsx` (20 tests)
- `tests/ui/lab-handoff.test.tsx`, `tests/engine/share/lab-handoff.test.ts` - the two tests that asserted the refusal now assert the new rule
- `e2e/lab-timing.spec.ts` - the timing and the page-width checks on the built site

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed and orchestrator-directed changes

**1. [Orchestrator decision, UI-SPEC C46] Over 4,000 characters analyse the first 4,000**
- **Found during:** Task 2
- **Issue:** 03-18 refused over-limit text and showed no figures. The orchestrator decision and UI-SPEC C46 say to keep the text, analyse the first 4,000 characters and name the cut.
- **Fix:** `LabPage` counts code points, analyses the first 4,000 and shows the UI-SPEC over-limit copy. The two refusal tests now assert the new behaviour.
- **Files modified:** app/lab/LabPage.tsx, tests/ui/lab-handoff.test.tsx, tests/engine/share/lab-handoff.test.ts, app/share/routerState.ts
- **Commit:** 8f9b630

**2. [Rule 1, a reason from the same decision] Hand-off reader no longer refuses on length**
- **Found during:** Task 2
- **Issue:** `parseLabHandoff` refused text over 4,000 units, so a carried text over the limit silently loaded the example. That contradicts C46, which says a cut is named, not hidden. `app/share/routerState.ts` is not in this plan's file list.
- **Fix:** The schema checks only that `text` is a string. The lab applies the limit. The constant `LAB_HANDOFF_TEXT_LIMIT` was removed because nothing else used it.
- **Commit:** 8f9b630

**3. [Rule 1 - Bug] Long unbroken text widened the page at 320 and 360px**
- **Found during:** Task 3 (e2e width check)
- **Issue:** The `.input-panel` grid, the example select and the text field took their minimum width from the content, so the page reached 442px.
- **Fix:** `lab.css` sets `grid-template-columns: minmax(0, 1fr)` on the panel, `min-width: 0` on the example and field wrappers, and `overflow-wrap: anywhere` on the text field and the table cells.
- **Commit:** 1b85d4e

**4. [Rule 2, UI-SPEC] Four text rows on phone**
- The input panel had six rows at every width. UI-SPEC sets four rows on phone. Added in the follow-up commit `0012077`.

### Interpretation and placement choices

**5. File layout.** The plan's section names map to these files: `DigramSection.tsx` is the common pairs section (lists), `HeatmapSection.tsx` is the digram heatmap, and `MeasureSection.tsx` holds both the index and entropy section and the key-length section. The shared pieces are in `TextAlternatives.tsx`. `app/ui/analysis/Heatmap26.css` is a new file for the grid's styles, next to the component (not in the plan's list).

**6. Candidate key length wording.** The key-length mark and the summary sentence use "Candidate key length" (the lab word from the orchestrator note), not the table's "Suggested" row.

**7. Single-letter values table.** UI row 40 asks for no percentages for the other 25 letters. With one letter, the values table lists only that letter. The chart still draws 26 bars, and the others have no height.

**8. Phone chart height.** The letter chart is 120px on phone and 160px on desktop, through `useNarrow`. The phone check runs in an effect, so the pre-rendered page is the desktop layout until it mounts.

**9. Hidden role marker.** `LetterBars` draws a role marker with no label above its bars. The lab has no role, so `lab.css` hides it inside `.lab-letters` only. The shared component is unchanged.

### Copy conflict, not changed (needs the copy owner)

**10. "Darker cells are more common" in dark theme.** C48 sets the ramp from `surface-1` to `text-2`, so in dark theme the more common cells are lighter. The approved caption says "Darker cells are more common", which is true only in light theme. I kept the token ramp (a locked choice) and the caption, and did not invent new copy. The copy owner should decide between wording that does not depend on direction and a theme-dependent ramp. Visible in `dark-1280-digrams` at the screenshot step.

### Not done

**11. "Carried text missing" message.** UI-SPEC shows this message when a page hand-off is lost. It was left by 03-18 (its deviation 8) and is still not built. A visit without router state still loads the working example with no message, as the orchestrator note requires.

**12. Heatmap readout copy.** The readout and the cell names use the approved UI-SPEC sentence forms, including "1 times", which is the approved template. The copy owner may want "1 time" for a count of one.

## Lint and warnings

- `npm run lint` exits 0. Warnings in files this plan touches: `LetterSection.tsx` (`role="state"` is the `LetterBars` prop named `role`, which the lint reads as an ARIA role), `Heatmap26.tsx` (role row and gridcell on SVG `g`, the same pattern as the AES grids), and `e2e/lab-timing.spec.ts` (an unbound method reference for the native setter). None are errors.

## Verification

| Check | Command | Exit / result |
|-------|---------|---------------|
| Worktree branch check | `wtcheck.sh 054380495476d01b81f025816b86293905db4f93` | ok (exit 0) |
| Install and typegen | `npm ci --prefer-offline`, `npm run typegen` | exit 0, exit 0 |
| Heatmap UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/heatmap26.test.tsx` | exit 0, 5 passed |
| Lab UI tests | `... tests/ui/lab-sections.test.tsx tests/ui/lab-handoff.test.tsx tests/ui/lab-page.test.tsx` | exit 0, 31 passed |
| Engine hand-off and lab tests | `npx vitest run --project engine tests/engine/share/lab-handoff.test.ts tests/engine/lab-model.test.ts tests/engine/lab-shell.test.ts` | exit 0, 35 passed |
| Whole engine project | `npx vitest run --project engine` | exit 0, 53 files, 881 tests |
| Whole UI project (run alone, after all changes) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | exit 0, 57 files, 746 tests |
| Typecheck | `npm run typecheck` | exit 0 |
| Format | `npm run format:check` | exit 0 |
| Lint | `npm run lint` | exit 0 (warnings only, listed above) |
| Build | `npm run build` | exit 0, `/lab` pre-rendered, postbuild reports 88 HTML files |
| Timing, page width and related e2e | `CHROME_EXE=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npx playwright test e2e/lab-timing.spec.ts` | exit 0, 3 passed, run alone: 4,000 letters worst 26.4 ms, working example 24.3 ms |
| Related e2e suites | same command with routes, alias, responsive, layout and privacy-csp specs | exit 0, 43 passed (run before the last rows change) |
| Axe on /lab, light and dark | temporary spec (removed, not committed) | exit 0, no violation of any impact |

Visual checks: `/lab` was screenshotted at 1280px and 360px, light and dark. The screenshots were looked at and not committed. Fixes found by the screenshots: the stray role marker above the letter bars (hidden), and the input panel and select width at 360px (fixed). The focus ring in the gap was checked in a focused screenshot. The dark-theme caption conflict is listed as item 10.

## Known Stubs

None. The 03-18 placeholder for each section body is gone. The WINDOWS ledger entry 4 that 03-18 recorded for those placeholders no longer applies, and the orchestrator should close it. This executor did not edit `.planning/WINDOWS.md`.

## Threat Flags

None. The lab makes no request, writes nothing to storage or the address, and adds no endpoint.

## Known Limits

- The dark-theme caption conflict (item 10) and the single-letter copy (item 12) need the copy owner.
- The "carried text missing" message (item 11) is not built.
- No push, pull request or merge was made, as the plan and the orchestrator asked.

## Self-Check: PASSED

Checked after writing this file: every created file in `key-files` exists in the worktree, and the four commits `89bf6e4`, `8f9b630`, `1b85d4e` and `0012077` are ancestors of HEAD. `STATE.md` and `ROADMAP.md` were not changed.
