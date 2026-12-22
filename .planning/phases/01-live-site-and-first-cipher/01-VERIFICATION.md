---
phase: 01-live-site-and-first-cipher
verified: 2026-12-22T22:09:04Z
status: gaps_found
score: 4/5 must-haves verified
covered_files: [".github/workflows/pages.yml",".npmrc",".nvmrc",".oxlintrc.json",".planning/phases/01-live-site-and-first-cipher/01-01-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-01-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-02-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-02-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-03-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-03-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-04-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-04-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-05-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-05-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-06-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-06-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-07-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-07-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-08-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-08-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-09-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-09-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-10-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-10-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-11-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-11-SUMMARY.md",".planning/phases/01-live-site-and-first-cipher/01-12-PLAN.md",".planning/phases/01-live-site-and-first-cipher/01-12-SUMMARY.md","README.md","app/algorithms/registry.ts","app/algorithms/types.ts","app/algorithms/vigenere/attack-map.ts","app/algorithms/vigenere/attacks/bruteForce.ts","app/algorithms/vigenere/attacks/ciphertextOnly.ts","app/algorithms/vigenere/attacks/index.ts","app/algorithms/vigenere/attacks/knownPlaintext.ts","app/algorithms/vigenere/attacks/reliability.json","app/algorithms/vigenere/attacks/reliability.ts","app/algorithms/vigenere/bruteTime.ts","app/algorithms/vigenere/examples.ts","app/algorithms/vigenere/inputRules.ts","app/algorithms/vigenere/leak/ColumnHistograms.tsx","app/algorithms/vigenere/leak/IocChart.tsx","app/algorithms/vigenere/leak/KasiskiTable.tsx","app/algorithms/vigenere/leak/LeakSection.tsx","app/algorithms/vigenere/leak/leak.css","app/algorithms/vigenere/listing.ts","app/algorithms/vigenere/manifest.ts","app/algorithms/vigenere/page.css","app/algorithms/vigenere/page.tsx","app/algorithms/vigenere/trace.ts","app/algorithms/vigenere/views/ShiftView.tsx","app/algorithms/vigenere/views/TabulaRecta.tsx","app/algorithms/vigenere/views/views.css","app/analysis/bigram.ts","app/analysis/candidates.ts","app/analysis/columns.ts","app/analysis/data/english-bigrams.json","app/analysis/english.ts","app/analysis/frequency.ts","app/analysis/ioc.ts","app/analysis/kasiski.ts","app/attacks/types.ts","app/catalogue/catalogue.json","app/catalogue/catalogue.ts","app/catalogue/types.ts","app/engine/limits.ts","app/engine/rng.ts","app/engine/vigenere.ts","app/env.d.ts","app/player/keymap.ts","app/player/reducer.ts","app/root.tsx","app/routes.ts","app/routes/cipher.tsx","app/routes/home.tsx","app/routes/not-found.tsx","app/trace/adapters.ts","app/trace/index.ts","app/trace/invariants.ts","app/trace/types.ts","app/ui/Icon.tsx","app/ui/StatusBadge.tsx","app/ui/TeachingNotice.tsx","app/ui/Tex.tsx","app/ui/ThemeSwitch.tsx","app/ui/algorithm/AlgorithmPage.tsx","app/ui/algorithm/SectionNav.tsx","app/ui/algorithm/algorithm.css","app/ui/attacks/AttackMap.tsx","app/ui/attacks/AttackRunner.tsx","app/ui/attacks/KnownPlaintextView.tsx","app/ui/attacks/Markers.tsx","app/ui/attacks/RankedTable.tsx","app/ui/attacks/ReliabilityHint.tsx","app/ui/attacks/attacks.css","app/ui/base.css","app/ui/input/InputPanel.tsx","app/ui/input/input.css","app/ui/planned/PlannedPage.tsx","app/ui/player/Player.css","app/ui/player/Player.tsx","app/ui/player/PlayerProvider.tsx","app/ui/player/PseudocodePanel.tsx","app/ui/player/Transport.tsx","app/ui/player/WorkedStep.tsx","app/ui/player/player.css","app/ui/player/usePlayback.ts","app/ui/theme.ts","app/ui/tokens.css","app/ui/tokens.source.json","app/ui/views/TapeRow.tsx","app/ui/views/TapeView.tsx","app/ui/views/TapeWindow.tsx","app/ui/views/scroll.ts","app/workers/attack.worker.ts","app/workers/harness.ts","app/workers/protocol.ts","app/workers/useAttack.ts","e2e/a11y.spec.ts","e2e/attack.spec.ts","e2e/layout.spec.ts","e2e/privacy-csp.spec.ts","e2e/routes.spec.ts","e2e/smoke.spec.ts","e2e/theme.spec.ts","package-lock.json","package.json","playwright.config.ts","react-router.config.ts","scripts/build-tokens.mjs","scripts/gen-bigram-table.mjs","scripts/postbuild.mjs","scripts/serve-built.mjs","scripts/smoke-live.mjs","tests/engine/analysis-basic.test.ts","tests/engine/analysis-kasiski-columns.test.ts","tests/engine/bigram.test.ts","tests/engine/catalogue.test.ts","tests/engine/contrast.test.ts","tests/engine/examples.test.ts","tests/engine/harness.test.ts","tests/engine/player-reducer.test.ts","tests/engine/trace-contract.test.ts","tests/engine/vigenere-ciphertext.test.ts","tests/engine/vigenere-known-brute.test.ts","tests/engine/vigenere.property.test.ts","tests/engine/vigenere.test.ts","tests/ui/attack-map.test.tsx","tests/ui/attack-runner.test.tsx","tests/ui/histograms.test.tsx","tests/ui/input-panel.test.tsx","tests/ui/leak-ioc.test.tsx","tests/ui/page.test.tsx","tests/ui/player-sync.test.tsx","tests/ui/reliability-ranked.test.tsx","tests/ui/section-nav.test.tsx","tests/ui/tape-window.test.tsx","tsconfig.engine.json","tsconfig.json","vite.config.ts","vitest.config.ts"]
covered_digest: "v4:sha256:d0c47bdbe288dd9bac370da2e2108d616fb1e1e1585c4abd6f84cf64e7fe9d14"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "A too-short example fails and explains why, and the reliability hint tells the user how reliable the attack is for the current text length (Success Criterion 5; ATTK-06; plan 01-09 ReliabilityHint copy rule)"
    status: failed
    reason: "Loading the 31-letter too-short example and running ciphertext-only gives a suggested key length above 12. The reliability band is often-fails, but ReliabilityHint takes the long-key branch for every band, so the page shows 'Often fails. Key lengths above 12 were not measured, so there is no success rate to show.' The band and the sentence contradict each other, and the sentence explains the failure by key length. The text length (31 letters) is never stated. The often-fails sentence that quotes the letter count is unreachable on this path."
    artifacts:
      - path: "app/ui/attacks/ReliabilityHint.tsx"
        issue: "bodyText() returns the long-key 'not measured' sentence at line 47 before the band switch at line 56, so reason long-key with band often-fails never reaches the often-fails copy."
      - path: "app/algorithms/vigenere/attacks/reliability.ts"
        issue: "Returns band often-fails with reason long-key for key lengths above 12 (lines 88 to 100); the band is correct, the copy is not."
    missing:
      - "For reason long-key with band often-fails, show the often-fails sentence with this text's letter count (This text has N letters, so at this length the attack often fails. Treat the ranking as a guess and try a longer text.) and do not show the 'no success rate' sentence."
      - "Reserve the 'Key lengths above 12 were not measured' sentence for band not-measured only."
      - "Add a UI test in tests/ui/reliability-ranked.test.tsx and an e2e check that the 31-letter example shows its letter count and no 'no success rate' sentence."
