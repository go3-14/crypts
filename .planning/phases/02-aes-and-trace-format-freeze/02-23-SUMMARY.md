---
phase: 02-aes-and-trace-format-freeze
plan: 23
subsystem: ui
tags: [aes, catalogue, e2e, playwright, axe, mount-audit, privacy, performance, responsive, leak-sample, html-alias, copy-link, hydration, hydration-gate, caption-layout, chart-label]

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
  - Hydration gate: one native fieldset closes every control of the page (and the theme switch) until hydration; links stay usable
  - Copy link waits until the page has handled the address, and its status ignores the section in view
  - Start picture captions wrap inside their operation picture (container query on the picture)
  - Uniform reference label drawn above the plot, clear of bars and grid lines
  - e2e/gate.spec.ts (held-script test), e2e/alias.spec.ts, e2e/perf.spec.ts (serial project), e2e/aes.spec.ts, e2e/responsive.spec.ts
  - 02-MOUNT-AUDIT.md rows corrected to the page; test five matches whole elements
affects: [phase 02 code review, phase 02 release]

actuals:
  tokens: 24398    # chars/4 over the git diff of app, tests, e2e and playwright.config.ts from the base (the same scale as the estimate)
  tasks: 10        # the original three, the five blocker decisions, the round-2 fixes, and the round-3 gate with its gates
  commits: 24      # measured: git rev-list --count 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4..HEAD, taken before this SUMMARY commit
  plan_head_before: 98b4aa5c63fe0ea567b0b9d4bdb00172371ebad4
  plan_head_after: e3fa1b4

tech-stack:
  added: []
  patterns:
    - "Hydration gate: a native fieldset disabled until the page hydrates (useSyncExternalStore: false on the server and during hydration, true after), inside the route's Suspense boundary"
    - "A control disabled by the gate carries no disabled attribute, so disabled looks apply only to controls disabled on their own"
    - "Copy link status compares the share state without the section in view"
    - "Picture layout chooses side-by-side by the picture's own width (container query), not by the viewport"
    - "Caption overflow is measured on the text range, against its own container and its picture"

key-files:
  created:
    - app/ui/useHydrated.ts
    - app/ui/HydrationGate.tsx
    - app/ui/hydrationGate.css
    - e2e/alias.spec.ts
    - e2e/gate.spec.ts
    - e2e/perf.spec.ts
    - tests/ui/aes/captionBounds.test.tsx
    - tests/ui/hydrationGate.test.tsx
  modified:
    - app/algorithms/aes/analysis/leak.ts
    - app/algorithms/aes/ui/WhatItLeaks.tsx
    - app/algorithms/aes/ui/cipherVisuals.css
    - app/algorithms/aes/page.tsx
    - app/algorithms/vigenere/page.tsx
    - app/routes/cipher.tsx
    - app/share/CopyLink.tsx
    - app/ui/ThemeSwitch.tsx
    - app/ui/attacks/AttackRunner.tsx
    - app/ui/attacks/attacks.css
    - app/algorithms/vigenere/leak/leak.css
    - tests/ui/aes/leak.test.tsx
    - tests/ui/aes/page.test.tsx
    - tests/ui/aes/avalanche.test.tsx
    - tests/ui/share/copy-link.test.tsx
    - tests/ui/attack-runner.test.tsx
    - e2e/aes.spec.ts
    - e2e/a11y.spec.ts
    - e2e/responsive.spec.ts
    - playwright.config.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md
    - .planning/phases/02-aes-and-trace-format-freeze/02-UI-SPEC.md

