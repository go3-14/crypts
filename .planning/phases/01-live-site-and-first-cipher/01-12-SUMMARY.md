---
phase: 01-live-site-and-first-cipher
plan: 12
subsystem: infra
tags: [postbuild, csp, github-pages, playwright, axe, smoke-test, github-actions, base-ui, accessibility]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Catalogue, routes, theme switch and the Vigenere page (01-01 to 01-11)"
provides:
  - "scripts/postbuild.mjs: SPA fallback to 404.html, flattened artifact, both URL forms for each cipher page, per-page CSP meta with inline script hashes, .nojekyll"
  - "npm run build chains the post-build step after react-router build"
  - "scripts/smoke-live.mjs: post-deploy HTTP smoke test that takes any base URL"
  - ".github/workflows/pages.yml: test on pull request and master, deploy from master only"
  - "Playwright suite of 24 tests in e2e/ run against the built artifact (routes, theme, privacy and CSP, accessibility, attacks, layout, smoke)"
  - "README.md at the repository root"
affects: [phase-02 algorithm pages (they inherit the CSP, the post-build step and the e2e harness), /gsd-ship, post-deploy checks]

# Actuals (#2632): chars/4 over the final content of the files this plan changed
actuals:
  tokens: 14894
  tasks: 3
  commits: 8

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Per-page CSP meta: hashes of every inline script in each HTML file, computed after flattening, re-read and verified after write"
    - "Base UI CSPProvider with disableStyleElements under a policy with no inline style elements"
    - "E2E waits on visible state or applied computed style, never on fixed sleeps"

key-files:
  created:
    - scripts/postbuild.mjs
    - scripts/smoke-live.mjs
    - .github/workflows/pages.yml
    - e2e/routes.spec.ts
    - e2e/theme.spec.ts
    - e2e/privacy-csp.spec.ts
    - e2e/a11y.spec.ts
    - e2e/attack.spec.ts
    - e2e/layout.spec.ts
    - e2e/smoke.spec.ts
    - README.md
  modified:
    - package.json
    - app/root.tsx
    - app/ui/input/InputPanel.tsx
    - app/algorithms/vigenere/leak/ColumnHistograms.tsx

# Key decisions
key-decisions:
  - "The post-build step is chained in the build script, so CI and the deploy job build the same flattened artifact"
  - "CSP keeps script-src to 'self' plus per-page hashes; no unsafe-inline or unsafe-eval in script-src. Base UI's injected style element is removed at the source (disableStyleElements) rather than allowed"
  - "The post-build step re-reads each written file and fails if any inline script lacks a hash in the policy it carries"
  - "smoke-live.mjs has no default address: the base URL is an argument, so no deployment address is written into the repository"
  - "The test job is one job, as the plan specifies. Its steps run in sequence; the parallel-job split was not made"

patterns-established:
  - "A static server mimics GitHub Pages (404 status with 404.html) for local e2e runs and CSP checks"
  - "Accessibility checks run axe with wcag2a, wcag2aa and wcag21aa on four page kinds in light and dark themes"

# Requirement IDs copied from the plan frontmatter. This plan did not edit REQUIREMENTS.md, so the orchestrator's ready-ids gate must mark them.
requirements-completed: []
requirements: [SITE-01, SITE-05, SITE-07, PAGE-07, ATTK-04]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "npm run build writes a flattened artifact with 404.html, both URL forms for each cipher page, .nojekyll and no crypts directory"
    requirement: "SITE-07"
    verification:
      - kind: command
        ref: "npm run build && test -f build/client/404.html && test -f build/client/ciphers/vigenere.html && test -f build/client/.nojekyll && test ! -d build/client/crypts"
        status: pass
    human_judgment: false
  - id: D2
    description: "postbuild fails on a missing charset meta, an existing policy, and an unhashed inline script; writes one policy per HTML file"
    requirement: "ATTK-04"
    verification:
      - kind: command
        ref: "node scripts/postbuild.mjs <synthetic dir> (missing charset exits 1; second run exits 1; synthetic page exits 0 with one hash and src scripts skipped)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The smoke script checks the home heading and summary, both Vigenere URL forms, the 404, the first JavaScript asset and the CSP tag; exits non-zero on failure"
    requirement: "SITE-07"
    verification:
      - kind: e2e
        ref: "e2e/smoke.spec.ts#smoke: scripts/smoke-live.mjs passes against the local artifact server"
        status: pass
    human_judgment: false
  - id: D4
    description: "The Pages workflow runs on pull requests and master, deploys only from master with pages and id-token write on the deploy job, and references no secret"
    requirement: "SITE-01"
    verification:
      - kind: other
        ref: "YAML parses; permissions and deploy condition reviewed by reading the file. Not run on GitHub."
        status: pass
    human_judgment: true
    rationale: "The workflow has not run on GitHub. The first pull request and the first master push must confirm it, and the repository's Pages source must be set to GitHub Actions."
  - id: D5
    description: "Home lists 42 rows, the Vigenere row reads Open, and both Vigenere URL forms and the unknown and empty slugs behave as specified"
    requirement: "SITE-01"
    verification:
      - kind: e2e
        ref: "e2e/routes.spec.ts#SITE-01 and SITE-07 tests"
        status: pass
    human_judgment: false
  - id: D6
    description: "Dark default background rgb(15, 15, 17); Light stored and kept after reload; System removes data-theme"
    requirement: "SITE-05"
    verification:
      - kind: e2e
        ref: "e2e/theme.spec.ts#SITE-05 theme choice tests"
        status: pass
    human_judgment: false
  - id: D7
    description: "No request leaves the base origin while the pages load and the text and key are typed; no CSP console message; every catalogue page and the popups open with no policy violation"
    requirement: "SITE-05"
    verification:
      - kind: e2e
        ref: "e2e/privacy-csp.spec.ts (three tests)"
        status: pass
    human_judgment: false
  - id: D8
    description: "axe finds no violation of any impact on the home, Vigenere, planned and 404 pages in light and dark; the section navigation is reached by Tab"
    requirement: "PAGE-07"
    verification:
      - kind: e2e
        ref: "e2e/a11y.spec.ts (eight axe tests and the Tab test)"
        status: pass
    human_judgment: false
  - id: D9
    description: "Ciphertext-only finishes with CIPHER first; five-letter brute force shows progress, steps during the run, cancels, cancels on input change and falls back without Worker"
    requirement: "ATTK-04"
    verification:
      - kind: e2e
        ref: "e2e/attack.spec.ts (three tests)"
        status: pass
    human_judgment: false
  - id: D10
    description: "At 320px the Vigenere page has no sideways scroll and the formula panel scrolls inside its own box"
    requirement: "PAGE-07"
    verification:
      - kind: e2e
        ref: "e2e/layout.spec.ts#layout at 320px"
        status: pass
    human_judgment: true
    rationale: "Measured in Chromium only. Visual quality of the 320px page was checked by screenshot at 1280px only in this plan."