---

# Phase 1: Live Site and First Cipher Verification Report

**Phase Goal:** As a learner, I want to work through Vigenère on a public site, so that I can explain why a repeating key fails.
**Verified:** 2026-12-22T22:09:04Z
**Status:** gaps_found
**Re-verification:** No, initial verification
**Branch verified:** phase-01-live-site-and-first-cipher (85 commits ahead of master, clean working tree)

## Summary

The built site works as a learner would use it, and four of the five roadmap success criteria are fully met on the local build. Success Criterion 5 has one blocking defect: the too-short example does fail, but the reliability note that should explain why is wrong for that example. It states that key lengths above 12 were not measured, under an "Often fails" label, and never mentions the 31-letter text length. Everything else in the attack page (ciphertext-only ranking, known-plaintext recovery, five-letter brute force with live progress and cancel, input-change cancellation, and the worker-unavailable fallback) behaved as specified.

Deployment items (the live GitHub Pages address, both URL forms on the live host, and the live 404) are pending the merge and are listed under Human Verification as post-merge checks. They are not counted as failures.

## Goal Achievement

### Observable Truths (roadmap success criteria)

| # | Truth (roadmap success criterion) | Status | Evidence |
| - | --------------------------------- | ------ | -------- |
| 1 | Site at a public address; browse 42 pages by family and status with unfinished marked planned; open Vigenère from its own URL; light and dark themes | ✓ VERIFIED (local build); live address is post-merge | Home: 42 `catalogue-row` rows, 10 family headings, summary "42 pages in 10 families. 1 open.", Broken filter gives "17 of 42 pages shown", Vigenère row links to /crypts/ciphers/vigenere, /crypts/ciphers/vigenere/ both load with h1 "Vigenère cipher", /crypts/ciphers/aes/ shows Planned without teaching notice, unknown slug shows "No page at this address". Theme: Dark sets data-theme and crypts-theme=dark, persists on reload, System removes data-theme, system dark with no stored choice gives rgb(15, 15, 17). Local server returns 200 for both URL forms and 404 for unknown paths. |
| 2 | Move between four sections; read formula, key details and dated status; edit text and key with live updates; reset to example; see why an invalid key is rejected; teaching notice | ✓ VERIFIED | Section nav: each of the four buttons sets aria-current and scrolls to its section. Formula KaTeX present; "Broken, as of 2026-12-23"; Block size, Alphabet, Input rule rows present. Key CIPHER changed to LEMON: key length 5 and the ciphertext row changes (cell 0 becomes T). "LE MON" shows "Key letters must be A to Z. Remove the space." with banner "Showing results for the last valid key: LEMON". 65 letters shows "Keys are limited to 64 letters...". 401 characters shows the 400-character notice. Empty text shows "Nothing to analyse yet". Reset to example opens "Replace input" dialog when the input differs; Keep my input keeps text; Replace input restores 374 characters and key CIPHER. Teaching notice always rendered under the title with no close control. |
| 3 | Play, pause, step both ways, scrub, change speed, by mouse or keyboard; pseudocode, worked formula and explanation in sync; colour plus non-colour cue | ✓ VERIFIED | Play advances step 0 to 1 at 1x (800 ms). Step back and forward, Step slider End/Home, Go to start/end, speed list 0.5x/1x/2x/4x. Keyboard: ArrowRight steps on the tape, Space toggles play, End and Home jump, Shift+ArrowRight moves one line of 16. Worked example step 1: header "Encrypt, step 1 of 12, Line 8 of 10", pseudocode line 8 current, lines 3, 4, 7, 9, 10 ran, worked formula "(0 + 11) mod 26 = 11", explanation "...which is L." Passed-through space (step 7 of ATTACK AT DAWN): line 5 current, lines 3, 4, 6 ran, no worked formula, explanation "Other characters pass through unchanged and do not advance the key". Tape screenshot: filled circle, diamond and triangle markers with text labels, dashed key-group dividers, outlined current cell. |
| 4 | Kasiski distances, index of coincidence by key length, per-column histograms for the current ciphertext, with what they can and cannot show and an expandable IoC note | ✓ VERIFIED | Kasiski table with positions from 1 (e.g. KTCIO length 5 at 6, 180, distance 174, factors 2, 3, 6). IoC chart values table has 20 rows; length 6 flagged Top with mean 0.062; caption "Multiples of the true key length score as high as the length itself..." present. Histograms: "Column 1 of 6, 50 letters", Fit values, Best fit sets the slider, Key length 1 shows "A key of length 1 is a Caesar cipher. The column chart is the whole text." and one column; key length 20 gives 20 columns with no horizontal overflow at 1280px. Limits statement present ("These charts show evidence of a repeating key. They do not prove the key length..."). Index of coincidence note is closed by default and opens. |
| 5 | Attack map; live key recovery and known-plaintext attack with progress, cancel, ranked keys with reliability; too-short example fails and explains why | ✗ FAILED (BLOCKER) on the "explains why" clause; other clauses VERIFIED | Attack map: six rows with the same eight columns. Ciphertext only on the default example: "Finished.", rank 1 CIPHER with label Top and "Matches the key you used", score -2.487, gap line "0.085". Known plaintext ATTACK at start 1 on the worked example: "Covers key positions 1, 2, 3, 4, 5 of 5" and "Recovered from the known text you supplied", key LEMON. Brute force at five letters: "Trying keys" seen within 91 ms; progress "65,536 of 11,881,376"; Step forward during the run moves the counter from step 0 to 1 in 22 ms; Cancel gives "Partial. Cancelled after 1,048,576 of 11,881,376 candidates."; changing the text during a run shows "Input changed, so the attack was cancelled. Run it again on the new text." Too-short example (31 letters): runs, rank 1 is "None of these is the key you used. Closest: rank 1, with 1 of 6 letters correct" but the reliability note reads "Often fails. Key lengths above 12 were not measured, so there is no success rate to show." (defect, see gaps). A 12-letter text gives "Not measured. Texts shorter than 31 letters were not measured... This text has 12 letters...", which is correct. |

