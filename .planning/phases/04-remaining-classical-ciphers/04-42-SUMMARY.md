---
phase: 04-remaining-classical-ciphers
plan: 42
subsystem: enigma
tags: [enigma, page, ui, share, attacks, a11y]
requires: [04-06, 04-17, 04-36, 04-37, 04-38]
provides:
  - Enigma page at /ciphers/enigma (four sections, key area, player, crib and staged search)
  - Working and too-short examples, settings helpers, no-published-claim checks text
affects: [04-47]
key-files:
  created:
    - app/algorithms/enigma/page.tsx
    - app/algorithms/enigma/page.css
    - app/algorithms/enigma/checks.ts
    - app/algorithms/enigma/attack-map.ts
    - app/algorithms/enigma/settings.ts
    - app/algorithms/enigma/ui/EnigmaKeyArea.tsx
    - app/algorithms/enigma/ui/EnigmaSettings.tsx
    - app/algorithms/enigma/ui/EnigmaLetters.tsx
    - tests/ui/enigma-page.test.tsx
    - tests/engine/enigma-published.test.ts
  modified:
    - app/algorithms/enigma/examples.ts
    - app/ui/attacks/AttackRunner.tsx
    - app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx
    - .planning/phases/04-remaining-classical-ciphers/04-VALIDATION.md
decisions:
  - No published full-machine vector is committed, so About the checks states that no published vector is claimed (Open Item 21).
  - Share links carry the ciphertext and the settings. A restored link opens in decrypt mode, because Enigma is self-inverse.
  - The break is never restored from a link, and the practice settings are not in the DOM.
metrics:
  tasks: 3
  commits: 1
  completed: 2026-12-28
status: complete
actuals:
  tokens: 21444
  tasks: 3
  commits: 1
requirements-completed: [POLY-03]
---

# Phase 4 Plan 42: Enigma page Summary

Enigma page at /ciphers/enigma with the four rail-fence-style sections, a key area with three window letters and a More settings panel, a step player that draws the signal path and rotor windows, the crib panel and the staged search, and share and give-up flows.

## What was built

- **Frame:** InputPanel with the key area in its slot. Working example (window AAA, 302 letters) and a too-short example (first 100 letters of the working text, never the practice passage).
- **How it works:** Player over the trace, with picture (signal path, rotor windows) per letter, Next and Previous letter, and the double step example (ADU to ADV, AEW, BFX).
- **What it leaks:** no-self-map summary, FivePresses, About the checks with the no-claim sentence.
- **How it breaks:** attack map, break source (practice text hides settings; source line says so), CribPanel and StagedSearchPanel keyed by source and text, give-up button with confirmation.
- **Share:** buildEnigmaPayload over the ciphertext; restore sets decrypt mode and shows a banner on a bad link.

