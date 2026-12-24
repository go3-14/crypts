---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 06
subsystem: ui
tags: [attack-map, technique, anchors, hash-reader, vigenere, aes]

# Dependency graph
requires:
  - phase: 03-04
    provides: shared analysis charts and the LetterBars label size used on the Vigenere leak section
provides:
  - AttackMapRow.technique (id and name) on every attack-map row
  - Public row anchors attack-<rowId> on each attack-map row
  - Public live-demo anchors demo-<rowId> on each live demo of the Vigenere and AES pages
  - attackMapAnchorIds helper that lists the anchors a page's hash reader may scroll to
  - Vigenere and AES hash readers that scroll to attack and demo anchors after hydration
affects: [03-31 attack index, 03-08 Caesar, 03-14 affine, 03-16 Atbash, 03-25 substitution]

# Actuals (#2632) - pairs with the plan's `estimate` to calibrate future estimates.
actuals:
  tokens: 31071
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Technique object on each attack-map row: the index groups rows by technique id and takes the name from the first row"
    - "Anchor rule: attack-<rowId> on every attack-map row, demo-<rowId> on live demos only (UI-SPEC Anchors, C22)"
    - "Hash allowlist = section ids plus attack-map anchors; section navigation and section-in-view still use section ids only"

key-files:
  created:
    - tests/engine/attack-map-technique.test.ts
    - tests/ui/anchors.test.tsx
  modified:
    - app/attacks/types.ts
    - app/ui/attacks/AttackMap.tsx
    - app/algorithms/vigenere/attack-map.ts
    - app/algorithms/aes/attack-map.ts
    - app/algorithms/vigenere/page.tsx
    - app/algorithms/aes/page.tsx
    - app/algorithms/aes/ui/AesAttacks.tsx
    - tests/ui/attack-map.test.tsx

key-decisions:
  - "Technique ids and names follow plan 03-06 task 2 and UI-SPEC Open Item 5. The Vigenere kasiski row uses technique id kasiski (not repeat-distances as RESEARCH Q4 proposed)"
  - "Cause and feasibility stay on each row, so a technique on several pages keeps each page's own values (C53)"
  - "Demo anchors are static blocks that replace their child one for one, so the page's flex gap and layout do not change"
  - "Row and demo anchors are permanent: the ids are listed in the anchor table of this summary and in tests/ui/anchors.test.tsx"

patterns-established:
  - "DemoAnchor (app/ui/attacks/AttackMap.tsx): wraps a live demo in one block per demo-<rowId>, for the rows given"
  - "attackMapAnchorIds(rows): the single list a page passes to sectionInHash and scrollTargetOf"

requirements-completed: []
# SITE-03 is only partly delivered here: the nine rows carry technique ids and anchors, and the Vigenere and AES pages scroll to them.
# The attack index that groups rows by technique (plan 03-31) is still missing.

# Metrics
duration: 7min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 06: Technique ids and public anchors on every attack-map row

**Every Vigenere and AES attack-map row now carries a technique id and a permanent attack-<rowId> anchor, and both pages scroll to those anchors and to their live demos after hydration.**

## Performance

- **Duration:** 7 min
- **Started:** 2026-12-24T10:05:10Z
- **Completed:** 2026-12-24T10:12:17Z
- **Tasks:** 3 of 3
- **Files modified:** 10 (8 modified or extended, 2 created)

## Accomplishments
- `AttackMapRow` has a required `technique` object (`id`, `name`). The nine existing rows (six Vigenere, three AES) have one each, and the cause and feasibility of every row are unchanged.
- The attack map renders `attack-<rowId>` on each row's table row. On phone that same element becomes the stacked block, so one anchor serves both layouts.
- The Vigenere and AES pages accept the attack and live-demo anchors in their hash reader. A fragment such as `#attack-kasiski` scrolls to its row after load, and a share fragment such as `#s1=...&attack-kasiski` keeps both parts. Section navigation still uses the four section ids only.
- Live demos on both pages sit inside a static `demo-<rowId>` block that is in the pre-rendered HTML before any run.

## Anchor and technique reference (public, permanent)