**Score:** 4/5 roadmap success criteria verified (criterion 1 verified locally, with the live address pending the merge). Criterion 5 is blocked by the reliability-note defect.

### Requirements Coverage

| Requirement | Source Plan(s) | Description | Status | Evidence |
| ----------- | -------------- | ----------- | ------ | -------- |
| SITE-01 | 01-03, 01-12 | Browse every algorithm by family with status; unfinished marked planned | ✓ SATISFIED | 42 rows, 10 families, status filter, Open and Planned rows (browser walkthrough; e2e routes.spec SITE-01). |
| SITE-05 | 01-03, 01-12 | Light and dark themes, following system by default | ✓ SATISFIED | Dark, Light, System behaviour, reload persistence, system dark background rgb(15, 15, 17) (browser; e2e theme.spec). |
| SITE-07 | 01-01, 01-12 | Public address; every page loads from its own URL | ✓ SATISFIED locally, live pending | Local build: both Vigenère URL forms return 200, planned and unknown routes render, no third-party requests during load or edits. Live host checks are post-merge (see Human Verification). |
| PAGE-01 | 01-10 | Sticky section navigation between four sections | ✓ SATISFIED | Four buttons update aria-current and scroll; e2e a11y tests section nav reachable by Tab. |
| PAGE-02 | 01-11 | Formula, key and block size, security status with as-of date | ✓ SATISFIED | Overview rows: Formula (KaTeX), Key, Block size, Alphabet, Input rule, Security status Broken as of 2026-12-23, Quantum marker Not applicable. |
| PAGE-03 | 01-10, 01-11 | Edit input and key with live updates; reset to example | ✓ SATISFIED | Key CIPHER to LEMON changes the ciphertext tape and the attack ranks LEMON first; reset dialog only when input differs; decrypt of LXFOPVEFRNHR with LEMON reaches ATTACKATDAWN (decrypt End-state checked in walkthrough). |
| PAGE-04 | 01-10 | Explain why a key or input is invalid | ✓ SATISFIED | Space, 65-letter and empty-key messages, with last-valid-key banner. |
| PAGE-06 | 01-11 | Expandable derivations and notes | ✓ SATISFIED | Index of coincidence and Kasiski examination collapsibles, closed by default, expand on click. |
| PAGE-07 | 01-07, 01-08, 01-09 | Plaintext, key, ciphertext, intermediate and recovered data by colour and a non-colour cue | ✓ SATISFIED | Tape rows carry text labels and marker shapes (circle, diamond, triangle); screenshot confirms; axe reports no serious or critical violation in light and dark. |
| PAGE-08 | 01-10 | Teaching-only notice | ✓ SATISFIED | Notice rendered under the title on the Vigenère page with no dismiss control; absent on the planned page by design. |
| PLAY-01 | 01-07, 01-11 | Play, pause, step, scrub, speed by mouse or keyboard | ✓ SATISFIED | Walkthrough of every transport control and keymap entry; Space, arrows, Home, End, Shift+arrow. |
| PLAY-02 | 01-07, 01-11 | Current pseudocode line highlighted in sync | ✓ SATISFIED | Letter step: main line shift, ran lines loop, test, key, emit, advance. Passed-through step: pass-output main, ran pass-continue. |
| PLAY-03 | 01-07, 01-11 | Formula with current values and plain explanation per step | ✓ SATISFIED | Worked step shows (0 + 11) mod 26 = 11 with the explanation text; start and passed-through steps show no formula and an explanation. |
| ATTK-01 | 01-09 | Attack map with the same columns on every page | ✓ SATISFIED | Eight columns: Attack, Attacker needs, Exploits, Result, Complexity, Cause, Feasibility, Demo. |
| ATTK-02 | 01-09 | Cause separate from demo feasibility | ✓ SATISFIED | Separate Cause and Feasibility columns with values such as "Practical", "Toy parameters only (short keys)". |
| ATTK-04 | 01-05, 01-06, 01-09, 01-11, 01-12 | Live attack with progress and cancel without freezing | ✓ SATISFIED | Brute force five letters: progress from 91 ms, Step forward 22 ms during run, cancel returns Partial. Worker-unavailable fallback text and Step forward still working (e2e attack.spec backstop). |
| ATTK-05 | 01-06, 01-09 | Ranked candidates with scores, not one answer | ✓ SATISFIED | Ranked table with Rank, Key candidate, Score, Preview, Use this key; rank 1 Top; gap line; ciphertext-only CIPHER rank 1 on the default example. |
| ATTK-06 | 01-06, 01-09, 01-11 | Told how reliable the statistical attack is for the current text length; can load a too-short example | ✗ BLOCKED | Reliability table and short-text copy are correct (300 letters: "Usually works... 198 of 200 texts"; 12 letters: "Not measured... This text has 12 letters"). The too-short example's note takes the long-key branch and contradicts its own band, and never states its 31-letter length. See gaps. |
| POLY-01 | 01-04, 01-08, 01-11 | Vigenère Kasiski, index of coincidence by key length, per-column histograms, known plaintext | ✓ SATISFIED | Kasiski table, IoC chart and values table, histograms with Best fit and Use this key, known plaintext ATTACK gives LEMON complete. |

