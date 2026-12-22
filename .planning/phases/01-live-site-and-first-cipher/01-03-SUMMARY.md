---
phase: 01-live-site-and-first-cipher
plan: 03
subsystem: ui
tags: [catalogue, design-tokens, contrast, theme, base-ui, react-router, home-page, material-symbols]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Pinned package set, React Router skeleton with the /crypts/ basename, Vigenere engine and test configuration"
provides:
  - "42-entry catalogue (app/catalogue/catalogue.json) with typed accessors: ENTRIES, FAMILIES, findEntry, groupByFamily, openCount, summaryLine, filterByStatus"
  - "Pre-render list built from the catalogue file: the root path plus /ciphers/<slug> for all 42 slugs"
  - "Generated colour tokens for light and dark (app/ui/tokens.css from app/ui/tokens.source.json) and a contrast test covering every pair in the UI contract"
  - "Theme choice under crypts-theme, applied before first paint by a constant inline script"
  - "Header, Base UI theme switch, home page with a status filter, StatusBadge, TeachingNotice, PlannedPage body and the not-found page"
  - "Material Symbols icons rendered from constant SVG strings (Icon.tsx); no icon font"
affects: [01-04, 01-05, 01-06, 01-07, 01-08, 01-09, 01-10, 01-11, 01-12]

# Actuals (#2632): chars/4 over the final content of the 21 files changed by this plan
actuals:
  tokens: 12044
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Catalogue JSON is the single source for routes, the home list, the pre-render list and status"
    - "Generated CSS custom properties per theme with data-theme and prefers-color-scheme rules"
    - "Constant HTML insertion only: theme script and icon SVG strings are the only dangerouslySetInnerHTML uses"
    - "Base UI ToggleGroup in single-select mode, controlled by local React state"

key-files:
  created:
    - app/catalogue/types.ts
    - app/catalogue/catalogue.json
    - app/catalogue/catalogue.ts
    - app/ui/tokens.source.json
    - app/ui/tokens.css
    - scripts/build-tokens.mjs
    - app/ui/theme.ts
    - app/ui/Icon.tsx
    - app/ui/ThemeSwitch.tsx
    - app/ui/StatusBadge.tsx
    - app/ui/TeachingNotice.tsx
    - app/ui/planned/PlannedPage.tsx
    - app/routes/home.tsx
    - tests/engine/catalogue.test.ts
    - tests/engine/contrast.test.ts
  modified:
    - react-router.config.ts
    - app/ui/base.css
    - app/root.tsx
    - app/routes.ts
    - app/routes/not-found.tsx
    - package.json

# Key decisions
key-decisions:
  - "Catalogue slugs are fixed here (costly to change): /ciphers/<slug> with no family in the path"
  - "Contrast pairs are the 59 rows of the UI contract table, expressed as token pairs; the danger token is not listed separately because it has the same values as status-broken"
  - "tokens.css keeps the upper-case hex the source uses, so it is excluded from Prettier with a prettier-ignore comment on each rule"
  - "Theme state starts as System on the first render; the stored choice is read in an effect after mount, so server output never depends on localStorage"
  - "Home filter state is local component state and is not written to the URL"
  - "The 404 page uses an article element, because the root layout already provides the main landmark"

# Requirement IDs declared by the plan. SITE-01, SITE-05, PAGE-07 and PAGE-02 are shared with
# plans 01-07, 01-11 and 01-12, so they are not marked complete here (see Next Phase Readiness).
requirements: [SITE-01, SITE-05, PAGE-07, PAGE-02]
requirements-completed: []

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The catalogue holds 42 entries in the stated families, with one available entry, the quantum flags and the topic list"
    requirement: "SITE-01"
    verification:
      - kind: unit
        ref: "tests/engine/catalogue.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every colour pair from the UI contract passes its required ratio in light and dark, with the unrounded ratio and equality passing"
    requirement: "PAGE-07"
    verification:
      - kind: unit
        ref: "tests/engine/contrast.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "The theme choice persists under crypts-theme, applies before first paint and an unknown stored value is treated as System"
    requirement: "SITE-05"
    verification:
      - kind: integration
        ref: "browser smoke on the built site: Dark sets data-theme=dark, localStorage crypts-theme=dark, value kept after reload"
        status: pass
      - kind: unit
        ref: "app/ui/theme.ts parseTheme (boundary: any other value returns system)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Home lists the 42 pages by family, the summary line reads 42 pages in 10 families. 1 open., the Topic filter shows 7 rows and the URL is unchanged"
    requirement: "SITE-01"
    verification:
      - kind: integration
        ref: "browser smoke on the built site (Chromium): 42 rows; Topic gives 7 rows in 4 families with 7 of 42 pages shown; URL unchanged"
        status: pass
    human_judgment: false
  - id: D5
    description: "The status badge shows icon and word, the quantum marker and the as-of date"
    requirement: "PAGE-02"
    verification:
      - kind: other
        ref: "code review of app/ui/StatusBadge.tsx; rendered on home rows in the browser smoke"
        status: pass
    human_judgment: true
    rationale: "Visual weight and placement of the badge in the Label style need a person to look at the rendered page"

