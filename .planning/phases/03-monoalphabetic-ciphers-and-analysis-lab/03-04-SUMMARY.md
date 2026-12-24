---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 04
subsystem: ui
tags: [react, d3-scale, svg, charts, refactor, shared-ui]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: none needed from sibling plans (depends_on is empty)
provides:
  - Shared home for the Vigenere leak components in app/ui/analysis/ (LeakSection, IocChart, KasiskiTable, ColumnHistograms, leak.css)
  - Wording props on IocChart and KasiskiTable, defaulting to the Vigenere copy
  - LetterBars, a 26-letter frequency chart with a reference line, roles and a text summary
affects: [Caesar, affine, Atbash, substitution leak sections, the text analysis lab]

# Actuals (chars/4 over the realized diff, same scale as the plan estimate)
actuals:
  tokens: 6372
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Shared UI never imports app/algorithms: copy and labels come in as props with the Vigenere string as default"
    - "Role styling on SVG bars uses inline style with var(--*-graphic) tokens, plus a non-colour cue per role"

key-files:
  created:
    - app/ui/analysis/LetterBars.tsx
    - tests/ui/letter-bars.test.tsx
  modified:
    - app/ui/analysis/IocChart.tsx
    - app/ui/analysis/KasiskiTable.tsx
    - app/ui/analysis/LeakSection.tsx
    - app/ui/analysis/ColumnHistograms.tsx
    - app/ui/analysis/leak.css
    - app/algorithms/vigenere/page.tsx
    - tests/ui/histograms.test.tsx
    - tests/ui/leak-ioc.test.tsx

key-decisions:
  - "The five leak files move with git mv to app/ui/analysis/, so the shared UI no longer imports app/algorithms (lint boundary, PATTERNS M8)."
  - "Wording props default to the exact Vigenere strings, so the Vigenere page output is unchanged. Other pages pass their own copy."
  - "LetterBars uses inline style for role colours and dash patterns, so the colour and dash values are readable in browser tests without loading CSS."
  - "LetterBars reuses the leak-sr-only class from leak.css for its visually hidden summary, and draws the reference line as a dashed step per letter."

patterns-established:
  - "Wording as props: a shared component takes each visible string as an optional prop, with the Vigenere text as default."
  - "Bar roles: colour token plus a non-colour cue (outline weight, dotted outline for state, marker shape in the key)."

requirements-completed: [ANLZ-01, ANLZ-05, MONO-01]

coverage:
  - id: D1
    description: "Vigenere leak components moved to app/ui/analysis/ with imports fixed; Vigenere page renders unchanged"
    requirement: "ANLZ-05"
    verification:
      - kind: unit
        ref: "tests/ui/histograms.test.tsx (ColumnHistograms, import path only)"
        status: pass
      - kind: e2e
        ref: "e2e/layout.spec.ts, e2e/responsive.spec.ts, e2e/a11y.spec.ts, e2e/routes.spec.ts (Vigenere page)"
        status: pass
    human_judgment: false
  - id: D2
    description: "IocChart and KasiskiTable take the wording as props, with the Vigenere strings as defaults"
    requirement: "ANLZ-05"
    verification:
      - kind: unit
        ref: "tests/ui/leak-ioc.test.tsx#with lab wording props the Suggested mark reads Candidate key length"
        status: pass
      - kind: unit
        ref: "tests/ui/leak-ioc.test.tsx#with no wording props the caption and Show all label keep the Vigenere words"
        status: pass
    human_judgment: false
  - id: D3
    description: "LetterBars draws 26 letter bars on a shared scale with a dashed English reference, role cues and a hidden summary; all-zero input is handled"
    requirement: "ANLZ-01"
    verification:
      - kind: unit
        ref: "tests/ui/letter-bars.test.tsx (5 tests)"
        status: pass
    human_judgment: false

# Metrics
duration: not recorded (executor started without a start timestamp)
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 04: Shared leak charts moved to app/ui/analysis with wording props, and the LetterBars chart

**Vigenere leak charts now live in the shared UI with their wording passed in, and a tested 26-letter LetterBars chart is ready for the classical pages and the lab**

## Performance

- **Duration:** not recorded
- **Started:** not recorded (the executor did not write a start timestamp)
- **Completed:** 2026-12-24T10:00:24Z
- **Tasks:** 3
- **Files modified:** 10 (plus 2 created)

## Accomplishments

