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
commits: 14
plan_head_before: 604dad752cc30b21527b7c2e8acf1c70a5b5af4e
plan_head_after: e72b3e6
actuals:
  tasks: 3
  commits: 14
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
| 12 | b5324d9 | docs(02-25): record the example byte, layout fixes and review of the AES page |
| 13 | 743fe3a | fix(02-25): fit AddRoundKey grids, order the status line, fix pseudocode and MixColumns layout |
| 14 | e72b3e6 | test(02-25): check the AES picture fits at every width, the pseudocode, status line and ShiftRows marks |

Commit 14 is the last code commit. This SUMMARY is committed after it, so its own hash is not listed here.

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

## Second review (six items and the touch check)

Read from the coordinator's captures, then fixed and measured again.

1. **AddRoundKey clipping at 1280 px.** Fixed. The cell size follows the width the picture gives the grids, not the window, through a container query on `.ark`: 48 px stacked, 56 px in two rows from 544 px, and 40 px in one row of three from 642 px. The three grids use `minmax(0, 1fr)` tracks, so nothing is clipped at any width. `addRoundKey.test.tsx` checks the cell size at 320, 640, 1024 and 1280 px, and `layout.test.tsx` checks that every cell sits inside its grid's visible box for all pictures at 320, 375, 640, 768, 1024, 1280 and 1440 px on the full page.
2. **Pseudocode "current" overlap.** Fixed. On desktop the name sits at the right end of the code line, in column 3, and the current tag sits in the code column under the line, aligned with the code. On phone the name sits under the code. `layout.test.tsx` checks there is no overlap and that the tag aligns with the code at 320 and 1280 px.
3. **Status line hidden under the transport.** Fixed. The status line now sits directly under the grids, and the operation sentence follows it. `example.test.tsx` checks the order. `layout.test.tsx` checks that, at 1280 by 800 with the round strip under the section nav, the grids and the status line are fully visible.
4. **ShiftRows source and wrap.** Fixed. The source and target are solid outlines tagged "from" and "to" in both picture modes. The dashed outline stays on wrapping bytes that are neither source nor target. The marked rule drops `outline` so a could-affect mark cannot draw a dashed line over the solid one.
5. **MixColumns numbering.** Fixed. Column cells show the state byte numbers, 8 to 11 for column 2 when byte 9 is pinned, the same numbers as the grids.
6. **MixColumns on phone.** Fixed. The matrix sits on its own row. "Column before" and "Column after" sit side by side at normal cell size, with the equals sign between them. From 640 px the equation stays on one row.

**Touch check (320 by 640, `hasTouch`, real taps).** Measured on the built page with the AES flag on, then reverted:
- The After grid started under the sticky transport: byte 11's bottom edge at 567 px, transport top at 531 px.
- A tap on byte 11 pinned it. The badge read "Pinned", the line read "Byte 11 after AddRoundKey came from byte 11 before it and round key byte 11", and three could-affect cells were lit in the Before grid.
- Keyboard focus on byte 15 scrolled the page until its bottom edge sat at 512 px, above the transport top at 531 px. `scroll-margin-bottom` on `.aes-page .state-grid__cell` (72 px, 128 px on phone) makes focus land clear of the transport.

**Captures (after the last code change, from the built page, flag on temporarily).** Saved in the session scratchpad as `mount-shots3`, outside the repository and not committed. Shots: AddRoundKey, MixColumns, ShiftRows and SubBytes with byte 9 pinned, and the last round (step 40). Each is at 1280 by 800 and 320 by 640, in light and dark, with the full-height picture. Every image was opened and read. The phone picture elements were cut into two halves for reading. Findings from the reading: the 1280 AddRoundKey grids fit whole; the 320 AddRoundKey grids stack at 48 px; MixColumns shows the matrix, then the two columns with the equals sign, with numbers 8 to 11; ShiftRows shows solid "from" and "to" and dashed "wraps"; the pinned byte is marked and its status is under the grids. The element screenshots of phone pictures show the sticky transport over part of the picture. That is an artefact of element capture, because the transport is fixed to the viewport.

## Deviations from the plan

