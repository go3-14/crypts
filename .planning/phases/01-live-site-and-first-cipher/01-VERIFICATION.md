---
phase: 01-live-site-and-first-cipher
verified: 2026-12-22T23:03:28Z
status: passed
score: 5/5 must-haves verified
covered_files: [".github/workflows/pages.yml",".npmrc",".nvmrc",".oxlintrc.json",".planning/phases/01-live-site-and-first-cipher/01-01-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-01-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-02-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-02-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-03-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-03-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-04-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-04-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-05-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-05-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-06-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-06-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-07-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-07-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-08-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-08-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-09-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-09-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-10-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-10-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-11-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-11-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-12-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-12-SUMMARY.md","README.md","app/algorithms/registry.ts","app/algorithms/types.ts","app/algorithms/vigenere/attack-map.ts","app/algorithms/vigenere/attacks/bruteForce.ts","app/algorithms/vigenere/attacks/ciphertextOnly.ts","app/algorithms/vigenere/attacks/index.ts","app/algorithms/vigenere/attacks/knownPlaintext.ts","app/algorithms/vigenere/attacks/reliability.json","app/algorithms/vigenere/attacks/reliability.ts","app/algorithms/vigenere/bruteTime.ts","app/algorithms/vigenere/examples.ts","app/algorithms/vigenere/inputRules.ts","app/algorithms/vigenere/leak/ColumnHistograms.tsx","app/algorithms/vigenere/leak/IocChart.tsx","app/algorithms/vigenere/leak/KasiskiTable.tsx","app/algorithms/vigenere/leak/LeakSection.tsx","app/algorithms/vigenere/leak/leak.css","app/algorithms/vigenere/listing.ts","app/algorithms/vigenere/manifest.ts","app/algorithms/vigenere/page.css","app/algorithms/vigenere/page.tsx","app/algorithms/vigenere/trace.ts","app/algorithms/vigenere/ui/InputPanel.tsx","app/algorithms/vigenere/ui/KnownPlaintextView.tsx","app/algorithms/vigenere/ui/RankedTable.tsx","app/algorithms/vigenere/ui/ReliabilityHint.tsx","app/algorithms/vigenere/ui/input.css","app/algorithms/vigenere/views/ShiftView.tsx","app/algorithms/vigenere/views/TabulaRecta.tsx","app/algorithms/vigenere/views/views.css","app/analysis/bigram.ts","app/analysis/candidates.ts","app/analysis/columns.ts","app/analysis/data/english-bigrams.json","app/analysis/english.ts","app/analysis/frequency.ts","app/analysis/ioc.ts","app/analysis/kasiski.ts","app/attacks/types.ts","app/catalogue/catalogue.json","app/catalogue/catalogue.ts","app/catalogue/types.ts","app/engine/limits.ts","app/engine/rng.ts","app/engine/vigenere.ts","app/env.d.ts","app/player/keymap.ts","app/player/reducer.ts","app/root.tsx","app/routes.ts","app/routes/cipher.tsx","app/routes/home.tsx","app/routes/not-found.tsx","app/trace/adapters.ts","app/trace/index.ts","app/trace/invariants.ts","app/trace/types.ts","app/ui/Icon.tsx","app/ui/StatusBadge.tsx","app/ui/TeachingNotice.tsx","app/ui/Tex.tsx","app/ui/ThemeSwitch.tsx","app/ui/algorithm/AlgorithmPage.tsx","app/ui/algorithm/SectionNav.tsx","app/ui/algorithm/algorithm.css","app/ui/attacks/AttackMap.tsx","app/ui/attacks/AttackRunner.tsx","app/ui/attacks/Markers.tsx","app/ui/attacks/attacks.css","app/ui/base.css","app/ui/planned/PlannedPage.tsx","app/ui/player/Player.css","app/ui/player/Player.tsx","app/ui/player/PlayerProvider.tsx","app/ui/player/PseudocodePanel.tsx","app/ui/player/Transport.tsx","app/ui/player/WorkedStep.tsx","app/ui/player/player.css","app/ui/player/usePlayback.ts","app/ui/theme.ts","app/ui/tokens.css","app/ui/tokens.source.json","app/ui/views/TapeRow.tsx","app/ui/views/TapeView.tsx","app/ui/views/TapeWindow.tsx","app/ui/views/scroll.ts","app/workers/attack.worker.ts","app/workers/harness.ts","app/workers/protocol.ts","app/workers/useAttack.ts","e2e/a11y.spec.ts","e2e/attack.spec.ts","e2e/layout.spec.ts","e2e/privacy-csp.spec.ts","e2e/routes.spec.ts","e2e/smoke.spec.ts","e2e/theme.spec.ts","package-lock.json","package.json","playwright.config.ts","react-router.config.ts","scripts/build-tokens.mjs","scripts/gen-bigram-table.mjs","scripts/postbuild.mjs","scripts/serve-built.mjs","scripts/smoke-live.mjs","tests/engine/analysis-basic.test.ts","tests/engine/analysis-kasiski-columns.test.ts","tests/engine/bigram.test.ts","tests/engine/brute-time.test.ts","tests/engine/catalogue.test.ts","tests/engine/contrast.test.ts","tests/engine/examples.test.ts","tests/engine/harness.test.ts","tests/engine/player-reducer.test.ts","tests/engine/trace-contract.test.ts","tests/engine/vigenere-ciphertext.test.ts","tests/engine/vigenere-known-brute.test.ts","tests/engine/vigenere.property.test.ts","tests/engine/vigenere.test.ts","tests/ui/attack-map.test.tsx","tests/ui/attack-runner.test.tsx","tests/ui/histograms.test.tsx","tests/ui/input-panel.test.tsx","tests/ui/known-plaintext-view.test.tsx","tests/ui/leak-ioc.test.tsx","tests/ui/page.test.tsx","tests/ui/player-sync.test.tsx","tests/ui/reliability-ranked.test.tsx","tests/ui/section-nav.test.tsx","tests/ui/tabula-follow.test.tsx","tests/ui/tape-window.test.tsx","tsconfig.engine.json","tsconfig.json","vite.config.ts","vitest.config.ts"]
covered_digest: "v4:sha256:9e8feec76188a5c920eb0a1810dbaaec9a9b934bbe6645ec94d4c1137a418bfb"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 4/5
  gaps_closed:
    - "Roadmap success criterion 5 and ATTK-06: the too-short example (31 letters) now explains why it fails (VG-01). CIPHER is not ranked first and the note states the letter count and the reason."
    - "CR-01: shortening, clearing or loading a shorter text at a late step no longer crashes the page"
    - "CR-02: a finished attack result clears after a change to the text, key, mode or attack settings"
    - "CR-03: the reliability sentence states the condition its rate was measured under"
    - "WR-01 to WR-24 and VG-02 from 01-REVIEW.md, fixed as recorded in 01-REVIEW-FIX.md"
  gaps_remaining: []
  regressions: []