| Page | Row id | Technique id | Technique name | Row anchor | Demo anchor |
|------|--------|--------------|----------------|------------|-------------|
| Vigenere | kasiski | kasiski | Repeated sequences (Kasiski) | attack-kasiski | demo-kasiski (live-above) |
| Vigenere | ioc-by-length | ioc-by-length | Index of coincidence by key length | attack-ioc-by-length | demo-ioc-by-length (live-above) |
| Vigenere | column-frequency | frequency-analysis | Letter frequency analysis | attack-column-frequency | demo-column-frequency (live-below) |
| Vigenere | known-plaintext | known-plaintext | Known plaintext | attack-known-plaintext | demo-known-plaintext (live-below) |
| Vigenere | brute-force | brute-force-keys | Brute force over keys | attack-brute-force | demo-brute-force (live-below-limited) |
| Vigenere | key-reuse | key-reuse | Key reuse | attack-key-reuse | none (text-only) |
| AES | square-4 | square-balanced-sums | Square attack on balanced sums | attack-square-4 | demo-square-4 (live-below) |
| AES | full-key | full-key-recovery | Full key recovery | attack-full-key | none (text-only) |
| AES | timing-cache | table-timing | Table-lookup timing | attack-timing-cache | none (simulated-below) |

## Task Commits

Each task was committed atomically:

1. **Task 1: Technique field, row anchors and tests for the attack map** - `3150f75` (feat)
2. **Task 2: Technique objects on the nine existing rows, with engine test** - `5df846f` (feat)
3. **Task 3: Hash readers accept the anchors, demo blocks and anchor tests** - `de379bc` (feat)

**Plan metadata:** recorded by the orchestrator's docs commit after this summary.

## Files Created/Modified
- `app/attacks/types.ts` - adds `AttackTechnique` and the required `technique` field on `AttackMapRow`
- `app/ui/attacks/AttackMap.tsx` - row anchor on each `<tr>`; helpers `attackAnchor`, `demoAnchor`, `attackMapAnchorIds`; wrapper `DemoAnchor`
- `app/algorithms/vigenere/attack-map.ts` - technique objects on the six rows
- `app/algorithms/aes/attack-map.ts` - technique objects on the three rows
- `app/algorithms/vigenere/page.tsx` - `HASH_IDS` allowlist for the hash reader and scroll target; demo blocks around the leak section and the attack runner
- `app/algorithms/aes/page.tsx` - `HASH_IDS` allowlist for the hash reader and scroll target; section-in-view unchanged
- `app/algorithms/aes/ui/AesAttacks.tsx` - `demo-square-4` id on the existing `aes-attacks__view` container
- `tests/ui/attack-map.test.tsx` - three added tests for row anchors (existing assertions unchanged)
- `tests/engine/attack-map-technique.test.ts` - new: technique presence, one name per id, Open Item 5 ids and names, unchanged cause and feasibility, type-level check
- `tests/ui/anchors.test.tsx` - new: row and demo anchors in the rendered pages, allowlist parsing with a share fragment, section links, scrolling to `#attack-kasiski` and `#attack-square-4`

## Checks run

| Check | Command | Exit |
|-------|---------|------|
| Typecheck (app and engine) | `npm run typecheck` | 0 |
| Lint (no errors; 35 warnings repo-wide, 2 in files this plan touched, both pre-existing) | `npm run lint` | 0 |
| Format | `npm run format:check` | 0 |
| Engine project, whole (766 tests) | `npx vitest run --project engine` | 0 |
| UI project, whole (671 tests, 49 files) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 |
| Targeted UI tests | `tests/ui/anchors.test.tsx`, `tests/ui/attack-map.test.tsx` (20 tests) | 0 |
| Targeted engine test | `tests/engine/attack-map-technique.test.ts` (6 tests) | 0 |
| Build | `npm run build` | 0 |
| E2E (share, layout, aes, attack, routes; 54 tests) | `CHROME_EXE=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npx playwright test e2e/share.spec.ts e2e/layout.spec.ts e2e/aes.spec.ts e2e/attack.spec.ts e2e/routes.spec.ts` | 0 |

The pre-rendered HTML was checked directly: `build/client/ciphers/vigenere.html` holds all six Vigenere row anchors and the five Vigenere demo anchors, and `build/client/ciphers/aes.html` holds the three AES row anchors and `demo-square-4`.