# Metrics
duration: approximately 20 min (start time was not recorded at plan start)
completed: 2026-12-23
status: complete
commits: 4
plan_head_before: 8c716cc83eb463e115ffdaf50423bf01064d38aa
plan_head_after: 328b4683ac2f42e0f94969ad2fa11d5d0ec10092
---

# Phase 1 Plan 03: Live Site Shell, Catalogue, Tokens and Home Page Summary

**42-entry catalogue drives a home page with a status filter, a generated light and dark token set that passes every contract contrast pair, and a Base UI theme switch that applies the saved choice before first paint**

## Performance

- **Duration:** approximately 20 min (start time was not recorded at plan start)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files:** 15 created, 6 modified (21 changed in total, counting the package.json scripts)

## Accomplishments

- `app/catalogue/catalogue.json` holds the 42 entries with the family, status, quantum flag, as-of date and availability. Only the Vigenere entry is available, and it alone carries a subtitle. Family counts run 4, 3, 4, 4, 5, 4, 7, 6, 3, 2.
- `app/catalogue/catalogue.ts` provides `ENTRIES`, `FAMILIES`, `findEntry`, `groupByFamily`, `openCount`, `summaryLine` and `filterByStatus`. The 15 catalogue tests cover the counts, unique slugs, the quantum list, the seven topics and the summary wording.
- `react-router.config.ts` reads the catalogue with a synchronous file read and pre-renders `/` and `/ciphers/<slug>` for all 42 slugs.
- `app/ui/tokens.source.json` holds the light and dark values from the UI contract. `scripts/build-tokens.mjs` emits `app/ui/tokens.css` with `:root`, `data-theme` and `prefers-color-scheme` rules. The contrast test covers all 59 contract rows in both themes. Spot checks of the calculation match the contract figures (for example key graphic on inset 4.19:1 light, control border on page 4.50:1 dark).
- The theme switch is a Base UI toggle group labelled Theme with System, Light and Dark. The choice is stored under `crypts-theme`. Only `light` and `dark` set the attribute; any other stored value is treated as System.
- The header (56px, sticky, wordmark and theme switch), the home page (heading, summary line, status filter, 10 family blocks, teaching notice footer), the planned-page body and the 404 page are built and render in the pre-rendered HTML.
- Every icon comes from `@material-symbols/svg-400` through `?raw` imports and is rendered from constant strings. No icon font is loaded.

## Task Commits

Each task was committed atomically:

1. **Task 1: 42-entry catalogue, accessors, tests and pre-render list** - `665cc53` (feat)
2. **Task 2: Colour tokens, base styles, token generator and contrast test** - `aafd2b5` (feat)
3. **Format fix for the earlier files** - `379ce7d` (style). Keeps the generated token CSS under prettier-ignore and imports Node types in the contrast test so the engine typecheck passes.
4. **Task 3: Theme switch, header, home, planned and not-found pages** - `328b468` (feat)

**Plan metadata:** this SUMMARY is committed separately, after these four commits.

_Measured commit count (ledger 8c716cc83eb463e115ffdaf50423bf01064d38aa): 4 commits before this SUMMARY._

## Files Created/Modified