prohibitions:
  - statement: "The runner must not present a candidate as recovered unless the page verified it; only the RankedTable match against the key used in encrypt mode and the known plaintext coverage may use the recovered role."
    plan: "01-09"
    verification: judgment
    verdict: "satisfied by code reading (non-authoritative LLM-judge verdict)"
    flagged: true
  - statement: "The page must not describe the teaching implementation as secure for real use and must not hide or dismiss the teaching-only notice."
    plan: "01-11"
    verification: judgment
    verdict: "satisfied by code reading and live check (non-authoritative LLM-judge verdict)"
    flagged: true
---

# Phase 1: Live Site and First Cipher Verification Report

**Phase Goal:** As a learner, I want to work through Vigenère on a public site, so that I can explain why a repeating key fails.
**Verified:** 2026-12-22T23:03:28Z
**Status:** passed
**Re-verification:** Yes, after gap closure and the code review fixes (01-REVIEW-FIX.md)
**Branch verified:** docs/phase-01-complete at 7f24b5f (same code as master)

**Flag for the coordinator:** Status is `passed` on the basis of the evidence below. Two judgment-tier prohibitions (plans 01-09 and 01-11) carry `flagged: true`. Both were judged satisfied by reading the code, and that verdict is non-authoritative. If this run is interactive, those two items need a human decision, and the status would become `human_needed`. One unit test (section navigation timing) failed once in the full run, and it passes when run alone. See Warnings.

