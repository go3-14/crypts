---
phase: 02-aes-and-trace-format-freeze
plan: 23
subsystem: ui
tags: [aes, catalogue, e2e, playwright, axe, mount-audit, privacy, performance, responsive]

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
  - e2e/aes.spec.ts: default example, last step, finished attack, unknown-version banner, mount audit read from the audit file, share block, console and storage privacy, axe, real pointer and touch
  - e2e/responsive.spec.ts: no sideways scroll at 320, 375, 768, 1024 and 1280 px on home, Vigenere, AES and a planned page; long-task checks for the leak sample and the attack
  - 02-MOUNT-AUDIT.md: eight rows corrected to copy that a recorded decision changed
  - 02-VALIDATION.md: one end-of-phase manual list, approval pending
affects: [phase 02 code review, phase 02 release, leak sample worker move (Choices C7)]

actuals:
  tokens: 7322     # chars/4 over the git diff of app, tests and e2e from the base (the same scale as the estimate)
  tasks: 3
  commits: 7       # measured: git rev-list --count 98b4aa5..HEAD (no ledger file was written before the first commit)
  plan_head_before: 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4
  plan_head_after: 992cd9c

tech-stack:
  added: []
  patterns:
    - "Mount audit read by the test from the audit file, with normalised text (spacing, wraps, quote marks, superscript markers)"
    - "Long-task observer installed before the page script, capturing the leak sample and the attack separately"

key-files:
  created:
    - e2e/aes.spec.ts
    - e2e/responsive.spec.ts
  modified:
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - app/ui/views/StateGrid.tsx
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md
    - .planning/phases/02-aes-and-trace-format-freeze/02-VALIDATION.md

key-decisions:
  - "Orchestrator note 1: aes is available true and carries the AES-03 subtitle, the same field Vigenere uses. No other catalogue entry changed."
  - "Orchestrator note 2: an audit row is corrected only where a recorded decision or SUMMARY changed the copy. Rows with no recorded change are left as written and fail test five."
  - "Orchestrator note 9: the .html alias is reported, not changed (see Issues Encountered)."
  - "Orchestrator note 10: the manual list is one end-of-phase list for the owner or a developer. Approval stays pending. nyquist_compliant stays false, because the automated gates do not all pass."

patterns-established:
  - "Audit rows whose copy changed name the phase record that changed it"

requirements-completed: []  # SITE-04 and PLAY-05 are not marked complete: test five and the leak-sample long-task limit are open (see Issues Encountered)

duration: not recorded (resumed execution; the time was spent on gates and the audit)
completed: 2026-12-23
status: blocked
---

# Phase 02 Plan 23: Publish the AES page and run the end-of-phase checks Summary

**The AES page is public and its end-to-end, responsive, accessibility and privacy checks pass, but the close is blocked: the leak sample's main-thread task measured 154 to 188 ms in full-suite runs (limit 100 ms), and test five finds four audit rows whose text is not on the page.**

## Status

Blocked, not complete. The plan's own instruction for a leak sample over 100 ms is to return it as a blocker, and the limit was not raised. The owner has to decide the blocker before the plan can close. Everything else in the plan was run and is recorded below.

## Performance

- **Tasks:** 3 of 3 executed, with the gates in Task 3 run and recorded
- **Commits:** 7 from the expected base 98b4aa5 (see Task Commits)
- **Files changed:** 7 (2 new specs, 5 modified)

## Accomplishments

- The AES catalogue entry is available with its subtitle. The engine catalogue test now expects two open pages (Vigenere and AES).
- The e2e AES spec covers the default example (the Appendix B ciphertext is read from the final state grid, since the page never prints it as one hex string), the last step header and counter, the finished attack line, the recovered-key line, the four stages stepped with Next and Back, and the unknown-version banner.
- Test five reads 02-MOUNT-AUDIT.md itself. It checks the 88 AES rows shown at load with visible text. 82 rows are covered by their named test (rows shown after an action, and rows whose visible text is "not text"). Four rows are not found (see Issues Encountered).
- The AES share block from plan 21 is in the spec: 15 tests, all passing on the built site.
- Console, storage (localStorage and sessionStorage) and page title hold neither the key nor the text (one test with a unique key and text, passing).
- Axe (wcag2a, wcag2aa, wcag21aa; serious and critical) passes for AES in light and dark at load, with byte 9 pinned, and with the attack finished (6 tests). One critical finding was fixed (see Deviations).
- Real pointer: hovering byte 9 in MixColumns lights exactly four source bytes in the before grid, 8, 9, 10 and 11. A tap on a 320 by 640 touch screen pins byte 9, and Escape clears it.
- No sideways page scroll at 320, 375, 768, 1024 and 1280 px on the home page, Vigenere, AES and a planned page (20 tests, all passing).

