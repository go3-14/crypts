---
phase: 02-aes-and-trace-format-freeze
plan: 18
subsystem: algorithms
tags: [aes, dependencies, trace-links, dependency-card, trace-back, show-each-byte, pinning, could-affect]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: AES byte-level trace with links (from names previous-step cells only), segments r0 to rNr, the byte and column ids, and the reference dependency test
  - phase: 02-aes-and-trace-format-freeze
    plan: 26
    provides: StateGrid cue props (couldAffect, pinned, interactive, onActivate, onEscape) and the cue styling
provides:
  - Backward dependency walk over the trace links for three trace back options, with the could-affect count taken from the walk
  - Id mapping between operation steps and byte steps for the Show each byte control
  - Dependency card with closed, open, pinned and escape states, and a trace back control
  - Show each byte toggle with its step-count helper text
affects: [AES page mount (How it works and the after grid), page keyboard rules (D-25), plan 20 (page.tsx)]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 15452
  tasks: 3
  commits: 2

# Commit ledger (#3968): measured from the base with git rev-list.
commits: 2
plan_head_before: ab2ea1cc886c80068c7247964595a775bcab6523
plan_head_after: b1aeb591ecdc5f876bfeefd89350fbcfbd4b5ffb

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The walk is pure over the Trace interface and its links. It never reads an operation name or a typed count"
    - "A cell with no link in a step keeps its value, so the walk passes through unchanged steps"
    - "Hover, focus and pin are delegated from one wrapper, because StateGrid exposes no hover prop"
    - "The card keeps the grid under the pointer in its own column, so the grid does not move when the card grows"

key-files:
  created:
    - app/algorithms/aes/dependencies.ts
    - app/algorithms/aes/ui/DependencyCard.tsx
    - app/algorithms/aes/ui/ByteToggle.tsx
    - app/algorithms/aes/ui/dependency.css
    - tests/engine/aes/dependencies.test.ts
    - tests/ui/aes/dependency.test.tsx
  modified:
    - tests/engine/aes/deps.test.ts

key-decisions:
  - "The walk rule (a link with an empty from ends the walk, a cell with no link passes through) moved to dependencies.ts as sourceLeaves. deps.test.ts imports it under the same assertions. The local copy was removed, and no assertion changed"
  - "sourcesOf is an iterative walk that stops at the step the option names: one step is the step before, input is step 0, start of round is the step before the first step of the current segment"
  - "The count is the number of state bytes the walk reaches. Round key bytes are not state bytes, so AddRoundKey counts one state byte. The sentence still names the round key byte"
  - "The card copy says could affect, and never affects or changes. The structure note is reworded to avoid the word change, which the must-have forbids. The UI spec wording of that note is not used"
  - "The source grid sits in the card column. UI spec puts it beside the after grid, but that moves the hovered grid under the pointer"
  - "Pending bytes in byte mode show a middle dot, from the write marks of the operation's steps so far. The engine after pane holds input values for them"
  - "The in-cell pinned tag is hidden inside the card. The word pinned is in the card, and the dashed outline stays on the cell"

patterns-established:
  - "Engine tests check every walk count against an independent method: flip one source byte, replay the cipher with the engine's own operations, and see which output bytes change"
  - "Byte-granularity counts for written bytes equal the operation-granularity counts for the same byte"

requirements-completed: []  # PLAY-04: the walk, card and toggle are built and tested. The page does not mount them yet (page.tsx is off limits in this plan), so PLAY-04 stays open for the page wiring. The orchestrator decides.

# Metrics
duration: not recorded (start time was not captured)
completed: 2026-12-23
status: complete
---

# Phase 2 Plan 18: Byte dependency walk, card, trace-back control and Show each byte toggle Summary

**The dependency walk counts the bytes each byte came from over one step, the round start and the input, from the trace links alone, and the card, trace-back control and Show each byte toggle are built and tested, but not yet mounted on the AES page.**

## Performance

- **Tasks:** 3 of 3 complete (walk and counts, card and toggle, regression run)
- **Commits:** 2 code commits (`f0788f5`, `b1aeb59`), plus the summary commit
- **Files:** 6 created, 1 modified
- **Walk cost:** 0.81 ms mean per input walk on the largest trace (AES-256, byte granularity, 741 steps), measured in Chromium. Worst single call 1.6 ms. The card runs one walk per hover or pin