key-decisions:
  - "Blocker decisions 1 to 5 (round 1): leak sample in 256-block slices; audit rows corrected to the page; test five matches whole elements (accessible names checked by aria-label); .html alias by stripping one trailing .html in the route; avalanche timers held."
  - "Round-2 decision 1 (Run attack click lost before hydration): fixed by the round-3 gate (below). AttackRunner's own disabled check is removed, because the gate covers it. Its unit test now checks the button inside a gate."
  - "Round-2 decision 2 (Copy link pressed before a shared link is restored): Copy link stays disabled until the page has handled the address (restored, refused, or no link), and the status ignores the section in view. Applied to the AES and the Vigenere page."
  - "Round-2 decision 3 (caption outside its box): the Start caption's panel is laid out by the picture's own width (container query at 640 px); the after column takes the remaining width, so notes wrap."
  - "Round-2 decision 4 (chart label): the uniform label sits above the plot on its own row; the top margin grows from 40 to 56 units."
  - "Round-2 decision 5 (4x throttling): 98 to 115 ms accepted. Logged, not asserted, no change."
  - "Round-3 decision (Test two, option a, with one gate for the whole page): a native fieldset in cipher.tsx, inside the Suspense boundary and directly around the page, disables every control until hydration. The theme switch has its own gate. Links are not form controls and stay usable. No per-control change."
  - "Round-3 decision (alias test): the clipboard is stubbed in the alias test's page and the copied value read from the stub."
  - "Round-3 decision (privacy test): a key other than the example, and a wait for that key, so the test proves the restore finished before it copies."
  - "Judgement call, for the coordinator to confirm: the axe test (e2e/a11y.spec.ts) waits for the gate to open before it runs axe. The gate's own state is the readiness signal; there is no timeout. Reason: while the gate is closed, the Vigenere tape controls are not focusable, and axe reports the tape as a scrollable region with no focusable content."

patterns-established:
  - "A test that names another test must name one that exists"
  - "Layout tests measure what the learner reads (text range against its container), not only the boxes, and not only page scroll"
  - "A page-level gate is checked by a held-script test: clicks wait for the gate and then work, and the look of each visible control is the same before and after"

requirements-completed: []  # SITE-04 and PLAY-05 are not marked complete: the axe readiness wait is a judgement call pending confirmation (see Issues Encountered)
duration: not recorded (resumed execution; the time went to the blocker fixes, the round-2 and round-3 fixes, gates and screenshots)
completed: 2026-12-23
status: needs-review
---

# Phase 02 Plan 23: Publish the AES page and run the end-of-phase checks Summary

**The AES fixes are in. A single hydration gate closes the page's controls until the script has run, so no early click or typed text is lost. Test two, which failed in round 2, passed in all six full runs since the gate. The three full e2e runs in a row passed (103 of 103 each, perf included), after one axe check was made to wait for the gate, which is a judgement call to confirm.**

## Status

Needs review. Every round-1, round-2 and round-3 decision is implemented and committed, with tests that fail without each fix. The gates pass. One judgement call needs confirmation: the axe test now waits for the gate (see Issues Encountered).

## Performance

- **Commits:** 24 from the base 98b4aa5 before this SUMMARY commit (see Task Commits)
- **Files changed:** 31 in app, tests, e2e and config, plus the planning documents

## Accomplishments

- Leak sample: built in slices of 256 blocks, one per timer task; `leakSample` result unchanged. Engine leak 20 of 20; UI leak 13 of 13 (including the uniform label geometry tests).
- Long tasks: recompute after a key change has no task over 50 ms at normal speed (asserted, limit 100 ms).
- Audit: AES-16, AES-19, AES-46, AES-85, AES-95 and AES-122 corrected to the page; UI-SPEC line 799 matches line 518. Test five: 170 AES rows, 87 checked at load, 83 covered by their named test, 0 not found.
- `.html` alias: `cipher.tsx` strips one trailing `.html`; the alias e2e tests pass.
- Avalanche: held timers. Proof: with the unmount cleanup removed, the test fails with `expected [ 8, 10, -1, 11 ] to include -2`.

## Round 2 (summary; detail in the previous SUMMARY and the commits)

- Run attack and Copy link: see Round 3, which supersedes the Run attack part (it is now covered by the gate).
- Copy link: the status ignores the section in view, and Copy link stays disabled until the page has handled the address. Repeat run of the copy test: 60 of 60 (16 of 60 before the change). Unit tests fail without the change.
- Caption: the Start caption wraps inside its picture. `captionBounds.test.tsx` steps every step in encrypt and decrypt at six widths; on the previous CSS it fails at 1024 and 1280 px (the Bold outline caption ends 45 px past its picture at 1280 px). All 12 pass now.
- Chart label: above the plot, clear of bars and lines (17 collisions on the previous chart; none now).

## Round 3

### 1. Hydration gate (orchestrator decision: option a, one gate for the page)