## Summary

The learner-facing goal holds on the built site and on the live site at https://gopi.is-a.dev/crypts/. All five roadmap success criteria are met. The one blocking gap from the earlier verification (the 31-letter example did not explain itself) is closed: the note now states the 31-letter length, says why the attack is unreliable, and CIPHER is no longer ranked first. The three critical review fixes (CR-01, CR-02, CR-03) behave as specified in the browser and are covered by named tests. The live site passes the post-deploy smoke script (7 of 7) and a browser walk of the Vigenère page (15 of 15 plus 16 of 16 in a regression pass).

## Goal Achievement

### Observable Truths (roadmap success criteria)

| # | Truth (roadmap success criterion) | Status | Evidence |
| - | --------------------------------- | ------ | -------- |
| 1 | Public site; 42 pages browsable by family and status, unfinished marked planned; Vigenère at its own URL; light and dark themes | ✓ VERIFIED (local build and live site) | Live: `scripts/smoke-live.mjs https://gopi.is-a.dev/crypts/` passes 7 of 7, including the home heading and the summary "42 pages in 10 families" with every catalogue name listed, both Vigenère URL forms return 200 with the heading "Vigenère cipher", an unknown address returns 404, the first script asset loads as JavaScript, and the CSP meta tag is present. Live browser: Dark sets `data-theme="dark"`. E2E: SITE-01 home lists 42 rows (routes.spec), SITE-05 theme persistence and system dark (theme.spec), SITE-07 routes and 404 (routes.spec). |
| 2 | Four sections; formula, key details and dated status; edit text and key with live updates; reset to example; invalid key explained; teaching notice | ✓ VERIFIED (local unit and UI tests; live browser) | Live: each section button sets `aria-current="true"` (4 of 4). An invalid key ("LE MON") shows "Key letters must be A to Z. Remove the space." The teaching notice "For teaching only." is rendered under the title with zero buttons inside it. Unit and UI tests: input-panel, section-nav, page, and the Reset confirmation (WR-09). |
| 3 | Play, pause, step both ways, scrub, change speed by mouse or keyboard; pseudocode, worked formula and explanation in sync; colour plus a non-colour cue | ✓ VERIFIED (live browser; local unit tests) | Live: Go to start and Go to end move the step (0 to 374 of 374). Keyboard: Home then ArrowRight moves the tape from step 0 to step 1 (the tape window must hold focus; WR-23 excludes native controls by design). Worked formula at step 1 reads "(8 + 2) mod 26 = 10". Unit: player-reducer (includes WR-13 modifier chords), player-sync, tape-window, and tabula-follow (WR-12). |
| 4 | Kasiski distances, index of coincidence by key length, per-column histograms for the current ciphertext, with what they can and cannot show, and an expandable IoC note | ✓ VERIFIED (live browser; local unit tests) | Live: Kasiski section, index of coincidence section, the limits statement ("do not prove the key length"), and "Column 1 of" histogram readout all present. Unit: leak-ioc, histograms (including WR-11 keyboard-only announcements), and the WR-15 Show all test. |
| 5 | Attack map; live key recovery and known-plaintext attack with progress, cancel and ranked keys with reliability; the too-short example fails and explains why | ✓ VERIFIED (live browser; E2E) | Live, 31-letter example: ciphertext-only attack finishes; the note reads "Often fails. This text has 31 letters, too few for the letter patterns to show. Even 12-letter keys fail more than half the time at this length, and longer keys are harder. Try a longer text."; rank 1 is not CIPHER ("None of these is the key you used. Closest: rank 1, with 1 of 6 letters correct."). The data supports the copy: the measured success rate for 31 letters with a 12-letter key is 0 of 200 (reliability.json). E2E: ATTK-05 ciphertext-only ranks CIPHER first on the default example; ATTK-04 brute force at five letters shows progress, stays responsive to Step forward, cancels to "Partial", and cancels on input change. Worker backstop test passes. |