## Accomplishments

- `sourcesOf(trace, index, cell, option)` returns the state bytes a byte reads, for one step, the start of its round, and the input. `couldAffectCount` gives the count, never less than 1
- The shared walk rule is in `dependencies.ts`, and `deps.test.ts` imports it. Its assertions are unchanged
- Counts for AES-128 byte granularity, interior MixColumns output of round 3 at cell 9: one step 4 (`[8, 9, 10, 11]`), start of round 4 (`[2, 7, 8, 13]`), input 16. A round 2 MixColumns output reaches all 16 input bytes
- Every walk count matches an independent check: flipping one source byte and replaying the cipher with the engine's own operations changes exactly those output bytes. Checked for encrypt and decrypt, AES-128, 192 and 256, at operation granularity and every step and cell, for all three options
- Byte-granularity counts for every written byte equal the operation-granularity counts for the same byte
- `DependencyCard` shows the closed quiet line, the open state on hover or focus, the pinned state with the word Pinned and Escape clears it, and the trace back control (One step, Start of round, Input). Choosing an option never moves the step
- The card sentence names the bytes with their indices, for example "Byte 5 after ShiftRows came from byte 9 before it." It appears in the engine and UI tests
- `ByteToggle` shows the Show each byte toggle and the helper text, built from the trace step counts
- Enter and Space pin the byte that has focus. Escape clears a pin, and passes to the page when nothing is pinned
- Live region: polite, and switched to off during playback
- The fit at 320, 375, 768, 1024 and 1280 px has no sideways scroll, and it is asserted in the UI tests

## Exported names later plans need

`app/algorithms/aes/dependencies.ts`
- `TraceBackOption = "one-step" | "start-of-round" | "input"`, `TRACE_BACK_OPTIONS`, `TRACE_BACK_LABELS`
- `sourcesOf(trace, index, cell, option): number[]` (sorted state cell indices)
- `couldAffectCount(trace, index, cell, option): number`
- `reachIndex(trace, index, option): number` (the step an option reaches)
- `sourceLeaves(trace, index, ref, memo?)` (the reference rule the engine test checks against)
- `byteToOperation(stepId): string`, `operationToByte(byteTrace, operationId): number` (-1 for the start or an unknown id)
- `isByteStep(stepId)`, `paneCells(step, pane)`, `pendingCells(trace, index)`
- `operationName(step)`, `sourceSentence(trace, index, cell)`, `couldAffectLine(count, option, index)`

`app/algorithms/aes/ui/DependencyCard.tsx`
- `DependencyCard` props: `trace`, `index`, `pinnedCell: number | null`, `option: TraceBackOption`, `onPinChange(cell | null)`, `onOptionChange(option)`, `onEscape?(): boolean`, `playing?: boolean`

`app/algorithms/aes/ui/ByteToggle.tsx`
- `ByteToggle` props: `pressed`, `onPressedChange(pressed)`, `operationSteps` (the step count, 41 for AES-128), `byteSteps` (533 for AES-128)

`app/algorithms/aes/ui/dependency.css`: card, toggle and transition styles only (the 200 ms background change, and none under reduced motion)

## Task Commits

1. **Task 1: backward walk and could-affect count** - `f0788f5` (feat)
2. **Task 2: dependency card and Show each byte toggle** - `b1aeb59` (feat), with the reachIndex test and the lint and layout fixes described below
3. **Task 3: regression run** - no separate commit. The AES UI suite and the tabula-follow test run after task 2, and their results are below

## Files Created/Modified

- `app/algorithms/aes/dependencies.ts` - walk, counts, id mapping, pending bytes and card sentences
- `app/algorithms/aes/ui/DependencyCard.tsx` - the card: after grid, source grid, states and trace back control
- `app/algorithms/aes/ui/ByteToggle.tsx` - the Show each byte control
- `app/algorithms/aes/ui/dependency.css` - styles for the card and toggle only
- `tests/engine/aes/dependencies.test.ts` - structural counts, independent replay for all sizes and both directions, byte and operation consistency, id mapping, sentences
- `tests/engine/aes/deps.test.ts` - now imports `sourceLeaves` (the local copy was removed)
- `tests/ui/aes/dependency.test.tsx` - the four states, pin, trace back, Escape, Enter, wording, polite region, fit at five widths, and the toggle

