---
phase: 02-aes-and-trace-format-freeze
plan: 27
subsystem: ui
tags: [aes, attacks, sections, font-scale, responsive, vitest-browser]

requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: WhatItLeaks (02-14), AesAttacks runner and attack map (02-19), square attack (02-15)
provides:
  - "What it leaks and How it breaks mounted on the AES page, in that order after How it works"
  - "Attack runner preloaded on page load, with a cancel line on input change"
  - "Every text size in app css and ts on the four-size scale (13, 16, 20, 28)"
affects: [02-MOUNT-AUDIT, phase-02 verification, Vigenere leak page styling]

actuals:
  tokens: 36525
  tasks: 7
  commits: 10
commits: 10
plan_head_before: fc2a04b7ef55e403bee66a6fe5f50485f84921b4
plan_head_after: 1706c99

tech-stack:
  added: []
  patterns:
    - "Input-keyed attack result: a finished or running result is shown only while its input key matches the page input"
    - "Render-phase state reset on input change, so a stale result is never painted"
    - "Font scale enforced by a source scan test (tests/engine/typeSizes.test.ts)"

key-files:
  created:
    - tests/engine/typeSizes.test.ts
  modified:
    - app/algorithms/aes/page.tsx
    - app/algorithms/aes/ui/AesAttacks.tsx
    - app/algorithms/aes/ui/WhatItLeaks.tsx
    - app/algorithms/aes/ui/SumsView.tsx
    - app/algorithms/aes/ui/DemoBox.tsx
    - app/algorithms/aes/ui/attacks.css
    - app/algorithms/aes/ui/aes.css
    - app/algorithms/aes/ui/cipherVisuals.css
    - app/algorithms/aes/ui/dependency.css
    - app/algorithms/aes/ui/keySchedule.css
    - app/algorithms/aes/ui/page.css
    - app/algorithms/vigenere/leak/leak.css
    - app/algorithms/vigenere/page.css
    - app/algorithms/vigenere/views/views.css
    - app/ui/player/Player.css
    - tests/ui/aes/sections.test.tsx
    - tests/ui/aes/attacks.test.tsx
    - tests/ui/aes/layout.test.tsx
    - tests/ui/aes/mount.test.tsx
    - tests/ui/aes/page.test.tsx
    - tests/ui/aes/tracer.test.tsx
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md

key-decisions:
  - "WhatItLeaks takes keyBytes and keySize. The page memoises keyBytes, so the 4,096-block sample is not recomputed on each step or hover."
  - "The attack runs in a worker that is preloaded on page load (D-22). Cancel terminates the worker."
  - "A key or key size change cancels a running attack and clears its result. A block change or an Encrypt/Decrypt switch does neither (orchestrator decision, round 2): the attack makes its own plaintexts and never reads the page block."
  - "Charts use a 280-unit narrow view box on phones, so labels stay at 11 px or more at 320 and 375 px."
  - "Full AES is shown as not broken. The attack is on a 4-round cut, and the timing demo is labelled simulated, each visible without opening anything."

patterns-established:
  - "A demo table on phones stacks each row and labels each cell with data-label, so no word breaks mid-word."
  - "Text sizes are checked by a source scan, not by eye."

requirements-completed: [PAGE-01, ATTK-03, BLCK-05]

duration: not recorded
completed: 2026-12-23
status: complete
---

# Phase 02 Plan 27: Mount What it leaks and How it breaks on the AES page, and move text sizes onto the four-size scale

**AES page now shows the leak statistics and the attack section in place, with the attack preloaded and cancelled on any input change, and every app text size on the 13/16/20/28 scale**

## Performance

- **Duration:** not recorded (no plan start time was captured for this run)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 7 commits (1 feat, 2 style, 2 test, 2 fix); the plan's 7 tasks were committed as the seven commits listed below
- **Files modified:** 22 files in the diff against the base (795 insertions, 158 deletions)

## Accomplishments