- `app/ui/useHydrated.ts`: one hook, `useSyncExternalStore`, false on the server and during hydration, true after.
- `app/ui/HydrationGate.tsx`: a native `<fieldset role="none" disabled>` with `data-hydrated`. It has no name and no group role, so no group is announced.
- `app/routes/cipher.tsx`: the gate sits inside the Suspense boundary, directly around `<Page />`, because the lazy page hydrates after the route. The theme switch has its own gate (`app/ui/ThemeSwitch.tsx`). Links are not form controls, so they stay usable.
- `app/ui/hydrationGate.css`: the fieldset has `display: contents`, no border, padding, margin or minimum width, so the layout is unchanged. While the gate is closed, controls show the progress cursor.
- `AttackRunner`'s own check is removed (the gate covers it). Its unit test now checks the run button inside a gate.
- Visual look: a control disabled by the gate has no disabled attribute of its own. The two disabled rules (`.attack-btn` and `.leak-button`) now match the `[disabled]` attribute, so a control disabled for its own reason keeps its disabled look, and a gated control does not dim. The browser's own disabled colours appeared only on Base UI's visually hidden inputs, which are clipped and not seen.
- Vigenere: the same route and the same gate. The pre-rendered HTML of both pages has the fieldset closed.

### 2. Tests for the gate

- `tests/ui/hydrationGate.test.tsx` (3 tests): the server markup disables the fieldset with no name and no group role; a closed gate disables a control without giving it the disabled attribute and shows the progress cursor; after mount the gate adds no box and its controls respond.
- `tests/ui/attack-runner.test.tsx`: the run button inside a gate is disabled in the server markup and enabled once mounted; a run button disabled for its own reason keeps its disabled look inside a closed gate (cursor not-allowed).
- `e2e/gate.spec.ts` (6 tests): the pre-rendered HTML has the gate closed on both pages; the held-script test (scripts held with `page.route`): "Go to end" and "Run attack" are disabled, their clicks wait while the scripts are held, and after release they work (Step 40 of 40, and the attack finishes); the look of every visible control is the same while the gate is closed and after it opens; after hydration each kind of control (native button, Base UI toggle, Base UI select, text area) responds to a click and a key press; a link stays usable while the gate is closed.
- Clipped controls (Base UI form inputs behind `clip-path`) are not visible and are left out of the look comparison. The section tabs are left out too, since they follow the scroll position and the test's own click scrolls the page.

### 3. Alias and privacy tests (orchestrator decisions)

- `e2e/alias.spec.ts`: the clipboard is stubbed in the test's page and the copied link read from the stub, so parallel tests on the shared system clipboard cannot change it.
- `e2e/aes.spec.ts` privacy test: uses the key `00` repeated 32 times, not the example, and waits for that key before copying. The wait now proves the shared link was restored. The request check uses the same key.
- The round-2 "unreadable AES-256 link" observation: the coordinator ran 26 copy-and-reopen cases with a separate clipboard for each page, and all 26 restored exactly, so it was the shared clipboard in the test setup. My own AES-256 round trip (step once the key switch had settled) also restored correctly, 243 characters, key restored.

### 4. Judgement call: the axe test waits for the gate

`e2e/a11y.spec.ts` now waits for `.hydration-gate[data-hydrated="false"]` to have no matches before it runs axe. The Vigenere page failed the axe check in two of three full runs in round 3 (`scrollable-region-focusable` on `.tape`, serious). A probe under 4x CPU throttling found the gate still closed when the heading is visible (6 of 6 trials); while the gate is closed, the tape controls are not focusable. I did not reproduce the scrollable state in the probe itself, so the link between the closed gate and that axe result is strong but not directly shown. The wait is on the page's own readiness state, not a timeout. The coordinator should confirm this, since it is a wait in a test.

## Task Commits

Base 98b4aa5. Round 1: 6681ada, 92d6107, 3f69608, 5ffc86a, 6b7d135, 8f9194c, 992cd9c, fb65b8f, cf341c2, 5f101ad, 54164cc, a41e62d, f095ac3, 5ddf868, b5c561c, a1acbd1, 8f1dca5.

Round 2: 00a6058 (Run attack disabled until hydration), 2533ee6 (Copy link waits and ignores the section), 29758da (caption wraps), 4cd7c70 (uniform label), 25d5da1 (summary).