### Required Artifacts and Key Links

Automated checks from `gsd-tools query verify.artifacts` and `verify.key-links` across all 12 plans:

| Plan | Artifacts | Key links | Notes |
| ---- | --------- | --------- | ----- |
| 01-01 to 01-11 | all pass | all pass | Every declared artifact exists, is substantive, and its declared pattern matches. |
| 01-12 | 3 of 4 pass | 3 of 3 pass | `e2e/attack.spec.ts` is reported as "Missing pattern: Partial. Cancelled after". The spec asserts `/Partial\. Cancelled after/`, a regex that is the same text. The e2e test passes. This is a checker false negative, not a gap. |

Wiring and data flow were checked in the browser rather than by grep: the tape, pseudocode, worked formula and attack panels all change with the input (for example the ciphertext cell changes after a key change, and the ranked table follows the new text).

### Quality Gates (run on this branch)

| Gate | Command | Result |
| ---- | ------- | ------ |
| Build | `npm run build` | Exit 0. 86 HTML files, 42 cipher alias pages, CSP with hashes per page, 404.html and .nojekyll written. |
| Typecheck | `npm run typecheck` | Exit 0. |
| Lint | `npm run lint` | Exit 0 with 9 warnings (see Warnings). |
| Unit and UI tests | `CHROME_EXE=/usr/bin/chromium npm test` | Exit 0. 23 files, 245 tests passed. |
| End-to-end | `CHROME_EXE=/usr/bin/chromium npm run test:e2e` | Exit 0. 25 of 25 passed (a11y, attack, layout, privacy-csp, routes, smoke, theme). |

