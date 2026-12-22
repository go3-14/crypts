# Phase 1: Live Site and First Cipher - Research

**Researched:** 2026-12-23
**Domain:** Static React site (Vite 8, React Router 8 pre-rendering, GitHub Pages under `/crypts/`) with one complete page (Vigenere)
**Confidence:** HIGH for the toolchain, CSP, base path and Vigenere measurements (all run this session). MEDIUM for GitHub Pages behaviour that the docs do not state (extensionless URLs, 404 status). LOW for browsers other than Chromium.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### Hosting and deployment
- Host on GitHub Pages at https://go3-14.github.io/crypts/, deployed by GitHub Actions when a pull request is merged to master. **Reversibility:** costly. Shared links and search results point at this address
- GitHub Pages serves the project from the `/crypts/` base path, so the router, assets, workers, fonts and pre-rendered links must all respect a configurable base path
- GitHub Pages cannot set custom headers, so the content security policy is a meta tag in the page. This overrides the Cloudflare recommendation in research

### Addresses and dependencies
- Algorithm pages live at `/ciphers/<slug>`, such as `/ciphers/vigenere`, with no family in the path. **Reversibility:** costly. Published addresses are a public contract
- Every page is pre-rendered to real HTML so direct loads work
- Main dependencies: Vite, React, React Router (framework mode, `ssr: false`, `prerender`), TypeScript, Base UI, D3 maths modules only, Zustand, KaTeX, Vitest, Playwright, fast-check, Oxlint. **Reversibility:** costly. Every later page builds on them
- Versions follow research/STACK.md. If TypeScript 7 fails with Oxlint or React Router type generation, fall back to TypeScript 6

### Visual identity
- Visitor-facing site name: Crypts
- Interface accent: near-black in the light theme, near-white in the dark theme. No hue is used for buttons, links or active tabs, so all hue belongs to the data roles
- Data roles stay as set in PROJECT.md: plaintext blue, key amber, ciphertext magenta, intermediate grey, recovered green, each with a non-colour cue and shades that pass contrast in both themes

### Decided autonomously
- [Code layout] Q: 'How is the source organised?' → Selected: 'Crypto engine, trace types, analysis, attacks and UI in separate folders with lint-enforced import rules' (moving files is cheap this early)
- [Input] Q: 'How does Vigenère treat characters outside A-Z?' → Selected: 'Encrypt A-Z only; spaces and punctuation pass through unchanged and do not advance the key' (one function to change)
- [Attack] Q: 'How is the key length chosen?' → Selected: 'Show scores for every candidate length and flag multiples, never only the top score' (display logic only)
- [Attack] Q: 'How is randomness handled?' → Selected: 'Seeded generator, so the same input gives the same run' (internal)
- [Player] Q: 'What is the default state and step size?' → Selected: 'Paused, one letter per step' (a default value)
- [Tests] Q: 'How is correctness checked?' → Selected: 'Published or hand-checked examples plus property tests that decrypting an encryption returns the input' (tests can be extended freely)

### Claude's Discretion
- Exact wording, spacing, icons and component structure within the design direction in PROJECT.md

### Deferred Ideas (OUT OF SCOPE)
None. Discussion stayed within phase scope
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SITE-01 | Browse every algorithm by family on the home page, marked secure, legacy or broken, with unfinished pages marked as planned | UI-SPEC Home page (approved); route list and prerender list (Architecture Patterns) |
| SITE-05 | Switch between light and dark themes, following the system setting by default | Verified in scratch build: inline theme script sets `data-theme` and `color-scheme` under the CSP (CSP section) |
| SITE-07 | Open the site at a public address, with every page loading directly from its own URL | GitHub Pages section: flattened artifact, `.nojekyll`, `404.html`; extensionless URL behaviour is an open question |
| PAGE-01 | Sticky section navigation between Overview, How it works, What it leaks, How it breaks | UI-SPEC Algorithm page shell (approved) |
| PAGE-02 | Formula, key and block size, security status with an "as of" date | UI-SPEC Overview (approved); content data file |
| PAGE-03 | Edit input and key with live updates, from a prefilled example that can be reset | UI-SPEC Input and key controls (approved) |
| PAGE-04 | Explanation of why a key or input is invalid | Key rules in UI-SPEC; engine validation (Vigenere section) |
| PAGE-06 | Expand derivations and short notes | UI-SPEC Collapsible notes (approved) |
| PAGE-07 | Recognise each data role by colour and a non-colour cue | UI-SPEC Color and Non-colour cues (approved) |
| PAGE-08 | Notice that implementations are for teaching and not for real use | UI-SPEC Teaching-only notice (approved) |
| PLAY-01 | Play, pause, step, scrub and change speed, by mouse or keyboard | UI-SPEC Step player and Keyboard map (approved); playback timing in UI-SPEC |
| PLAY-02 | Pseudocode line highlighted in sync with state | UI-SPEC pseudocode listing; step ids in the trace (Architecture Patterns) |
| PLAY-03 | Formula with current values and plain explanation per step | UI-SPEC Worked step and explanation templates (approved) |
| ATTK-01 | Attack map with the same columns on every page | UI-SPEC Attack map table (approved) |
| ATTK-02 | Cause separate from demo feasibility | UI-SPEC Attack map table (approved) |
| ATTK-04 | Live attack with progress and cancel, without freezing the page | Worker section: module worker, `terminate()` cancel, measured brute-force speed |
| ATTK-05 | Ranked candidates with scores, not only a single answer | Vigenere section: measured ranking; the displayed score must change (see Open Questions) |
| ATTK-06 | Reliability for the current text length; a too-short example that fails | Vigenere section: measured reliability table and bands; 31-letter example measured |
| POLY-01 | Explore Vigenere: Kasiski, index of coincidence by key length, per-column histograms, known plaintext | Vigenere section: method and measured recovery; UI-SPEC leak section |
</phase_requirements>

## Summary

The Phase 1 toolchain works. In a scratch scaffold, TypeScript 7.0.2, React Router 8.5.4 type generation, Oxlint with type-aware rules, the Vite 8.4.4 build and React Router pre-rendering all run together. Each check was falsified (a planted type error and a planted floating promise both fail), so a passing result is meaningful. **No TypeScript 6 fallback is needed.** Two toolchain facts change the plan: (1) npm 11.20.0 enforces `min-release-age=7`, which makes `fast-check@^5` unresolvable (both 5.0.0 and 5.0.1 were published inside the window), so fast-check must be pinned to 4.11.0; (2) several STACK.md versions are one patch behind what the 7-day rule allows (react-router 8.5.4, not 8.5.5; typescript 7.0.2, not 7.1.2; base-ui 1.9.0, not 1.10.0).

GitHub Pages needs three build-output changes that the planner must include as explicit tasks. The basename makes React Router write pre-rendered pages under `build/client/crypts/`, so the artifact must be flattened. The SPA fallback at `build/client/index.html` should be copied to `404.html` before flattening. A `.nojekyll` file should be written. Under the CSP meta tag, hydration works only with per-page SHA-256 hashes of every inline script, quoted correctly, plus split style directives and no `data:` fonts (Vite inlines small fonts by default, which `font-src 'self'` blocks). All of this was verified in headless Chromium 158 under `/crypts/`.

The Vigenere attack needs a different ranking score from the one UI-SPEC describes. Whole-text chi-squared (the decrypted text scored against English letter frequencies) recovers the full key on only 20 to 67 percent of 300-letter cases. Average bigram log-probability of the decrypted text recovers it on 98 to 100 percent of cases for key lengths 3 to 7 at 300 letters, and it does not favour longer keys because every candidate decrypts the same letters. The suggested-length tolerance should be 0.01. The 31-letter example fails as the UI expects (29 percent at key length 3, 9 percent at key length 4). The UI-SPEC copy "Score (lower is better for chi-squared)" must change, which is an amendment to the approved contract.

**Primary recommendation:** Build the vertical slice on TypeScript 7.0.2 (resolved set in the Standard Stack section), pin fast-check to 4.11.0, add a post-build step that hashes inline scripts, flattens the output and writes `404.html` and `.nojekyll`, use `assetsInlineLimit: 0`, rank Vigenere candidates by bigram log-probability, and set reliability bands from the measured (length, key length) table.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Pre-rendered HTML for every page | Build (static) | CDN / Static host | React Router pre-renders at build time; GitHub Pages only serves files |
| Routing and page shell | Browser / Client | Build (pre-render) | Router renders on the client after hydration; pre-render gives real HTML |
| Vigenere cipher engine | Browser / Client (pure TypeScript module) | n/a | No backend; engine must not import DOM or React (lint rule) |
| Attack runs (key recovery, brute force) | Browser worker | n/a | Module Web Worker keeps the page responsive and is terminable |
| Theme choice | Browser / Client | Build (inline script in head) | `localStorage` plus inline script applies the theme before first paint |
| Content security policy | Static page (meta tag) | Build (generates hashes) | GitHub Pages sets no headers, so the policy lives in each HTML file |
| Deployment | CI (GitHub Actions) | GitHub Pages | Test on pull requests, deploy from master |

