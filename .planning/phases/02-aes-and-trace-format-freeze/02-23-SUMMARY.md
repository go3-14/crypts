---
phase: 02-aes-and-trace-format-freeze
plan: 23
subsystem: ui
tags: [aes, catalogue, e2e, playwright, axe, mount-audit, privacy, performance, responsive, leak-sample, html-alias, copy-link, hydration, caption-layout, chart-label]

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
  - Leak sample built in 256-block slices, one per timer task
  - .html addresses accepted by the cipher route (GitHub Pages alias files load their page)
  - Run attack disabled until hydration (AES and Vigenere, same component)
  - Copy link waits until the page has handled the address, and its status ignores the section in view
  - Start picture captions wrap inside their operation picture (container query on the picture)
  - Uniform reference label drawn above the plot, clear of bars and grid lines
  - e2e/aes.spec.ts, e2e/alias.spec.ts, e2e/perf.spec.ts (serial project), e2e/responsive.spec.ts
  - 02-MOUNT-AUDIT.md rows corrected to the page; test five matches whole elements
affects: [phase 02 code review, phase 02 release]

actuals:
  tokens: 20388    # chars/4 over the git diff of app, tests, e2e and playwright.config.ts from the base (the same scale as the estimate)
  tasks: 9         # the original three, the five blocker decisions, and the round-2 fixes with their gates
  commits: 21      # measured: git rev-list --count 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4..HEAD, taken before this SUMMARY commit
  plan_head_before: 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4
  plan_head_after: 4cd7c70

tech-stack:
  added: []
  patterns:
    - "Pre-rendered controls that need JavaScript are disabled in the server markup and enabled after mount (useSyncExternalStore: false on the server and during hydration, true after)"
    - "Copy link status compares the share state without the section in view"
    - "Picture layout chooses side-by-side by the picture's own width (container query), not by the viewport"
    - "Caption overflow is measured on the text range, against its own container and its picture"

key-files:
  created:
    - e2e/alias.spec.ts
    - e2e/perf.spec.ts
    - tests/ui/aes/captionBounds.test.tsx
  modified:
    - app/algorithms/aes/analysis/leak.ts
    - app/algorithms/aes/ui/WhatItLeaks.tsx
    - app/algorithms/aes/ui/cipherVisuals.css
    - app/algorithms/aes/page.tsx
    - app/algorithms/vigenere/page.tsx
    - app/routes/cipher.tsx
    - app/share/CopyLink.tsx
    - app/ui/attacks/AttackRunner.tsx
    - tests/ui/aes/leak.test.tsx
    - tests/ui/aes/page.test.tsx
    - tests/ui/aes/avalanche.test.tsx
    - tests/ui/share/copy-link.test.tsx
    - tests/ui/attack-runner.test.tsx
    - e2e/aes.spec.ts
    - e2e/responsive.spec.ts
    - playwright.config.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md
    - .planning/phases/02-aes-and-trace-format-freeze/02-UI-SPEC.md

key-decisions:
  - "Blocker decisions 1 to 5 (previous reply): leak sample in 256-block slices; audit rows corrected to the page; test five matches whole elements (accessible names checked by aria-label); .html alias by stripping one trailing .html in the route; avalanche timers held. All committed with the tests described under each."
  - "Round-2 decision 1 (run attack click lost before hydration): the Run attack button renders disabled and enables after mount. The same AttackRunner is used on the Vigenere page, so that button is fixed too. Pre-rendered HTML of the current build shows disabled on both pages."
  - "Round-2 decision 2 (Copy link pressed before a shared link is restored): Copy link stays disabled until the page has handled the address (restored, refused, or no link). The section in view is no longer part of the status, so a scroll cannot hide Link copied. Applied to both the AES and the Vigenere page."
  - "Round-2 decision 3 (caption outside its box): the Start caption's panel is laid out by the picture's own width (container query at 640 px) and the after column takes the remaining width, so notes wrap."
  - "Round-2 decision 4 (chart label): the uniform label sits above the plot on its own row, clear of bars and of the 0.6% line. The top margin of both charts grows from 40 to 56 units to hold the two label rows."
  - "Round-2 decision 5 (4x throttling): 99 to 104 ms accepted. Logged, not asserted, no change."

patterns-established:
  - "A test that names another test must name one that exists (AES-85 and AES-95 named tests that did not exist; both now do or cite the real one)"
  - "Layout tests measure what the learner reads (text range against its container), not only the boxes, and not only page scroll"