1. **Real-pointer check is a browser test, not an e2e test.** The committed catalogue has AES unavailable, so an e2e spec against the built page cannot pass in committed form. The real-pointer check runs as a vitest browser test using `userEvent.hover`. Page-level screenshots and the built-page measurements were taken with the AES flag switched on temporarily. The flag was reverted with `git checkout` before every commit and before the e2e run, and no temporary spec or capture is committed.
2. **`resetRoving` removed.** The reset was exposed on the selection value, but nothing called it. The roving grid is not focused while a step changes, because the transport sits outside the grid. The pin lives in the provider above the Player, and the line is derived from the current trace. So a reset on step change is not needed, and the unused function is removed. This is a decision, not an omission.
3. **Player.tsx.** `renderBelowTransport` from the earlier round is removed. Two optional props were added: `renderWorked`, which lets the caller draw the worked step inside the provider, and `showHappens`, which defaults to true. Without the new props Player renders as before. Vigenere uses neither prop.
4. **Sticky transport** is scoped to `.aes-page` in `cipherVisuals.css`. The shared `player.css` changes are limited to the pseudocode grid.
6. **Second review: the two-row AddRoundKey case moved to 600 px.** The layout is now set by the picture's width, not the window, so a 900 px window can give three grids in one row. The two-row test uses 600 px, the middle case of the picture-width rule, and says so in the test. The cell-size test uses the widths that map to each row count.
7. **Unused `Icon` import removed.** It was left by the MixColumns layout change, which replaced the arrow between the columns with the equals sign. Lint is back to the pre-existing warnings.
8. **Full-page layout fix found by measurement.** The harness tests did not catch that the AddRoundKey "After" grid ran past the picture at 1280 px (measured right edge 851 px against the picture's 776 px). The harness has no player column. The fix shrinks the three AddRoundKey columns with `minmax(0, 1fr)`. Two page-level tests (`layout.test.tsx`) now check this on the full page at 768, 1024 and 1280 px. The phone slider overlap at step 40 was found in the captures and fixed the same way, with a page-level test.

## Tests

- Engine: 604 of 604 pass.
- Full ui project: 474 of 474 pass in 31 files, in one full run. That is 12 more than the previous round, from the new layout and AddRoundKey tests.
- `tests/ui/aes/example.test.tsx` (new, 6 tests): byte 9 drives MixColumns and SubBytes, byte mode defaults to the step's byte, pinning moves nothing at the grids, the status line reserves two lines.
- `tests/ui/aes/layout.test.tsx` (new, 45 tests): picture and status inside their panel at five widths for five step kinds; S-box row; chip width; MixColumns equation layout; pseudocode columns; two-row phone transport with the thumb inside; key box inside its column; AddRoundKey inside the picture at 768, 1024 and 1280 px on the full page; thumb clear of the counter at step 40.
- `tests/ui/aes/mount.test.tsx`: 12 tests, including the real-pointer hover and the pin across a step.
- `tests/ui/aes/dependency.test.tsx`: 18 tests, updated to the status line and the pinned-only detail.
- `tests/ui/aes/operations.test.tsx`, `page.test.tsx`: updated to the new names (Input bytes, in order; State after Start; "Show the other three rows"; the picture's happens sentence).
- Vigenere: `tests/ui/vigenere-regression.test.tsx` passes unchanged.
- Engine: 604 of 604 pass in 32 files, after the second review.
- `npx tsc -p tsconfig.json --noEmit`: exit 0.
- `npm run lint`: exit 0. The warnings are the existing role and jsx-a11y patterns in Vigenere, AddRoundKeyGrids, OperationPicture, StateGrid and Avalanche, and none is new. The unused `Icon` import from this round is removed.
- `npx prettier --check app tests scripts e2e`: clean.
- `npm run build`: exit 0 with the flag reverted (pre-render, 42 cipher alias pages).
- `npm run test:e2e`: 25 of 25 pass, with the flag off.

## Measurements

Browser measurements on this machine, headless Chromium, built page.

- Step change (AES-256, byte mode, 30 steps): median 13.4 ms, max 42.5 ms.
- Hover to could-affect bytes drawn (16 cells): median 18.4 ms, max 19.0 ms.
- Frame intervals during a hover sweep: p95 18.6 ms; no frame over 50 ms.
- Sticky share at 320 by 640: the transport is 109 px tall, which is 17.0% of the screen height. It holds two rows: buttons with the keyboard button, and slider, counter and speed. The header is not sticky.
- Sticky share at 1280 by 800: the transport is 57 px tall, which is 7.1% of the screen height.
- Next works without scrolling at both sizes: `scrollY` does not change.
- Touch at 320 by 640: byte 11 under the transport (bottom 567 px, transport top 531 px) pins with a tap and lights its three sources; keyboard focus scrolls byte 15 clear, to bottom 512 px.
- Fit at every width: no grid cell leaves its grid's visible box for any picture at 320, 375, 640, 768, 1024, 1280 and 1440 px (`layout.test.tsx`).
- Page edges at 1280 px after the fix: AddRoundKey After grid right edge 759 px, picture right edge 776 px. Phone at step 40: thumb right edge 133 px, counter left edge 143 px.

## Screenshots and visual review

- Second review captures are in the session scratchpad, folder `mount-shots3`. They are not in the repository and are not committed.
- They were taken from the built page with the AES flag on: 9 states, light and dark, at 320 and 1280 px, plus the 320 by 640 and 1280 by 800 player-in-view shots. Each state was hovered with a real pointer after the final layout settled.
- Every review composite was opened and read. The 1280 px composites are two halves joined by a gray band, so the band is a montage artefact and not part of the page.
- **Captures predate the two CSS fixes.** The AddRoundKey width fix and the phone slider fix were verified by measurement and by the page-level tests after the captures were taken. They are not visible in the captures.
- The dark 1280 start composite shows only the top of the page. Its lower half was not reviewed.

## Open items

- Review the lower half of the dark 1280 start capture. It was not reviewed in either round.
- The roving reset on step change is not implemented, by decision (deviation 2).
- The lint warnings listed above are pre-existing and out of scope. The `role="state"` warning in OperationPicture was already in the base file.
- The AddRoundKey bit row still uses a value diff for its result cells in the key row; the state cells use write marks.

## Self-Check

- Commits 326d580 to e72b3e6 exist on the branch (`git log --oneline 604dad7..HEAD`, 14 commits).
- Created files exist: `CipherVisuals.tsx`, `byteSelection.tsx`, `cipherVisuals.css`, `example.ts`, `selectionHarness.tsx`, `mount.test.tsx`, `example.test.tsx`, `layout.test.tsx`.
- No temporary spec, capture or catalogue change is committed. `app/catalogue/catalogue.json` matches the base.

## Self-Check: PASSED with the open items above