## Standard Stack

Rows marked [WARNING] were flagged by the package legitimacy seam (see the audit). Each needs a `checkpoint:human-verify` task before its first install.

### Core (resolved set, installed in the scratch scaffold this session)

| Library | Resolved version | STACK.md version | Purpose | Why Standard |
|---------|------------------|------------------|---------|--------------|
| react, react-dom [WARNING: flagged as suspicious, verify before using.]| 19.3.1 | 19.3.1 | UI | Matches STACK; react-router 8.5.4 requires `>=19.2.7` (verified via `npm view react-router@8.5.5 peerDependencies`) |
| react-router, @react-router/dev, @react-router/node [WARNING: flagged as suspicious, verify before using.]| 8.5.4 (keep identical) | 8.5.5 | Routing and pre-rendering | 8.5.5 is excluded by `min-release-age` (published 2026-12-16T17:30Z) |
| typescript [WARNING: flagged as suspicious, verify before using.]| 7.0.2 | 7.1.2 | Type checking | 7.1.2 is excluded by the age rule (published 2026-12-17). 7.0.2 passes tsc, react-router typegen and type-aware Oxlint |
| vite [WARNING: flagged as suspicious, verify before using.]| 8.4.4 | 8.4.5 | Build | 8.4.5 published 2026-12-21, excluded by the age rule |
| @base-ui/react [WARNING: flagged as suspicious, verify before using.]| 1.9.0 | 1.10.0 | Headless primitives | 1.10.0 published 2026-12-18, excluded |
| oxlint, oxlint-tsgolint [WARNING: flagged as suspicious, verify before using.]| 1.98.0, 7.0.2009 | 1.99.0, 7.1.2000 | Lint incl. type-aware | Type-aware rule confirmed (no-floating-promises fires) |
| zustand [WARNING: flagged as suspicious, verify before using.]| 5.1.0 | 5.1.1 | Player state | 5.1.1 published 2026-12-22, excluded |
| isbot [WARNING: flagged as suspicious, verify before using.]| 5.2.5 | 5.2.6 | Required by RR server entry | 5.2.6 published 2026-12-16T09:51Z, excluded |
| d3-scale, d3-array, d3-shape | 4.0.3, 3.2.5, 3.2.1 | same | Chart maths | Matches STACK |
| katex | 0.19.1 | 0.19.1 | Maths | Matches STACK |
| fflate [WARNING: flagged as suspicious, verify before using.]| 0.8.4 | 0.8.4 | Link compression | Matches STACK |
| valibot [WARNING: flagged as suspicious, verify before using.]| 1.6.0 | 1.6.0 | Validation | Matches STACK |
| @fontsource-variable/inter, @fontsource-variable/jetbrains-mono [WARNING: flagged as suspicious, verify before using.]| 5.3.2, 5.3.1 | same | Fonts (self-hosted) | Matches STACK |
| @material-symbols/svg-400 [WARNING: flagged as suspicious, verify before using.]| 0.51.0 | 0.51.0 | Icons | Matches STACK |
| @material/material-color-utilities | 0.4.0 | 0.4.0 | Build-time colour tokens | Matches STACK (package has extensionless imports; run through tsx, as STACK says; not yet tested) |
| tsx, prettier [WARNING: flagged as suspicious, verify before using.]| 4.23.16, 3.10.3 | same | Token script runner, formatter | Matches STACK |
| vitest, @vitest/browser-playwright, vitest-browser-react [WARNING: flagged as suspicious, verify before using.]| 5.1.2, 5.1.2, 2.3.0 | same | Unit and browser-mode tests | Matches STACK |
| @vitejs/plugin-react [WARNING: flagged as suspicious, verify before using.]| 6.3.1 | 6.3.1 | JSX for Vitest only | Matches STACK |
| fast-check, @fast-check/vitest [WARNING: flagged as suspicious, verify before using.]| **4.11.0 (pinned)**, 0.6.2 | 5.0.1, 0.6.2 | Property tests | 5.x is unresolvable under the age rule. `@fast-check/vitest` 0.6.2 peer range is `vitest: ^4.1.0 \|\| ^5.0.0`, so 4.x is compatible |
| @playwright/test, playwright [WARNING: flagged as suspicious, verify before using.]| 1.66.0 | 1.66.1 | E2E | 1.66.1 excluded by age rule |
| @axe-core/playwright [WARNING: flagged as suspicious, verify before using.]| 4.14.1 | 4.14.1 | Accessibility checks | Matches STACK |
| @noble/hashes, @noble/ciphers, @noble/curves [WARNING: flagged as suspicious, verify before using.]| 2.5.0, 2.5.0, 2.5.0 | 2.5.1, 2.5.0, 2.5.2 | Test oracles (devDependencies) | Under the age rule |
| @types/react, @types/node, @types/react-dom, @types/d3-* | 19.3.4, 26.6.12, 19.3.0, see lockfile | per STACK | Types | Installed |

Node.js: v26.12.0 (`node --version`), npm 11.20.0. React Router 8 requires Node 22.22 or later (STACK.md).

### Supporting (not installed in the scaffold; for the planner's later phases)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @mdx-js/rollup | 3.1.1 | Prose with components | Defer until prose grows (STACK) |
| @noble/post-quantum | 0.8.0 | ML-KEM oracle | Phase 10 only |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| TypeScript 7.0.2 | TypeScript 6 | Only if a tool needs the old compiler API. None did in this scaffold |
| Oxlint type-aware | ESLint with typescript-eslint | Only if a required plugin needs ESLint. Not needed in Phase 1 |
| Playwright default browser | System Chromium via `executablePath` | Avoids a download; see Environment Availability |

**Installation (as run; `.npmrc` contains `min-release-age=7`):**
```bash
npm install                       # from the lockfile; first install needs fetch-timeout raised on this network
npm install -D fast-check@~4.11.0 # 5.x excluded by min-release-age
npx react-router typegen && npx tsc --noEmit && npx oxlint --type-aware app
```

**Install-script note:** npm 11.20 reports `esbuild@0.28.2 (postinstall: node install.js)` as "not yet covered by allowScripts". It is the only installed package with an install script. The warning does not fail the install.

**Version verification:** `npm view <pkg> version` and `npm view <pkg>@<ver> time --json` were used. One caution from this session: `npm view react@^19 version --json` returned an array whose last element was `19.1.10`, while `19.3.1` is the highest version, so take the highest semver rather than the last array element.

## Package Legitimacy Audit

> Required because this phase installs packages. The seam `query package-legitimacy check --ecosystem npm` was run on the 36 direct packages (`@types/*` excluded). Verdicts are copied from the seam output. No package returned `SLOP`.

