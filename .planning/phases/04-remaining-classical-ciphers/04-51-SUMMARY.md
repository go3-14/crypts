---
phase: 04-remaining-classical-ciphers
plan: 51
subsystem: ui
tags: [refactor, shared-components, score-curve, replay, css]

# Dependency graph
requires:
  - phase: 03-substitution
    provides: ScoreCurve, ReplayPanel and the substitution results panel
provides:
  - ScoreCurve in app/ui/analysis, with its copy as optional props
  - Curve types and thinning (CURVE_POINT_LIMIT, CurvePoint, CurveMarker, CurveSeries, decimate, thinCurve) in app/ui/analysis/curve.ts
  - ReplayPanel in app/ui/attacks, a shared best-restart replay with its copy and step view passed in
  - SubstitutionReplay, the substitution page's replay built on the shared panel
affects: [04-27, 04-33, 04-35, 04-38]

# Actuals (#2632). Method: chars/4 over the realised diff of this plan (git diff 6e16992 HEAD), not a harness token count.
actuals:
  tokens: 14652
  tasks: 2
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Shared attack UI in app/ui/analysis and app/ui/attacks takes its copy as props and imports nothing from app/algorithms"
    - "A page draws its own step view through renderStep; the shared replay owns the player, transport, keys and step text"

key-files:
  created:
    - app/ui/analysis/curve.ts
    - app/ui/analysis/scoreCurve.css
    - app/ui/attacks/ReplayPanel.tsx
    - app/ui/attacks/replay.css
    - app/algorithms/substitution/ui/SubstitutionReplay.tsx
    - tests/ui/score-curve-shared.test.tsx
    - tests/ui/shared-replay.test.tsx
  modified:
    - app/ui/analysis/ScoreCurve.tsx
    - app/algorithms/substitution/results.ts
    - app/algorithms/substitution/page.css
    - app/algorithms/substitution/page.tsx
    - app/algorithms/substitution/ui/ResultsPanel.tsx
    - tests/ui/search-results.test.tsx
    - tests/ui/substitution-replay.test.tsx
  deleted:
    - app/algorithms/substitution/ui/ScoreCurve.tsx
    - app/algorithms/substitution/ui/ReplayPanel.tsx

key-decisions:
  - "Scope followed as revised by the orchestrator (04-51-scope.md), not the plan's two tasks. SearchRunner, useSearchRun, searchRun.ts, the search worker and reliability.ts stay in app/algorithms/substitution, unchanged."
  - "The curve types and thinning move to app/ui/analysis/curve.ts. results.ts re-exports them, so existing importers do not change. results.ts now imports those types from the ui folder, the reverse of the usual direction; this is the approved layout."
  - "The substitution replay is renamed SubstitutionReplay (the shared panel takes the name ReplayPanel)."
  - "The truncated-text note now sits with the other notes, so it renders before the swap-log notice when both apply. Its muted style is kept."

patterns-established:
  - "ScoreCurve copy props: title, xLabel, yLabel, emptyCopy, markerLabel. Each defaults to the substitution wording."
  - "ReplayPanel props: heading (default 'Replay the best restart'), intro, notes, notices, unit { one, many }, lastIndex, noteAt(index), renderStep(index), emptyText."

requirements-completed: [POLY-02, POLY-03, TRAN-01, TRAN-02]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "ScoreCurve lives in app/ui/analysis and takes its copy as optional props; the substitution results panel imports it from there"
    requirement: "POLY-02"
    verification:
      - kind: unit
        ref: "tests/ui/score-curve-shared.test.tsx"
        status: pass
      - kind: unit
        ref: "tests/ui/search-results.test.tsx"
        status: pass
  - id: D2
    description: "ReplayPanel lives in app/ui/attacks with its copy and step view as props; the substitution replay is SubstitutionReplay and behaves as before"
    requirement: "POLY-03"
    verification:
      - kind: unit
        ref: "tests/ui/shared-replay.test.tsx"
        status: pass
      - kind: unit
        ref: "tests/ui/substitution-replay.test.tsx"
        status: pass
  - id: D3
    description: "Curve types and thinning are shared in app/ui/analysis/curve.ts, re-exported from results.ts"
    requirement: "TRAN-01"
    verification:
      - kind: unit
        ref: "tests/ui/search-results.test.tsx"
        status: pass

# Metrics
duration: 10min
completed: 2026-12-28
status: complete
---

# Phase 4 Plan 51: Shared score curve and replay panel Summary

**ScoreCurve and the best-restart replay now live in shared attack folders with their copy passed as props, and the substitution page reads the same as before.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-12-28T11:26Z
- **Completed:** 2026-12-28T11:33Z
- **Tasks:** 2 (plus the revised scope as a deviation, see below)
- **Commits:** 3 task commits

## Accomplishments

- The curve types, CURVE_POINT_LIMIT, decimate and thinCurve moved to app/ui/analysis/curve.ts. results.ts re-exports them.
- ScoreCurve moved to app/ui/analysis/ScoreCurve.tsx with optional copy props. Its rules moved to app/ui/analysis/scoreCurve.css.
- ReplayPanel moved to app/ui/attacks/ReplayPanel.tsx with its copy and step view as props. Its rules moved to app/ui/attacks/replay.css.
- The substitution replay is now app/algorithms/substitution/ui/SubstitutionReplay.tsx. It builds its model and draws the key row and text through the shared panel.
- Two new test files cover the shared copy defaults, overrides, the counter, key rows, notices, empty text, step notes and two replays on one page.
- The substitution regression tests changed only their import paths and the component name. No assertion changed.

## Shared component props (later plans read these)

ScoreCurve (app/ui/analysis/ScoreCurve.tsx):

