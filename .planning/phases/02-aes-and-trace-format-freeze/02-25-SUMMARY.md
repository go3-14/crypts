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
  - CipherWorked (worked step that follows the example byte)
  - ByteSelectionProvider and useByteSelection (hover, focus, pin and trace back state)
  - example.ts (exampleByteOf: the byte the picture explains)
  - DependencyStatus (line under the grids; detail only while pinned)
  - Player renderWorked and showHappens slots (additive)
affects:
  - app/algorithms/aes/page.tsx
  - app/ui/views/StateGrid.tsx
  - app/ui/player/Player.tsx (additive only; Vigenere unchanged)
  - app/ui/player/player.css (pseudocode grid, shared with Vigenere)
status: complete
commits: 10
plan_head_before: 604dad752cc30b21527b7c2e8acf1c70a5b5af4e
plan_head_after: 878792b
actuals:
  tasks: 3
  commits: 10
key-files:
  created:
    - app/algorithms/aes/ui/CipherVisuals.tsx
    - app/algorithms/aes/ui/byteSelection.tsx
    - app/algorithms/aes/ui/cipherVisuals.css
    - app/algorithms/aes/ui/example.ts
    - tests/ui/aes/selectionHarness.tsx
    - tests/ui/aes/mount.test.tsx
    - tests/ui/aes/example.test.tsx
    - tests/ui/aes/layout.test.tsx
  modified:
    - app/algorithms/aes/page.tsx
    - app/algorithms/aes/formula.ts
    - app/algorithms/aes/copy.ts
    - app/algorithms/aes/ui/BeforeAfterPair.tsx
    - app/algorithms/aes/ui/OperationPicture.tsx
    - app/algorithms/aes/ui/AddRoundKeyGrids.tsx
    - app/algorithms/aes/ui/DependencyCard.tsx
    - app/algorithms/aes/ui/dependency.css
    - app/algorithms/aes/ui/KeySchedule.tsx
    - app/algorithms/aes/ui/keySchedule.css
    - app/algorithms/aes/ui/aes.css
    - app/ui/views/StateGrid.tsx
    - app/ui/player/Player.tsx
    - app/ui/player/player.css
    - tests/engine/aes/keyTrace.test.ts
    - tests/ui/aes/addRoundKey.test.tsx
    - tests/ui/aes/avalanche.test.tsx
    - tests/ui/aes/dependency.test.tsx
    - tests/ui/aes/operations.test.tsx
    - tests/ui/aes/page.test.tsx
    - tests/ui/aes/tracer.test.tsx
---

# Phase 2 Plan 25: Mount the AES pictures, byte tracing, key schedule and avalanche Summary

The AES page mounts one cipher player (round strip, Show each byte, operation list, one picture per step, transport, worked step), the key schedule and the avalanche view. The page draws each state once, in the picture. The picture explains one example byte, which follows the learner's selection.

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
| 9 | 26992d2 | docs(02-25): summarise the AES page mount and selection work |
| 10 | e476eeb | feat(02-25): follow the selected byte in the picture and the worked step |
| 11 | 878792b | test(02-25): cover the example byte, the layout at five widths and the real-pointer hover |

Commit 11 is the last code commit. This SUMMARY is committed after it, so its own hash is not listed here.

## What was built

- **One example byte.** The picture explains the pinned byte, else the hovered or focused byte, else byte 0. In byte mode the step's own byte is the default. MixColumns shows that byte's column and opens its row. SubBytes looks up that byte. ShiftRows and AddRoundKey use it. The worked step shows the same byte. Nothing above or at the grids moves when the example changes.
- **One line under the grids.** It has room for two lines. With nothing selected it says "Hover, focus or tap a byte to see where it came from." Hovering or focusing gives the source sentence and "Select the byte to trace it further back." The count, meaning, trace back choices and source grid appear only while a byte is pinned.
- **One explanation per step.** On AES cipher steps the "What happens" box is off, because the picture says it once. The key schedule keeps both boxes.
- **Start picture.** Its grids are named "Input bytes, in order" and "State after Start", with an arrow between them. The bold-outline note wraps inside its panel.
- **SubBytes and MixColumns.** From 640 px the S-box row is one line of sixteen, and the Result chip is as wide as its text. MixColumns is one equation from 640 px: matrix times column before equals column after. On phone the three parts stack.
- **AddRoundKey.** Its three grids share the picture's width at 768 px and up, so they no longer run into the worked step. Result bits flip only where the step writes, as the state cells do.
- **Pseudocode.** Each line has its number in a fixed left column, with its code beside it and its indent intact. The operation name sits under its code. This is in the shared `player.css`, so Vigenere uses it too.
- **Phone transport.** Two rows at most. The step buttons and the keyboard button share the first row. The slider, counter and speed share the second. The slider keeps clear of the counter at the last step.
- **Key schedule.** The current round key outline is an inset shadow, so it stays inside its column.

