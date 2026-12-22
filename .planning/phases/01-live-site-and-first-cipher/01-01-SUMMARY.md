---
phase: 01-live-site-and-first-cipher
plan: 01
subsystem: infra
tags: [react-router, vite, typescript, vitest, playwright, oxlint, fast-check, vigenere, pre-render]

# Dependency graph
requires: []
provides:
  - "Pinned Phase 1 package set with package-lock.json and min-release-age=7 guard"
  - "React Router framework-mode skeleton with basename /crypts/ and pre-render of /ciphers/vigenere"
  - "Pure Vigenère engine: encrypt, decrypt, checkKey, lettersOf and the input length limits"
  - "Vitest engine project, Playwright config, static serve script and type-aware Oxlint rule that keeps React out of the engine"
affects: [01-02, 01-03, 01-04, 01-05, 01-06, 01-08, 01-10, 01-12]

# Actuals (#2632): chars/4 over files changed in this plan (authored files 4473 plus lockfile 30868)
actuals:
  tokens: 35340
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: [react-router 8.5.4, vite 8.4.4, typescript 7.0.2, react 19.3.1, vitest 5.1.2, playwright 1.66.0, fast-check 4.11.0, oxlint 1.98.0, oxlint-tsgolint 7.0.2009, base-ui 1.9.0, zustand 5.1.0, d3-scale 4.0.3, d3-array 3.2.5, d3-shape 3.2.1, katex 0.19.1]
  patterns: [framework-mode pre-render under basename, lint-enforced engine import rule, pass-through key rule, single transform for encrypt and decrypt]

key-files:
  created:
    - package.json
    - package-lock.json
    - .npmrc
    - .nvmrc
    - .gitignore
    - tsconfig.json
    - tsconfig.engine.json
    - react-router.config.ts
    - vite.config.ts
    - vitest.config.ts
    - playwright.config.ts
    - .oxlintrc.json
    - scripts/serve-built.mjs
    - app/root.tsx
    - app/routes.ts
    - app/routes/cipher.tsx
    - app/routes/not-found.tsx
    - app/engine/vigenere.ts
    - app/engine/limits.ts
    - tests/engine/vigenere.test.ts
    - tests/engine/vigenere.property.test.ts
  modified: []

# Key decisions
key-decisions:
  - "Install every Phase 1 package from one package.json with exact pins and one npm install, rather than several save commands"
  - "fast-check kept at ~4.11.0 because min-release-age=7 excludes every 5.x release"
  - "@types/d3-scale, @types/d3-array and @types/d3-shape pinned to the highest in-major versions at install time (4.0.9, 3.2.2, 3.2.0)"
  - "encrypt and decrypt share one transform; direction 1 encrypts and -1 decrypts"
  - "Key folding happens inside the engine, so encrypt and decrypt accept lower case keys"
  - "Engine returns key error codes only; the page maps them to copy in plan 01-10"

patterns-established:
  - "Pass-through rule: code points that are not ASCII A to Z are copied unchanged and do not advance the key index"
  - "ASCII-only case folding by code unit arithmetic, never String.prototype.toUpperCase"
  - "Length limits live only in app/engine/limits.ts"
  - "Engine files may not import react, react-dom, react-router, or paths under ui/ or routes/ (Oxlint no-restricted-imports)"
  - "Pre-rendered routes come from the prerender list in react-router.config.ts"

# Requirement IDs copied verbatim from the plan frontmatter (see Next Phase Readiness: all three are shared, so the ready-ids gate blocks them)
requirements-completed: [SITE-07, POLY-01, PAGE-04]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Every Phase 1 package is pinned and locked, and the build pre-renders /ciphers/vigenere with the published ciphertext"
    requirement: "SITE-07"
    verification:
      - kind: integration
        ref: "npm run typegen && npm run build && grep -c LXFOPVEFRNHR build/client/crypts/ciphers/vigenere/index.html"
        status: pass
    human_judgment: false
  - id: D2
    description: "Vigenère encrypt, decrypt and checkKey match the published vector and the key rules"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Round-trip and pass-through properties hold over random text and keys"
    requirement: "POLY-01"
    verification:
      - kind: unit
        ref: "tests/engine/vigenere.property.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "Oxlint type-aware rule rejects a React import in app/engine"
    requirement: "PAGE-04"
    verification:
      - kind: other
        ref: "npx oxlint --type-aware --config .oxlintrc.json app (planted app/engine/lint-probe.ts, exit 1, then removed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The static serve script serves the built tree under /crypts/ and returns 404 for unknown paths"
    requirement: "SITE-07"
    verification:
      - kind: other
        ref: "node scripts/serve-built.mjs build/client 4199 with curl checks (200 for /crypts/, 404 for unknown paths)"
        status: pass
    human_judgment: false