| Package | Registry | Latest published (seam) | Weekly downloads (seam) | Source repo (seam) | Seam verdict | Disposition |
|---|---|---|---|---|---|---|
| react | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| react-dom | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| react-router | npm | 2026-12-16 | 84,450,368 | https://github.com/remix-run/react-router | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @react-router/dev | npm | 2026-12-16 | 4,707,773 | https://github.com/remix-run/react-router | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @react-router/node | npm | 2026-12-16 | 5,019,341 | https://github.com/remix-run/react-router | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| isbot | npm | 2026-12-16 | 39,411,472 | https://github.com/omrilotan/isbot | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @base-ui/react | npm | 2026-12-18 | 35,705,857 | https://github.com/mui/base-ui | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| d3-scale | npm | 2026-11-03 | 111,610,705 | https://github.com/d3/d3-scale | OK | Approved. Tag [VERIFIED: npm registry] |
| d3-array | npm | 2026-11-03 | 166,164,606 | https://github.com/d3/d3-array | OK | Approved. Tag [VERIFIED: npm registry] |
| d3-shape | npm | 2026-11-03 | 144,618,871 | https://github.com/d3/d3-shape | OK | Approved. Tag [VERIFIED: npm registry] |
| zustand | npm | 2026-12-22 | 102,602,072 | https://github.com/pmndrs/zustand | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| katex | npm | 2026-10-23 | 51,705,575 | https://github.com/KaTeX/KaTeX | OK | Approved. Tag [VERIFIED: npm registry] |
| fflate | npm | 2026-12-07 | 186,723,331 | https://github.com/101arrowz/fflate | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| valibot | npm | 2026-12-04 | 40,315,684 | https://github.com/open-circle/valibot | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @fontsource-variable/inter | npm | 2026-12-12 | 17,330,248 | https://github.com/fontsource/font-files | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @fontsource-variable/jetbrains-mono | npm | 2026-12-06 | 5,696,807 | https://github.com/fontsource/font-files | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @material-symbols/svg-400 | npm | 2026-12-11 | 420,754 | https://github.com/marella/material-symbols | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| vite | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| typescript | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| oxlint | npm | 2026-12-21 | 60,909,401 | https://github.com/oxc-project/oxc | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| oxlint-tsgolint | npm | 2026-12-17 | 25,437,288 | https://github.com/oxc-project/tsgolint | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| prettier | npm | 2026-12-14 | 205,703,725 | https://github.com/prettier/prettier | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @material/material-color-utilities | npm | 2026-01-21 | 866,358 | https://github.com/material-foundation/material-color-utilities | OK | Approved. Tag [VERIFIED: npm registry] |
| tsx | npm | 2026-12-12 | 157,238,447 | https://github.com/privatenumber/tsx | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| vitest | npm | 2026-11-25 | 207,168,865 | https://github.com/vitest-dev/vitest | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @vitest/browser-playwright | npm | 2026-11-25 | 20,541,999 | https://github.com/vitest-dev/vitest | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| vitest-browser-react | npm | 2026-09-04 | 3,281,760 | https://github.com/vitest-community/vitest-browser-react | OK | Approved. Tag [VERIFIED: npm registry] |
| @vitejs/plugin-react | npm | 2026-12-22 | 155,377,131 | https://github.com/vitejs/vite-plugin-react | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| fast-check | npm | 2026-12-17 | 64,822,846 | https://github.com/dubzzz/fast-check | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @fast-check/vitest | npm | 2026-12-08 | 837,637 | https://github.com/dubzzz/fast-check | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @playwright/test | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| playwright | npm | not returned | not returned | not returned | SUS | No observation: seam lookup did not complete (timeout on large registry document). Tag [ASSUMED]. Planner adds checkpoint:human-verify before install |
| @axe-core/playwright | npm | 2026-11-24 | 30,757,739 | https://github.com/dequelabs/axe-core-npm | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @noble/hashes | npm | 2026-12-18 | 169,157,200 | https://github.com/paulmillr/noble-hashes | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @noble/ciphers | npm | 2026-12-08 | 66,338,863 | https://github.com/paulmillr/noble-ciphers | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |
| @noble/curves | npm | 2026-12-22 | 52,227,534 | https://github.com/paulmillr/noble-curves | SUS | Flagged [WARNING: flagged as suspicious, verify before using.] by age only (first published within 30 days). Planner adds checkpoint:human-verify before install |

**Counts (36 packages):** OK 6; SUS by age only 24; no observation 6; SLOP 0.

**Packages removed due to [SLOP] verdict:** none.

**Packages flagged as suspicious [SUS]:** react-router, @react-router/dev, @react-router/node, isbot, @base-ui/react, zustand, fflate, valibot, @fontsource-variable/inter, @fontsource-variable/jetbrains-mono, @material-symbols/svg-400, oxlint, oxlint-tsgolint, prettier, tsx, vitest, @vitest/browser-playwright, @vitejs/plugin-react, fast-check, @fast-check/vitest, @axe-core/playwright, @noble/hashes, @noble/ciphers, @noble/curves, react, react-dom, vite, typescript, @playwright/test, playwright. The first group is flagged only because the seam's `minAgeDays` is 30 and each version is new; the second group had no observation. The planner inserts `checkpoint:human-verify` before the first install of each.

**Scope and method:** `gsd-tools query package-legitimacy check --ecosystem npm <36 names>` (first run) and the same command for the 8 names that had failed or were SUS with unknown signals (retry run, 2 of 8 completed). The seam checks the **latest** published version, not the pinned one. `fast-check` is pinned to 4.11.0, which the seam did not check; its publish date (2026-11-21) is from `npm view fast-check time --json`, so re-run it for 4.11.0 before the install gate. `@types/*` packages were not run through the seam. Thresholds (seam `lib/package-legitimacy.cjs`, `DEFAULT_THRESHOLDS`): minAgeDays 30, minWeeklyDownloads 1000, requireRepo true. The seam reported `postinstall: None` for every package with a completed lookup. Scratch install shows one install script in the tree: `esbuild@0.28.2 (postinstall: node install.js)`, a transitive dependency that npm 11.20 reports as not covered by allowScripts.


## Architecture Patterns

### Recommended Project Structure
```
app/                      # React Router appDirectory (default "app")
├── engine/               # Pure TypeScript crypto: no DOM, no React imports (lint-enforced)
│   └── vigenere.ts       # encrypt/decrypt, A-Z only
├── trace/                # Trace types: stable step ids, links, prediction hooks (provisional)
├── analysis/             # Index of coincidence, Kasiski, column statistics (no DOM)
├── attacks/              # Attack implementations (pure; run inside the worker)
├── workers/              # attack.worker.ts (module worker, worker.format "es")
├── catalogue/            # 42 entries: slug, family, status, as-of date (single source for routes)
├── ui/                   # Components (Base UI + tokens), charts (D3 scales, SVG)
├── routes/               # home.tsx, cipher.tsx (one route for /ciphers/:slug)
├── root.tsx              # Layout: CSP is added at build time, theme script in head
└── routes.ts             # route("ciphers/:slug", ...) plus catch-all
tests/
├── engine/               # Vitest project "engine" (node)
└── ui/                   # Vitest project "ui" (browser mode, Chromium)
e2e/                      # Playwright against the built, flattened artifact under /crypts/
scripts/
└── postbuild.mjs         # hash inline scripts, inject CSP, flatten, 404.html, .nojekyll
```
Note the planner should place the Vigenere engine under `app/engine/` and add an Oxlint rule that rejects `react`, `react-dom`, `react-router` and `app/ui/**` imports there (tested, see Code Examples).

### Pattern 1: Base path through config (tested)
**What:** One base value shared by Vite and React Router.
**When to use:** Every build. GitHub Pages serves a project site at `/crypts/`.
```ts
// react-router.config.ts (tested in scratch build; prerender paths are placeholders)
import type { Config } from "@react-router/dev/config";
export default {
  ssr: false,
  basename: "/crypts/",
  prerender: ["/", "/ciphers/vigenere", "/ciphers/caesar"],
} satisfies Config;
```
```ts
// vite.config.ts (tested)
import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
export default defineConfig({
  base: "/crypts/",
  plugins: [reactRouter()],
  worker: { format: "es" },
  build: { assetsInlineLimit: 0 },
});
```
Verified: the config option names exist in the installed type file: `basename?: string;` (`node_modules/@react-router/dev/dist/config-DP95WFpo.d.ts`, line 86) and `prerender?: PrerenderPaths | {` (line 106), with `ssr?: boolean | "unstable_api-only";` (line 157).

### Pattern 2: Build output is nested, so flatten it (tested)
Pre-rendered pages are written under `build/client/crypts/`, and the SPA fallback is written to `build/client/index.html`:
```
Prerender (html): / -> build/client/crypts/index.html
Prerender (html): /ciphers/vigenere -> build/client/crypts/ciphers/vigenere/index.html
Prerender (html): SPA Fallback -> build/client/index.html
```
Asset URLs inside the HTML are `/crypts/assets/...` (from `base`), and they resolve when the artifact root is the site root under `/crypts/`. So the artifact must be: `index.html`, `ciphers/vigenere/index.html`, `404.html` at the root of `build/client`, and `assets/` beside them. The `postbuild.mjs` in Code Examples does this. Move the SPA fallback to `404.html` **before** flattening, because flattening overwrites `index.html`.

### Pattern 3: Per-page CSP with build-time hashes (tested)
Every pre-rendered HTML file has its own inline scripts (route data differs per page), so each page gets its own meta CSP. The meta tag must be the first element after `<meta charset>`, so it applies before any inline script runs.

### Pattern 4: Vigenere attack pipeline (measured)
1. Score lengths 1 to 20 by mean per-column index of coincidence.
2. Keep the top 5 lengths by that score.
3. For each kept length, pick each column's Caesar shift by chi-squared against English letter frequencies.
4. Reduce each key to its shortest period that divides its length, and remove duplicates.
5. Rank candidates by mean bigram log-probability of the decrypted text (higher is better). All candidates decrypt the same N letters, so this score does not depend on key length.