- What it leaks and How it breaks are mounted on the AES page after How it works, in that order.
- The attack worker is created on page load, before Run is pressed. No worker message is posted until the learner acts.
- A key or key size change during a run cancels it, shows "Input changed, so the attack was cancelled. Run it again on the new input.", and clears any old-key result. A block change or an Encrypt/Decrypt switch does neither. Stepping the player and hovering do not cancel or restart either section.
- The worked stage names the byte the run recovered as the guess that stays. Other guesses set 1 keeps are named as chance survivors, with set 2 or the check block as the reason they go.
- The run's time is shown in the sentence after the chosen-plaintext count and in the demo table, as a whole number of milliseconds or "under 1 ms".
- The full AES row shows 2 to the 128 with a real superscript. The Vigenère table has no such part and is unchanged.
- The shared attack intro appears once. The "Simulated means the page runs a model, not a measurement." sentence sits after the attack map.
- The round-4 sentence and the set-1 sentence now say what the attack can and cannot show.
- Size sweep: 42 text-size edits across 9 css files in app, plus the attack css, and a source-scan test (`tests/engine/typeSizes.test.ts`) that fails on any size outside 13, 16, 20, 28.
- Phone layout: the demo table stacks with labels, the sums grid is only as wide as its grid, the view switch uses border-box sizing, and no section overflows at 320, 375, 768, 1024, 1280 or 1440 px.

## Task Commits

1. **Mount the two sections on the AES page** - `9a6011a` (feat)
2. **Move every font size in app to the four-size scale** - `654de13` (style)
3. **Check the two sections on the AES page and the attack copy** - `c56b4a1` (test)
4. **Stack the demo table on phones and drop the duplicate AES attack intro** - `126cba9` (fix)
5. **Add a halo to the reference label so it reads on bars** - `e5abf8d` (fix)
6. **Set the histogram card titles to the 13px label step** - `08292f3` (style)
7. **Match the attack section tags and the intro once** - `ffb39fb` (test)
8. **Record each set's kept guesses and the run's elapsed time** - `0b6646a` (feat, round 2)
9. **Name the recovered guess, the chance survivors and the time; cancel on key only** - `52a2468` (fix, round 2)
10. **Watch only the scrub timers the two clicks make** - `1706c99` (test, round 2)

**Plan metadata:** this SUMMARY and the mount audit are committed together as the final docs commit (after commit 10).

## Files Created/Modified

- `app/algorithms/aes/page.tsx` - memoises the key bytes and the key hex, passes them to both sections, and wires the size change from the attack section back to the input.
- `app/algorithms/aes/ui/WhatItLeaks.tsx` - takes `keyBytes` and `keySize`. Chart labels moved from 11 px to 13 px. A narrow 280-unit view box is used on phones.
- `app/algorithms/aes/ui/AesAttacks.tsx` - the attack runner. Preloads the worker, keys each result to its input, shows the cancel line on input change, and holds the disabled-reason order (size first, then key).
- `app/algorithms/aes/ui/SumsView.tsx` - the per-round sentences. Round 4 now says "more rounds stop this version of the attack".
- `app/algorithms/aes/ui/DemoBox.tsx` - each body cell carries a `data-label` so the phone layout can show the column name.
- `app/algorithms/aes/ui/attacks.css` - demo table stacking, sums grid width, phone box sizing, the legend class, and the touched tag in the Label face.
- `app/algorithms/vigenere/leak/leak.css` - histogram card titles on the 13 px step.
- Size sweep, 14, 15, 18 and 12 px to the scale: `aes/ui/aes.css`, `aes/ui/cipherVisuals.css`, `aes/ui/dependency.css`, `aes/ui/keySchedule.css`, `aes/ui/page.css`, `vigenere/page.css`, `vigenere/views/views.css`, `app/ui/player/Player.css`.
- `tests/engine/typeSizes.test.ts` - source scan for text sizes outside the scale.
- `tests/ui/aes/sections.test.tsx` - new: section order, leak text, chart label sizes at 320 and 375, held-worker preload, cancel on key and block change, no cancel on step or hover, clipping check at six widths.
- `tests/ui/aes/attacks.test.tsx` - copy checks for the sums rounds, set 1, the demo box and the side channel.
- `tests/ui/aes/page.test.tsx`, `mount.test.tsx`, `layout.test.tsx`, `tracer.test.tsx` - page renders are wrapped in a router, because the attack section uses router links.
- `.planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md` - AES-114 to AES-159 rows corrected to the real test titles and current copy. AES-164 to AES-166 added.