requirements-completed: []  # SITE-04 and PLAY-05 are not marked complete: the e2e suite did not pass three runs in a row (see Test Results)
duration: not recorded (resumed execution; the time went to the blocker fixes, the round-2 fixes, gates and screenshots)
completed: 2026-12-23
status: needs-review
---

# Phase 02 Plan 23: Publish the AES page and run the end-of-phase checks Summary

**The AES fixes are in: the leak sample is sliced, the .html addresses load, the Run attack and Copy link controls are safe before hydration and after scroll, captions wrap inside their pictures, and the chart label is clear. The end-to-end suite still did not pass three runs in a row: two runs each had one failure in Test two, which I could not reproduce alone.**

## Status

Needs review. All round-1 and round-2 decisions are implemented and committed, with tests that fail without each fix. The gates pass except the three-run end-to-end requirement, which has an open failure (Test two, see below). No failure was retried away, and no wait was added to a test.

## Performance

- **Commits:** 21 from the base 98b4aa5 before this SUMMARY commit (see Task Commits)
- **Files changed:** 21 in app, tests, e2e and config (plus the two planning documents)

## Accomplishments

- Leak sample: built in slices of 256 blocks, one per timer task; `leakSample` result unchanged. Engine leak 20 of 20, UI leak 13 of 13 (the 13 include the uniform label geometry tests).
- Long tasks: recompute after a key change has no task over 50 ms at normal speed (asserted, limit 100 ms).
- Audit: AES-16, AES-19, AES-46, AES-85, AES-95 and AES-122 corrected to the page; UI-SPEC line 799 matches line 518. Test five: 170 AES rows, 87 checked at load, 83 covered by their named test, 0 not found. Proof that it fails: AES-16 changed to "10, 12 or 15" gives two not found (AES-16 and AES-17, which hold the same sentence).
- `.html` alias: `cipher.tsx` strips one trailing `.html`; alias e2e 4 of 4 pass.
- Avalanche: held timers. Proof: with the unmount cleanup removed, the test fails with `expected [ 8, 10, -1, 11 ] to include -2`.

### Round 2: what was found and changed

**1. Run attack click lost before hydration.** The pre-rendered button had no click handler, so a click just after navigation did nothing. Fix: `AttackRunner` renders the run button disabled and enables it after mount, using `useSyncExternalStore` (false on the server and during hydration, true after), so there is no hydration mismatch and no layout shift. Vigenere: its attack start button uses the same `AttackRunner`, so it had the same fault; the current build's pre-rendered HTML shows `disabled` on the Vigenere and AES run buttons. I did not measure the Vigenere button before the change.
- Unit test (tests/ui/attack-runner.test.tsx): the server markup has the button disabled and it is enabled once mounted. Without the change the test fails.

**2. Copy link pressed before a shared link is restored.** I reproduced it: `playwright test e2e/aes.spec.ts --project=chromium -g "opening and copying an AES link" --repeat-each=60` failed 16 of 60 before the change, all at `Link copied.` not visible.
- What I could confirm: the button became enabled as soon as the control read its own address, which can be before the page applies the `s1` link. The status was also tied to `currentLink`, which includes `sectionInView()`, read on every render, so any section change hid the status.
- What I could not confirm: the wrong-link copy the coordinator described. In my probes the copied link did not change across the restore, because the example link has the same content as the restored one. An AES-256 link (a different content) was not usable as a probe fixture: loading one from the page returned "could not be read" in one run, and a copy made during the key-size switch produced an unreadable link. That second observation is unexplained and is open.
- Fix: `CopyLink` takes `pending`; both pages pass `pending={!addressHandled}`, set after the page's own address check, so the button stays disabled until the page has restored, refused or found no link. The status compares the share state without the section, so a scroll cannot hide it.
- Unit tests (tests/ui/share/copy-link.test.tsx): stays disabled while pending; keeps Link copied when the section changes after the copy. Both fail without the change.
- After the fix: the repeat command passed 60 of 60.