**Score:** 5/5 roadmap success criteria verified.

### Closed gap and critical fixes (re-verification focus)

| Item | Status | Evidence |
| ---- | ------ | -------- |
| VG-01: 31-letter example explains itself | ✓ VERIFIED | Live browser (see SC 5). Named test: `VG-01: the too-short example explains why it fails and CIPHER is not ranked first` in `tests/ui/page.test.tsx`, passing. The often-fails reading quotes no rate, so it cannot contradict its own band. |
| CR-01: shortening the text at a late step crashed the page | ✓ VERIFIED | Live: going to the end, then loading the too-short example, keeps the page (no error boundary text). Named tests: three `CR-01` tests in `tests/ui/page.test.tsx` (shorten, clear, too-short example) and the route error boundary test, all passing. Code: `app/ui/player/Player.tsx` clamps the step during render; `app/routes/cipher.tsx` exports `ErrorBoundary` with a plain message and a "Reload this page" button. |
| CR-02: a finished attack kept its result after an edit | ✓ VERIFIED | Live: changing the key clears "Finished." Named tests: three `CR-02` tests (text, key, Use this key) in `tests/ui/page.test.tsx`, passing. Code: `app/algorithms/vigenere/page.tsx` resets a finished, cancelled or failed result to idle on change. Cancellation of a run in progress on input change is also exercised by e2e ATTK-04. |
| CR-03: the reliability sentence quoted a rate measured under a different condition | ✓ VERIFIED | Code: `app/algorithms/vigenere/ui/ReliabilityHint.tsx` states "texts of N letters with a m-letter key were fully recovered in p of 200 runs" and says the key length is estimated. Copy assertions in `tests/ui/reliability-ranked.test.tsx` pass. |
| Other review findings WR-01 to WR-24, VG-02 | ✓ VERIFIED (named tests, passing in the full unit and UI run, except the timing test in Warnings) | Code locations and test names are recorded in 01-REVIEW-FIX.md. WR-08, WR-09 and WR-16 were not walked in the live browser in this pass; they are covered by unit tests. |

### Deferred Items