# Metrics
duration: approximately 10 min (start time was not recorded at plan start)
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: e4b07952a223141cda438c26f0bea9eb6c6e7697
plan_head_after: cb2d5979708bea55dff6357e2b15de71f0540765
---

# Phase 1 Plan 01: Walking Skeleton, Pinned Packages and Vigenère Engine Summary

**Pinned Phase 1 toolchain (React Router 8.5.4, TypeScript 7.0.2, Vite 8.4.4) with a pre-rendered Vigenère page showing LXFOPVEFRNHR, plus a tested engine with key rules, decryption and a lint rule that keeps React out of it**

## Performance

- **Duration:** approximately 10 min (start time was not recorded at plan start)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 21 created, 0 pre-existing files modified (`.planning/WINDOWS.md` also gained one stub entry)

## Accomplishments

- Every Phase 1 runtime and dev package is pinned exactly in package.json and locked in package-lock.json. `min-release-age=7` is committed in `.npmrc`, Node 26 is pinned in `.nvmrc`, and npm audit reports 0 vulnerabilities.
- `npm run build` pre-renders `/ciphers/vigenere` to `build/client/crypts/ciphers/vigenere/index.html`, and that page contains the ciphertext `LXFOPVEFRNHR` produced by the engine.
- The Vigenère engine encrypts and decrypts A to Z only. Spaces, punctuation, digits and accented letters pass through unchanged and do not advance the key. Lower case ASCII is folded to capitals without `toUpperCase`.
- `checkKey` returns the `empty`, `invalid-char` and `too-long` codes and accepts 1 to 64 letters. Input limits are constants in `app/engine/limits.ts`.
- Oxlint with type-aware rules rejects a planted `react` import in `app/engine`, which shows the engine import rule works.
- Test configuration is in place: a Vitest `engine` project (22 tests passing), a `ui` project, a Playwright config and a static serve script for the built site under `/crypts/`.

## Task Commits

Each task was committed atomically:

1. **Task 1: Walking skeleton, install all Phase 1 packages and show the worked example** - `79d592d` (chore)
2. **Task 2: Test, lint and browser configuration for every later plan** - `b6b9f3b` (chore)
3. **Task 3: Engine key rules, decryption, length limits and the engine test suite** - `cb2d597` (feat)

**Plan metadata:** recorded in the docs commit that adds this file. The hash is not known while the file is written.

_Measured commit count (ledger e4b07952a223141cda438c26f0bea9eb6c6e7697): 3 task commits._

## Files Created/Modified