- `app/catalogue/types.ts`, `app/catalogue/catalogue.json`, `app/catalogue/catalogue.ts` - Family list, status and entry types, the 42 entries and the accessors
- `react-router.config.ts` - Pre-render list built from the catalogue file
- `app/ui/tokens.source.json`, `scripts/build-tokens.mjs`, `app/ui/tokens.css` - Light and dark tokens and the generated CSS
- `app/ui/base.css` - Body, focus, reduced-motion and role classes, plus header, badge, row, button, notice and breakpoint styles (all colours are tokens)
- `tests/engine/catalogue.test.ts`, `tests/engine/contrast.test.ts` - Catalogue and contrast tests
- `app/ui/theme.ts` - `THEME_STORAGE_KEY`, `parseTheme`, `THEME_SCRIPT`, `applyTheme`, `readStoredTheme`, `storeTheme`
- `app/ui/Icon.tsx` - Icon component over the constant SVG imports
- `app/ui/ThemeSwitch.tsx`, `app/ui/StatusBadge.tsx`, `app/ui/TeachingNotice.tsx`, `app/ui/planned/PlannedPage.tsx` - Components
- `app/routes/home.tsx` - Home route with the filter, families and footer; exports the `Crypts` meta title
- `app/routes/not-found.tsx` - Not-found copy and link
- `app/root.tsx` - Layout with the theme script after the charset, the two font packages and the token and base styles; header and `main` around the outlet
- `app/routes.ts` - Index route added before `ciphers/:slug` and the catch-all
- `package.json` - Scripts only: `build:tokens`, `typecheck`, `lint`, `test`, `test:engine`, `test:ui`, `format:check`. No dependency changed.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Catalogue tests | `npx vitest run --project engine tests/engine/catalogue.test.ts` | 15 passed, exit 0 |
| Typegen and app typecheck | `npm run typegen && npx tsc -p tsconfig.json --noEmit` | exit 0 |
| Token generation and contrast | `node scripts/build-tokens.mjs && npx vitest run --project engine tests/engine/contrast.test.ts` | 7 passed, exit 0 |
| Engine suite | `npx vitest run --project engine` | 4 files, 44 tests passed, exit 0 |
| Both typechecks | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, one warning (see Issues) |
| Build and pre-render | `npm run build`, then `grep -c "Cryptography, step by step" build/client/crypts/index.html` | build exit 0; count 1 |
| Catalogue counts | `grep -c '"slug"'` / `'"asOf": "2026-12-23"'` / `'"available": true'` / `'"quantum": true'` / `'"status": "topic"'` on catalogue.json | 42 / 42 / 1 / 7 / 7 |
| Token greps | `#0F0F11`, `#FFFFFF` in source; `prefers-color-scheme` once in tokens.css; recovered-tint light and dark in tokens.css | 2, 2, 1, 2, 2 |
| dangerouslySetInnerHTML | `grep -rl dangerouslySetInnerHTML app` | app/root.tsx, app/ui/Icon.tsx only |
| Package scripts | node check of the seven script keys | all present |
| Browser smoke (built site, Chromium at /usr/bin/chromium, served under /crypts/) | scripted check | 42 rows; summary "42 pages in 10 families. 1 open."; Dark sets data-theme=dark and crypts-theme=dark, kept after reload; Topic gives 7 rows in 4 families, "7 of 42 pages shown", URL unchanged; Broken 17 rows; Secure 15 rows; open link /crypts/ciphers/vigenere; dark body background rgb(15, 15, 17); no third-party requests; no console errors |
| Prettier | `npx prettier --check app tests scripts` | Fails on 4 files from plan 01-01 (app/engine/vigenere.ts, tests/engine/vigenere.test.ts, tests/engine/vigenere.property.test.ts, scripts/serve-built.mjs). Every file this plan touches passes |

Not checked: the 404 page in the browser. The serve script returns a bare 404 for unknown paths; the 404.html copy belongs to plan 01-12.

## Decisions Made

- **Contrast pairs.** The test uses the 59 rows of the contract table as token pairs. The contract's danger rows use the same hex as status-broken, so they are covered by the status-broken pairs.
- **Token CSS formatting.** Prettier lowercases hex colours. The acceptance greps need the upper-case values in `tokens.css`, so each generated rule carries a `/* prettier-ignore */` comment.
- **System on first render.** The theme switch starts at System and reads the stored choice in an effect. The inline script has already set the attribute by then, so the first paint is correct without a server read.
- **Home filter.** Local state only. The URL does not change when the filter changes.
- **Layout landmarks.** The root layout provides the `main` element. The 404 content is an `article`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Vite raw-import typing in Icon.tsx**
- **Found during:** Task 3, typecheck
- **Issue:** `?raw` imports have no type declaration under the `types: ["node"]` setting
- **Fix:** Added `/// <reference types="vite/client" />` at the top of `app/ui/Icon.tsx`. The file is in the plan's list, so no other file changed.
- **Files modified:** app/ui/Icon.tsx
- **Commit:** 328b468

**2. [Rule 3 - Blocking] Node types in the engine typecheck**
- **Found during:** Task 3, `npm run typecheck`
- **Issue:** `tsconfig.engine.json` has `types: []`, so the contrast test cannot resolve `node:fs` or `import.meta.url`
- **Fix:** Added `/// <reference types="node" />` to `tests/engine/contrast.test.ts`
- **Files modified:** tests/engine/contrast.test.ts
- **Commit:** 379ce7d