### Anti-Patterns to Avoid
- **Bare hash tokens in CSP:** `script-src 'self' sha256-...` without single quotes. Chromium drops or warns on them, and the page then fails to hydrate. Always quote (found and fixed in this session).
- **Strict `style-src 'self'`:** blocks React's prerendered `style` attributes and KaTeX's inline styles (measured).
- **Scoring by chi-squared:** see the Vigenere section. It is the default in UI-SPEC and it recovers keys far less often.
- **Reading `window`, `localStorage` or `Worker` during render:** pre-rendering runs in Node at build time. Create workers in effects.
- **Route `ciphers/:slug` without a catalogue check:** the route matches any slug, so `/ciphers/no-such-page` rendered the Vigenere-style cipher shell in the test (measured). Unknown slugs must render the not-found view.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Static pre-rendering | Own HTML writer | React Router `prerender` | Already produces HTML and SPA fallback |
| Module worker bundling | Own bundler step | Vite `new Worker(new URL(..., import.meta.url), { type: "module" })` with `worker.format: "es"` | Verified in the scratch build |
| Script hashes for CSP | Hand-typed hashes | Build-time SHA-256 over inline script text (`postbuild.mjs`) | Hashes change when route data changes |
| Accessible primitives | Custom focus and keyboard logic | Base UI | Covers Toggle Group, Select, Slider, Dialog, Collapsible (UI-SPEC) |
| Property tests | Hand-written random loops | fast-check via `@fast-check/vitest` | Verified: `decrypt(encrypt(x)) == x` runs as a test |
| Lint import rules | Custom script | Oxlint `no-restricted-imports` | Verified: planted React import in engine is flagged |
| Font delivery | Google Fonts or CDN | `@fontsource-variable/*` | Self-hosted; keeps `font-src 'self'` |

**Key insight:** The attack's cost is in the scoring model, not in code volume. A better scoring function, which is a few lines, gives most of the gain.

## Common Pitfalls

### Pitfall 1: Pre-rendered pages nested under the basename
**What goes wrong:** Uploading `build/client` to GitHub Pages serves the pages at `/crypts/crypts/...`.
**Why it happens:** React Router writes pre-rendered output under the basename directory.
**How to avoid:** Run the flatten step; check that no `crypts/` directory remains in the artifact.
**Warning signs:** A 404 for `/crypts/` on the deployed site while `/crypts/crypts/` works.

### Pitfall 2: Hash-only CSP that does not cover every inline script
**What goes wrong:** Hydration never starts. The page keeps the server HTML and the worker line stays "pending".
**Why it happens:** Hashes are computed over the wrong text, or the policy is malformed.
**How to avoid:** Compute hashes from the final HTML after flattening. Test in a real browser that the injected test script is blocked and that the worker round trip completes.
**Warning signs:** Console message "Executing inline script violates the following Content Security Policy directive".

### Pitfall 3: Fonts inlined as `data:` URIs
**What goes wrong:** The browser logs "Loading the font 'data:font/woff2;base64,...' violates ... font-src 'self'" and the font falls back.
**Why it happens:** Vite inlines assets under 4 KB, and the small Inter font subset is one of them.
**How to avoid:** `build: { assetsInlineLimit: 0 }` (measured: the violation disappears, 26 `.woff2` files emitted under `assets/`).

### Pitfall 4: Favicon request 404
**What goes wrong:** The browser requests `/favicon.ico` at the site root and logs a 404 (confirmed in the server log).
**How to avoid:** Add `<link rel="icon" href="data:,">` (allowed by `img-src data:`) or ship an icon under the base path.

### Pitfall 5: `min-release-age` and exact pins
**What goes wrong:** `npm install` fails with `No matching version found for fast-check@^5 with a date before ...`.
**Why it happens:** Every 5.x release is newer than 7 days. npm does not fall back to another major.
**How to avoid:** Pin `fast-check@~4.11.0`. Commit the lockfile. Do not expect STACK.md's exact versions to install under the rule.

### Pitfall 6: Worker cancellation
**What goes wrong:** A busy loop in a worker never reads a "cancel" message.
**How to avoid:** Call `worker.terminate()` (STACK.md). Measured on the main thread, a 5-letter brute force takes about 9 seconds (Node 8.6 s, Chromium 8.8 s). A worker has the same cost, so cancellation must terminate the worker rather than wait for it.

### Pitfall 7: Trailing slash and extensionless URLs
**What goes wrong:** Unknown. The local emulator returned 404 for `/crypts/ciphers/vigenere` (no slash) while the file is `ciphers/vigenere/index.html`, and Python's server redirected it with 301 to the slashed form.
**How to avoid:** Keep the planned E2E test that requests both forms against the deployed site, and decide after seeing GitHub's behaviour (Open Questions).

## Code Examples

All examples below were run in the scratch scaffold this session, unless marked otherwise.

### Post-build: hash inline scripts, inject CSP, flatten, 404.html, .nojekyll (tested; condensed copy of the scratch script)
```js
// scripts/postbuild.mjs (scratch copy: app/postbuild.mjs)
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync, renameSync, rmSync, copyFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
const root = process.argv[2];
const sha = s => 'sha256-' + createHash('sha256').update(s, 'utf8').digest('base64');
function walk(dir, out = []) { for (const f of readdirSync(dir)) { const p = join(dir, f); if (statSync(p).isDirectory()) walk(p, out); else out.push(p); } return out; }
function inlineScriptHashes(html) {
  const hashes = new Set(); const re = /<script(\s[^>]*)?>([\s\S]*?)<\/script>/g; let m;
  while ((m = re.exec(html))) { if (/\ssrc\s*=/.test(m[1] || '')) continue; hashes.add(sha(m[2])); }
  return [...hashes];
}
const policy = hashes => [
  "default-src 'none'",
  `script-src 'self' ${hashes.map(h => "'" + h + "'").join(' ')}`,
  "style-src-elem 'self'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "form-action 'none'",
  "base-uri 'none'",
  "object-src 'none'",
].join('; ');
copyFileSync(join(root, 'index.html'), join(root, '404.html'));           // SPA fallback first
const nested = join(root, 'crypts');                                        // basename directory
if (existsSync(nested)) {
  for (const f of readdirSync(nested)) { const to = join(root, f); if (existsSync(to)) rmSync(to, { recursive: true, force: true }); renameSync(join(nested, f), to); }
  rmSync(nested, { recursive: true, force: true });
}
for (const file of walk(root).filter(f => f.endsWith('.html'))) {
  const html = readFileSync(file, 'utf8');
  const meta = `<meta http-equiv="Content-Security-Policy" content="${policy(inlineScriptHashes(html))}"/>`;
  const out = html.replace(/(<meta charSet="utf-8"\/>)/, `$1${meta}`);
  if (out === html) throw new Error('charset meta not found in ' + relative(root, file));
  writeFileSync(file, out);
}
writeFileSync(join(root, '.nojekyll'), '');
```
Package script: `"build": "react-router build && node scripts/postbuild.mjs build/client"`. The scratch `package.json` did not chain this, so the CI deploy job would have uploaded an unflattened artifact. Chain it, or move the same logic into `react-router.config.ts` `buildEnd` (the option exists: `buildEnd?: BuildEndHook;`, `config-DP95WFpo.d.ts` line 95; not tested).

### Browser check of the built output (tested)
Results under `http://127.0.0.1:<port>/crypts/` in headless Chromium 158:
- `/`: status 200, `h1` "Cryptography, step by step", `worker: ok (ping)`, theme `dark` with colour-scheme dark, injected inline script blocked (`blocked: script-src-elem`).
- `/ciphers/vigenere/` and `/ciphers/caesar/`: status 200, zero console events.

### Oxlint import rule (tested)
```json
{
  "plugins": ["typescript", "react"],
  "rules": {
    "no-restricted-imports": ["error", { "patterns": [
      { "group": ["react", "react-dom", "react/*", "react-dom/*", "react-router", "**/ui/**"],
        "message": "Engine code must not import UI or DOM libraries." }
    ] }]
  },
  "overrides": [ { "files": ["app/ui/**", "app/routes/**", "app/*.tsx"], "rules": { "no-restricted-imports": "off" } } ]
}
```
Planted `import { useState } from "react";` in `app/engine/leak.ts` produced `error eslint(no-restricted-imports)` and exit 1.

