---
phase: 02-aes-and-trace-format-freeze
plan: 23
subsystem: ui
tags: [aes, catalogue, e2e, playwright, axe, mount-audit, privacy, performance, responsive, leak-sample, html-alias]

requires:
  - phase: 02-20
    provides: AES page part 1 (Overview, input panel, cipher player)
  - phase: 02-21
    provides: AES share links and the AES share e2e block
  - phase: 02-25
    provides: AES pictures, byte tracing, key schedule and avalanche
  - phase: 02-27
    provides: What it leaks and How it breaks, attack runner and stage stepper
provides:
  - AES route public: catalogue aes entry available true with its subtitle
  - Leak sample built in 256-block slices, one per timer task, so no task has to hold the whole sample
  - .html addresses accepted by the cipher route (GitHub Pages alias files now load their page)
  - e2e/aes.spec.ts: default example, stepping, finished attack, banner, mount audit (strict element and sentence matching), share block, console and storage privacy, axe, pointer and touch
  - e2e/alias.spec.ts: aes.html, vigenere.html and caesar.html load with no console or page error; a share link copied from aes restores its step on aes.html
  - e2e/perf.spec.ts: leak-sample recompute after a key change, page load and 4x throttling logged, attack; run as its own serial project after the chromium project
  - e2e/responsive.spec.ts: no sideways scroll at 320, 375, 768, 1024 and 1280 px on home, Vigenere, AES and a planned page
  - 02-MOUNT-AUDIT.md: rows corrected to the page, with test five matching whole elements
  - 02-VALIDATION.md: one end-of-phase manual list, approval pending
affects: [phase 02 code review, phase 02 release]

actuals:
  tokens: 15059    # chars/4 over the git diff of app, tests, e2e and playwright.config.ts from the base (the same scale as the estimate)
  tasks: 5         # the original three, plus the blocker fixes (decisions 1 to 5) and the gate re-run
  commits: 14      # measured: git rev-list --count 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4..HEAD, taken before this SUMMARY commit
  plan_head_before: 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4
  plan_head_after: f095ac3

tech-stack:
  added: []
  patterns:
    - "Mount audit read by the test from the audit file: normalised text must equal one rendered element's text, or be a complete sentence inside one; accessible-name rows are checked against aria-label"
    - "Long work split into slices, one per timer task; the result is stored only after the last slice, and a key change or unmount cancels the pending slice"
    - "Long-task observer installed before the page script; PERF tests in their own project that depends on the main suite"

key-files:
  created:
    - e2e/aes.spec.ts
    - e2e/alias.spec.ts
    - e2e/perf.spec.ts
    - e2e/responsive.spec.ts
  modified:
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - app/ui/views/StateGrid.tsx
    - app/algorithms/aes/analysis/leak.ts
    - app/algorithms/aes/ui/WhatItLeaks.tsx
    - app/routes/cipher.tsx
    - tests/engine/aes/leak.test.ts
    - tests/ui/aes/leak.test.tsx
    - tests/ui/aes/avalanche.test.tsx
    - tests/ui/aes/page.test.tsx
    - playwright.config.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md
    - .planning/phases/02-aes-and-trace-format-freeze/02-UI-SPEC.md
    - .planning/phases/02-aes-and-trace-format-freeze/02-VALIDATION.md

key-decisions:
  - "Orchestrator decision 1 (leak sample): the sample is built in slices of at most 256 blocks, one per timer task, and shown only when the last slice is done. The engine's leakSample keeps its signature and result. The engine was not changed, so the key is still expanded once per block: encryptStates does not accept pre-expanded keys, and changing the engine was outside the decision."
  - "Orchestrator decision 2 (audit rows): AES-19, AES-85, AES-95 and AES-122 are corrected to the page's copy. UI-SPEC line 799 is changed to match line 518."
  - "Orchestrator decision 3 (test five): a load row passes only if its text equals one rendered element's text, or is a complete sentence inside one. AES-46 is written accessible name \"Round\" and checked against aria-label."
  - "Orchestrator decision 4 (.html alias): option (a). The cipher route strips one trailing .html before every lookup, in the component and in meta. The alias files are kept; postbuild is unchanged."
  - "Orchestrator decision 5 (avalanche timer test): the 300 ms timers are held, not run on the real clock. The test fails when the component's cleanup is removed."
  - "Orchestrator note 2 (earlier): an audit row is corrected only where a recorded decision or SUMMARY changed the copy. The rows in decision 2 were checked against the page and the copy the page shows, which is what decision 2 asks for."
  - "Orchestrator note 10: the manual list is one end-of-phase list for the owner or a developer. Approval stays pending. nyquist_compliant stays false."