# Metrics
duration: "not recorded (the plan start time was not captured)"
completed: 2026-12-23
status: complete
commits: 8
plan_head_before: 4af9c99dbbb417e228e8fc52cd98c4a45f919932
plan_head_after: 7e2e0936c6b6cf23b6ad3be9f3b4df4e8fa443ab
---

# Phase 1 Plan 12: Live Site, Post-Build and End-to-End Summary

**Post-build step with per-page CSP hashes and flattened paths, a Pages workflow that tests every pull request and deploys only from master, and 24 end-to-end tests on the built artifact that pass three runs in a row**

## Performance

- **Duration:** not recorded
- **Tasks:** 3 of 3 from the plan, plus the extra requirements (accessibility fixes, README, CSP fix, CI cache)
- **Commits:** 8 production commits (measured from plan_head_before to HEAD)

## Accomplishments

- `scripts/postbuild.mjs` copies the SPA fallback to `404.html` before flattening, moves the nested `crypts/` directory to the root, writes `ciphers/<slug>.html` beside each `ciphers/<slug>/index.html` (42 pages), hashes every inline script per HTML file into one Content-Security-Policy meta tag after the charset tag, re-reads each file to check every hash, and writes `.nojekyll`. `npm run build` chains it.
- The policy is `default-src 'none'; script-src 'self' <hashes>; style-src-elem 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'`.
- `scripts/smoke-live.mjs <base-url>` runs six checks with Node built-ins and fetch, prints PASS or FAIL per check, and exits 1 on any failure. Against the local artifact server all six pass.
- `.github/workflows/pages.yml`: top-level `contents: read`; the test job installs Chromium with a browser cache keyed on the lockfile and runs typegen, typecheck, lint, unit tests, build and test:e2e; the deploy job runs only on push to master, needs the test job, and holds the only `pages: write` and `id-token: write`. The Pages concurrency group does not cancel a run on master. No secret is referenced.
- Seven spec files in `e2e/` (24 tests) run against the built site through `serve-built.mjs`.
- `README.md` at the root covers what Crypts is, the teaching-only status, how to run it, the test commands, the folder layout and the two Gutenberg sources.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Typegen | `npm run typegen` | exit 0 |
| Type check | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, 9 warnings, all from earlier plans (accepted jsx-a11y and react-compiler notes) |
| Format | `npm run format:check` | exit 0 |
| Unit and browser tests | `CHROME_EXE=/usr/bin/chromium npm test` | 23 files, 245 passed |
| Build | `npm run build` | exit 0; postbuild reports 86 HTML files, 42 cipher alias pages |
| Smoke against local server | `node scripts/smoke-live.mjs http://127.0.0.1:4173/crypts/` | 6 of 6 PASS, exit 0 |
| End-to-end run 1 | `CHROME_EXE=/usr/bin/chromium npm run test:e2e` | 24 passed, Playwright 13.0 s (wall 13.6 s) |
| End-to-end run 2 | same | 24 passed, Playwright 12.8 s (wall 13.5 s) |
| End-to-end run 3 | same | 24 passed, Playwright 13.0 s (wall 13.7 s) |
| Layout repeat | `--repeat-each=16 --workers=4` on layout.spec.ts | 16 of 16 passed after the fix |
| Em dash scan | grep over app, scripts, e2e, tests, .github and README.md | none |
| Personal paths scan | grep over the committed files | none |