- Moved LeakSection, IocChart, KasiskiTable, ColumnHistograms and leak.css from `app/algorithms/vigenere/leak/` to `app/ui/analysis/` with `git mv`, so their history is kept. The old folder no longer exists.
- Added optional wording props to IocChart (Top, Multiple of top, Suggested, empty text, summary) and KasiskiTable (caption, empty heading and body, Show all label). Every default is the exact Vigenere string, so the Vigenere output does not change.
- Added LetterBars: 26 bars A to Z on a shared y scale, an optional dashed English reference step line in text-2, a role prop (plain, cipher, state) with a graphic colour token and a non-colour cue, and a visually hidden summary. All-zero input draws 26 zero-height outlined bars and the summary says "None is the most common letter."
- The Vigenere page and the two existing UI tests import from the new path. Their assertions are unchanged.

## Task Commits

Each task was committed atomically:

1. **Task 1: Tracer, the five leak files move and the Vigenere leak section still renders** - `a0986b7` (refactor)
2. **Task 2: Wording props on IocChart and KasiskiTable, and the Vigenere import updated** - `c9a660c` (feat)
3. **Task 3: LetterBars chart for the classical pages and the lab** - `39ecb9c` (feat)

**Plan metadata:** committed separately as the final docs commit (see the completion report for its hash).

## Files Created/Modified

- `app/ui/analysis/LetterBars.tsx` - New 26-letter bar chart (created)
- `tests/ui/letter-bars.test.tsx` - Five behaviour tests for LetterBars (created)
- `app/ui/analysis/IocChart.tsx` - Moved from the Vigenere leak folder; wording props added
- `app/ui/analysis/KasiskiTable.tsx` - Moved; caption, empty copy and show-all label props added
- `app/ui/analysis/LeakSection.tsx` - Moved; relative imports fixed
- `app/ui/analysis/ColumnHistograms.tsx` - Moved; relative imports fixed
- `app/ui/analysis/leak.css` - Moved, content unchanged
- `app/algorithms/vigenere/page.tsx` - Import of LeakSection now points to `../../ui/analysis/LeakSection`
- `tests/ui/histograms.test.tsx` - Import path only
- `tests/ui/leak-ioc.test.tsx` - Import paths, plus four new wording tests (existing assertions unchanged)

### Files moved or removed (old path to new path)

- `app/algorithms/vigenere/leak/ColumnHistograms.tsx` to `app/ui/analysis/ColumnHistograms.tsx`
- `app/algorithms/vigenere/leak/IocChart.tsx` to `app/ui/analysis/IocChart.tsx`
- `app/algorithms/vigenere/leak/KasiskiTable.tsx` to `app/ui/analysis/KasiskiTable.tsx`
- `app/algorithms/vigenere/leak/LeakSection.tsx` to `app/ui/analysis/LeakSection.tsx`
- `app/algorithms/vigenere/leak/leak.css` to `app/ui/analysis/leak.css`
- `app/algorithms/vigenere/leak/` folder removed (now empty and gone)

## Decisions Made

- Moved files with `git mv` and rewrote only their relative imports, following PATTERNS M8. No re-export shim was added.
- Wording props default to the Vigenere strings. The lab and other pages will pass their UI-SPEC copy in their own plans.
- LetterBars uses inline `style` for role colour and dash values, so the browser tests can read them without loading CSS.
- The role cue for bars is outline weight and a dotted outline for state, with a marker shape in a small key above the chart.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Test import paths moved into the Task 1 commit**
- **Found during:** Task 1 (typecheck after the file moves)
- **Issue:** `tests/ui/histograms.test.tsx` and `tests/ui/leak-ioc.test.tsx` still imported the old folder, so typecheck failed. The plan put these import edits in Task 2.
- **Fix:** Changed only the import paths in Task 1, so each commit stays green. Task 2 then changed only the wording props and their tests.
- **Files modified:** tests/ui/histograms.test.tsx, tests/ui/leak-ioc.test.tsx
- **Verification:** `npm run typecheck` exit 0
- **Committed in:** a0986b7 (Task 1)

**2. [Test change, on purpose] New wording tests added to `tests/ui/leak-ioc.test.tsx`**
- **Found during:** Task 2
- **Issue:** The plan asks for four behaviour tests for the wording props. The plan's "lab summary sentence" does not exist on KasiskiTable, so its test checks the lab empty copy instead.
- **Fix:** Added four named tests (two per component). The existing Vigenere assertions are unchanged. The two new lab-wording tests were red before the props existed.
- **Files modified:** tests/ui/leak-ioc.test.tsx
- **Verification:** `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx tests/ui/histograms.test.tsx` exit 0, 21 passed
- **Committed in:** c9a660c (Task 2)

**3. [Scope note] Summary prop and empty copy split**
- IocChart's aria summary sentence is exposed as the `summarize` prop. KasiskiTable has no summary sentence, so it takes `emptyHeading` and `emptyBody`. The lab copy "No repeats found. Repeated sequences of 3 or more letters are needed. Try a longer text." is split across that heading and body with the same words.