## Fixes from the coordinator review (12 items)

1. **Hover.** The captures were at fault, not the feature. The capture helper scrolled and resized after hovering, which dropped the pointer state. A real pointer hover (vitest browser `userEvent.hover`) on a byte highlights its sources in the Before grid. This is in `mount.test.tsx`.
2. **Example follows the byte.** Done, with tests in `example.test.tsx`.
3. **Line under the grids.** Done, with tests for the reserved height and the detail shown only while pinned.
4. **Duplicate sentence.** The side "What happens" box is off on AES cipher steps. The key schedule keeps both.
5. **Start picture.** The note wraps. Names and arrow are in place. `layout.test.tsx` checks that no picture element leaves its panel at 320, 375, 768, 1024 and 1280 px.
6. **S-box row.** One line of sixteen from 640 px. The chip is sized to its text.
7. **MixColumns equation.** Side by side on desktop, stacked on phone.
8. **Pseudocode.** Fixed number column. Vigenere tests pass unchanged.
9. **Phone transport.** Two rows. See the measurements below for the sticky share.
10. **Slider and key box.** The thumb at step 0 is inside the box. The thumb at the last step now clears the counter. The current round key outline stays inside its column.
11. **Pin across steps.** A pin stays on its byte position while the learner steps, and the line follows the new step. This is tested in `mount.test.tsx`. See deviation 5 on `resetRoving`.
12. **AddRoundKey bits.** The bit-row result flips only where the step writes, using the write marks.

## Deviations from the plan