- `package.json`, `package-lock.json` - Pinned dependency set and lockfile
- `.npmrc`, `.nvmrc` - `min-release-age=7` and Node 26
- `.gitignore` - Excludes node_modules, build, .react-router, test-results, playwright-report, coverage
- `tsconfig.json`, `tsconfig.engine.json` - App typecheck and engine typecheck (lib ES2024, no browser types)
- `react-router.config.ts` - `ssr: false`, `basename: "/crypts/"`, prerender of `/ciphers/vigenere`
- `vite.config.ts` - `base: "/crypts/"`, `worker.format: "es"`, `assetsInlineLimit: 0`
- `vitest.config.ts` - Projects `engine` (node) and `ui` (Chromium, `CHROME_EXE` optional)
- `playwright.config.ts` - End-to-end config against the built site on port 4173
- `.oxlintrc.json` - Type-aware rules and the `no-restricted-imports` rule for engine paths
- `scripts/serve-built.mjs` - Node built-in static server for `build/client` under `/crypts/`
- `app/root.tsx` - Layout with lang, charSet, viewport, a data-URL favicon and the title "Crypts"
- `app/routes.ts` - `ciphers/:slug` route and the catch-all
- `app/routes/cipher.tsx` - Renders the Vigenère title and ciphertext for `vigenere`, placeholder otherwise
- `app/routes/not-found.tsx` - "No page at this address" with a link back
- `app/engine/vigenere.ts` - `encrypt`, `decrypt`, `checkKey`, `lettersOf`, `KeyError`, `KeyCheck`
- `app/engine/limits.ts` - `KEY_MAX_LETTERS` 64, `PLAYER_CHAR_LIMIT` 400, `ANALYSIS_CHAR_LIMIT` 4000
- `tests/engine/vigenere.test.ts` - Published vectors, pass-through, key codes, length boundaries
- `tests/engine/vigenere.property.test.ts` - Round-trip and shape properties with fast-check
- `.planning/WINDOWS.md` - One `stub` entry for the placeholder text in `app/routes/cipher.tsx` (created by the ledger command)

## Resolved Versions (from package-lock.json)

Runtime: @base-ui/react 1.9.0, @fontsource-variable/inter 5.3.2, @fontsource-variable/jetbrains-mono 5.3.1, @material-symbols/svg-400 0.51.0, @react-router/node 8.5.4, d3-array 3.2.5, d3-scale 4.0.3, d3-shape 3.2.1, isbot 5.2.5, katex 0.19.1, react 19.3.1, react-dom 19.3.1, react-router 8.5.4, zustand 5.1.0

Dev: @axe-core/playwright 4.14.1, @fast-check/vitest 0.6.2, @playwright/test 1.66.0, @react-router/dev 8.5.4, @types/d3-array 3.2.2, @types/d3-scale 4.0.9, @types/d3-shape 3.2.0, @types/node 26.6.12, @types/react 19.3.4, @types/react-dom 19.3.0, @vitejs/plugin-react 6.3.1, @vitest/browser-playwright 5.1.2, fast-check 4.11.0, oxlint 1.98.0, oxlint-tsgolint 7.0.2009, playwright 1.66.0, prettier 3.10.3, typescript 7.0.2, vite 8.4.4, vitest 5.1.2, vitest-browser-react 2.3.0

## Decisions Made

- **One install, not several.** The plan asked for one install command. I wrote every pin into package.json first, then ran a single `npm install --fetch-timeout=600000 --fetch-retries=5`. The result is the same pinned set and lockfile.
- **fast-check stays at `~4.11.0`.** `min-release-age=7` excludes every 5.x release (see RESEARCH.md Pitfall 5).
- **Type-package majors resolved to exact versions.** `--save-exact` cannot pin a major, so the `@types/d3-*` entries use the highest version in each major at install time.
- **Shared transform.** `encrypt` and `decrypt` call one function with a direction of 1 or -1. Key validation runs in one place (`shiftsOf`).
- **Engine returns codes, not copy.** `checkKey` returns `{code: "empty"}`, `{code: "invalid-char", char}` or `{code: "too-long", length}`. Plan 01-10 maps these to UI copy.

## Deviations from Plan

### Plan-ordering and install-form adjustments (no change to the outcome)

**1. Typegen ran after the route files, not right after tsconfig.json**
- **Found during:** Task 1, Step 5
- **Issue:** Step 5 asked for `npm run typegen` before `react-router.config.ts` and `app/routes.ts` existed. Typegen reads both, so it cannot run then.
- **Fix:** Ran `npm run typegen` after the route and config files were written, then ran the build (step 13).
- **Files modified:** none beyond the plan's list
- **Verification:** `npm run typegen` exit 0; `npm run build` exit 0
- **Committed in:** 79d592d

**2. Packages installed through one manifest write plus one install**
- **Found during:** Task 1, Step 3
- **Issue:** `npm install --save-exact` cannot pin `fast-check@~4.11.0` (it would save `4.11.0`) and cannot mix runtime and dev in one command.
- **Fix:** Wrote the pinned set into package.json (`fast-check` as `~4.11.0`) and ran one `npm install`.
- **Files modified:** package.json, package-lock.json
- **Verification:** All acceptance greps pass; no excluded package is present (`grep -c` for material-color-utilities, tsx, fflate, valibot, @noble prints 0).
- **Committed in:** 79d592d