## Decisions Made

- The orchestrator note on the mount said the attack section should be preloaded and kept mounted. It is preloaded on page load (D-22). The section stays mounted for the page lifetime.
- Round 2 (orchestrator decision): only a key or key size change cancels a run or clears its result. A block change and an Encrypt/Decrypt switch do neither, because the attack never reads the page block. "Why the sums balance" reads the block and recalculates as before.
- Chart labels were 11 px in SVG, which is off the scale. They moved to 13 px, and the phone view box was narrowed so the drawn size stays at 11 px or more. The test asserts this at 320 and 375 px.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Attack-section intro and legend rendered twice on phones and tablets**
- **Found during:** Task 4 (screenshot review at 320 px)
- **Issue:** AttackMap already renders its own intro and its Live and Text-only legend. This plan added a second copy.
- **Fix:** Removed the duplicate. Kept the "Simulated means..." sentence after the map. The shared AttackMap text is unchanged, because the Vigenère page uses it.
- **Files modified:** `app/algorithms/aes/ui/AesAttacks.tsx`, `app/algorithms/aes/ui/attacks.css`, `tests/ui/aes/sections.test.tsx`
- **Verification:** The sections test expects the intro once. The 320 px capture shows one intro.
- **Committed in:** `126cba9`

**2. [Rule 1 - Bug] Demo table broke "parameters" mid-word at 320 px**
- **Found during:** Task 4 (screenshot review)
- **Fix:** Phone layout stacks each row, shows the column name from `data-label`, and hides the header row.
- **Committed in:** `126cba9`

**3. [Rule 1 - Bug] View switch was 322 px wide at 320 px**
- **Issue:** `width: 100%` plus a 1 px border under content-box sizing.
- **Fix:** `box-sizing: border-box` on the phone rule.
- **Committed in:** `654de13` and `126cba9`

**4. [Rule 1 - Bug] AES-192 reason showed "Fix the key"**
- **Issue:** The key-length check ran before the key-size check, so a valid AES-128 key message appeared for AES-192.
- **Fix:** The size check runs first.
- **Committed in:** `c56b4a1`

**5. [Rule 1 - Bug] Histogram card titles wrapped to two lines after the sweep**
- **Issue:** The 14 px to 16 px move on the card title line lengthened the Vigenère page by 51 px at 1280 px.
- **Fix:** Titles use the 13 px Label step. Page height is now within 6 px of the base at 1280 px, and within 23 px at 320 px.
- **Committed in:** `08292f3`

**6. [Rule 3 - Blocking] Lint: render-phase state rework**
- **Issue:** `react(set-state-in-effect)` flagged a state set inside an effect in AesAttacks.
- **Fix:** The input change is handled during render (the adjust-state pattern). The effect only calls reset and preload.
- **Committed in:** `c56b4a1`

**Round 2 deviations**

**7. [Rule 1 - Bug] The worked "stays" example was a chance survivor**
- **Found during:** coordinator review of stage 2 at 1280 px
- **Issue:** The example showed the lowest guess that set 1 keeps (53 at byte 0), not the byte the run recovered (ef). The 53 was a chance survivor, and nothing said so.
- **Fix:** The staying line shows the recovered byte when set 1 keeps it. Chance survivors get their own line, with the real values, saying that set 2 rules them out, or that only the check block does. The logic is in `app/algorithms/aes/ui/workedGuesses.ts`, and the engine records each set's kept guesses (`setOneKept`, `setTwoKept`).
- **Verification:** `tests/ui/aes/workedGuesses.test.tsx` finds one seed with a chance survivor for byte 0 and one without, and checks the engine's kept lists and the copy against a count made in the test from the oracle's answers.
- **Committed in:** `0b6646a` and `52a2468`

**8. [Rule 1 - Bug] The superscript broke the phone grid cell**
- **Found during:** capture of the full AES row at 320 px
- **Issue:** On phones each cell is a two-column grid, so each child of the cell became its own row. The "2", the "128" and the rest of the sentence stacked.
- **Fix:** The parts sit in one inline `span`. The superscript is data (`complexityParts`), and the Vigenère rows, which contain carets in their own text, have no parts and render as before.
- **Committed in:** `52a2468`