| Prop | Type | Default |
|------|------|---------|
| points | readonly CurvePoint[] | required |
| markers | readonly CurveMarker[] | required |
| bestScore | number or null | required |
| title | string | "Score by swap" |
| xLabel | string | "Swaps tried" |
| yLabel | string | "Score (higher is closer to English)" |
| emptyCopy | string | "The curve appears here once the search has scored a swap." |
| markerLabel | string | "Restart" |

ReplayPanel (app/ui/attacks/ReplayPanel.tsx):

| Prop | Type | Default |
|------|------|---------|
| heading | string | "Replay the best restart" |
| intro | string | required |
| notes | readonly string[] | [] (muted lines under the intro) |
| notices | readonly string[] | [] (notice lines above the player) |
| unit | { one: string; many: string } | required |
| lastIndex | number | required (the player runs 0 to lastIndex; 0 shows no player) |
| noteAt | (index: number) => string | required (polite step line) |
| renderStep | (index: number) => ReactNode | required (the page's step view, drawn above the transport) |
| emptyText | string | none (shown instead of the player when lastIndex is 0) |

## Task Commits

1. **Move the score curve types and thinning to a shared module** - `a7b4610` (refactor)
2. **Move ScoreCurve to app/ui/analysis with copy as props** - `5f0849d` (refactor)
3. **Share the best-restart replay across search pages** - `987513e` (refactor)

## Files Created/Modified

See key-files above. The two deleted files are the old substitution ScoreCurve.tsx and ReplayPanel.tsx, which were moved with git mv.

## Deviations from Plan

### Scope replaced by the orchestrator

**1. [Approved scope] Revised tasks used instead of the plan's two tasks**
- **Found during:** Reading 04-51-scope.md before starting
- **Issue:** The plan moved SearchRunner, useSearchRun and ReplayPanel together with substitution-specific copy. Its tasks cannot build, because SearchRunner and useSearchRun depend on substitution logic.
- **Fix:** Followed the revised scope: SearchRunner, useSearchRun, searchRun.ts, the worker and reliability.ts stay in app/algorithms/substitution. Only ScoreCurve and the replay move.
- **Files modified:** as listed above
- **Commits:** all three

### Auto-fixed Issues

**2. [Rule 3 - Blocking] Replay notice classes**
- **Found during:** Writing the shared panel
- **Issue:** The shared panel renders notices with the replay__notice class. The substitution truncated-text note used label-muted, which sets 13px muted text.
- **Fix:** The truncated-text note moved into `notes`, which keeps label-muted. The swap-log truncation notice stays a notice with replay__notice.
- **Effect:** The only visible difference is order. When both notes apply, the truncated-text note now comes before the swap-log notice. Previously the swap-log notice came first.
- **Commit:** 987513e

**3. [Rule 3 - Blocking] Stale comment in page.css**
- The key-row comment in page.css described the text box, which moved to replay.css. It now describes only the key row.
- **Commit:** 987513e

## Known Limits and Notes

- **`unit.many` is accepted but not read.** The type requires it, as the scope asked. The substitution replay has no plural copy, so nothing reads it yet. A later page that counts steps can use it.
- **Best-score figcaption is not a prop.** ScoreCurve still says "Best score so far: X." The scope listed five props, and this one was not among them.
- **AttackIndex.tsx matches the acceptance grep.** Line 29 holds the glob string "../../algorithms/*/attack-map.ts". It is not an import, and it is outside this plan, so I left it.
- **Dependency direction.** results.ts (in algorithms) imports types from app/ui/analysis/curve.ts. This is the approved layout. A later cleanup could move the curve types into the engine instead.
- **No before/after screenshots.** I built the site and it pre-rendered, but I did not compare screenshots. The changed components draw only after a search run, and I had no baseline build to compare against.
- **Ledger not persisted.** I did not write the per-plan commit ledger before the first commit (protocol 0c). The commit count is measured from the plan's start HEAD, 6e16992, which I recorded at the start of the run.

## Checks Run

| Check | Command | Exit |
|-------|---------|------|
| Worktree branch check | wtcheck.sh 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3 | 0 |
| Install | npm ci --prefer-offline | 0 |
| Typecheck (app and engine) | npm run typecheck | 0 |
| Lint | npm run lint | 0 (warnings only, all in files this plan did not change, existing) |
| Format | npm run format:check | 0 |
| Engine project, whole | npx vitest run --project engine | 0 (72 files, 1116 tests) |
| UI project, whole | CHROME_EXE=/usr/bin/chromium npx vitest run --project ui | 0 (81 files, 1040 tests) |
| Targeted UI, after commit 2 | vitest run search-results, score-curve-shared | 0 (26 tests) |
| Targeted UI, after commit 3 | vitest run shared-replay | 0 (8 tests) |
| Build with pre-rendering | npm run build | 0 (90 HTML files, 42 alias pages) |

## Self-Check

- Commits 987513e, 5f0849d and a7b4610 exist on the branch.
- `grep -rn "algorithms/" app/ui/analysis app/ui/attacks` finds only the glob string in AttackIndex.tsx (see notes).
- No em dash or en dash in the changed files.
- No package was added, removed or upgraded.

## Self-Check: PASSED

## After review

- C-10: the restart head label ("Restart", the markerLabel) sits on the same row as the restart numbers, 20px from the top of the SVG (MARKER_LABEL_Y in app/ui/analysis/ScoreCurve.tsx). It had been 22px above the plot, which put it over the y-label line. Checked on the substitution page after a search, at 1280 dark and 320 light. Test: tests/ui/score-curve-shared.test.tsx.

## Threat Flags

None. The plan introduces no new input, network or auth surface.