Environment note: without `CHROME_EXE` the UI Vitest project fails with "Executable doesn't exist" because Playwright's bundled headless shell is not installed in this sandbox. CI installs Chromium with `npx playwright install`, so this is an environment setting, not a product defect.

### Behavioural Spot-Checks (Step 7b)

| Behaviour | Method | Result | Status |
| --------- | ------ | ------ | ------ |
| Home lists 42 rows, Vigenère open | Browser on built site | 42 rows, Open on Vigenère | ✓ PASS |
| Dark theme background | Browser, dark, stored choice | rgb(15, 15, 17), stored as "dark" | ✓ PASS |
| Ciphertext-only ranks CIPHER first | Browser, default example | Rank 1 CIPHER, gap 0.085 | ✓ PASS |
| Brute force five letters responsive | Browser during run | Step Forward 22 ms, cancel gives Partial | ✓ PASS |
| Input change cancels run | Browser during brute force | Notice shown, run stops | ✓ PASS |
| Known plaintext recovers key | Browser, worked example, ATTACK at 1 | LEMON, complete | ✓ PASS |
| 26^5 count exact | Browser, length 5 | 11,881,376 keys | ✓ PASS |
| 26^12 count exact | Browser, length 12 | Shows 95,428,956,661,682,180; exact value 95,428,956,661,682,176 | ✗ WARNING (see Warnings) |
| Too-short example explanation | Browser, 31 letters | "Often fails. Key lengths above 12 were not measured..." | ✗ FAILED (gap) |
| Built HTML CSP | Read build output | One CSP meta tag with hashed script-src, after charset | ✓ PASS |