patterns-established:
  - "A test that names another test must name one that exists: AES-85 and AES-95 named tests that did not exist, so the audit could not prove those rows"

requirements-completed: []  # SITE-04 and PLAY-05 are not marked complete: the e2e suite did not pass three runs in a row (see Test Results)
duration: not recorded (resumed execution; the time went to the blocker fixes, gates and screenshots)
completed: 2026-12-23
status: needs-review
---

# Phase 02 Plan 23: Publish the AES page and run the end-of-phase checks Summary

**The AES page is public, the leak sample no longer holds the main thread for its whole run, and the audit, alias, avalanche and PERF checks were fixed as the orchestrator decided. The end-to-end suite passed once in three runs: two runs each had one failure in an AES test, and the PERF project did not run in those two runs.**

## Status

Needs review, not blocked. All five orchestrator decisions are implemented and committed. The gates pass except the end-to-end suite, which was not green three runs in a row. Open items for review are listed under Issues Encountered.

## Performance

- **Tasks:** the three original tasks, then the five blocker decisions, then the gate re-run and screenshots
- **Commits:** 13 from the base 98b4aa5 before this SUMMARY commit (see Task Commits)
- **Files changed:** 21 (4 new specs, 17 modified, including the UI-SPEC and audit documents)

## Accomplishments

- **Leak sample (decision 1).** `leakSample` is now built from `startLeakSample`, `advanceLeakSample` and `finishLeakSample`. The result is identical for slice sizes 1, 3, 256, 1000, 4095 and 4096. `WhatItLeaks` runs one slice of 256 blocks per timer task (16 tasks per sample) and keeps the pending line until the last slice. A key change or unmount cancels the pending slice. Unit tests: engine 20 of 20 (leak file), UI 11 of 11 (leak file).
- **Long tasks, measured.** At normal speed the recompute after a key change had 0 tasks over 50 ms in every run. Page load had one task of 56 to 58 ms (logged, not asserted). See Issues Encountered for 4x throttling.
- **Audit (decision 2).** AES-16, AES-19, AES-46, AES-85, AES-95 and AES-122 are corrected from the page. AES-85 and AES-95 named tests that did not exist, so AES-85 now has its test "Worked step panel present" in tests/ui/aes/page.test.tsx (absent at step 0, present after one step forward), and AES-95 cites tests/engine/aes/keyTrace.test.ts, key schedule copy.
- **Test five (decision 3).** A load row passes only on a whole-element match or a complete sentence inside one. Result: 170 AES rows, 87 checked at load, 83 covered by their named test, 0 not found. Proof that it can fail: AES-16 was changed to "10, 12 or 15"; the test reported two rows, AES-16 and AES-17 (both hold the same sentence). The audit was restored and the test passed again.
- **.html alias (decision 4).** `app/routes/cipher.tsx` strips one trailing `.html` before every lookup. e2e/alias.spec.ts: aes.html, vigenere.html and caesar.html load with the right heading and no console or page error (3 tests), and a link copied from aes restores the same step on aes.html (1 test). All 4 pass.
- **Avalanche (decision 5).** The 300 ms timers are held. The test checks that the pending timer is cleared at unmount, and that running the held callback afterwards changes nothing and reports no error. Proof: with the component's cleanup removed, the test failed with `expected [ 8, 10, -1, 11 ] to include -2`. The cleanup was restored from git.
- **PERF project.** e2e/perf.spec.ts runs as the `perf` project in playwright.config.ts, which depends on the `chromium` project, so it starts only after the main suite and runs serially within the file.