**Total:** 1 auto-fixed (blocking import path, Task 1), 1 test change made on purpose (Task 2), 1 scope note. Impact: none on Vigenere output. Each commit is green.

## Open Items for Later Plans (not decided here)

- **Lab Suggested word.** UI-SPEC section 7 says the lab's Suggested mark reads "Candidate key length". The Copywriting Contract row "Key length, Suggested label" says "Suggested". This plan does not choose. The props accept either, and the test uses "Candidate key length" for the lab case. The lab plan must confirm which one to ship.
- **LetterBars cipher edge.** UI-SPEC's data-role table asks for a 3px double border on ciphertext. SVG has no double stroke, so the cipher bars use a 3px solid outline. The distinction is weight, not a dotted pattern. Confirm this is acceptable, or add a second stroke later.
- **LetterBars height.** The component takes a `height` prop (default 160px). The phone height of 120px is for the calling pages to pass.

## Issues Encountered

- **Playwright headless shell missing.** `env -u CHROME_EXE npx playwright test` failed for all 36 affected tests, because Playwright's bundled `chrome-headless-shell` is not installed on this machine. Rerunning the same four specs with `CHROME_EXE=/usr/bin/chromium` passed 36 of 36. This is an environment difference only. The commands in this summary use the local chromium binary, the same as the UI project.
- **Build needed before e2e.** The e2e webServer serves `build/client`. The first e2e attempt timed out with no build, so `npm run build` was run once. `build/` is gitignored.
- **Lint warnings.** `npm run lint` exits 0. The new tests in `tests/ui/letter-bars.test.tsx` add 5 `jsx-a11y(aria-role)` warnings, because the plan's `role` prop name is read as an ARIA role. The 4 other warnings are in files this plan does not touch.

## Checks Run

| Check | Command | Exit | Result |
|-------|---------|------|--------|
| Worktree branch verify | `wtcheck.sh bc254bb...` | 0 | worktree ok |
| Route type generation | `npm run typegen` | 0 | ok |
| Typecheck (after Task 1, 2, 3) | `npm run typecheck` | 0 | no TS errors |
| Lint (after Task 1 and 3) | `npm run lint` | 0 | 4 pre-existing warnings, 5 new warnings in the letter-bars test file |
| Format check | `npm run format:check` | 0 | All matched files use Prettier code style |
| Engine project | not run | n/a | No engine code changed |
| UI, Task 2 files | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/leak-ioc.test.tsx tests/ui/histograms.test.tsx` | 0 | 21 passed |
| UI, Task 3 file | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/letter-bars.test.tsx` | 0 | 5 passed |
| UI, whole project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 | 47 files, 647 tests passed |
| Build | `npm run build` | 0 | postbuild written |
| E2E, affected specs | `CHROME_EXE=/usr/bin/chromium npx playwright test e2e/layout.spec.ts e2e/responsive.spec.ts e2e/a11y.spec.ts e2e/routes.spec.ts` | 0 | 36 passed |
| E2E with `env -u CHROME_EXE` | same specs | 1 | 36 failed, missing headless shell (environment) |

## Threat Surface

- T-03-07 (LetterBars summary and labels): mitigated. Values are numbers from the analysis, rendered as React text. No raw HTML is used.
- T-03-SC (npm installs): mitigated. `package.json` and `package-lock.json` unchanged.
- No new network, auth, file or schema surface. No `threat_flag` entries.

## Known Stubs

None. LetterBars has no callers yet, and that is planned, not a stub. The consuming pages come in later plans.

## Next Phase Readiness

- The Caesar, affine, Atbash and substitution leak sections can import LetterBars from `app/ui/analysis/LetterBars`.
- The lab can import IocChart and KasiskiTable and pass its own wording props.
- Blocker for the lab plan: confirm the Suggested word (see Open Items).

## Self-Check: PASSED

Checked after writing: the five moved files and LetterBars exist under `app/ui/analysis/`, the new test file exists, the old `app/algorithms/vigenere/leak/` folder is gone, and commits `a0986b7`, `c9a660c` and `39ecb9c` are ancestors of HEAD.

## Plan Commit Ledger

- `plan_head_before: bc254bb3681b1c907312e27d1706670ef0a52a34`
- `plan_head_after: 39ecb9c9e0ec6345bcf61a2266732d87764f079a`
- `commits: 3` (measured with `git rev-list --count bc254bb..HEAD` before this SUMMARY was committed)

---
*Phase: 03-monoalphabetic-ciphers-and-analysis-lab*
*Completed: 2026-12-24*