1. **Real-pointer check is a browser test, not an e2e test.** The committed catalogue has AES unavailable, so an e2e spec against the built page cannot pass in committed form. The real-pointer check runs as a vitest browser test using `userEvent.hover`. Page-level screenshots and the built-page measurements were taken with the AES flag switched on temporarily. The flag was reverted with `git checkout` before every commit and before the e2e run, and no temporary spec or capture is committed.
2. **`resetRoving` removed.** The reset was exposed on the selection value, but nothing called it. The roving grid is not focused while a step changes, because the transport sits outside the grid. The pin lives in the provider above the Player, and the line is derived from the current trace. So a reset on step change is not needed, and the unused function is removed. This is a decision, not an omission.
3. **Player.tsx.** `renderBelowTransport` from the earlier round is removed. Two optional props were added: `renderWorked`, which lets the caller draw the worked step inside the provider, and `showHappens`, which defaults to true. Without the new props Player renders as before. Vigenere uses neither prop.
4. **Sticky transport** is scoped to `.aes-page` in `cipherVisuals.css`. The shared `player.css` changes are limited to the pseudocode grid.
5. **Full-page layout fix found by measurement.** The harness tests did not catch that the AddRoundKey "After" grid ran past the picture at 1280 px (measured right edge 851 px against the picture's 776 px). The harness has no player column. The fix shrinks the three AddRoundKey columns with `minmax(0, 1fr)`. Two page-level tests (`layout.test.tsx`) now check this on the full page at 768, 1024 and 1280 px. The phone slider overlap at step 40 was found in the captures and fixed the same way, with a page-level test.

## Tests

- Engine: 604 of 604 pass.
- Full ui project: 462 of 462 pass in 31 files, in one full run as the coordinator asked. The earlier three-run check on the previous round still holds for its tests.
- `tests/ui/aes/example.test.tsx` (new, 6 tests): byte 9 drives MixColumns and SubBytes, byte mode defaults to the step's byte, pinning moves nothing at the grids, the status line reserves two lines.
- `tests/ui/aes/layout.test.tsx` (new, 33 tests): picture and status inside their panel at five widths for five step kinds; S-box row; chip width; MixColumns equation layout; pseudocode columns; two-row phone transport with the thumb inside; key box inside its column; AddRoundKey inside the picture at 768, 1024 and 1280 px on the full page; thumb clear of the counter at step 40.
- `tests/ui/aes/mount.test.tsx`: 12 tests, including the real-pointer hover and the pin across a step.
- `tests/ui/aes/dependency.test.tsx`: 18 tests, updated to the status line and the pinned-only detail.
- `tests/ui/aes/operations.test.tsx`, `page.test.tsx`: updated to the new names (Input bytes, in order; State after Start; "Show the other three rows"; the picture's happens sentence).
- Vigenere: `tests/ui/vigenere-regression.test.tsx` passes unchanged.
- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. The warnings are the existing role and jsx-a11y patterns in Vigenere, AddRoundKeyGrids, OperationPicture, StateGrid and Avalanche, and none is new.
- `npx prettier --check app tests scripts e2e`: clean.
- `npm run build`: exit 0 with the flag reverted (pre-render, 42 cipher alias pages).
- `npm run test:e2e`: 25 of 25 pass.

## Measurements

Browser measurements on this machine, headless Chromium, built page.

- Step change (AES-256, byte mode, 30 steps): median 13.4 ms, max 42.5 ms.
- Hover to could-affect bytes drawn (16 cells): median 18.4 ms, max 19.0 ms.
- Frame intervals during a hover sweep: p95 18.6 ms; no frame over 50 ms.
- Sticky share at 320 by 640: the transport is 109 px tall, which is 17.0% of the screen height. It holds two rows: buttons with the keyboard button, and slider, counter and speed. The header is not sticky.
- Sticky share at 1280 by 800: the transport is 57 px tall, which is 7.1% of the screen height.
- Next works without scrolling at both sizes: `scrollY` does not change.
- Page edges at 1280 px after the fix: AddRoundKey After grid right edge 759 px, picture right edge 776 px. Phone at step 40: thumb right edge 133 px, counter left edge 143 px.

## Screenshots and visual review

- Captures are in `/tmp/claude-1000/s/459737508419/scratchpad/mount-shots2/`. They are not in the repository and are not committed.
- They were taken from the built page with the AES flag on: 9 states, light and dark, at 320 and 1280 px, plus the 320 by 640 and 1280 by 800 player-in-view shots. Each state was hovered with a real pointer after the final layout settled.
- Every review composite was opened and read. The 1280 px composites are two halves joined by a gray band, so the band is a montage artefact and not part of the page.
- **Captures predate the two CSS fixes.** The AddRoundKey width fix and the phone slider fix were verified by measurement and by the page-level tests after the captures were taken. They are not visible in the captures.
- The dark 1280 start composite shows only the top of the page. Its lower half was not reviewed.

## Open items

- Recapture the AddRoundKey state at 1280 px (light and dark) and the phone state at step 40 to confirm the two CSS fixes by eye. Measurement and tests already pass.
- Review the lower half of the dark 1280 start capture.
- The roving reset on step change is not implemented, by decision (deviation 2).
- The lint warnings listed above are pre-existing and out of scope.
- The AddRoundKey bit row still uses a value diff for its result cells in the key row; the state cells use write marks.

## Self-Check

- Commits 326d580 to 878792b exist on the branch (`git log --oneline 604dad7..HEAD`).
- Created files exist: `CipherVisuals.tsx`, `byteSelection.tsx`, `cipherVisuals.css`, `example.ts`, `selectionHarness.tsx`, `mount.test.tsx`, `example.test.tsx`, `layout.test.tsx`.
- No temporary spec, capture or catalogue change is committed. `app/catalogue/catalogue.json` matches the base.

## Self-Check: PASSED with the open items above