None. No item was deferred to a later phase.

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
| ----------- | -------------- | ----------- | ------ | -------- |
| SITE-01 | 01-03, 01-12 | Browse every algorithm by family with status; unfinished marked planned | ✓ SATISFIED | E2E SITE-01 (42 rows, Vigenère open). Live smoke: catalogue summary and every name present. |
| SITE-05 | 01-03, 01-12 | Light and dark themes, following the system by default | ✓ SATISFIED | E2E theme.spec (persistence, system dark). Live: Dark sets data-theme. |
| SITE-07 | 01-01, 01-12 | Public address; every page loads from its own URL | ✓ SATISFIED (live) | Live smoke 7 of 7 at https://gopi.is-a.dev/crypts/; live browser 200 on both Vigenère URL forms, 404 on an unknown route, requests only to the live host. |
| PAGE-01 | 01-10 | Sticky section navigation between four sections | ✓ SATISFIED | Live: 4 of 4 buttons set aria-current. Unit: section-nav. E2E: section navigation reachable by Tab. |
| PAGE-02 | 01-11 | Formula, key and block size, security status with as-of date | ✓ SATISFIED | Catalogue entry status "broken" with asOf 2026-12-23 (`app/catalogue/catalogue.json`, `app/algorithms/vigenere/manifest.ts`). The overview rows were not rechecked live in this pass; they were confirmed in the earlier browser walk. |
| PAGE-03 | 01-10, 01-11 | Edit input and key with live updates; reset to example | ✓ SATISFIED | Live: key change clears results; Reset and Load examples work; unit input-panel and page tests. |
| PAGE-04 | 01-10 | Explain why a key or input is invalid | ✓ SATISFIED | Live: "Key letters must be A to Z. Remove the space." |
| PAGE-06 | 01-11 | Expandable derivations and notes | ✓ SATISFIED | Live: Kasiski and index of coincidence sections present; unit leak-ioc. |
| PAGE-07 | 01-07, 01-08, 01-09 | Plaintext, key, ciphertext, intermediate and recovered data by colour and a non-colour cue | ✓ SATISFIED | Marker shapes and text labels in RankedTable and KnownPlaintextView; E2E a11y (axe, light and dark) passes on the Vigenère page. |
| PAGE-08 | 01-10 | Teaching-only notice, not dismissible | ✓ SATISFIED | Live: notice rendered under the title with zero buttons inside it. Code: `app/ui/TeachingNotice.tsx` has no close control. |
| PLAY-01 | 01-07, 01-11 | Play, pause, step, scrub, speed by mouse or keyboard | ✓ SATISFIED | Live: Go to start and end, keyboard ArrowRight. Unit: player-reducer and keymap tests. |
| PLAY-02 | 01-07, 01-11 | Current pseudocode line highlighted in sync | ✓ SATISFIED | Unit: player-sync and worked-step tests; pseudocode panel in the page. |
| PLAY-03 | 01-07, 01-11 | Formula with current values and plain explanation per step | ✓ SATISFIED | Live: "(8 + 2) mod 26 = 10" at step 1. |
| ATTK-01 | 01-09 | Attack map with the same columns on every page | ✓ SATISFIED | Unit: attack-map tests (six rows, eight columns). |
| ATTK-02 | 01-09 | Cause separate from demo feasibility | ✓ SATISFIED | Unit: attack-map tests; separate Cause and Feasibility columns. |
| ATTK-04 | 01-05, 01-06, 01-09, 01-11, 01-12 | Live attack with progress and cancel without freezing | ✓ SATISFIED | E2E ATTK-04 and worker backstop pass; WR-04 test (cancelled run shows the best keys tried, marked partial). |
| ATTK-05 | 01-06, 01-09 | Ranked candidates with scores, not one answer | ✓ SATISFIED | E2E ATTK-05 (CIPHER first on the default example); live: ranked table with Top label, scores and "Use this key". |
| ATTK-06 | 01-06, 01-09, 01-11 | Told how reliable the statistical attack is for the current text length; can load a too-short example | ✓ SATISFIED | Live: 31-letter note explains the length and the reason; reliability.json supports the claim. Previously BLOCKED; closed by VG-01. |
| POLY-01 | 01-04, 01-08, 01-11 | Vigenère Kasiski, index of coincidence by key length, per-column histograms, known plaintext | ✓ SATISFIED | Live: Kasiski, index of coincidence and histogram readouts present. Unit: leak-ioc, histograms, known-plaintext-view (WR-01 and WR-02 conflicts and assumed length). |

### Required Artifacts and Key Links

`gsd-tools query verify.artifacts` and `verify.key-links` were run across all 12 plans.

| Plan | Artifacts | Key links | Notes |
| ---- | --------- | --------- | ----- |
| 01-01 to 01-08, 01-11 | all pass | all pass | |
| 01-09 | 4 of 7 pass | 2 of 3 pass | The three failing artifacts (`app/ui/attacks/ReliabilityHint.tsx`, `RankedTable.tsx`, `KnownPlaintextView.tsx`) moved to `app/algorithms/vigenere/ui/` under WR-19 (a planned decision). The moved files exist, are imported by `app/algorithms/vigenere/page.tsx`, and the reliability link resolves. This is a stale path in the plan, not missing code. |
| 01-10 | 3 of 4 pass | 1 of 3 pass | `app/ui/input/InputPanel.tsx` moved to `app/algorithms/vigenere/ui/InputPanel.tsx` (WR-19). The file is imported by `page.tsx` and its links to `engine/vigenere` and `examples` resolve by relative path. Stale plan path. |
| 01-12 | 3 of 4 pass | 3 of 3 pass | `e2e/attack.spec.ts` is reported as "Missing pattern: Partial. Cancelled after". The spec asserts `/Partial\. Cancelled after/`, the same text. The e2e test passes. Checker false negative. |

### Quality Gates (run on this branch, this verification)