**9. [Rule 1 - Bug] The Round key 4 box filled its column**
- **Issue:** The Round key 4 code was a direct grid item, so it stretched. The Cipher key box sits inside a paragraph and fits its text.
- **Fix:** The Round key 4 code sits in a paragraph like the Cipher key code. Both boxes now fit their text and are left-aligned at 1280 px.
- **Committed in:** `52a2468`

**10. [Rule 1 - Bug] The avalanche timer test could pick another timer**
- **Issue:** It took the last global 300 ms timer. Under full-suite load another timer could take that place, so the test failed once.
- **Fix:** It records only the 300 ms timers that the two clicks create, with a flag for whether each callback has run. After unmount, each pending one must be cleared, and none may run afterwards.
- **Verification:** Three full UI runs in a row passed. With the panel's unmount cleanup removed, the test fails with `expected [ 8, 11, 10, 13 ] to include 12`. The component was restored and its diff is empty.
- **Committed in:** `1706c99`

**Total deviations:** 6 auto-fixed in round 1 (5 Rule 1, 1 Rule 3) and 4 in round 2 (4 Rule 1). No new scope beyond the coordinator's list.

## Orchestrator decisions recorded from the brief

- **Stepping and hovering do not restart the sections.** Verified by holding the SVG node identity across a step and a hover.
- **Size sweep went beyond the 12, 14 and 18 px values in the plan.** 11 px (SVG labels), 15 px and 24 px were moved too, so the typeSizes test covers every app text size.
- **Chart label minimum.** The test asserts rendered label size of at least 11 px at 320 and 375 px. The 280-unit view box is what keeps the scaled labels at or above that size.

## Issues Encountered

- **Screenshot capture artifact.** Sticky header and the phone transport bar covered element captures. The capture script freezes them, and the element shots use a 2400 px tall viewport so each section fits. The timing demo was briefly cut in a 900 px viewport. That was the viewport, not the page.
- **Pre-existing lint warnings.** 29 jsx-a11y warnings are in files this plan did not touch (`ColumnHistograms.tsx`, `AddRoundKeyGrids.tsx`, others). None is in a touched file.
- **Playwright browser.** The bundled Playwright Chromium is not installed. E2E was run with `CHROME_EXE=/usr/bin/chromium`. `playwright install` was not run, as the brief requires.

## Verification

| Check | Result |
|-------|--------|
| `npx vitest run --project engine` | 33 files, 611 tests passed (round 2: 3 new square tests) |
| `npx vitest run --project trials` | 4 files, 28 tests passed |
| `npx vitest run --project ui` (full, round 1, once) | 496 passed, 1 failed (the avalanche race, fixed in round 2) |
| `npx vitest run --project ui` (full, round 2, three runs in a row) | 33 files, 512 tests passed in each of the three runs |
| `npm run typecheck` | passed |
| `npm run lint` | passed (exit 0); 29 pre-existing warnings, none in touched files |
| `npm run format:check` | passed |
| `npm run build` (real catalogue, AES not available) | passed, 86 HTML files |
| `CHROME_EXE=/usr/bin/chromium npm run test:e2e` | 25 passed |
| `npx vitest run --project trials` (round 2) | 4 files, 28 tests passed |

Round 1 screenshots (`sections-shots/`) are superseded by the round 2 set below. The catalogue file was reverted before every final build and is not committed.

Vigenère before and after (`vig-before/`, `vig-after2/`, comparison in `vigcmp/`): no wrap, overflow, overlap or clipping at 320 px light or 1280 px light. The pages differ only in the Label-step sizes. No Vigenère test changed. Page height: 1280 px 6466 to 6460, 320 px 13939 to 13916.

## Open issues

1. **Stale proofs in the mount audit outside this plan's rows.** AES-139 cites `e2e/aes.spec.ts`, which does not exist, and AES-160 to AES-163 cite `tests/ui/share/share-pages.test.tsx`, which does not exist. The coordinator said to leave these for plans 21 and 23, so they are unchanged. AES-146 and AES-155 now have assertions (round 2).
2. **Plan-head ledger not written.** The commit ledger from protocol step 0c was not created, so `plan_head_before` is the expected base recorded by the orchestrator, `fc2a04b7ef55e403bee66a6fe5f50485f84921b4`. The commit count is measured with `git rev-list --count fc2a04b..HEAD`.
3. **Block and mode changes keep a run (round 2 decision).** This follows the orchestrator's decision. A finished result also survives a block change, because the attack does not read the block. That is covered by a test.