### Probe Execution (Step 7c)

No probe scripts exist (`scripts/*/tests/probe-*.sh` finds none) and no plan declares one. Not applicable. `scripts/smoke-live.mjs` is a post-deploy smoke test; it passed against the local server in `e2e/smoke.spec.ts`.

### Anti-Patterns Scan (Step 7)

| File | Line | Pattern | Severity | Impact |
| ---- | ---- | ------- | -------- | ------ |
| app/ui/attacks/ReliabilityHint.tsx | 47-49, 56 | Band and copy contradict for long keys | 🛑 Blocker | Part of the failed truth above. |
| app/algorithms/vigenere/bruteTime.ts | 11-15 | `Math.round(n).toString()` prints shortest round-trip digits, so 26^12 shows ...180 | ⚠️ Warning | Keys shown inexact for key lengths 12 only (26^11 and below are exact). |
| app/routes/cipher.tsx | 40 | Component created during render (lint static-components) | ⚠️ Warning | Remounts state on each render; no visible defect observed. |
| app/ui/ThemeSwitch.tsx | 24 | setState inside effect (lint) | ⚠️ Warning | Possible extra render. |

Debt-marker gate: no TBD, FIXME or XXX in app, scripts, e2e, tests or .github. No TODO or HACK. No em dash in those paths. The only "not built yet" text is the planned-page copy, which is intended.

## Human Verification Required

### 1. Live site after merge (post-merge verification)

**Test:** After the pull request merges and the Pages deploy finishes, run `node scripts/smoke-live.mjs https://<live-host>/crypts/` (or the live base URL), then open the home page, `/crypts/ciphers/vigenere` and `/crypts/ciphers/vigenere/` in a browser.
**Expected:** Home heading and summary line load; both Vigenère URL forms return 200 with the heading "Vigenère cipher"; an unknown address returns 404 with the "No page at this address" page; the first script asset is served as JavaScript; the CSP meta tag is present.
**Why human:** The live host did not exist during this verification. This is pending deployment, not a failure.

### 2. Visual quality and phone layout

**Test:** Open the Vigenère page on a real phone-width device (or a 320px to 390px emulation) in light and dark themes and scroll through all four sections.
**Expected:** Tape, pseudocode, KaTeX formula, histograms and attack map read well; no page-level horizontal scroll; roles are distinguishable without colour.
**Why human:** Layout judgement and readability are not captured by axe or the 320px test.