Accessibility, measured with axe-core and all impacts reported: zero violations on the home, Vigenere, planned (Caesar) and 404 pages in light and dark, after the two component fixes below. The axe test itself fails on serious or critical violations, as the plan specifies.

Console check: the 42 catalogue pages and the popups (example list, speed list, keyboard dialog, replace-input dialog) produce no Content Security Policy message or page error. The only console message is the browser's own 404 log line for the deliberately unknown address.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Base UI inline style blocked by the policy**
- **Found during:** checking the popups under the final policy (extra requirement).
- **Issue:** opening the speed list made Base UI insert a `<style>` element to hide scrollbars inside the popup. The policy (`style-src-elem 'self'`) blocks it and logs a CSP violation.
- **Fix:** `app/root.tsx` wraps the app in `CSPProvider` with `disableStyleElements`. Base UI then skips that one style element. Popups and dialogs still open; only the scrollbar styling inside them is lost. `script-src` is unchanged.
- **Files modified:** app/root.tsx (not in files_modified; needed for the policy to hold)
- **Commit:** 53c7945

**2. [Rule 1 - Bug] Accessibility: unnamed controls (axe critical)**
- **Found during:** axe run on the Vigenere page (extra requirement 1).
- **Issue:** the example select trigger had no accessible name (`button-name`), and each histogram key-letter slider thumb had no name (`label`).
- **Fix:** the trigger gets `aria-label="Example"`; the slider thumbs get the name "Key letter", as the Transport slider already does.
- **Files modified:** app/ui/input/InputPanel.tsx, app/algorithms/vigenere/leak/ColumnHistograms.tsx
- **Commit:** adb35e7

**3. [Rule 1 - Bug] Flaky layout measurement**
- **Found during:** the first full run (1 failure in 3 runs).
- **Issue:** the attack map table arrives in a lazy chunk. Until its stylesheet applies it is unstyled and measures 772px wide at 320px, so the page-width check sometimes read the wrong state. The final state is correct (320px) in every run.
- **Fix:** the test waits until the table's phone rule has applied (`display: block`) before measuring. Repeated 16 times with four workers: 16 of 16 pass.
- **Commit:** 7e2e093
- **Not fixed (observation):** for a moment after the lazy part of the page renders, an unstyled attack table can be wider than the phone screen. A user on a slow connection may see that flash. It is a stylesheet-timing issue in the lazy page, outside this plan's files.

### Design choices

- **Single test job.** The plan names one `test` job containing typegen, typecheck, lint, test, build and test:e2e. That job keeps those steps in sequence and is not split into parallel jobs. The browser cache and the lockfile key are in place. Splitting would be a small follow-up if pull request time matters.
- **Lint and format scripts include e2e** (as the plan says). tsconfig already includes e2e, so the type check covers the specs.
- **smoke-live.mjs takes the base URL as an argument** and has no default address. The live URL is not written into any file.
- **Test title wording:** the axe tests are named by page kind and theme, and the Vigenere URL test names both addresses.

### Extra files (listed as the brief allows)

- `README.md` (extra requirement 4).

**Total deviations:** 3 auto-fixed (1 missing critical, 2 bugs), plus the design choices above. **Impact:** the policy now blocks everything it should and nothing it needs; the test suite is deterministic in three full runs; the live site is not yet deployed or checked.

## Stub Tracking

No stubs. No `.planning/WINDOWS.md` entries were added, and WINDOWS.md was not edited.

## Requirement Notes

- SITE-01, SITE-05, SITE-07, PAGE-07 and ATTK-04 are listed in the frontmatter. `requirements-completed` is empty: the ready-ids gate and `requirements mark-complete` write REQUIREMENTS.md, which this run did not touch. The orchestrator marks these IDs.
- STATE.md, state.json, ROADMAP.md, WINDOWS.md and REQUIREMENTS.md were not edited.

## Known Issues Not Fixed

- Brief flash of an unstyled attack table on the Vigenere page at narrow widths (see deviation 3).
- Scrollbar hiding inside open popups is lost under the policy (cosmetic; see deviation 1).
- `npm test` without `CHROME_EXE` fails in this environment because Playwright's own browser is not downloaded. With `CHROME_EXE` set the suite passes.
- Not yet run: the workflow on GitHub, the Pages source setting, and `node scripts/smoke-live.mjs <live URL>`. These need a push and a deployment, which were not done in this run.

## Threat Flags

None new. The workflow adds no endpoint, secret or write permission beyond the deploy job's Pages scope. The policy is stricter than before (no inline style element).

## Self-Check

- Files: the created and modified files above exist at HEAD 7e2e093.
- Commits: eb2aa58, adb35e7, c2f5936, 2a987ec, 0b4d345, 53c7945, a5379ae, 7e2e093 are on branch worktree-agent-ace734d7828fbe66b.
- Tests: unit 245 passed; end-to-end 24 passed in three consecutive runs.
- Policy: no em dashes in the files written; no personal details or local paths in committed files.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