## Decisions Made
- Technique ids and names: taken from plan task 2 and UI-SPEC Open Item 5. RESEARCH Q4 had proposed `repeat-distances` for the Kasiski row. The plan's `kasiski` id was used, because the plan and Open Item 5 both name it.
- Cause and feasibility are not merged across pages. Each row keeps its own values (C53).
- Demo anchors are blocks that replace their child one for one. An empty sibling `div` would have added a 16px flex gap to `.page-section`, so the layout would have moved. The check was made against the `.page-section` rule in `app/algorithms/vigenere/page.css`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Demo anchors wrap shared components, not only page markup**
- **Found during:** Task 3
- **Issue:** The Vigenere leak charts come from the shared `LeakSection`, and the Vigenere attack modes come from the shared `AttackRunner`. Neither takes an id, and the plan does not list either file. A mode's controls are rendered only while that mode is selected, so a wrapper around them would be missing from the pre-rendered HTML.
- **Fix:** `DemoAnchor` wraps the whole `LeakSection` with `demo-kasiski` and `demo-ioc-by-length`, and the whole `AttackRunner` with `demo-column-frequency`, `demo-known-plaintext` and `demo-brute-force`. The three runner anchors all point at the same runner, because one component serves all three modes. The shared components are not edited.
- **Files modified:** `app/algorithms/vigenere/page.tsx`, `app/ui/attacks/AttackMap.tsx`
- **Commit:** `de379bc`

**2. [Rule 3 - Blocking] One file outside the plan's list**
- **Found during:** Task 3
- **Issue:** The AES square-attack runner is rendered inside `app/algorithms/aes/ui/AesAttacks.tsx`, not in `app/algorithms/aes/page.tsx`.
- **Fix:** A single `id={demoAnchor("square-4")}` on the existing `aes-attacks__view` container. No other change.
- **Files modified:** `app/algorithms/aes/ui/AesAttacks.tsx`
- **Commit:** `de379bc`

**3. [Rule 2 - Missing test coverage] Demo-anchor test moved**
- **Found during:** Task 1
- **Issue:** Task 1 behaviour test 3 asked that `AttackMap` place `demo-<rowId>` on a wrapper. `AttackMap` renders only the row table. The demo containers belong to the pages, so the test was moved to the page-level anchor tests.
- **Fix:** Row anchors are tested in `tests/ui/attack-map.test.tsx`. Demo anchors, in the rendered page, are tested in `tests/ui/anchors.test.tsx`.
- **Commit:** `3150f75` (row tests), `de379bc` (demo tests)

### Process notes (not code deviations)

- **Intermediate typecheck:** Task 1 made `technique` required before the nine rows had it, so `npm run typecheck` failed at commit `3150f75`. Task 2 (`5df846f`) fixed it. Only the middle commit is affected.
- **Plan-head ledger:** the `gsd-plan-head-before-03-06` ledger was written after the first task commit, not before it. Its value is the base commit `bf5fc7cec86b312893a8ce26c6ae0204a4393f4a`, which the worktree check confirmed. The measured count of 3 commits is taken from that base.
- **Dependencies:** `npm ci --prefer-offline` and `npm run typegen` were run once in this worktree. No package was added, removed or upgraded.

## Issues Encountered
- The Vigenere attack map renders after hydration, so the new tests wait for the last row anchor before they query the DOM.
- Lint reports 35 warnings across the repo. Two of them are in files this plan touched (`react(set-state-in-effect)` in the scroll effects of the Vigenere and AES pages). Both effects predate this plan and were not changed.

## Known Stubs
None. Every anchor and technique in this plan is wired to real rows.

## Threat Flags
None. Hash handling reads only ids from the allowlist, as the plan's threat T-03-10 requires. No package was added (T-03-SC).

## Not done / still open
- SITE-03 is only partly delivered. The attack index that groups rows by technique id (plan 03-31) does not exist yet, so the technique data has no consumer.
- The Caesar, affine, Atbash and substitution rows have no technique objects yet. Their plans (03-08, 03-14, 03-16, 03-25) add them and must use the ids listed above.
- `sectionInView` in the AES page is not exported, so the section-navigation rule is checked through the navigation links' `href` values, not by calling the function directly.

## Self-Check: PASSED

Each created file exists at its path, and each task commit (`3150f75`, `5df846f`, `de379bc`) is an ancestor of HEAD.