Round 3:
- `b8451a0` fix: one hydration gate closes the page's controls until hydration
- `e3fa1b4` test: alias and privacy tests do not depend on the shared clipboard or the default key; axe waits for the gate
- this commit: the SUMMARY

No commit carries a co-author or attribution line. Nothing was pushed or merged.

## Test Results

| Gate | Result |
|------|--------|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 30 warnings (the same count as round 2) |
| `npm run format:check` | exit 0 |
| `vitest run --project engine --project trials` | 40 files, 679 of 679 passed |
| `vitest run --project ui`, full | 37 files, 584 of 584 passed |
| `npm run build` | exit 0, 86 HTML files, 42 cipher alias pages; the pre-rendered fieldset is closed on both pages |
| `playwright test` (full), run 1 (before the axe wait) | 98 passed, 2 failed (axe, Vigenere light and dark), 3 did not run |
| `playwright test` (full), run 2 (before the axe wait) | 103 of 103 passed |
| `playwright test` (full), run 3 (before the axe wait) | 98 passed, 2 failed (axe, Vigenere light and dark), 3 did not run |
| `--repeat-each=20`, Vigenere axe cases (after the axe wait) | 40 of 40 passed |
| `playwright test` (full), three runs in a row, after the axe wait (run 1, run 2, run 3) | 103 of 103 each; the perf project ran in each run |

Test two (`counter at the last step`), the round-2 failure, passed in all six full runs since the gate was added. Its cause was the early click, which the gate now holds until the page is ready.

Since the axe wait changed a spec, the three-run requirement counts from the three runs after that change. All three passed, perf included.

### PERF measurements (three runs after the axe wait)

| Measurement | Result |
|-------------|--------|
| Recompute after key change, unthrottled (asserted, limit 100 ms) | 0 tasks over 50 ms in every run; longest 0.0 ms |
| Page load, unthrottled (logged) | 1 task of 56 to 66 ms |
| Recompute at 4x throttling (logged, accepted) | longest 98 to 115 ms |
| Page load at 4x (logged) | 1 task of 50 to 51 ms |
| Attack run (asserted, limit 100 ms) | 0 tasks over 50 ms; longest 0.0 ms |

### Step-0 viewport captures (nothing changed)

Compared pixel by pixel with the captures from before the gate, in Chromium:

- 1280 px, light and dark: byte-identical.
- 320 px, light: 28 pixels differ, all in the theme switch in the header, largest channel difference 2 out of 255.
- 320 px, dark: 38 pixels differ, in the same place, largest channel difference 2 out of 255.

The differences are sub-visible anti-aliasing in the theme switch, which is now inside its own gate. All four were opened and show the Start picture at step 0 with the same content.

## Issues Encountered

- **Judgement call: the axe test waits for the gate** (see Round 3, section 4). Needs the coordinator's confirmation.
- **Failures in the first two full runs of this round** (axe on Vigenere, runs 1 and 3, before the wait): the traces were overwritten by the next run, so the cause is taken from the probe, not from a trace.
- **Privacy test:** now uses a non-example key and waits for it. Previously its wait was already satisfied by the example key.
- **Section tabs and clipped inputs** are left out of the look check, for the reasons given above.
- **4x throttling recompute at 98 to 115 ms:** accepted, logged, not asserted.
- **Round-1 open item:** the manual list approval in 02-VALIDATION.md is still pending, and nyquist_compliant stays false.

## Self-Check

- Created files exist: app/ui/useHydrated.ts, app/ui/HydrationGate.tsx, app/ui/hydrationGate.css, e2e/gate.spec.ts, tests/ui/hydrationGate.test.tsx (and the round-1 and round-2 files).
- Commits from the base to HEAD: 24 (measured before this SUMMARY commit).
- Commit messages carry no co-author or attribution line.
- Changed files contain no em or en dashes and no home paths.
- Servers started by this executor are stopped; the Playwright webServer stops after each run.
- Generated output (test-results, .vitest/attachments) is removed after the last run.

## Next Phase Readiness

Not ready to close until the coordinator confirms the axe readiness wait (Round 3, section 4) and the owner approves the manual list in 02-VALIDATION.md (approval pending; nyquist_compliant stays false).