### Type-aware lint and type check (tested)
Planted `const x: number = "a";` produced `error TS2322` with `tsc --noEmit` (exit 1). Planted `f();` for an async function produced `error typescript(no-floating-promises)` with `oxlint --type-aware` (exit 1). The clean tree exits 0 for both.

### Worker (tested)
```ts
const w = new Worker(new URL("./probe.worker.ts", import.meta.url), { type: "module" });
w.onmessage = (e: MessageEvent<string>) => setMsg(`worker: ${e.data}`);
w.postMessage("ping");
return () => w.terminate();   // cancel by terminating, not by message
```
Built output: `assets/probe.worker-<hash>.js`, loaded under `worker-src 'self'`.

### Vitest two projects (tested; condensed)
```ts
// vitest.config.ts (scratch)
import { playwright } from "@vitest/browser-playwright";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
export default defineConfig({
  test: { projects: [
    { test: { name: "engine", environment: "node", include: ["tests/engine/**/*.test.ts"] } },
    { plugins: [react()], test: { name: "ui", include: ["tests/ui/**/*.test.tsx"],
        browser: { enabled: true, headless: true,
          provider: playwright({ launchOptions: process.env.CHROME_EXE ? { executablePath: process.env.CHROME_EXE } : {} }),
          instances: [{ browser: "chromium" }] } } },
  ] },
});
```
Results: `--project engine`: 3 tests passed (published vector, punctuation rule, fast-check round trip). `--project ui` with `CHROME_EXE` set: 1 passed. Without it: `browserType.launch: Executable doesn't exist at .../chromium_headless_shell-1259/...`.

### Vigenere engine (tested)
```ts
export function encrypt(text: string, key: string): string {
  const k = [...key.toUpperCase()].map(c => c.charCodeAt(0) - 65);
  let j = 0; let out = "";
  for (const ch of text) {
    const u = ch.toUpperCase();
    if (u >= "A" && u <= "Z") { out += String.fromCharCode(((u.charCodeAt(0) - 65 + k[j % k.length]) % 26) + 65); j++; }
    else out += ch;   // pass through, key does not advance
  }
  return out;
}
```
`encrypt("ATTACKATDAWN", "LEMON")` returned `LXFOPVEFRNHR` (the published vector), and `encrypt("ATTACK, AT DAWN", "LEMON")` returned `LXFOPV, EF RNHR`.

## Vigenere Attack: Measured Method and Constants

### Method and setup
- Plaintext: random windows of public-domain English. Test corpus: Project Gutenberg, *Pride and Prejudice* (`pg1342.txt`, 563,924 letters after stripping markup and non-letters). Keys: uniform random letters.
- Bigram model (for ranking): counts from *Moby Dick* (`pg2701.txt`, 955,169 letters) with add-one smoothing. The training and test texts are disjoint. A reverse run (train *Pride and Prejudice*, test *Moby Dick*) matched the forward run within sampling noise (N=300: bigram 1.00 / 0.995 / 0.98 for m=3/5/7 in both directions).
- Unigram reference: the Lewand English letter table (percent): A 8.167, B 1.492, C 2.782, D 4.253, E 12.702, F 2.228, G 2.015, H 6.094, I 6.966, J 0.153, K 0.772, L 4.025, M 2.406, N 6.749, O 7.507, P 1.929, Q 0.095, R 5.987, S 6.327, T 9.056, U 2.758, V 0.978, W 2.360, X 0.150, Y 1.974, Z 0.074 [CITED: standard English letter frequency table; values as used in the scratch script].
- Scripts: `<scratch>/vig/vig.mjs` (unigram and chi-squared grid), `<scratch>/vig/vig2.mjs` (bigram grid), `<scratch>/vig/brute.mjs` (brute force). Seeds are fixed, so the runs repeat.

### Ranking: chi-squared is wrong, bigram log-probability is right (measured)
Top-1 full-key recovery, 200 trials per cell, bigram training on *Moby Dick*, test on *Pride and Prejudice*. Command: `NS=100,200,300,500,1000 MS=3,5,7,10 TRIALS=200 node vig2.mjs pg2701.txt pg1342.txt grid`.

| N (letters) | m | whole-text chi-squared | unigram log-likelihood | bigram log-probability |
|---|---|---|---|---|
| 100 | 3 | 0.150 | 0.000 | 0.840 |
| 200 | 5 | 0.160 | 0.040 | 0.955 |
| 300 | 3 | 0.280 | 0.650 | 1.000 |
| 300 | 5 | 0.195 | 0.520 | 0.995 |
| 300 | 7 | 0.665 | 0.895 | 0.980 |
| 300 | 10 | 0.295 | 0.445 | 0.770 |
| 500 | 5 | 0.545 | 0.885 | 1.000 |
| 1000 | 7 | 0.995 | 1.000 | 1.000 |

Why chi-squared and unigram scores fail here (from the failure cases of the debug run, not a separate measurement): near-correct candidates, such as a length-20 key that is mostly the true length-5 key with several wrong letters, differ from the true key by only about 0.001 nats per letter under the unigram score, so the wrong candidate sometimes wins. The bigram score is more sensitive to a wrong letter, because each wrong key letter changes two adjacent bigrams for every plaintext letter it decrypts, so near-correct candidates separate more clearly. That mechanism is an inference; the measured result is the table above.

In this run, a candidate that contains the true key was always ranked first by the bigram score, so the top-1 rate equals the candidate recall of the length step (the true key is among the 5 candidates). The limit is therefore candidate generation, which is the per-column shift step at short columns (N/m below about 30 letters).

### Reliability table (measured, bigram ranking, 200 trials per cell)
Command: `NS=31,50,75,100,150,200,300,500,1000,2000 MS=3,4,5,6,7,8,10,12 TRIALS=200 node vig2.mjs pg2701.txt pg1342.txt grid`

| N \ m | 3 | 4 | 5 | 6 | 7 | 8 | 10 | 12 |
|---|---|---|---|---|---|---|---|---|
| 31 | 0.29 | 0.09 | 0.03 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 |
| 50 | 0.35 | 0.26 | 0.14 | 0.04 | 0.01 | 0.01 | 0.00 | 0.00 |
| 75 | 0.64 | 0.48 | 0.43 | 0.23 | 0.10 | 0.06 | 0.01 | 0.00 |
| 100 | 0.88 | 0.74 | 0.55 | 0.39 | 0.26 | 0.12 | 0.04 | 0.00 |
| 150 | 0.97 | 0.95 | 0.92 | 0.72 | 0.56 | 0.41 | 0.27 | 0.10 |
| 200 | 0.98 | 0.99 | 0.96 | 0.90 | 0.78 | 0.71 | 0.41 | 0.19 |
| 300 | 1.00 | 1.00 | 1.00 | 0.99 | 0.97 | 0.94 | 0.76 | 0.52 |
| 500 | 1.00 | 1.00 | 0.99 | 0.99 | 0.99 | 0.99 | 0.98 | 0.89 |
| 1000 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 0.99 |
| 2000 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 | 1.00 |

**Recommended reliability bands** (apply to the measured value P for the text length N and the key length m the page suggests):
- **"Usually works"** when P is at least 0.90. The hint reads: "At N letters, the page recovered the full key in P of T simulated texts with key length m".
- **"Marginal"** when P is from 0.50 to 0.90.
- **"Often fails"** when P is below 0.50. Also the "too short" wording of UI-SPEC applies.

Store the table above as the data constant (with source and as-of date, per UI-SPEC open item 3). Examples: N=300 with m=5 gives 1.00 (usually works); N=200 with m=7 gives 0.78 (marginal); N=100 with m=5 gives 0.55 (marginal); N=50 with m=3 gives 0.35 (often fails); N=31 with m=3 gives 0.29 (often fails, matching the 31-letter example).

**Default example implication:** for the 300-letter Analysis example, choose a key length of 5 to 7 (recovery 0.97 to 1.00). At key length 10 recovery falls to 0.76, and at 12 to 0.52.

### Suggested-length tolerance (measured)
The suggested length is the shortest length whose mean IoC is at least the top score minus the tolerance. Measured exact match with the true key length, mean over N in {200, 500, 1000} and m in {3, 5, 7, 10}, 200 trials per cell (`TOL=<t> NS=200,500,1000 MS=3,5,7,10 TRIALS=200 node vig.mjs pg1342.txt grid`):

| Tolerance | Exact match (suggested == m) | Multiple of m |
|---|---|---|
| 0.002 | 0.673 | 0.996 |
| 0.005 | 0.857 | 0.995 |
| **0.010** | **0.935** | **0.975** |
| 0.015 | 0.802 | 0.820 |
| 0.020 | 0.560 | 0.564 |