## Decisions Made

The binding notes from the orchestrator, applied as written:
- Segments are r0 to rNr with no start segment. The start step belongs to the first segment.
- A cell with no link keeps its value, so the backward walk passes through unchanged steps. The rule lives in `dependencies.ts`, and the existing test imports it.
- The card names the bytes in one plain sentence, then gives the count, then the trace back choice. It explains "could affect" in one line.
- Both directions, both granularities and all three key sizes are covered in engine tests, and the counts are checked against flipped source bytes.
- The walk on the largest trace is measured in Chromium: 0.81 ms mean per call.
- No changes to `page.tsx`, `aes.css` or `player.css`. The only new CSS file is `dependency.css`.

Other choices made while building:
- The structure note is reworded to avoid "change", because the must-have forbids "changes" and "affects" in the card. The new text is: "This shows which bytes the operation reads. It does not measure how strongly any of them matters to this byte. The avalanche view measures that."
- Hover, focus and click are delegated from one wrapper, because StateGrid has no hover prop, and StateGrid is not in this plan's files.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Enter and Space pinned the wrong byte after a click or focus**
- **Found during:** Task 2, the Enter test
- **Issue:** StateGrid's roving cell did not follow focus from a click or a direct focus, so Enter pinned cell 0 instead of the focused cell 9
- **Fix:** The card keeps the roving cell in its own state, sets it on focus, and passes it to StateGrid as the current cell
- **Files modified:** `app/algorithms/aes/ui/DependencyCard.tsx`
- **Verification:** the Enter test pins cell 9 and the step does not move
- **Committed in:** `b1aeb59`

**2. [Rule 1 - Bug] The source grid moved the hovered grid under the pointer**
- **Found during:** the first UI run, where hovering a cell made the grid move away from the pointer
- **Issue:** The source grid appeared beside the after grid, so the after grid shifted on hover, and the hover then ended
- **Fix:** The source grid moved into the card column. The after grid is in its own column and does not move
- **Files modified:** `app/algorithms/aes/ui/DependencyCard.tsx`, `app/algorithms/aes/ui/dependency.css`
- **Verification:** the hover and click tests pass, and the screenshots show the grid in place
- **Committed in:** `b1aeb59`

**3. [Rule 1 - Bug] The word pinned was clipped inside a 48 px cell at 320 px**
- **Found during:** screenshot review at 320 px
- **Issue:** The in-cell pinned tag overflowed the cell border
- **Fix:** The in-cell tag is hidden inside the card. The card carries the word Pinned, and the dashed outline stays on the cell (UI spec: pinned looks the same as could affect, with the word in the card)
- **Files modified:** `app/algorithms/aes/ui/dependency.css`
- **Verification:** the 320 px screenshots show the cell without clipping
- **Committed in:** `b1aeb59`

**4. [Rule 2 - Missing critical] Pending bytes in byte mode showed input values**
- **Found during:** Task 2, reading the UI spec for byte mode
- **Issue:** The engine after pane holds input values for bytes the operation has not reached, and the UI spec says those show as a middle dot
- **Fix:** `pendingCells` takes the write marks of the operation's steps so far, and the card shows the rest as pending
- **Files modified:** `app/algorithms/aes/dependencies.ts`, `app/algorithms/aes/ui/DependencyCard.tsx`
- **Verification:** engine test for the pending bytes of SubBytes at byte 5 (bytes 6 to 15), and the 1280 px screenshots
- **Committed in:** `f0788f5` (`pendingCells`) and `b1aeb59` (the card)

**5. [Plan deviation] Source grid placement, and the card's after grid**
- **Issue:** UI spec places the source grid beside the after grid and the plan says the after grid cells use the cue props. Both are kept, but the source grid sits in the card column (see deviation 2)
- **Verification:** the card's source grid shows the could-affect cells, and the after grid shows the pinned cell