| Gate | Command | Result |
| ---- | ------- | ------ |
| Typecheck | `npm run typecheck` | Exit 0 |
| Lint | `npm run lint` | Exit 0, 0 errors, 9 warnings (see Anti-Patterns) |
| Format | `npm run format:check` | Exit 0 |
| Unit and UI | `CHROME_EXE=/usr/bin/chromium npm test` | Exit 1. 289 of 290 passed in 26 files. One timing test failed once (see Warnings). Run alone, the file passes 3 of 3. |
| Build | `npm run build` | Exit 0. 86 HTML files, 42 cipher alias pages, CSP hashes per page, 404.html and .nojekyll written. Vite chunk-size note (informational). |
| End-to-end | `CHROME_EXE=/usr/bin/chromium npx playwright test` | Exit 0. 25 of 25 passed. |
| Live smoke | `node scripts/smoke-live.mjs https://gopi.is-a.dev/crypts/` | Exit 0. 7 of 7 passed. |

### Behavioural Spot-Checks (Step 7b)

| Behaviour | Method | Result | Status |
| --------- | ------ | ------ | ------ |
| Live home and Vigenère URLs, 404 on unknown route | Live smoke script and browser | 200, 200, 404 | ✓ PASS |
| 31-letter example note explains the length | Live browser, attack run | Note matches the VG-01 copy | ✓ PASS |
| CIPHER not ranked first on the 31-letter example | Live browser | Rank 1 is not CIPHER; closest is 1 of 6 letters | ✓ PASS |
| Going to the end then loading the short example keeps the page | Live browser | No error page | ✓ PASS (CR-01) |
| Changing the key clears a finished result | Live browser | "Finished." gone | ✓ PASS (CR-02) |
| Section navigation sets aria-current | Live browser, 4 buttons | 4 of 4 | ✓ PASS |
| Keyboard step on the tape | Live browser, tape focused, ArrowRight | Step 0 to 1 | ✓ PASS |
| Teaching notice has no close control | Live browser | Zero buttons in the notice | ✓ PASS |
| No uncaught errors; requests only to the live host | Live browser | None; one host | ✓ PASS |
| Single console error | Live browser | The browser's own log for the deliberate unknown-route visit, not a page error | ✓ PASS (expected) |

### Probe Execution (Step 7c)

No probe scripts exist (`scripts/*/tests/probe-*.sh` finds none) and no plan declares one. Not applicable.

### Anti-Patterns Scan (Step 7)

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| tests/ui/section-nav.test.tsx | 53-57 | Initial `aria-current` check times out under full parallel load | ⚠️ Warning | Timing flake, not a product defect. See Warnings. |
| app/ui/ThemeSwitch.tsx | 24 | setState inside an effect (lint) | ⚠️ Warning | Possible extra render. Pre-existing. |
| app/ui/attacks/AttackRunner.tsx | 211, 278, 293 | Static element with handler; role on progressbar and status (lint) | ⚠️ Warning | Pre-existing lint notes. The live announcements work (WR-11). |
| app/algorithms/vigenere/leak/ColumnHistograms.tsx | 343, 346, 347 | Handlers and tabIndex on non-interactive elements (lint) | ⚠️ Warning | Pre-existing. Keyboard histogram moves work (live and unit). |
| tests/engine/harness.test.ts, app/routes/cipher.tsx | 103, 60 | Generator without yield; component created during render (lint) | ⚠️ Warning | Pre-existing, part of the 9 lint warnings. Not blocking. |
| app/algorithms/vigenere/ui/ReliabilityHint.tsx | 37 | Copy says "nearest measured length" for key lengths 9 and 11, where the code uses the next higher column (a tie in distance) | ℹ️ Info | Wording only. The reading is still conservative. |

Debt-marker gate: no TBD, FIXME, XXX, TODO or HACK in `app`, `scripts`, `e2e`, `tests` or `.github`. No em dash in those paths. No blocker anti-pattern found.

## Human Verification

### Flagged prohibitions (judgment tier, non-authoritative)

These two items come from the plans' `must_haves.prohibitions` and carry `flagged: true`. The verifier judged both satisfied by reading the code and by the live check. The verdict is an LLM-judge reading, not a human decision. Please confirm or reject them.