## Task Commits

1. **Task 1: publish AES and the AES end-to-end spec**
   - `6681ada` feat: publish the AES page in the catalogue (catalogue.json, tests/engine/catalogue.test.ts)
   - `92d6107` fix: the state grid header row has no row role (app/ui/views/StateGrid.tsx)
   - `3f69608` docs: correct the mount audit rows that a recorded decision changed
   - `5ffc86a` test: AES end-to-end spec, mount audit, share, privacy and accessibility
2. **Task 2: responsive and long-task spec**
   - `6b7d135` test: no sideways scroll at five widths, and no long task over 100 ms
3. **Task 3: gates and the manual list**
   - `8f9194c` test: read the storage entries without spreading the Storage objects (lint)
   - `992cd9c` docs: one end-of-phase manual list in the validation file

## Files Created/Modified

- `app/catalogue/catalogue.json`: aes `available` true and `subtitle` added. No other entry changed.
- `tests/engine/catalogue.test.ts`: two tests that assumed one open page now expect two. Test "summaryLine reads 42 pages in 10 families with 2 open" (was 1) and test "marks exactly two entries available, the Vigenere cipher and AES" (was exactly one).
- `app/ui/views/StateGrid.tsx`: the axis header row no longer has `role="row"`. Its labels were `aria-hidden` spans, so it had no cells and axe reported `aria-required-children` (critical) on every AES grid.
- `e2e/aes.spec.ts` (new): the AES tests described under Accomplishments.
- `e2e/responsive.spec.ts` (new): four pages at five widths, and two long-task tests.
- `.planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md`: eight rows corrected (see Deviations, Audit corrections).
- `.planning/phases/02-aes-and-trace-format-freeze/02-VALIDATION.md`: the Manual-Only section is one end-of-phase list (clarity pass, screen reader pass on the AES grid, keyboard-only pass, Firefox and Safari passes). Approval: pending.

## Decisions Made

- The orchestrator's binding notes 1 to 13 were applied as written, except where a deviation below says otherwise.
- Audit row corrections were limited to copy that a recorded phase decision changed. Each correction names its source (below).
- The manual list does not involve learners. Items are for the owner or a developer, and none stops a plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Axe critical on every AES state grid**
- **Found during:** Task 1 (axe run on the built AES page)
- **Issue:** `aria-required-children` (critical) on `.state-grid__row--head`, a `role="row"` with only `aria-hidden` children.
- **Fix:** Removed the `role` from the header row. Its labels stay `aria-hidden`, so no information is lost for assistive technology. Related grid tests pass (64 of 64).
- **Files modified:** app/ui/views/StateGrid.tsx
- **Commit:** `92d6107`

**2. [Rule 3 - Blocking] Privacy test typed input did not enable Copy link**
- **Found during:** Task 3 (e2e runs)
- **Issue:** Filling the key and plaintext fields left Copy link disabled.
- **Fix:** The test now builds its secret input into a shared link and lets the page restore it, as a learner would. This is a test change only.
- **Commit:** `5ffc86a` (the test as committed) and the storage lint fix that followed

### Audit corrections (orchestrator note 2)

Each row below was corrected to the copy a recorded phase decision set. Where the source is a plan rather than a SUMMARY, that is noted, since it is a judgement call.

| Row | Old copy | New copy | Source |
|-----|----------|----------|--------|
| AES-17 | SubBytes, ShiftRows, MixColumns, AddRoundKey. The last round has no MixColumns. | 10, 12 or 14 rounds. SubBytes, ShiftRows, MixColumns and AddRoundKey, and the last round has no MixColumns. | 02-20-PLAN, the manifest facts it specifies (a plan, not a SUMMARY) |
| AES-20 | No marker. Grover's search needs about 2^64 evaluations... | No known quantum attack breaks AES. Grover's search (1996) would cut the work... about 2^64 steps... | 02-20 SUMMARY, follow-up fix 5 |
| AES-80 | state <- input block, column by column | state ← input block, column by column | 02-01 SUMMARY (the listing uses the arrow) |
| AES-81 | What happens | Element note added: key schedule only | 02-25 SUMMARY (the box is off on cipher steps; the key schedule keeps it) |
| AES-96 | Each later word is built from earlier words... | AES needs a separate 16-byte key ... stretches your 16-byte key into 11 round keys. | 02-24 SUMMARY, orchestrator decision (revision) on the start purpose |
| AES-108 | Measured for this input and this flip. Structure (could affect) is a separate view. | These are the bits that really changed for this input and this flip. | 02-13 SUMMARY, the caption change |
| AES-139 | Finished. The attack used 513 chosen plaintexts. | The attack used 513 chosen plaintexts and took {n} ms in this browser. | 02-19 and 02-27 SUMMARY |
| AES-170 | 2 with 128 as a superscript: keys ... | 2^128 keys for exhaustive search, the size of the key space | 02-27 SUMMARY, round 2 (superscript resolved); the cell held a description, not text |