## Task Commits

Base 98b4aa5. Commits in order:

1. `6681ada` feat: publish the AES page in the catalogue
2. `92d6107` fix: the state grid header row has no row role
3. `3f69608` docs: correct the mount audit rows that a recorded decision changed
4. `5ffc86a` test: AES end-to-end spec, mount audit, share, privacy and accessibility
5. `6b7d135` test: no sideways scroll at five widths, and no long task over 100 ms
6. `8f9194c` test: read the storage entries without spreading the Storage objects
7. `992cd9c` docs: one end-of-phase manual list in the validation file
8. `fb65b8f` docs: summary, blocked at the leak-sample limit
9. `cf341c2` perf: build the leak sample in 256-block slices
10. `5f101ad` fix: accept a .html address on the cipher route
11. `54164cc` test: hold the scrub timers in the avalanche unmount test
12. `a41e62d` test: audit rows match the page; test five matches whole elements
13. `f095ac3` perf: measure the AES page in its own serial project
14. `1f7d153` test: await unmount in the avalanche and leak tests (lint)

No commit carries a co-author or attribution line. The WIP commit made during the interruption (3e926f3) was undone on this branch with `git reset --soft` and its contents committed as cf341c2 and 5f101ad. Nothing was pushed or merged.

## Files Created/Modified

- `app/algorithms/aes/analysis/leak.ts`: sliced sample; `leakSample` kept with the same result.
- `app/algorithms/aes/ui/WhatItLeaks.tsx`: one slice per timer task, cancelled on key change and unmount.
- `app/routes/cipher.tsx`: one trailing `.html` stripped before each lookup (private helper, not exported).
- `app/catalogue/catalogue.json`, `app/ui/views/StateGrid.tsx`: unchanged from the earlier commits.
- `tests/engine/aes/leak.test.ts`, `tests/ui/aes/leak.test.tsx`: slicing and timing tests; the older UI tests wait for the sample (`renderSettled`).
- `tests/ui/aes/avalanche.test.tsx`: held timers.
- `tests/ui/aes/page.test.tsx`: "Worked step panel present".
- `e2e/aes.spec.ts`: strict test five; `e2e/alias.spec.ts` (new); `e2e/perf.spec.ts` (new); `e2e/responsive.spec.ts` (PERF tests moved out).
- `playwright.config.ts`: `perf` project.
- `02-MOUNT-AUDIT.md`: rows corrected; the "Visible text" rule updated.
- `02-UI-SPEC.md`: line 799 matches line 518 ("the page for ECB mode is planned").
- `02-VALIDATION.md`: the end-of-phase manual list (unchanged in this round).

## Decisions Made

- The five orchestrator decisions in the 02-23 blocker reply were applied as written. Where a decision left room, the choice is stated under Key Decisions.
- The leak sample keeps the per-block key expansion inside `encryptStates`. Decision 1 allowed an engine-free change only, and the engine does not take pre-expanded keys.
- The manual list is for the owner or a developer. Approval stays pending.

## Deviations from Plan

### Auto-fixed Issues (earlier, unchanged)

**1. [Rule 1 - Bug] Axe critical on every AES state grid.** `role="row"` removed from the axis header row (92d6107).

**2. [Rule 3 - Blocking] Privacy test typed input did not enable Copy link.** The test builds its secret into a shared link (5ffc86a).

### Changes made for the blocker decisions

- **Test one** reads the ciphertext from the final state grid, because the page never prints the ciphertext as one hex string.
- **Test three** checks the finished line, the recovered-key line and the four stages (the attack takes about 15 ms, so no progress sampling).
- **Audit rows.** AES-17 is listed under Audit corrections earlier (plan source). The round-2 corrections (AES-16, AES-19, AES-46, AES-85, AES-95, AES-122) are in the Accomplishments above.

### Audit corrections (earlier, unchanged)

