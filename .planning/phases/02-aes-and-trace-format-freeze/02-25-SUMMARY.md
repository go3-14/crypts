---
phase: 02-aes-and-trace-format-freeze
plan: 25
subsystem: aes-page
tags: [aes, picture, byte-tracing, key-schedule, avalanche, dependency-card, sticky-transport]
requires:
  - 02-13 (picture props)
  - 02-17, 02-18 (picture and pair layout)
  - 02-20 (key schedule view)
  - 02-24 (byte trace granularity)
  - 02-26 (trace format contract)
provides:
  - CipherVisuals (round strip, Show each byte, operation list, picture for the current step)
  - ByteSelectionProvider and useByteSelection (hover, focus, pin and trace back state)
  - DependencyCard as text under the picture
  - Player renderBelowTransport slot (additive)
affects:
  - app/algorithms/aes/page.tsx
  - app/ui/views/StateGrid.tsx
  - app/ui/player/Player.tsx (additive only; Vigenere unchanged)
status: complete
commits: 8
plan_head_before: 604dad752cc30b21527b7c2e8acf1c70a5b5af4e
plan_head_after: 1a143fc0b3c95af5c35c645feb33ce01b33fd376
actuals:
  tasks: 3
  commits: 8
key-files:
  created:
    - app/algorithms/aes/ui/CipherVisuals.tsx
    - app/algorithms/aes/ui/byteSelection.tsx
    - app/algorithms/aes/ui/cipherVisuals.css
    - tests/ui/aes/selectionHarness.tsx
    - tests/ui/aes/mount.test.tsx
  modified:
    - app/algorithms/aes/page.tsx
    - app/algorithms/aes/copy.ts
    - app/algorithms/aes/ui/BeforeAfterPair.tsx
    - app/algorithms/aes/ui/OperationPicture.tsx
    - app/algorithms/aes/ui/AddRoundKeyGrids.tsx
    - app/algorithms/aes/ui/DependencyCard.tsx
    - app/algorithms/aes/ui/dependency.css
    - app/algorithms/aes/ui/KeySchedule.tsx
    - app/algorithms/aes/ui/keySchedule.css
    - app/ui/views/StateGrid.tsx
    - app/ui/player/Player.tsx
    - tests/engine/aes/keyTrace.test.ts
    - tests/ui/aes/addRoundKey.test.tsx
    - tests/ui/aes/avalanche.test.tsx
    - tests/ui/aes/dependency.test.tsx
    - tests/ui/aes/page.test.tsx
    - tests/ui/aes/tracer.test.tsx
---

# Phase 2 Plan 25: Mount the AES pictures, byte tracing, key schedule and avalanche Summary

The AES page now mounts one cipher player (round strip, Show each byte, operation list, one picture per step, transport, and a text card), the key schedule, and the avalanche view. The page draws each state once, in the picture.

## Commits

| # | Hash | Subject |
|---|------|---------|
| 1 | 326d580 | feat(02-25): add pointer handlers to StateGrid and shared byte selection |
| 2 | ba089b6 | feat(02-25): picture takes pending, changed and selection props |
| 3 | c5ac029 | feat(02-25): show the dependency card as text under the picture |
| 4 | 8945610 | feat(02-25): mount the byte tracing, key schedule and avalanche on the AES page |
| 5 | abed25e | test(02-25): port AES UI tests to the picture and the selection harness |
| 6 | 0430fdf | test(02-25): make the avalanche scrub burst independent of pointer delays |
| 7 | faa6405 | test(02-25): check the mounted AES page in the browser |
| 8 | 1a143fc | style(02-25): format changed AES files with prettier |

Commit count and HEAD are measured with `git rev-list --count 604dad7..HEAD` (8). The plan-commit ledger under `.git` was not written; the base is the expected base given in the brief.

## What was built

- **One pair per step.** The picture's Before grid is read-only and shows could-affect bytes. The After grid is the interactive grid: hover, focus, click or Enter/Space to pin, Escape clears a pin. The page's own state figures are removed.
- **Dependency card under the picture.** Quiet line when nothing is selected. Pinned badge, sentence, count and meaning when selected. Trace back choices and a source grid appear only when pinned, and only for "Start of round" and "Input". The card never says "affects" or "changes" (checked by test). Its region is polite live and is silent while the player plays.
- **Byte mode.** Pending cells come from write marks in the trace. Granularity switch keeps the learner on the same operation (`indexForResume`) and says so in a polite notice. The Player is keyed by mode, key size and granularity.
- **Keys.** Space, arrows, Home and End do not move the player while focus is in a grid (`data-keys-owner` and the existing grid check).
- **Layout.** Start picture puts Before and After side by side from 1024 px; the input list stays at the 48 px grid size from 640 px. The transport is sticky (`.aes-page` scoped, in `cipherVisuals.css`) so Next works without scrolling at 1280 by 800; it is checked at 320 px too.
- **Copy.** Start sentence is "Your cipher key is the first {nk} words, w0 to w{nk-1}. It is copied without change." The "2^64" in the quantum fact renders as a superscript. "No MixColumns in round 10" is in the dashed box.
- **Key schedule trigger** is styled as the other controls and is 44 px high on phones.