AES-81 keeps its visible text "What happens", which is on the page in the key schedule at load. Its proving test ("What happens heading visible" in tests/ui/aes/page.test.tsx) was not checked against the current page and may be stale.

### Plan deviations

- **Test one** reads the ciphertext from the final state grid's sixteen bytes, because the page never prints the ciphertext as one hex string.
- **Test three** replaces the 250 ms progress sampling (the attack takes about 15 ms), as orchestrator note 3 asked. It checks the finished line, the recovered-key line and the four stages.
- **The mount-audit check** is a substring test on normalised text. It is weaker than the wording of note 2 suggests (see Issues Encountered, AES-46).
- **The leak-sample check** is the plan's own assertion (no task over 100 ms). It fails, and the limit was not raised.

**Total deviations:** 2 auto-fixed (1 Rule 1, 1 Rule 3) and 8 audit rows corrected from recorded sources.
**Impact on plan:** The axe fix is a one-attribute change in a shared component and passes its grid tests. The audit corrections are limited to recorded sources, with the one judgement (AES-17) named above.

## Test Results

Measured on the final committed state (the build was rebuilt after the last app change, and no app code changed after it).

| Gate | Result |
|------|--------|
| `npm run typegen` | exit 0 |
| `npx tsc -p tsconfig.json --noEmit` | exit 0 |
| `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| `npx oxlint --type-aware --config .oxlintrc.json app tests scripts e2e` | exit 0, 30 warnings, none in e2e. The StateGrid warning is on the data row's `role="row"` (not changed). The rest are in files this plan does not touch. |
| `npx prettier --check app tests scripts e2e` | exit 0 |
| `npx vitest run --project engine` | 36 files, 642 of 642 passed |
| `npx vitest run --project trials` | 4 files, 28 of 28 passed |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (run 1 of 2) | 35 files, 558 of 559 passed. One failure: tests/ui/aes/avalanche.test.tsx "a pending scrub timer is cleared when the panel unmounts" (a timing check; the click took 214 ms on the loaded machine, so the timer had already fired). The file was rerun alone three times: 23 of 23 each time. This file is outside the plan and was not changed. |
| `npm run build` | exit 0, 86 HTML files, 42 cipher alias pages |
| `npm run test:e2e` (three runs in a row) | 92 tests per run: 90 passed, 2 failed in each run (see below) |

### End-to-end, three runs in a row

| Test | Run 1 | Run 2 | Run 3 |
|------|-------|-------|-------|
| Test five, mount audit (four rows not found) | fail | fail | fail |
| PERF leak sample, longest task | fail, 188.0 ms | fail, 155.0 ms | fail, 154.0 ms |
| PERF attack, longest task | pass, 0 tasks over 50 ms | pass, 0 tasks over 50 ms | pass, 0 tasks over 50 ms |
| Everything else | pass | pass | pass |

Earlier, the responsive spec run alone measured the leak sample's longest task at 71.0 ms, and the attack at 0.0 ms. The full suite runs on a loaded machine (other executors share it), which is the most likely reason for the difference, but the difference was not isolated.

### Mount audit (test five)

- 170 AES rows in 02-MOUNT-AUDIT.md.
- 88 rows shown at load with visible text, checked on the built page.
- 82 rows covered by their named test instead (they are shown after an action, or their visible text is "not text").
- 4 rows not found: AES-19, AES-85, AES-95 and AES-122 (see Issues Encountered).

## Issues Encountered

### Blocker: the leak sample's main-thread task is over 100 ms

The AES leak sample (4,096 blocks, computed at load) produced a single main-thread task of 188.0 ms, 155.0 ms and 154.0 ms in the three full-suite runs, and 71.0 ms when the responsive spec ran alone. The limit is 100 ms. Per the plan's Task 2 and orchestrator note 8, the limit is not raised. Choices C7 requires the sample to move to a worker, which is outside this plan. The owner needs to decide that move before this plan can close. The attack run produced no task over 50 ms in any run.

### Mount audit: four rows are not on the page

These rows have no recorded change, so under note 2 they are reported as possible page or audit bugs and left failing.

- **AES-19** "Secure, as of 2026-12-23". The page shows "Secure" and "as of 2026-12-23" as separate elements, with no comma. 02-20-PLAN asks the test to assert the comma form by value; tests/ui/aes/page.test.tsx checks the two parts separately. Possible page or test drift.
- **AES-85** "Worked step". WorkedStep renders nothing when there is no formula (its own comment says so), and the start step has none. The audit says the heading shows at load. No record changes this. Possible audit error.
- **AES-95** "The cipher key is the first 4 words, w0 to w3, in the key role." The page says "Your cipher key is the first 4 words, w0 to w3. It is copied without change." (app/algorithms/aes/copy.ts). The UI-SPEC row (copywriting contract, line 782) is the audit wording. I found no recorded decision for the page wording. Note: the brief lists AES-95 as known changed copy, but I could not find that change in any record, so I did not correct the row.
- **AES-122** "the ECB mode page is planned". The UI-SPEC contains two wordings: the body (line 518) says "the page for ECB mode is planned", which the page uses, and the copywriting contract (line 799) says "the ECB mode page is planned", which the audit uses. The UI-SPEC conflicts with itself, so the owner needs to choose one.

### Known weakness of test five: a substring match can pass a missing label

The check is a substring match on normalised text. AES-46 "Round" (the round strip label) passes because "Round" appears inside longer text such as "Round structure". On the built page the only element whose visible text is exactly "Round" is a table header in the attack table. The round strip's label exists only as an accessible name. This is not caught. A stricter check (element or whole-sentence match) would report AES-46 and possibly AES-16 ("10, 12 or 14" appears only inside "10, 12 or 14 rounds."). I did not change the check, because that would change the result of the run. The owner should decide whether to tighten it.

### The .html alias gives React error 418 on all 42 cipher pages

- Reproduced in headless Chromium on the built site. All 42 `/ciphers/<slug>.html` URLs throw error 418. None of the 42 canonical `/ciphers/<slug>` URLs does.
- Cause: postbuild (scripts/postbuild.mjs, `copyCipherPages`) copies `ciphers/<slug>/index.html` to `ciphers/<slug>.html`, so the pre-rendered HTML shows the real page. On the client, CipherRoute (app/routes/cipher.tsx) reads `useParams().slug` as `aes.html`, `findEntry` finds nothing, and the client renders "No page at this address". The mismatch with the pre-rendered page is the 418.
- Nothing in the site links to the `.html` URLs. The deploy output was not changed, as the brief asks.
- Options for the owner, none applied:
  - (a) Strip a trailing `.html` from the slug in app/routes/cipher.tsx before `findEntry`. A small code change, but it changes the built output and is outside this plan's files.
  - (b) Have postbuild write a meta-refresh to the extensionless address instead of copying the page. It changes the deploy output.
  - (c) Stop copying the alias. GitHub Pages would then return 404 for `.html` addresses, which nothing links to.

### Avalanche timing test

One full UI run failed `tests/ui/aes/avalanche.test.tsx` "a pending scrub timer is cleared when the panel unmounts". Run alone three times, it passed 23 of 23 each time. It depends on machine speed, which the brief says a test must not. It is outside this plan and was not changed.

### Not done in this plan because it was halted at the blocker

- **Screenshots (orchestrator note 13)** were not taken. The leak-sample decision may change the AES page, so the screenshots should be taken after it.
- **The second full UI run** (allowed by the executor brief, at most twice) was not run, for the same reason.

### CI (orchestrator note 12)

- `.github/workflows/pages.yml` runs `npx playwright install --with-deps chromium`, then typegen, typecheck, lint, `npm test`, build and `test:e2e`. The new specs need nothing extra. `CHROME_EXE` is only used locally.
- `.planning/` is tracked and CI's checkout includes it, so the mount audit that test five reads is present in CI.
- Nothing was pushed, and no workflow was triggered.

## Self-Check

- Created files exist: e2e/aes.spec.ts and e2e/responsive.spec.ts.
- Commits from the base to HEAD: 6681ada, 92d6107, 3f69608, 5ffc86a, 6b7d135, the storage lint fix and 992cd9c.
- Commit messages carry no co-author or other attribution line.
- The leftover server started by this executor was stopped. No server or build process of this executor is left running, and the Playwright output directory (test-results) was removed.

## Next Phase Readiness

Not ready. Phase 02 cannot close until the owner decides the leak-sample blocker (move the sample to a worker, per Choices C7, or accept a different limit), decides the four audit rows (AES-19, AES-85, AES-95, AES-122), and chooses an option for the `.html` alias. Screenshots and the second UI run follow the decision.