| Row | Source |
|-----|--------|
| AES-17 | 02-20-PLAN, the manifest facts it specifies (a plan, not a SUMMARY) |
| AES-20 | 02-20 SUMMARY, follow-up fix 5 |
| AES-80 | 02-01 SUMMARY (the listing uses the arrow) |
| AES-81 | 02-25 SUMMARY (the box is off on cipher steps; the key schedule keeps it) |
| AES-96 | 02-24 SUMMARY, orchestrator decision (revision) on the start purpose |
| AES-108 | 02-13 SUMMARY, the caption change |
| AES-139 | 02-19 and 02-27 SUMMARY |
| AES-170 | 02-27 SUMMARY, round 2 (superscript resolved) |

**Total deviations:** 2 auto-fixed earlier, and the decisions as listed. **Impact on plan:** the leak sample's per-block work is unchanged; only its timing changed. Test five is stricter than the earlier substring check.

## Test Results

Measured on the final committed state: build after the last app change (build-3), and the lint fix (await on two `unmount()` calls) before the second UI run.

| Gate | Result |
|------|--------|
| `npm run typecheck` (tsc app and engine) | exit 0 |
| `npm run lint` (oxlint --type-aware) | exit 0, no errors, 30 warnings (the same count as before this round; the warnings are in files outside this plan, plus the StateGrid data-row warning) |
| `npm run format:check` | exit 0 |
| `vitest run --project engine --project trials` | 40 files, 679 of 679 passed (engine 651, trials 28) |
| `vitest run --project ui`, run 1 | 35 files, 563 of 563 passed (run before the await fix to two `unmount()` calls, which only changed lint) |
| `vitest run --project ui`, run 2 | 35 files, 563 of 563 passed |
| `npm run build` | exit 0, 86 HTML files, 42 cipher alias pages |
| `playwright test` (full), run 1 | 97 of 97 passed |
| `playwright test` (full), run 2 | 93 passed, 1 failed, 3 did not run (see below) |
| `playwright test` (full), run 3 | 93 passed, 1 failed, 3 did not run (see below) |
| `playwright test --project=perf --no-deps`, two extra runs | 3 of 3 passed in each |

### End-to-end failures

- **Run 2:** `aes.spec.ts` "Test three, the recovered key matches the page key and the four stages can be stepped" timed out at the test budget (30.1 s; the same test took 2.5 s in runs 1 and 3). The attack-finished line did not appear in time. Cause not identified.
- **Run 3:** `aes.spec.ts` "privacy: opening and copying an AES link sends no request with the payload or the key" failed because "Link copied." did not appear after Copy link (6.5 s; 1.3 to 1.5 s in the other runs). Cause not identified; this test is clipboard-dependent.
- **Runs 2 and 3:** the `perf` project did not run, because its dependency (`chromium`) had a failure. Those runs therefore have no PERF lines. The two extra `perf`-only runs cover the PERF tests.

Both failures are timing-dependent tests that passed in run 1. They are open. They were not hidden or retried away.

### PERF measurements

| Measurement | Result |
|-------------|--------|
| Recompute after key change, unthrottled (asserted, limit 100 ms) | 0 tasks over 50 ms in every run; longest 0.0 ms |
| Page load, unthrottled (logged) | 1 task of 50 to 58 ms |
| Recompute at 4x throttling (logged, not asserted) | longest 100.0 ms (full run 1), 99.0 ms (perf-only run 1), 104.0 ms (perf-only run 2) |
| Page load at 4x (logged) | 1 task of 50 ms |
| Attack run (asserted, limit 100 ms) | 0 tasks over 50 ms; longest 0.0 ms |

Profile of the 4x recompute: the JavaScript inside the long tasks is the AES engine's `mixColumn` (minified `Ce` in `page-*.js`, the engine's "a column has 4 bytes" function) and a second minified function `a` in the same chunk. Most of each long task is the profiler's "(program)" bucket (native work such as layout, style or paint), which the profile does not attribute to a JavaScript function. The sample's slices are about 18 ms each at 4x, so the long task is not a single slice.