## Deviations from the plan

1. **Player.tsx.** Added an optional `renderBelowTransport` slot. Additive; Vigenère uses no new props and its tests pass unchanged.
2. **BeforeAfterPair API.** `pinned` moved to the After grid, `couldAffect` to the Before grid, and `interactive` was removed (the After grid is interactive when a control is given). Per orchestrator note A.
3. **Sticky transport** is scoped to `.aes-page` in `cipherVisuals.css`, not in `player.css`, so other pages keep their layout.
4. **Start picture note.** The Before-panel note ("Byte 0 is row 0, column 0...") is kept; the duplicate of the happens sentence is dropped.
5. **Roving reset (WR-12) not implemented.** `resetRoving` is exposed on the selection value but CipherVisuals does not call it yet. Step changes leave the roving cell where it was.
6. **Full-run count.** The brief asks for at most two full ui runs and note E asks for three in a row. I ran three in a row on the committed code (all passed), which is the note E requirement.

## Tests

- Engine: 604 of 604 pass (after the start-copy expectation was updated in `tests/engine/aes/keyTrace.test.ts`).
- Full ui project: 421 of 421 pass in three consecutive runs (29 files), including the Vigenère suites.
- `tests/ui/aes/mount.test.tsx` (new, 10 tests): mounted strings at 1280 by 800; key schedule trigger after its own Go to end; SubBytes S-box trigger (closed); AddRoundKey link text; "No MixColumns in round 10"; Show each byte notice and granularity switch keeps the operation; keys do not move the step inside a grid; Escape after a real pointer click; sticky transport at 1280 by 800; transport fits at 320 px.
- `tests/ui/aes/dependency.test.tsx` (rewritten, 18 tests): quiet line; hover and pin; click and Enter/Space; trace back choices do not move the step; never says affects/changes; polite region; After grid does not move; AddRoundKey highlights; no sideways scroll at 320, 375, 768, 1024 and 1280; trace back choices fit one row at 320 px, 44 px high or more.
- Avalanche: the scrub test waits on the rendered bit value after each step. Its burst uses DOM clicks so that pointer delays cannot push the gap past the 300 ms window. It passed alone and in three full runs.
- `npm run typecheck`, `npm run lint` (exit 0; warnings are pre-existing role patterns in AddRoundKeyGrids, OperationPicture, StateGrid and Avalanche, and the DependencyCard click warnings are gone), `format:check` (clean), `npm run build` (pre-render succeeds), `npm run test:e2e` (25 of 25 pass).

## Measurements (AES-256, byte mode, headless Chromium, this machine)

- Step change (click to header updated, 30 steps): median 13.4 ms, max 42.5 ms.
- Hover to could-affect bytes drawn (16 cells): median 18.4 ms, max 19.0 ms. This includes up to one frame of polling.
- Frame intervals during a hover sweep over the After grid (95 frames): p95 18.6 ms; no frame over 50 ms.

## Screenshots and layout checks

- 37 captures were taken (9 states at 320 and 1280, light and dark, plus the 1280 by 800 player-in-view) and kept in the session scratch folder, not in the repository and not committed. Full-page capture was blank below the player, so captures use a viewport as tall as the document.
- No state overflows sideways at 320 or 1280 px.
- Viewed in detail: start state at 1280 light (the picture, card, transport, key schedule and avalanche all render in place) and MixColumns pinned with Input at 320 light (Pinned badge, trace back, source grid visible).
- **Not individually reviewed:** the remaining 35 captures, including the dark-theme set. Their layout is covered by the overflow and layout tests, not by my eye. This is an open item.

## Open items

- Visual review of the remaining captures (see above). Dark theme in particular is unreviewed.
- WR-12 roving reset on step change (deviation 5).
- Avalanche role-pattern lint warnings are pre-existing and out of scope.
- The AddRoundKey bit-row result still uses a value diff; the state cells use write marks.

## Self-Check

- Commits 326d580 to 1a143fc exist on the branch (`git log --oneline 604dad7..HEAD`).
- Created files exist: `CipherVisuals.tsx`, `byteSelection.tsx`, `cipherVisuals.css`, `selectionHarness.tsx`, `mount.test.tsx`.
- Temporary capture test removed; no screenshots committed.

## Self-Check: PASSED with the open items above