Resolved in round 2: the mode-switch cancel (now key and key size only), the avalanche timer race (three full UI runs pass), the misleading worked example, the missing time, the Round key 4 box, and the 2^128 superscript.

## Screenshots, round 2

Captured on the built page with the AES catalogue entry available for the build only (the catalogue file is reverted and not committed). Directory: `/tmp/claude-1000/s/459737508419/scratchpad/shots3/`. All were opened after the last capture:

- `finished-320-light.png`: outcome at 320 px, the sentence with 15 ms, the stage stepper and the Round key 4 box, which matches the Cipher key box.
- `finished-1280-light.png`: outcome at 1280 px with 16 ms; both key boxes fit their text and sit left-aligned.
- `finished-320-dark.png`: outcome at 320 px in dark theme, with 14 ms.
- `finished-1280-dark.png`: outcome at 1280 px in dark theme, with 14 ms.
- `demo-finished-320-light.png`: demo table at 320 px; Work shows 15 ms, the same as its outcome.
- `demo-finished-1280-light.png`: demo table at 1280 px, Work 16 ms, the same as its outcome.
- `demo-finished-320-dark.png`: demo table at 320 px in dark theme, Work 14 ms.
- `demo-finished-1280-dark.png`: demo table at 1280 px in dark theme, Work 14 ms.
- `stage2-chance-320-light.png`: stage 2 at 320 px; "Guess ef stays" (the recovered byte), "Guess 54 also stays, but only by chance. Set 2 rules it out.", then the ruled-out line.
- `stage2-chance-1280-light.png`: stage 2 at 1280 px for byte 0; "Guess 95 also stays, but only by chance. Set 2 rules it out."
- `stage2-chance-320-dark.png`: stage 2 at 320 px in dark theme for byte 0; "Guess 64 also stays, but only by chance."
- `stage2-chance-1280-dark.png`: stage 2 at 1280 px in dark theme for byte 0; "Guess db also stays, but only by chance. Set 2 rules it out."
- `stage2-nochance-320-light.png`: stage 2 at 320 px for byte 1, no chance line, count 1 for that byte.
- `stage2-nochance-1280-light.png`: stage 2 at 1280 px for byte 10, no chance line, count 1.
- `stage2-nochance-320-dark.png`: stage 2 at 320 px in dark theme for byte 3, no chance line.
- `stage2-nochance-1280-dark.png`: stage 2 at 1280 px in dark theme for byte 2, no chance line.
- `sup-320-light.png`, `sup-320-dark.png`, `sup-1280-light.png`, `sup-1280-dark.png`: the full AES row; "2" with a superscript "128" in the same line at every width and theme.

Each theme and width pair was its own attack run, because the seed is random for each run, so the byte shown in a stage capture is the one that run gave. The capture script picks a byte with a chance line and a byte without one from that run. Each finished and demo pair comes from the same run and shows the same time.

## Known Stubs

None. Every visible value in the two sections comes from the engine or the worker. No placeholder text is shown.

## Threat Flags

None. No network endpoint, auth path or trust-boundary file access was added.

## Self-Check: PASSED

- Created file exists: `tests/engine/typeSizes.test.ts` (in commit `654de13`).
- Commits exist: `9a6011a`, `654de13`, `c56b4a1`, `126cba9`, `e5abf8d`, `08292f3`, `ffb39fb` (all ancestors of HEAD `ffb39fb2f51e5812e1906c0087505443db5d2f4e`).
- Catalogue file is clean (`git status` shows no change to `app/catalogue/catalogue.json`).
- No `STATE.md`, `ROADMAP.md`, `REQUIREMENTS.md` or `state.json` change.

**actuals:** tokens are chars/4 over the diff against the base (`git diff fc2a04b HEAD`, 17865). Tasks 7, commits 7.