**3. Caption outside its box.** Cause: on the desktop side-by-side layout the "after" column was sized to its longest unwrapped note, so the note ran past the picture. The earlier overflow tests missed it because they measured page scroll and clipped controls, not whether a caption's text stayed inside its own panel. (I did not measure whether the page itself scrolled sideways at that width.)
- Fix: the side-by-side layout depends on the picture's own width (container query at 640 px, `container-type` on the picture body), and the after column takes the remaining width (`minmax(0, 1fr)`), so notes wrap.
- Test (tests/ui/aes/captionBounds.test.tsx): steps through every step in encrypt and in decrypt at 320, 375, 768, 1024, 1280 and 1440 px (12 tests). Each child of the operation containers and each caption is measured on its text range against its container, and captions are also checked against their whole picture. On the previous CSS the test fails at 1024 and 1280 px; the Bold outline caption ends 45 px past its picture at 1280 px. With the fix all 12 pass.
- Also checked by eye: at 1280 px, step 0, the Bold outline caption wraps to three lines inside the "State after Start" panel.

**4. Chart label.** The label was placed 6 px above the 0.39% line, right aligned, and sat over the bars. Fix: the label sits above the plot on its own row (baseline plot top minus 30), right aligned; the scale label keeps its row (plot top minus 14); the top margin grows from 40 to 56 units so the label's line box stays inside the chart. The bars never rise above the top of the plot, and the grid lines are all below the label.
- Test (tests/ui/aes/leak.test.tsx): at 320 and at 1280 px, the label touches no bar and no horizontal line. On the previous chart the test reports 17 collisions.
- The first try (margin 40) clipped the label's top edge at 1280 px, caught by the sections test; the margin change fixed it.

**5. 4x throttling.** Accepted at 99 to 104 ms, logged and not asserted. Profile (from the earlier run): JavaScript inside those tasks is the engine's `mixColumn` and a second minified function in the AES chunk, roughly 20 to 60 ms per task; most of each task is native (the profiler's "(program)" bucket). No change.

## Early-click controls (listed, not changed, per the decision)

Found by reading the code: the player transport buttons (`app/ui/player/Transport.tsx`), the Encrypt and Decrypt toggle, the key-size and example selects and "Reset to example", the "Show each byte" and "Show the full S-box" toggles, the attack mode toggle (`AttackRunner` ToggleGroup), and the section navigation. Each is rendered in the pre-rendered HTML with a React handler attached only after hydration. I measured only the transport: a "Go to end" click right after load landed in 12 of 12 probe trials when run alone, and Test two passes alone (40 of 40 repeats, and 80 of 80 with 8 workers). See the open failure below.

## Task Commits

Base 98b4aa5. Round 1 (from the earlier SUMMARY): 6681ada, 92d6107, 3f69608, 5ffc86a, 6b7d135, 8f9194c, 992cd9c, fb65b8f, cf341c2 (leak slices), 5f101ad (.html alias), 54164cc (avalanche), a41e62d (audit and test five), f095ac3 (PERF project), 5ddf868 (await unmount, lint), b5c561c, a1acbd1, 8f1dca5 (summary docs).

Round 2:
- `00a6058` fix: the Run attack button is disabled until the page has hydrated
- `2533ee6` fix: Copy link waits for the address and ignores the section in view
- `29758da` fix: the Start caption wraps inside its operation picture
- `4cd7c70` fix: the uniform label sits above the plot, clear of bars and lines
- this commit: the SUMMARY

No commit carries a co-author or attribution line. Nothing was pushed or merged.

## Test Results