### 3. Learning outcome

**Test:** Give the page to two or three learners with basic CS knowledge, ask them to work through the Analysis example and explain in their own words why a repeating key fails.
**Expected:** They can explain the repeated-shift weakness, the Kasiski and index-of-coincidence evidence, and the difference between the leak and the break.
**Why human:** The phase goal is a learner outcome; automated checks confirm the features exist, not that they teach.

### 4. Screen reader behaviour of the attack runner

**Test:** With NVDA or VoiceOver, run ciphertext-only and brute force, then cancel.
**Expected:** Progress and the Partial, Finished and Input changed messages are announced politely; the tape is reachable with arrow keys.
**Why human:** Live-region announcements are not verified by automation beyond axe.

### 5. Content review

**Test:** Review the teaching copy, the source records for the Gutenberg texts (Pride and Prejudice and Moby-Dick bigram counts), the research-derived reliability table, and the decision to list toy-lwe as a topic.
**Expected:** Factual claims and licence records are accurate and match the sources.
**Why human:** Copy accuracy and source licences need a person; the planner flagged toy-lwe for review.

## Gaps Summary

**Blocking gap (1):** The too-short example (Success Criterion 5, ATTK-06) fails, but the reliability note under it contradicts its own band. The fix is confined to `ReliabilityHint.tsx`: show the often-fails sentence with the letter count for a long-key band that is often-fails, and reserve the not-measured sentence for the not-measured band. A regression test should cover the 31-letter example. Once fixed, re-run this verification; the rest of the phase does not need to change.

## Warnings (non-blocking)

1. **Key count precision (app/algorithms/vigenere/bruteTime.ts:11-15).** For key length 12 the page shows 95,428,956,661,682,180 keys; the exact value is 95,428,956,661,682,176. Use BigInt or a digit-by-digit formatter.
2. **Broken windows ledger.** `.planning/WINDOWS.md` entry 1 (the placeholder in `app/routes/cipher.tsx`) is still "open", but the placeholder is gone. Mark it fixed with `gsd-tools windows fixed 1` so `/gsd-ship` is not blocked when windows enforcement is on.
3. **Planning documents not updated.** All 87 requirement checkboxes in `.planning/REQUIREMENTS.md` are unchecked and the Phase 1 traceability rows say "Pending". `01-VALIDATION.md` has `nyquist_compliant: false` and approval pending. Update these at phase close.
4. **Lint warnings (9, exit 0).** `app/routes/cipher.tsx:40` (component created during render), `app/ui/ThemeSwitch.tsx:24` (setState in effect), `app/ui/attacks/AttackRunner.tsx` (lines 101, 152, 167: static element with handler, role on progress and status), `app/algorithms/vigenere/leak/ColumnHistograms.tsx` (lines 326, 329, 330: handlers and tabIndex on non-interactive elements), `tests/engine/harness.test.ts:103` (generator without yield).
5. **Sandbox setting.** The UI Vitest project needs `CHROME_EXE` in environments without Playwright's bundled browser. CI installs it.
6. **Plan-level truths.** The roadmap success criteria and the behavioural rows in plans 01-07, 01-09, 01-10, 01-11 and 01-12 were exercised in the browser. Unit-level truths were accepted on the basis of the green 245-test unit and UI run and the 25-test e2e run, not re-read line by line.

## Method

- Built the site with `npm run build` and served `build/client` with `node scripts/serve-built.mjs build/client <port>` on a free port. The server was started and stopped by this verification; no other server was touched.
- Walked each success criterion in Chromium (`CHROME_EXE=/usr/bin/chromium`) with Playwright scripts kept in scratch space, outside the repository. No source files were changed and nothing was committed.
- Mechanical checks: catalogue counts (42 entries, 10 families, 7 topics, 7 quantum entries, one available), GitHub Pages workflow (test on pull request and master, deploy on master only, read-only top-level permissions), CSP meta tag in built HTML, debt markers and em dashes.

_Verified: 2026-12-22T22:09:04Z_
_Verifier: Claude (gsd-verifier)_