## Verification

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0 with 106 warnings, none new to Enigma beyond one restore-effect warning in page.tsx (same pattern as the rail fence page).
- `npm run format:check`: exit 0.
- `npx vitest run --project engine`: exit 0, 97 files, 1471 tests.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` on enigma-page, enigma-search-ui, enigma-crib-ui, attack-runner, rail-fence-page: exit 0, 81 tests.
- `npm run build` with the catalogue entry switched on for the visual check only (restored afterwards, not committed): exit 0, 42 cipher alias pages written.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Empty attack state repeated its text**
- **Found during:** visual check of the staged search before a run
- **Issue:** the runner heading and body both said "No search run yet".
- **Fix:** emptyTitle "" omits the heading; defaults unchanged for other attacks.
- **Files modified:** app/ui/attacks/AttackRunner.tsx, app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx
- **Commit:** this plan's single commit (feat(04-42))

**2. [Rule 3 - Blocking] Component name clash**
- **Found during:** typecheck
- **Issue:** the settings component and the engine's EnigmaSettings type shared a name.
- **Fix:** the component is MoreSettings (ui/EnigmaSettings.tsx).

**3. Rotor repeat copy names the rotor**
- The plan wrote "Rotor {N}". The helper names it by rotor (I, II, ...), which reads better in the error line.

## Gaps against 04-UI-SPEC.md section 2

- The chart axis label "Candidate 1" is clipped at the left edge of the score curve in the staged panel at 1280 (shared ScoreCurve, not changed here).
- At 320 light the page and the staged panel after a run have no horizontal overflow (scroll width 320 of 320).
- Escape and keyboard paths for the crib marks and the search limits were checked by the UI tests only, not by hand.
- The step-0 signal path draws nine blank stage boxes, so the path shape is visible but the letters are blank by design.

## After review

Review findings (fix-enigma.md), each closed:

1. Tape: the signal path is no longer on the tape. The tape shows plaintext and ciphertext, one column per letter. Every stage of letter i marks column i (write mark on the ciphertext cell, read mark on the plaintext cell), so the marker stays on the current letter. Tested at letters 1, 5 and 12 (engine test).
2. Words in the signal path: no word breaks outside a hyphen. The two long names carry a soft hyphen (Plug-board, Reflec-tor B). The row is used only where the picture is wide enough (container query at 640px), otherwise the column layout is used. Checked at 1280 dark and 320 light.
3. Caption: the new copy is in SignalPath.tsx and in 04-UI-SPEC.md section 2.
4. Formula: body text, no KaTeX.
5. Score curve: marker labels are clamped inside the chart (placeLabel in app/ui/analysis/ScoreCurve.tsx), and the "Candidate" header sits on its own row above the restart numbers. Other user: substitution ResultsPanel (its tests pass).
6. Progress: the bar and the text count the same unit. Stage 1 counts rotor orders out of 60, stage 2 counts candidates out of 20, from the same snapshot. AttackRunner takes an optional barProgress prop; other users are unchanged.
7. Replay: the start reads "Start of this restart: no pairs yet. Score {score}." when the start board is empty, and "Start of this restart: pairs {pairs}. Score {score}." otherwise, because restarts after the first start from a random plugboard. The replay still ends on the found board (existing engine test).
8. Limits: one sentence for 6, 8 and 10 pairs when the file's longest rows agree ("The search tries at most 4 pairs. With 6, 8 or 10 pairs it recovered 0 of 20 messages each at 500 letters."). If they differ, each count gets its own sentence. The Limits block uses the standard note frame.
9. Spec: 04-UI-SPEC.md now matches reliability.json: 100 and 200 letters are measured, the below-length line reads 100, random rings use 20 restarts and read 0 of 30 at 300 letters, and the 6, 8 and 10 pair rows read 0 of 20. The stage 1 timing line reads timing.json (provisional).
10. Buttons: Previous letter comes before Next letter.

Also changed: the bar and text for stage 1 now carry the count ("Stage 1: n of 60 rotor orders tried."), and the 13px scale is used for signal path names (the type-size test allows only 13, 16, 20 and 28px).

Checks run: typecheck exit 0, lint exit 0 (warnings only, none in the touched files), format:check exit 0, whole engine project exit 0 (105 files, 1522 tests), UI files touched (enigma page, search, visuals, crib, score curve, attack runner, search results, and the autokey, columnar, vigenere and substitution users) exit 0. A temporary build with the page switched on was made and the catalogue flag restored.

Screenshots looked at (not committed): How it works at step 0, letter 5 and the last step at 1280 dark and 320 light; the staged search while running and after the run at 1280 dark and 320 light. The search rows and the curve were checked after the header fix.

## Self-Check: PASSED

- Files listed under key-files exist in the worktree.
- Commit for this plan is recorded in the handback, not here (no commit hashes in SUMMARY).

## After review, part A (review-A.md, A-01 to A-22)

Enigma findings, each closed:

- A-01 fixed: the staged preview decrypts with the pairs the search found (`previewOfBest` and `pairsOf` in stagedView.ts). Engine test and the real practice run assert `ELIZABETHAWOKETHENEXTMORNINGTOTH`.
- A-02 accepted: static site, as phases 2 and 3. The comment in practice.ts now says the hidden plaintext ships in the bundle.
- A-03 refuted: the search assumes rings AAA, so its equivalent window is the window minus the ring, and the notches stay on window letters. Engine check with real rings BQZ at window ADU against rings AAA at window ADU minus BQZ: stepping differs on 5 of 30 presses and the outputs diverge. Sentence kept.
- A-04 fixed: `buildEnigmaTrace` takes `mode`; decrypt labels the input tape Ciphertext and the output tape Plaintext.
- A-05 fixed: an invalid field shows "The output uses the last valid key, ... Fix the field to update it."; Copy link and Open in the lab stop until the fields are valid.
- A-06 fixed: the restore runs through `useAddressLink`, so a pasted link, Back and Forward re-read the fragment.
- A-09 fixed: the staged panel does not start a worker after unmount (`mountedRef`). Not covered by a test: the window is the table fetch.
- A-10 fixed: the preview test checks the value; the real-run test asserts the match and the preview instead of an `if`.
- A-11 accepted, not changed: the throw narrows `best` for the type checker; the keep count is fixed at 20.
- A-14 fixed: give-up and its reveal are only for the practice text.
- A-15 fixed: Show the double step and the example select go through the replace dialog when the learner has changed the text or key. The dialog's confirm runs the pending action (a bug fixed too: a changed example select used to load the current example).
- A-16 left: closed by plan 04-24.
- A-17 fixed: the limit message counts letters ("Only the first 400 letters ...").
- A-19 fixed: stage 1 column is "Preview without plugboard" (UI-SPEC updated).
- A-20 fixed for Enigma: unused exports removed (ENIGMA_EXAMPLE_SOURCE, windowsAfter, pairCountOf); ENIGMA_WORKING_CIPHERTEXT and plugboardClimb moved into their tests.
- A-21 fixed for Enigma: the pair error text is exported once (`PAIR_MESSAGE`); the fast signal path comment says it mirrors `signalThrough`.
- A-22 accepted, not changed: the seed is fixed, and changing the mix would change measured results. A comment states the collision rule.

UI-SPEC updated for: stage 1 preview label, give-up for practice only, double-step and 3 by 3 replace dialog, stale key line and disabled link copy, 400-letter limit.
Checks: typecheck, lint, engine project (1551 tests), and all Enigma and Hill UI files passed. Temporary build with both pages open (catalogue restored): staged search on practice text gives the expected preview and match.