| Gate | Result |
|------|--------|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 30 warnings (the same count as round 1; one new warning from an unused helper was removed) |
| `npm run format:check` | exit 0 |
| `vitest run --project engine --project trials` | 40 files, 679 of 679 passed (run before round 2; no engine change since) |
| `vitest run --project ui`, full | 36 files, 580 of 580 passed (run after the round-2 fixes, before the caption test's call to its overflow-of-captions check was restored; that file then passed 12 of 12) |
| `npm run build` | exit 0, 86 HTML files, 42 cipher alias pages; pre-rendered Run attack (AES and Vigenere) and Copy link are `disabled` |
| `playwright test` (full), run 1 | 93 passed, 1 failed (Test two), 3 did not run |
| `playwright test` (full), run 2 | 97 of 97 passed |
| `playwright test` (full), run 3 | 93 passed, 1 failed (Test two), 3 did not run |
| `--repeat-each=60`, "opening and copying an AES link" | 60 of 60 passed (before the fix: 16 of 60 failed) |
| `--repeat-each=60`, "Test three" (both tests) | 120 of 120 passed |
| `--repeat-each=20`, "Test two" alone (chromium) | 40 of 40 passed |
| `--repeat-each=40 --workers=8`, "Test two" | 80 of 80 passed |

The three-run requirement is not met. The coordinator's rule was not to rerun until the failure was fixed, so I did not rerun the full suite after run 3.

### Open failure: Test two

Test two (`e2e/aes.spec.ts`, "counter at the last step") does `page.goto("ciphers/aes")`, clicks "Go to end" on the cipher player, and expects "Step 40 of 40". It failed in runs 1 and 3 at that expectation (the element was not found within 5 s), and passed in run 2. It passes when run alone and under 8 workers. The trace files from the failing runs were cleared when later runs started, so I could not read the failing click.

My working explanation: the same early-click loss as the run button (the transport is pre-rendered and enabled, and its handler is attached only after hydration), which can happen when the full suite loads the machine. I have not proven it. Fixing it means changing the transport, which the decision said to list and not change. The owner needs to choose: (a) apply the same disabled-until-mounted fix to the transport and the other early-click controls, after which the three-run check is repeated, or (b) keep the transport as it is and change Test two to wait for the page. I did not add a wait to the test.

### PERF measurements

| Measurement | Result |
|-------------|--------|
| Recompute after key change, unthrottled (asserted, limit 100 ms) | 0 tasks over 50 ms in every run; longest 0.0 ms |
| Page load, unthrottled (logged) | 1 task of 50 to 58 ms |
| Recompute at 4x throttling (logged, accepted at this level) | longest 99 to 104 ms |
| Attack run (asserted, limit 100 ms) | 0 tasks over 50 ms; longest 0.0 ms |

### Screenshots (retaken from the committed build)

Full-page AES at 320 and 1280, light and dark, and viewport captures at 320x640 and 1280x800, light and dark: step 0 (scrolled to the Start picture) and step 4 (round 1 MixColumns). Files are in `/tmp/claude-1000/s/459737508419/scratchpad/final-shots/` (full page) and `.../final-shots/viewport/` (viewport). All sixteen were opened. Observations:

- Step 0, 1280 px, both themes: the Bold outline caption wraps inside the "State after Start" panel on three lines; nothing runs past the panel.
- Step 0, 320 px: the Start picture stacks; the input list and its caption sit inside the panel.
- MixColumns step 4, 320 and 1280 px, both themes: the player header reads "Encrypt, round 1 of 10, MixColumns Step 4 of 40" and the MixColumns picture is in view.
- Full page, 1280 px: the "Uniform, 0.39% per value" label sits above the plot, right aligned, clear of the bars and the grid lines, in both themes.
- Full page, 320 px: a single column; no visible overflow.

The home screenshots from round 1 are unchanged (no home code changed in round 2).

## Issues Encountered

- **Open: Test two failed in 2 of 3 full e2e runs** (see above). Cause not proven; owner decision needed on the transport.
- **Open: Copy link wrong-link copy not reproduced.** The 16 of 60 failure is fixed (60 of 60 now), and the two mechanisms the coordinator named are fixed with tests. I could not show the copied link was the example's link; the fixture I tried for it did not load. Separately, a copy made during the AES-256 key-size switch produced a link that could not be read on reload; I did not reproduce it again and it is not fixed.
- **Weakness in the privacy test (not changed):** `privacy: opening and copying an AES link` waits for the key field to show `2b 7e 15 16`, which the example already shows, so the wait does not show the restore finished. Its link has the example's content, so the copied link is the same either way. Changing it is a test change, which the decision did not ask for.
- **Open: 4x throttling recompute at 99 to 104 ms:** accepted, logged, not asserted.
- **Round-1 open items** (from the earlier SUMMARY): the manual list approval in 02-VALIDATION.md is still pending, and nyquist_compliant stays false.

## Self-Check

- Created files exist: e2e/alias.spec.ts, e2e/perf.spec.ts, tests/ui/aes/captionBounds.test.tsx.
- Commits from the base to HEAD: 21 (measured before this SUMMARY commit).
- Commit messages carry no co-author or attribution line.
- Changed files contain no em or en dashes and no home paths (checked before round-2 commits; the round-2 text was written with plain hyphens).
- Servers started by this executor are stopped; the Playwright webServer stops after each run.
- Generated output (test-results, .vitest/attachments) is removed after the last run.

## Next Phase Readiness

Not ready to close. The owner or a developer needs to decide the Test two question (apply the disabled-until-mounted fix to the player transport, or change the test), then run the full e2e suite three times in a row with no failure. Also open: the 4x recompute, the privacy test's wait, the unexplained unreadable AES-256 copy during a key-size switch, and approval of the manual list.