### Plan-level notes

- `DependencyCard` renders its own after grid, because the page is not edited in this plan. The page must mount the card in place of its after grid (see open items)

**Total deviations:** 5 handled (3 Rule 1 bugs, 1 Rule 2 addition, 1 plan-level placement). None changes the counts or the walk.

## Test results

- Engine: `tests/engine/aes/dependencies.test.ts` and `tests/engine/aes/deps.test.ts`: 59 tests pass. Full engine project: 30 files, 552 tests pass
- UI: `tests/ui/aes/dependency.test.tsx`: 18 tests pass, including the five fit tests. Regression set `tests/ui/aes` and `tests/ui/tabula-follow.test.tsx`: 13 files, 257 tests pass. Full ui project: 27 files, 389 tests pass
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0 project-wide. Two warnings come from `DependencyCard.tsx` (see open items). The same pattern is already in `Avalanche.tsx`
- `npx prettier --check` on every file this plan touched: clean
- Full ui and full engine projects were each run once. The brief's limit was two full ui runs

## Screenshots

Twenty full-height screenshots at 320 and 1280 px, light and dark: closed, hover, pinned with each trace back option. They are in the scratchpad `dep-shots` folder and are not committed. The temporary test that made them has been removed. Reviewed: the 320 px pinned state, the 1280 px pinned start-of-round state, hover at 1280 px dark, closed at 320 px dark, hover at 320 px light, and the 1280 px pinned one-step state dark. The review produced fixes 2 and 3 above.

## Issues Encountered

- Test pointer input: the vitest element locator matches by label, which is ambiguous once the source grid repeats the same byte name. The tests dispatch hover and leave events, and clicks, to the exact element. Keyboard input uses `userEvent.keyboard`. This tests the card's handlers in real Chromium, but it is not a physical pointer
- The first screenshot runs were cut off at the iframe height, and the paths had to be inside the project, so the files were written in the worktree and copied out
- The start time of the plan was not recorded, so `duration` is left as not recorded

## Open Items

- **Page wiring (PLAY-04 stays open).** `app/algorithms/aes/page.tsx` is not edited. The page must:
  - mount `DependencyCard` in place of its after grid, and pass the trace for the current mode
  - hold the pin and the trace back option, and clear the pin only when the step changes its pinned cell (the grids always have 16 cells)
  - map the index on a mode switch: operation to byte with `operationToByte(byteTrace, byteToOperation(opStep.id))`, byte to operation with `opTrace.find(byteToOperation(byteStep.id))`, and the start stays at 0
  - stop player keys (Space, arrows, Home and End) from firing while focus is inside a grid (D-25, UI spec Grid keyboard behaviour)
  - use `ByteToggle` with the trace lengths
- **Two lint warnings** in `DependencyCard.tsx` (`click-events-have-key-events` and `no-static-element-interactions`) on the after grid wrapper, which takes the pointer click. The keyboard path is StateGrid's Enter and Space. A role on the wrapper added a third warning, so it was reverted. The warnings are left visible, not suppressed.
- **AddRoundKey counts** exclude the round key byte, so a byte after AddRoundKey counts 1. The sentence names the round key byte. The card does not show the key in the count.
- **Polite region** during playback is switched to `aria-live="off"`. The page's playback loop should pass `playing`.
- Walk timing is measured on the largest trace only, as a mean over 200 runs of 16 cells. The worst-step figures from the same run (13 ms for encrypt, 34 ms for decrypt, for all 16 cells of one step) were single maxima, not repeated, and they were not examined further. They are not used in any claim here.

## Self-Check: PASSED

- Files exist: `app/algorithms/aes/dependencies.ts`, `app/algorithms/aes/ui/DependencyCard.tsx`, `app/algorithms/aes/ui/ByteToggle.tsx`, `app/algorithms/aes/ui/dependency.css`, `tests/engine/aes/dependencies.test.ts`, `tests/ui/aes/dependency.test.tsx` (checked before commit)
- Commits exist on branch `worktree-agent-a9f45a5b3d10af7fe`: `f0788f5`, `b1aeb59`
- No temporary test or screenshot file is committed