**Recommended constant: 0.01.** Multiples of the true length score as high as the length itself, so the suggestion is the shortest near-top length (UI-SPEC caption is correct).

### Brute force speed (measured)
Command: `node brute.mjs pg2701.txt pg1342.txt 300 4` (Node v26.12.0), and `probe-brute-browser.mjs <m>` (headless Chromium 158.0.8127.88, main thread, same loop, bigram scoring, 300-letter ciphertext).

| Key length | Keys | Node | Chromium | Recovered correct key |
|---|---|---|---|---|
| 4 | 456,976 | 334 ms and 335 ms | 314 ms and 431 ms | yes (Node) |
| 5 | 11,881,376 | 8,636 ms | 8,840 ms | yes (Node) |
| 6 | 308,915,776 | not run | not run (estimate about 4 minutes, ASSUMED: linear in key count) | - |

**Recommended live limit: 4 letters** (under half a second, so it can run on the main thread). 5 letters takes about 9 seconds (measured on the main thread; a worker has the same cost) and can stream progress from a worker. The UI-SPEC's "live up to 4 letters" is supported. Show "at this browser's measured speed" copy from the measured value, not a constant.

### Known plaintext and Kasiski
Not measured. Known plaintext is a direct subtraction and is trivial to verify in unit tests. Kasiski repeat detection is linear in text length. Both are deterministic, so they need unit tests, not statistical validation.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| GitHub Pages starter with `actions/checkout@v4`, `configure-pages@v5`, `upload-pages-artifact@v3`, `deploy-pages@v5` | Current majors: checkout v7, setup-node v7, configure-pages v6, upload-pages-artifact v5, deploy-pages v5 | Releases 2026 (see Standard Stack, Actions section) | Use the current majors, not the starter's |
| chi-squared as the cross-length score (UI-SPEC) | bigram log-probability | This research | Recovery rises from about 20 to 98 percent at 300 letters |
| Playwright default browser download | System Chromium via `executablePath`, or the pinned Playwright build | Playwright 1.66 expects chromium-1259 (not cached) | Explicit setup step, see Environment Availability |

**Deprecated/outdated (from research):**
- `@material/web` (maintenance mode, per STACK.md, not re-verified this session).

## GitHub Pages and Base Path (measured and cited)

### Measured (scratch build, served with Python `http.server` on `/crypts/` and a Node emulator with 404 status)
- `/crypts/` returns 200 (`index.html`), `/crypts/ciphers/vigenere/` returns 200, `/crypts/404.html` returns 200, `/crypts/.nojekyll` returns 200, `/crypts/assets/<hash>.js` returns 200 with a JavaScript content type.
- Unknown paths through the emulator (GitHub-style behaviour, see below): status 404 and the `404.html` shell. The shell hydrates and renders the `ciphers/:slug` route, not a not-found view, because that route matches any slug (`/crypts/ciphers/no-such-page` rendered "Cipher page: no-such-page"). The not-found view must come from a catalogue lookup.
- Fonts and KaTeX CSS: Vite rewrites `url(...)` to `/crypts/assets/...` (for example `url(/crypts/assets/inter-cyrillic-ext-wght-normal-msQlbvh4.woff2)` and `KaTeX_AMS-Regular-BQhdFMY1.woff2`).
- Module worker: `new Worker(new URL(...), { type: "module" })` loads as `/crypts/assets/probe.worker-<hash>.js`.

### Cited
- Custom 404: the file name is `404.html` or `404.md` in the publishing source ([CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site]). The page does not state the returned HTTP status, so the 404 status is ASSUMED.
- Jekyll: "By default, Jekyll doesn't build files or folders that: ... Start with `_`, `.`, or `#`" ([CITED: https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll]). The docs do not mention `.nojekyll` and do not state whether Jekyll runs for the GitHub Actions source. Keep `.nojekyll` as a harmless safeguard. ASSUMED that the Actions deploy skips Jekyll.
- Publishing source: "under "Build and deployment", under "Source", select GitHub Actions" ([CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site]). This is a repository setting the user must choose. It is not changed by this research.
- Limits: "Published GitHub Pages sites may be no larger than 1 GB." Soft bandwidth limit 100 GB per month; soft limit of 10 builds per hour ([CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits]). The docs state no file-count limit. A Phase 1 build is about 1 MB of assets plus HTML.

### Not verified (open)
- Whether GitHub Pages serves `ciphers/vigenere/index.html` for `/ciphers/vigenere` (no slash), and whether it redirects. Plan one E2E test that requests both forms on the deployed URL.

## Content Security Policy (measured)

### Policy in use (tested in Chromium 158; the hashes are per page)
```
default-src 'none'; script-src 'self' '<sha256 of each inline script>'; style-src-elem 'self'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; form-action 'none'; base-uri 'none'; object-src 'none'
```
Results:
- Inline scripts in the scratch build: 9 on the home and cipher pages, 5 on the 404 shell (`postbuild.mjs` report). Each page gets its own hash list, and every inline script has a hash in its own page.
- Falsification: an injected inline `<script>` after load is blocked (`securitypolicyviolation`, `script-src-elem`).
- Hydration, worker round trip, theme and routing all work under this policy (zero violations on the Vigenere and Caesar pages).
- `style-src 'self'` alone blocks inline style attributes. Measured: a `<span style="color: red">` stayed black and logged "Applying inline style violates the following Content Security Policy directive 'style-src 'self''". Splitting into `style-src-elem 'self'` and `style-src-attr 'unsafe-inline'` lets attributes apply (colour red) and blocks an inline `<style>` element (weight stayed 400). This is the tighter policy.
- `font-src 'self'` blocks `data:` fonts: fixed by `assetsInlineLimit: 0`.

### Limits of meta-tag CSP (cited from the CSP specification; not all tested)
- `frame-ancestors`, `report-uri` and `sandbox` are ignored in a meta tag. Frame protection must come from elsewhere (not available on GitHub Pages).
- Only Chromium was tested. Firefox and Safari support for `style-src-attr` and hash sources is ASSUMED.

### Hashes change, so generate them every build
Hashes come from the final HTML, so they must be computed after the flatten step, and the planner should add a test that fails when a page has an inline script without a matching hash.

## GitHub Actions (versions verified, workflow draft tested for YAML only)

| Action | Latest major | Latest release | Source |
|--------|--------------|----------------|--------|
| actions/checkout | v7 (v7.0.1) | published 2026-07-20 | `gh api repos/actions/checkout/releases/latest` [VERIFIED: gh API] |
| actions/setup-node | v7 (v7.2.0) | published 2026-12-02 | `gh api repos/actions/setup-node/releases/latest` [VERIFIED: gh API] |
| actions/configure-pages | v6 (v6.0.0) | published 2026-03-25 | `gh api ...` [VERIFIED: gh API] |
| actions/upload-pages-artifact | v5 (v5.0.1) | published 2026-12-17 | `gh api ...` [VERIFIED: gh API] |
| actions/deploy-pages | v5 (v5.0.1) | published 2026-09-01 | `gh api ...` [VERIFIED: gh API] |