1. **Plan 01-09: recovered role.** Prohibition: the runner must not present a candidate as recovered unless the page verified it. Evidence: `encryptMatch` is computed only in encrypt mode (`app/algorithms/vigenere/page.tsx`), and `RankedTable` gives the recovered role only to that match. `KnownPlaintextView` reports recovery only when coverage is complete, there is no conflict, and the assumed length is right. `AttackRunner` assigns no recovered role.
2. **Plan 01-11: not secure, not hidden.** Prohibition: the page must not describe the implementation as secure and must not hide or dismiss the teaching notice. Evidence: `app/ui/TeachingNotice.tsx` says "For teaching only... not hardened... Do not use it to protect real data", has no close control, and is rendered by `AlgorithmPage` on the Vigenère page. Live check: zero buttons inside the notice.

### Optional follow-ups (not success criteria, not required for this phase)

These checks need a person. They are optional and do not change the status.

- Screen reader pass (NVDA or VoiceOver) on the attack runner: progress and the Partial, Finished and Input changed messages, and tape reach by arrow keys.
- Browsers other than Chromium (Firefox, Safari).
- Phone-width layout on a real device, in light and dark themes.
- Trying the page with two or three learners and asking them to explain why a repeating key fails.
- Content review: Gutenberg source records and licences, the research-derived reliability table, and the decision to list toy-lwe as a topic.

### Planning-document housekeeping (not gaps)

- `.planning/REQUIREMENTS.md` still has 87 unchecked requirement boxes for Phase 1.
- `01-VALIDATION.md` still has `nyquist_compliant: false`.
- Plan frontmatter for 01-09 and 01-10 still names the pre-move paths (WR-19). The e2e checker false negative on 01-12 is unchanged.

## Gaps Summary

No blocking gaps. The previous gap (the 31-letter example did not explain itself, SC 5 and ATTK-06) is closed. CR-01, CR-02 and CR-03 are fixed and covered.

## Warnings (non-blocking)

1. **Timing flake in `tests/ui/section-nav.test.tsx`.** On the one full `npm test` run, "scrolling so How it works is under the margin makes it the active item" timed out at its first check (the Overview button should have `aria-current="true"`). Run alone, the file passes 3 of 3, and section navigation passes in the live browser (4 of 4) and in the e2e Tab test. The failure is test timing under parallel load and is not a product defect. Follow-up: make the test wait for the initial state or give the scroll more time. The verifier did not run the full suite a second time.
2. **Lint.** 9 warnings, 0 errors (listed under Anti-Patterns). Same as the review fix report.
3. **Planning documents.** See Human Verification, planning-document housekeeping.
4. **Plan paths for moved components.** Plans 01-09 and 01-10 name the pre-move paths. Update the frontmatter so `verify.artifacts` reports the phase clean.

## Method

- Items the live browser did not recheck in this pass (for example the overview rows and WR-08, WR-09, WR-16) rest on the named unit and e2e tests, and are stated as such above.
- Re-verification against the earlier report, which was stale because source files changed (the review fixes and the move under `app/algorithms/vigenere/ui/`).
- Gates run in this verification: typecheck, lint, format check, unit and UI tests (once, with `CHROME_EXE=/usr/bin/chromium`), production build, e2e suite (25 tests, Playwright starts its own local server and stops it), and the artifact and key-link checks for all 12 plans.
- Live site checked with `scripts/smoke-live.mjs https://gopi.is-a.dev/crypts/` and with two Chromium scripts run from outside the repository: a success-criteria walk (15 checks, including the 31-letter note, CR-01 and CR-02) and a regression pass over criteria 1 to 4 (16 checks). No source file was changed and nothing was committed. No local server was started by this verification. The local e2e server was started and stopped by Playwright.
- Fingerprint: `query verification.fingerprint` over the implementation, configuration, test, e2e, script and workflow files, with the phase's own plans and summaries included automatically.

_Verified: 2026-12-22T23:03:28Z_
_Verifier: Claude (gsd-verifier)_