**3. Major-only type pins resolved to exact versions**
- **Found during:** Task 1, Step 3
- **Issue:** The plan listed `@types/d3-scale@4`, `@types/d3-array@3` and `@types/d3-shape@3`, which are majors, not exact pins.
- **Fix:** Resolved with `npm view` to the highest in-major version and pinned those: 4.0.9, 3.2.2 and 3.2.0.
- **Files modified:** package.json
- **Verification:** `npm ls` lists the pinned versions in the lockfile.
- **Committed in:** 79d592d

**Total deviations:** 3, none auto-fixed under Rules 1 to 3. **Impact:** none on behaviour or on the list of packages. No scope creep.

## Issues Encountered

- None blocking. The `ui` Vitest project was not run: this plan has no UI tests and the Chromium path is exercised in later plans. `CHROME_EXE` was not needed.
- The serve script maps URLs onto `build/client` as written, so `/crypts/ciphers/vigenere/` returns 404 until the flatten step in plan 01-12 moves the page to `ciphers/vigenere/index.html`. The nested page at `/crypts/crypts/ciphers/vigenere/index.html` returns 200 and contains the ciphertext.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Build and pre-render | `npm run typegen && npm run build && grep -c LXFOPVEFRNHR build/client/crypts/ciphers/vigenere/index.html` | exit 0; count 1 |
| Engine tests | `npx vitest run --project engine` | 2 files, 22 tests passed, exit 0 |
| Lint, clean tree | `npx oxlint --type-aware --config .oxlintrc.json app` | exit 0 |
| Engine typecheck | `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| App typecheck | `npx tsc --noEmit -p tsconfig.json` | exit 0 |
| Lint falsification | planted `import { useState } from "react";` in `app/engine/lint-probe.ts` | exit 1, `error eslint(no-restricted-imports)`; probe removed |
| Pins and config greps | Task 1 acceptance list | all match (fast-check `~4.11.0`, typescript `7.0.2`, react-router `8.5.4`, vite `8.4.4`, basename, ssr, base, format) |
| Limits | `grep -c "= 4000"` and `grep -c "= 400;"` on limits.ts | 1 and 1 |
| Serve script | curl on `/crypts/` (200), unknown paths (404), nested page (200 with ciphertext) | as stated |

## Known Stubs

| File | Line | Stub | Resolved by |
|---|---|---|---|
| `app/routes/cipher.tsx` | 18 | Non-Vigenère slugs render "This page is not built yet." as placeholder text | Plan 01-03 (catalogue-driven rendering) |

The ledger entry is in `.planning/WINDOWS.md` (kind `stub`, phase 01).

## Threat Flags

None. The plan introduces no network endpoints, auth paths or schema changes. Key and text inputs are validated by `checkKey` and the length constants before use.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 01-02 (trace types) can import the engine from `app/engine/vigenere.ts` and the limits from `app/engine/limits.ts`. Its code belongs under `app/trace/` and is covered by `tsconfig.engine.json` and the Oxlint rules.
- Later plans must not change `package.json` dependencies or the lockfile. Every package they need is already installed.
- Requirement IDs SITE-07, POLY-01 and PAGE-04 are shared with plans 01-03, 01-04, 01-06, 01-08, 01-10 and 01-12. The ready-ids gate returns `ready: []` and `blocked: [SITE-07, POLY-01, PAGE-04]`, so none of them is marked complete here. They complete when the last declaring plan finishes.
- The flatten step is not yet in place, so the nested page is reachable only at its nested path. Plan 01-12 adds the flatten step and the `404.html` copy.

## Self-Check

Checked after writing this file.

- Files: all 21 created files and both `.planning` artifacts exist on disk.
- Commits: `79d592d`, `b6b9f3b` and `cb2d597` are ancestors of HEAD.
- Policy: no em dashes and no home-directory paths in this file or in the commit messages.

## Self-Check: PASSED

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