Release notes read: `upload-pages-artifact` v5.0.0 updates the upload-artifact dependency to v7 and adds an `include-hidden-files` input ([CITED: github.com/actions/upload-pages-artifact/releases/tag/v5.0.0 via gh API]). `configure-pages` v6.0.0 upgrades the runtime to Node 24 ([CITED: gh API release body]). `setup-node` v7.2.0 adds `allow-alpha` and fixes alias resolution ([CITED: gh API release body]). The starter workflow still uses older majors ([CITED: https://raw.githubusercontent.com/actions/starter-workflows/main/pages/static.yml]).

**Permissions (from the official starter, same shape):** top-level `contents: read`. Deploy job `pages: write` and `id-token: write`. `concurrency: group: "pages"`, `cancel-in-progress: false` ([CITED: starter workflow]). The planner may choose `cancel-in-progress` true for pull requests only.

**Draft workflow (tested for YAML syntax only; not run on GitHub):**
```yaml
on:
  pull_request:
  push:
    branches: [master]
permissions:
  contents: read
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: npm }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run typegen && npm run typecheck && npm run lint && npm test && npm run build
      - run: npm run test:e2e
  deploy:
    if: github.event_name == 'push' && github.ref == 'refs/heads/master'
    needs: test
    runs-on: ubuntu-latest
    permissions: { contents: read, pages: write, id-token: write }
    environment: { name: github-pages, url: "${{ steps.deployment.outputs.page_url }}" }
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 26, cache: npm }
      - run: npm ci && npm run build      # build must include the postbuild step
      - uses: actions/configure-pages@v6
      - uses: actions/upload-pages-artifact@v5
        with: { path: build/client }
      - id: deployment
        uses: actions/deploy-pages@v5
```
Node 26 is the STACK.md choice; Node 24 LTS also works (STACK). The planner should pick one value and use it in both jobs.

**Repository settings the user must change (not changed by this research):**
1. Settings, Pages, Build and deployment, Source: GitHub Actions.
2. Optional: branch protection on master requiring the `test` job.
3. Settings, Environments: the `github-pages` environment is created on first deploy.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build, tests | yes | v26.12.0 | n/a (React Router 8 needs 22.22+) |
| npm | Install | yes | 11.20.0 | n/a (`min-release-age` supported, see Pitfall 5) |
| pnpm | not used | no | n/a | npm (STACK uses npm) |
| Chromium (system) | Browser tests, Vitest UI project, E2E | yes | 158.0.8127.88 at `/usr/bin/chromium` | Use via `executablePath` |
| Playwright browser (chromium-1259, headless shell 1259) | Default Playwright and Vitest browser runs | **no** (cache holds chromium-1255 and headless shell 1255) | n/a | `npx playwright install chromium` (download, not run here) or `executablePath` to the system browser |
| Playwright ffmpeg | Video (not used) | yes | 1013 | n/a |
| gh CLI | Action version lookup | yes | 2.106.0 | WebFetch on release pages (intermittently blocked) |
| Network | npm registry, GitHub API | intermittent | n/a | Retry; registry fetches took up to about 9 minutes, and GitHub API calls hit TLS handshake timeouts that succeeded on retry. Certificate checks were never disabled |

**Missing dependencies with no fallback:** none for Phase 1. CI must run `npx playwright install --with-deps chromium` (or use the system browser).

**Missing dependencies with fallback:** Playwright chromium-1259, via the system browser.

## Validation Architecture

> `workflow.nyquist_validation` is not set to false, so this section is included.

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (projects `engine` on node, `ui` in browser mode) with fast-check 4.11.0 |
| E2E | Playwright 1.66.0 against the built, flattened artifact served under `/crypts/` |
| Accessibility | @axe-core/playwright 4.14.1 inside the E2E suite, both themes |
| Config file | `vitest.config.ts` (scratch version validated), `playwright.config.ts` (Wave 0, not written) |
| Quick run command | `npx vitest run --project engine` |
| Full suite command | `npm run typegen && npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` |

### Phase Requirements to Test Map
| Req ID | Behaviour | Test type | Automated command | File exists? |
|--------|-----------|-----------|-------------------|--------------|
| POLY-01 | Kasiski, IoC by length, histograms are correct on a known text | unit | `npx vitest run --project engine -t kasiski` | Wave 0 |
| POLY-01 | Vigenere engine matches published vector | unit | `npx vitest run --project engine -t vector` | Yes (scratch) |
| PAGE-03 / PAGE-04 | Invalid key rejected with a reason; A-Z only; punctuation does not advance the key | unit | `npx vitest run --project engine -t "punctuation"` | Yes (scratch) |
| (engine) | decrypt(encrypt(x)) == x | property | `npx vitest run --project engine` | Yes (scratch) |
| ATTK-05 / ATTK-06 | Ranking recovers the key at 300 letters; 31-letter example fails | unit (seeded fixture) | `npx vitest run --project engine -t attack` | Wave 0 |
| PLAY-01 / PLAY-02 | Step, scrub, pseudocode sync | browser | `npx vitest run --project ui` | Wave 0 (smoke exists) |
| ATTK-04 | Live attack runs in a worker, cancel terminates, page stays responsive | E2E | `npm run test:e2e -- attack` | Wave 0 |
| SITE-01 / SITE-07 | Home lists 42 entries; each open page loads at `/crypts/ciphers/<slug>` | E2E | `npm run test:e2e -- routes` | Wave 0 |
| SITE-05 | Theme follows system; toggle persists | E2E | `npm run test:e2e -- theme` | Wave 0 |
| QUAL-04 / PAGE-08 | No third-party requests; no CSP violations on any page | E2E | `npm run test:e2e -- csp` | Wave 0 |
| QUAL-01 / QUAL-02 | Keyboard operation, contrast in both themes | E2E + axe | `npm run test:e2e -- a11y` | Wave 0 |
| (CSP) | Each built page has a meta CSP whose hashes match its inline scripts | build test | `npm run build && npx vitest run --project engine -t csp` | Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --project engine` (under 1 second)
- **Per wave merge:** `npm run typecheck && npm run lint && npm test`
- **Phase gate:** full suite green (including E2E on the built artifact) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `playwright.config.ts` with `webServer` serving `build/client` as `/crypts/` (the scratch emulator, `emulate-pages.mjs`, is the working model; `vite preview` was NOT tested and would need the same mapping)
- [ ] `e2e/` specs for routes, theme, CSP, accessibility
- [ ] Engine tests for kasiski, IoC, histograms, attack ranking (seeded)
- [ ] `scripts/postbuild.mjs` and a build-time test for hashes
- [ ] Oxlint config with the engine import rule (scratch version validated)

### Needs a person (not automatable here)
- Visual design review against UI-SPEC (spacing, hierarchy, copy tone)
- Screen-reader pass (NVDA or VoiceOver) on the tape, tabula recta and attack table
- Reduced-motion check on a real OS setting (automation can emulate `prefers-reduced-motion`, but the perceived result needs a person)
- Teaching-only copy and the "as of" security statuses (content review)
- Checking the deployed site once: `/crypts/`, a deep link, a 404, and the repository Pages setting

## Security Domain

> `security_enforcement` is not set to false, so this section is included.

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|------------------|
| V2 Authentication | no | No accounts (PROJECT.md) |
| V3 Session Management | no | No sessions; shared state lives in the URL fragment (Phase 2) |
| V4 Access Control | no | Static public site |
| V5 Input Validation | yes | Engine validates key (A-Z, 1 to 64 letters) and text length; React escapes output; Valibot for fragment decoding (Phase 2) |
| V6 Cryptography | yes (teaching) | Do not hand-roll for real use (teaching-only notice). Key generation uses `crypto.getRandomValues`; attacks use a seeded PRNG only for reproducible puzzles (STACK) |
| V7 Error Handling and Logging | yes | No stack traces shown; the attack reports the reason in plain words (UI copy) |
| V8 Data Protection | yes | Inputs never leave the browser: `connect-src 'self'`, no analytics, no third-party requests |
| V14 Configuration | yes | Meta CSP per page (hash-based scripts, `form-action 'none'`, `object-src 'none'`), least-privilege workflow permissions |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Injected script via user text | Tampering / Elevation | React escaping; no `dangerouslySetInnerHTML` with user input; CSP hash policy (measured blocking) |
| Third-party request leaking input | Information disclosure | `connect-src 'self'`, `img-src 'self' data: blob:`, `font-src 'self'` (fonts self-hosted) |
| Malicious dependency at install | Tampering | Lockfile, `min-release-age=7`, review of install scripts (esbuild only) |
| Deployment token misuse | Elevation | `permissions` minimal per job; `pages: write` and `id-token: write` only on deploy |
| Malformed shared link (Phase 2) | Tampering / DoS | Cap encoded length before inflating; Valibot schema; fall back to example |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | GitHub Pages returns HTTP 404 for missing paths while serving `404.html` | GitHub Pages | Status code in E2E tests; no user-visible effect |
| A2 | GitHub Pages serves `ciphers/vigenere/index.html` for `/ciphers/vigenere` (redirect or direct) | GitHub Pages | Deep links break if not; mitigated by the planned E2E test |
| A3 | The Actions deploy path does not run Jekyll (so `.nojekyll` is only a safeguard) | GitHub Pages | Files starting with `_` could be dropped if Jekyll ran |
| A4 | The CSP hash policy and split style directives behave the same in Firefox and Safari | CSP | Other browsers may block hydration; test in CI with one more engine before release |
| A5 | Brute force 6 letters takes about 4 minutes in a browser | Brute force | Only the UI copy depends on it; measure before shipping |
| A6 | Chromium-1259 download size and time (not measured) | Environment | CI time only |
| A7 | Bigram recovery generalises beyond one novel's English | Vigenere | Thresholds may shift for other prose; revisit when the content changes |
| A8 | The 4-letter brute-force limit holds on low-end phones | Brute force | Phones are slower; test in the phone layout before shipping |
| A9 | Node 26 is the intended CI runtime (STACK), not verified as LTS on GitHub runners | GitHub Actions | Choose 24 if runner support lags |

**If this table is empty:** not applicable; these claims need user confirmation only where noted.

## Open Questions (RESOLVED)

Every item is settled in 01-CONTEXT.md, "Resolved after research", as marked below.

1. **Extensionless URLs on GitHub Pages**
   - RESOLVED: emit both ciphers/<slug>.html and ciphers/<slug>/index.html, and check both on the live site.
   - What we know: the pre-rendered file is `ciphers/vigenere/index.html`; the local Python server redirects `/ciphers/vigenere` to the slashed form.
   - What's unclear: GitHub's behaviour for the no-slash form, which is the shareable address (`/ciphers/vigenere`).
   - Recommendation: keep one E2E test that requests both forms on the deployed site. If GitHub does not redirect, emit `ciphers/vigenere.html` as well, or accept the slashed form in documentation.

2. **UI-SPEC score wording**
   - RESOLVED: UI-SPEC amended to average letter-pair log-probability, higher is better.
   - What we know: UI-SPEC says "Score (lower is better for chi-squared, 2 decimals)" and "Fit: {chi-squared}" for the histograms. The measured ranking uses bigram log-probability, which is higher-is-better.
   - What's unclear: whether the user accepts changing the approved contract.
   - Recommendation: display the bigram score as "average log-probability per bigram (higher is better)" in the ranked table, and keep chi-squared only for the per-column "Fit" control, which is a different job. This needs a UI-SPEC amendment.

3. **Should the minimum release age stay?**
   - RESOLVED: yes, with the lockfile committed.
   - What we know: the rule excludes all fast-check 5.x and several STACK versions. It forces a pin.
   - What's unclear: whether the user wants the protection or the newest versions.
   - Recommendation: keep it (it is a supply-chain control) and commit the lockfile. Update STACK.md's stated versions to the resolved set.

4. **Build chaining**
   - RESOLVED: the build script always runs the post-build step.
   - What we know: the scratch `build` script does not run `postbuild.mjs`; CI would upload an unflattened artifact.
   - Recommendation: chain the script in `package.json`, or move it to `react-router.config.ts` `buildEnd` (option exists; not tested).

5. **Node runtime for CI**
   - RESOLVED: Node 26, through .nvmrc.
   - STACK says Node 26 LTS, 24 also works. Node 26.12.0 ran here.
   - Recommendation: use one version in every workflow job, chosen by the planner.

6. **Default example key length**
   - RESOLVED: 6 letters, CIPHER.
   - Recommend key length 5 to 7 for the 300-letter Analysis example (see Vigenere section).

7. **Engine tsconfig**
   - RESOLVED: separate tsconfig.engine.json without DOM types (plan 01-01).
   - CONTEXT and STACK ask the engine to compile without DOM types. The scratch tsconfig includes DOM for the whole app. Recommend a separate `tsconfig` for `app/engine` with `lib: ["ES2022"]`, not tested.

## Runtime State Inventory

Not applicable: this is a greenfield phase (no rename, refactor or migration). Nothing is stored or registered outside the repository.

## Sources

### Primary (HIGH confidence)
- Installed packages (`node_modules` in the scratch scaffold, read this session): `@react-router/dev/dist/config-DP95WFpo.d.ts` (`basename`, `prerender`, `ssr`, `buildEnd`), `npm ls --depth=0` output, `npm view` results for version publish times.
- Scratch build and run logs (this session): `react-router build` output listing prerender paths; `tsc --noEmit`; `oxlint --type-aware`; `vitest run`; Playwright probes.
- GitHub API: `gh api repos/<action>/releases/latest` and `releases/tags/<tag>` (this session).
- [CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-custom-404-page-for-your-github-pages-site]
- [CITED: https://docs.github.com/en/pages/setting-up-a-github-pages-site-with-jekyll/about-github-pages-and-jekyll]
- [CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site]
- [CITED: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits]
- [CITED: https://raw.githubusercontent.com/actions/starter-workflows/main/pages/static.yml]

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md` in this repository (project research; versions and decisions, used as the baseline). Its version pins are partly superseded by the resolved set above.
- Gutenberg texts: `pg1342.txt` (Pride and Prejudice) and `pg2701.txt` (Moby Dick), fetched over verified TLS from `www.gutenberg.org`.

### Tertiary (LOW confidence / ASSUMED)
- Items in the Assumptions Log.

## Experiment Log (exact commands and output)

Scratch root is referred to as `<scratch>`. Output excerpts are verbatim.

1. Resolution under the age rule:
   `npm install` (scaffold, `.npmrc` = `min-release-age=7`): first attempt `npm error code ETARGET ... No matching version found for fast-check@^5 with a date before 12/16/2026, 12:33:01 AM.` Fixed by pinning `fast-check` to `~4.11.0`. Second attempt: `npm error network read ETIMEDOUT`; third attempt with `--fetch-timeout=600000 --fetch-retries=5`: `added 170 packages in 1m`, exit 0.
2. Publish dates: `npm view fast-check time --json`: `5.0.0 2026-12-16T22:56:12.525Z`, `5.0.1 2026-12-17T07:49:08.778Z`, `4.11.0` published 2026-11-21.
3. Typegen: `npx --no-install react-router typegen` exit 0; generated `.react-router/types/app/routes/+types/{cipher,home,not-found}.ts`.
4. `npx --no-install tsc --noEmit`: exit 0 (TypeScript 7.0.2). Falsification with planted `const x: number = "a";`: `app/bad_probe.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.` exit 1.
5. `npx --no-install oxlint --type-aware app`: exit 0. Falsification with planted floating promise: `error typescript(no-floating-promises): Promises must be awaited...` exit 1.
6. `npx --no-install react-router build`: exit 0; `Prerender (html): / -> build/client/crypts/index.html`; `Prerender (html): /ciphers/vigenere -> build/client/crypts/ciphers/vigenere/index.html`; `Prerender (html): SPA Fallback -> build/client/index.html`.
7. Playwright cache: `npx playwright install --dry-run chromium`: `Chrome for Testing 160.0.8195.19 (playwright chromium v1259)` with install location `chromium-1259`. The cache holds `chromium-1255` (not used by Playwright 1.66.0).
8. Browser probe on `/crypts/` (Chromium 158): after fixing the unquoted hashes, `"workerLine": "worker: ok (ping)"`, `"injectionTest": "blocked: script-src-elem"`, `"status": 200` for `/`, `/ciphers/vigenere/`, `/ciphers/caesar/`.
9. Font probe (before fix): `Loading the font 'data:font/woff2;base64,...' violates the following Content Security Policy directive: "font-src 'self'". The action has been blocked.` After `assetsInlineLimit: 0`: no messages.
10. Vitest engine project: `Tests 3 passed (3)`. UI project with `CHROME_EXE=/usr/bin/chromium`: `Tests 1 passed (1)`. Without: `browserType.launch: Executable doesn't exist at .../chromium_headless_shell-1259/...`.
11. Oxlint `no-restricted-imports` on `app/engine/leak.ts` (`import { useState } from "react";`): `error eslint(no-restricted-imports): 'react' import is restricted from being used by a pattern.` exit 1.
12. Vigenere grids and brute force: see the Vigenere section (commands given there). Brute force: `{"N":300,"m":4,"keys":456976,"ms":334.30}` (Node); `{"browser":"158.0.8127.88","N":300,"m":4,"keys":456976,"ms":314}` and `ms":431`; `m=5`: Node `ms: 8636.24` with `found: true`; Chromium `ms: 8840`.
13. Action versions: `gh api repos/actions/checkout/releases/latest` gave `v7.0.1 published 2026-07-20T15:10:05Z`; setup-node `v7.2.0 published 2026-12-02T02:48:31Z`; configure-pages `v6.0.0 published 2026-03-25T17:00:49Z`; upload-pages-artifact `v5.0.1 published 2026-12-17T06:33:19Z`; deploy-pages `v5.0.1 published 2026-09-01T21:31:19Z`.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (installed and type-checked this session; resolved set differs from STACK.md by the age rule)
- Architecture and build: HIGH (built and served; falsified checks)
- CSP: HIGH for Chromium (measured); MEDIUM for other browsers (ASSUMED)
- Vigenere ranking and bands: HIGH for the tested corpus and parameters; MEDIUM for generalisation (one novel)
- GitHub Pages behaviour not stated in docs: LOW (ASSUMED, planned E2E check)

**Research date:** 2026-12-23
**Valid until:** 2027-01-22 for package versions (fast-moving; re-run the resolution before installing). The Vigenere measurements and CSP findings remain valid until the toolchain changes.