### Mount audit (test five)

- 170 AES rows; 87 rows shown at load with visible text checked on the built page; 83 covered by their named test.
- 0 not found.

### Screenshots (note 13)

Eight full-page screenshots of the committed build: home and AES, at 320 and 1280 px, light and dark, in `/tmp/claude-1000/s/459737508419/scratchpad/final-shots/` (`home-320-light.png`, `home-320-dark.png`, `home-1280-light.png`, `home-1280-dark.png`, `aes-320-light.png`, `aes-320-dark.png`, `aes-1280-light.png`, `aes-1280-dark.png`). All eight were opened and reviewed:

- Home, 320 and 1280, both themes: header with the theme switch, the title, the Open Vigenere button, the filter chips and the family lists render in one column at 320 with no clipped text. The AES row is marked Open and Secure.
- AES, 320, both themes: one column; the header, overview facts, cipher player, key schedule, the flip-a-bit section, the leak charts, the attack table and the demo box all lay out without horizontal overflow.
- AES, 1280, both themes: two-column pictures and charts lay out as designed. One thing to review: in the "Output bytes" chart the "Uniform, 0.39% per value" reference label sits over the top of the pink bars, which makes it hard to read in both themes. I did not change it.

## Issues Encountered

### Open: end-to-end suite not green three times in a row

See End-to-end failures above. Two AES tests failed once each, with cause not identified, and the PERF project did not run in those two runs. A next step is to run the two tests in isolation several times to see whether they are flaky, and to check the attack timing under load.

### Open: 4x throttling recompute above 100 ms

At 4x CPU throttling the recompute after a key change had one task of 99 to 104 ms. It is not asserted, per the decision. The profile points at the engine's mixColumn and at native rendering work. Whether to accept this, or to cut the work per task further, is a decision for the owner or a developer. Unthrottled, the recompute has no task over 50 ms.

### Open: visible label over the chart bars

The "Uniform, 0.39% per value" label on the "Output bytes" chart overlaps the bars in both themes at 1280 px (see Screenshots). Not changed in this plan.

### Audit row AES-46 and the earlier substring weakness

Resolved by decision 3. AES-46 is written `accessible name "Round"`, and test five checks it against aria-label. The strict rule also passes AES-16 and AES-17 as whole sentences.

### Resolved in this round

- Leak sample over 100 ms at normal speed: resolved (0 tasks over 50 ms on the key change).
- `.html` alias error 418 on all 42 cipher alias addresses: resolved. Option (a) was applied per the decision; the alias files were kept.
- Avalanche timing test: rewritten with held timers, and the mutation check passes.

### CI (earlier, unchanged)

- `.github/workflows/pages.yml` runs `npx playwright install --with-deps chromium`, then typegen, typecheck, lint, `npm test`, build and `test:e2e`. The new specs need nothing extra. `CHROME_EXE` is only used locally.
- Nothing was pushed, and no workflow was triggered.

## Self-Check

- Created files exist: e2e/aes.spec.ts, e2e/alias.spec.ts, e2e/perf.spec.ts, e2e/responsive.spec.ts.
- Commits from the base to HEAD: 14 listed under Task Commits (measured before this SUMMARY commit).
- Commit messages carry no co-author or attribution line.
- Changed files contain no em or en dashes and no home paths.
- Servers started by this executor were stopped. The Playwright webServer on port 4173 was stopped by Playwright after each run, and the profiling server was stopped by hand.
- Generated output (test-results, .vitest/attachments) was removed from the worktree after the last run.

## Next Phase Readiness

Not ready to close. Before close, the owner or a developer should:

1. Decide on the two intermittent AES tests (Test three timeout, privacy "Link copied.") and get a clean three-run pass of the full e2e suite.
2. Decide whether the 4x-throttled recompute (99 to 104 ms) is acceptable or needs more work.
3. Review the "Uniform" label over the chart bars.
4. Approve the manual list in 02-VALIDATION.md (approval pending; nyquist_compliant stays false).