**3. [Rule 2 - Missing critical] Prettier conflicts with the token acceptance criteria**
- **Found during:** Task 3, `npm run format:check`
- **Issue:** Prettier lowercases the hex values in `tokens.css`, which breaks the upper-case grep criteria in the plan. Without a fix the format check could never pass for this file.
- **Fix:** `scripts/build-tokens.mjs` emits `/* prettier-ignore */` before each rule. The values keep the source casing.
- **Files modified:** scripts/build-tokens.mjs, app/ui/tokens.css
- **Commit:** 379ce7d

### Scope notes (not auto-fixed)

- `app/routes/cipher.tsx` is not in this plan's list, so it is unchanged. It still renders the placeholder "This page is not built yet." for non-Vigenere slugs. It also renders its own `main`, which now sits inside the root `main` element and gives two `main` landmarks on /ciphers pages. Plan 01-11 replaces this route, so the nested landmark should be fixed there.
- `PlannedPage` is written and exported, but no route renders it yet, because the route file belongs to plan 01-11.
- The Prettier failures in the four plan 01-01 files are outside this plan's list and were left as they are.

**Total deviations:** 3 auto-fixed (2 blocking, 1 missing critical). **Impact:** none on behaviour or the catalogue. The package set is unchanged.

## Issues Encountered

- **Duplicate title element.** The root layout's static `<title>Crypts</title>` and the home route's `meta` title both render, so the pre-rendered home page has two identical title elements. Both were requested by the plan, so both stay. Removing one is a small follow-up.
- **Theme script position.** React moves the meta, link and title elements that the root layout renders ahead of the script. In the pre-rendered HTML the script therefore sits after the viewport, icon and modulepreload links, not immediately after the charset tag. It is still a synchronous inline script in the head, before the body, so it runs before the first paint.
- **Lint warning.** `react(set-state-in-effect)` in `app/ui/ThemeSwitch.tsx`. The plan specifies the read-in-effect design, so the code keeps it. `npm run lint` exits 0.
- **Pre-existing Prettier failures** in the plan 01-01 files, noted above.

## Known Stubs

| File | Line | Stub | Resolved by |
|---|---|---|---|
| `app/routes/cipher.tsx` | 18 | Non-Vigenere slugs render "This page is not built yet." (unchanged from 01-01; already recorded in `.planning/WINDOWS.md` by plan 01-01) | Plan 01-11 (catalogue-driven page and PlannedPage routing) |

No new stubs were introduced by this plan. The orchestrator should record the existing entry in WINDOWS.md only if it is not already there; this executor did not edit WINDOWS.md.

## Content Flagged for Review

- **Home lead sentence (planner-authored).** The UI contract has no lead copy. The sentence used is: "Each page covers one algorithm: what it is, how it works, what it leaks, and how it breaks."
- **toy-lwe topic status (planner decision).** The UI contract lists six topic entries. `toy-lwe` ("Toy learning with errors") is also marked `topic` in the catalogue, so the Topic filter shows seven rows. Confirm during content review.
- **Planned-page body.** The copy is taken from the contract row "Planned page body".

## Next Phase Readiness

- Plans 01-04 through 01-12 can import `ENTRIES`, `findEntry`, `groupByFamily` and `summaryLine` from `app/catalogue/catalogue.ts`. The route list and the pre-render list now cover all 42 slugs.
- Plan 01-11 owns `app/routes/cipher.tsx`. It should render `PlannedPage` for entries whose `available` is false, and remove the nested `main` element.
- Plan 01-12 owns the 404.html copy and the CSP hashes. The theme script and the `ScrollRestoration` and `Scripts` inline scripts from the framework will need hashes.
- **Requirements.** SITE-01 is also declared by plans 01-11 and 01-12. SITE-05 and PAGE-07 are also declared by 01-07 and 01-12. PAGE-02 is also declared by 01-11. Under the shared-ID gate none of them should be marked complete from this plan alone. This executor did not edit REQUIREMENTS.md. The orchestrator should run the ready-ids gate after the wave merges.
- `.planning/WINDOWS.md` was not edited. No new ledger entries were needed; the cipher.tsx stub is already recorded from plan 01-01.

## Self-Check

- Files: every created file listed above exists on disk in the worktree. The generated `app/ui/tokens.css` matches `node scripts/build-tokens.mjs` output (checked by re-running the script before commit).
- Commits: `665cc53`, `aafd2b5`, `379ce7d` and `328b468` are ancestors of HEAD.
- Policy: no em dashes in any file in this plan, and no home-directory or machine paths in any file or commit message.

## Self-Check: PASSED

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
