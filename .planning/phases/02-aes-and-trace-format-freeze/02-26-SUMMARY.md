---
phase: 02-aes-and-trace-format-freeze
plan: 26
subsystem: ui
tags: [grid, state-grid, before-after, addroundkey, bits, cues, aria, aes, layout]
status: complete

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 08
    provides: StateGrid on the shared roving grid hook, and the cell naming rule
  - phase: 02-aes-and-trace-format-freeze
    plan: 13
    provides: BitsView, the shared bit grid
  - phase: 02-aes-and-trace-format-freeze
    plan: 17
    provides: OperationPicture, copy and the picture icons
provides:
  - StateGrid cue props: role, size, byteOutline, couldAffect, pinned, showIndex, axisLabels, interactive, and per-cell tags, marked and wraps
  - BeforeAfterPair, the before and after grids with the arrow and the happens sentence
  - AddRoundKeyGrids, the three-grid AddRoundKey picture with the bit picture and the key schedule link
  - OperationPicture grids that use BeforeAfterPair
affects: [plan 25 (mounts OperationPicture and AddRoundKeyGrids in How it works), plan 27 (type-size correction), AES page How it works section]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 22390
  tasks: 3
  commits: 1

# Commit ledger (#3968): measured with git rev-list from the base.
commits: 1
plan_head_before: 759b03a273a815958758b600ad8f763df8b84e53
plan_head_after: e67b75a9ba2e7362780d3e8af68dfecd10c036f8

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A grid is interactive only when the caller asks for it. A picture grid takes no tab stop, handles no keys and shows no pointer cue"
    - "Cues carry a non-colour form: a weight and bar for changed, a solid outline for byte mode, a dashed outline with its word for could-affect and pinned, a hatch with its word for filler, a middle dot for pending, and a glyph marker and border style for each role"
    - "Layouts that depend on the width a picture has use a container query on the picture's wrapper, not the viewport"
    - "Cell names give the index, row, column and value, then the cue words, so no state rests on colour"

key-files:
  created:
    - app/algorithms/aes/ui/BeforeAfterPair.tsx
    - app/algorithms/aes/ui/AddRoundKeyGrids.tsx
    - tests/ui/aes/addRoundKey.test.tsx
  modified:
    - app/ui/views/StateGrid.tsx
    - app/algorithms/aes/ui/aes.css
    - app/algorithms/aes/ui/OperationPicture.tsx
    - app/algorithms/aes/page.tsx
    - tests/ui/aes/grid.test.tsx
    - tests/ui/aes/operations.test.tsx
    - tests/ui/aes/tracer.test.tsx

key-decisions:
  - "One before and after pair, not two. OperationPicture now draws its grids with BeforeAfterPair, so the page does not show the same state twice (orchestrator decision)"
  - "Picture grids are read-only: no tab stop, no keys, no pointer cue. The live AES page grid keeps the roving model of plan 08"
  - "Cell names are short, for example byte 4, row 0, column 1, value 13, changed in this step. Grid names follow the UI spec, for example State after SubBytes, round 1, 4 by 4. Column 0 is the first four bytes."
  - "The example byte is outlined in all three AddRoundKey grids. The link text reads Round key r is in the key schedule. Open words 4r to 4r+3. The link is a button that calls onOpenKeySchedule and does not write the URL"
  - "Row and column labels cost width, so the before and after pair is side by side only when its wrapper holds two frames with their labels and the arrow (572px with 48px cells, 636px with 56px cells). Narrower, it stacks with a down arrow"
  - "An empty value array renders no grid and no error (AddRoundKeyGrids and BeforeAfterPair). A null value renders the pending cell"

patterns-established:
  - "StateGrid cue props are additive. The page passes none of them and keeps its plan 08 behaviour"
  - "Operation picture tests read cells from the part of the picture they sit in (data-part) and from data attributes (data-index, data-marked, data-wraps), not from a visual class"

requirements-completed: []  # BLCK-05 needs the mounted page (plan 25) to show the pictures. PLAY-04 needs the dependency highlight hover and pin wiring, which is a later plan. The cue layer is built here.

# Metrics
completed: 2026-12-23
---

# Phase 2 Plan 26: StateGrid cues, before and after pair, and the AddRoundKey picture Summary

**Every grid cue has a non-colour form, one before and after pair serves every operation picture except AddRoundKey, and AddRoundKey draws its three grids, its bit picture and its key schedule link at 48px in the UI spec arrangements.**

## Performance

- **Tasks:** 3 planned tasks, delivered in one code commit (see Task commits)
- **Commits:** 1 code commit on the branch, plus this summary's commit
- **Files:** 10 changed (3 created, 7 modified), 1766 insertions and 279 deletions in the code commit

## Accomplishments

- StateGrid (`app/ui/views/StateGrid.tsx`) draws the cue layer of the UI spec table Cues on grid cells:
  - changed cells get weight 600 and a 3px ink bar on the bottom edge, and the word "changed" in the name
  - the current byte gets a 2px accent outline inside the cell, and the name says "current byte, N of 16"
  - could-affect and pinned cells get the surface-2 background and a 2px dashed ink outline, with "could affect" or "pinned"
  - filler cells get a hatch and the word "filler", and pending cells get a middle dot and "not yet computed"
- Each data role (plain, key, cipher, state, recovered) has its own border style and marker glyph (UI spec, Data roles in AES), so no role depends on colour.
- Cells take a `tags` list (input, result, from, to, wraps), a `marked` bold outline and a `wraps` dashed outline, and each cell shows its byte index when `showIndex` is set.
- `axisLabels` adds "Col 0" to "Col 3" above the grid and "Row 0" to "Row 3" beside it.
- `BeforeAfterPair` draws the before and after grids with "Before {operation}" and "After {operation}" labels. It has an arrow between them (right when side by side, down when stacked) and the happens sentence after the Before side, so the reading order is Before, what happens, After.
- `AddRoundKeyGrids` draws Before AddRoundKey, the XOR sign, Round key r (key role), the equals sign and After AddRoundKey at 48px. The example byte is outlined in all three. Below the grids, the example byte is shown as bits in BitsView, with the key byte in the key role. The link opens the key schedule through `onOpenKeySchedule`.
- The arrangements follow the UI spec: one row from 1280px, two rows from 640px, and stacked in that order on phone, with the XOR and equals signs between the grids.
- `OperationPicture` now uses `BeforeAfterPair` for SubBytes, ShiftRows and MixColumns, and their inverses. It keeps the small byte index, the row and column labels, the example outline, the input and result tags, the wrap markers with their legend, the S-box lookup chain and the MixColumns arithmetic. Its wrap tag and index stay inside their cells at 320px, and a test checks it.
- The AES page's grids carry the UI spec grid names and no longer use the player's tape styles, so they do not look interactive through `cursor: pointer`. Their keyboard model is unchanged.

## Exported names later plans need

`app/ui/views/StateGrid.tsx`
- `StateGrid(props)`. Props: `label`, `cells` (`StateGridCell[]`, 16), `role?` (`StateGridRole`, default `"state"`), `size?` (48 or 56, default 56), `byteOutline?`, `couldAffect?`, `pinned?`, `showIndex?`, `axisLabels?`, `interactive?` (default true), and the unchanged `current?`, `onCurrentChange?`, `onActivate?`, `onEscape?`
- `StateGridCell { value; changed; filler; tags?; marked?; wraps? }`
- `StateGridRole = "plain" | "key" | "cipher" | "state" | "recovered"`, `ROLE_MARKER` (glyph per role)
- `cellName(row, col, cell, cues?)`, `CellCues`, `CellNote { tags?; marked?; wraps? }`
- Classes: `state-grid`, `state-grid--{role}`, `state-grid--{48|56}`, `state-grid--picture`, `state-grid--interactive`, `state-grid__cell`, and the cue classes `state-grid__cell--{changed|byte|could|pinned|marked|wraps|filler|pending}`
- Data attributes on cells: `data-index`, `data-changed`, `data-marked`, `data-wraps`, `data-byte-outline`, `data-could-affect`, `data-pinned`

`app/algorithms/aes/ui/BeforeAfterPair.tsx`
- `BeforeAfterPair(props)`. Props: `before`, `after` (16 values, null for pending), `opName`, `round?`, `role?`, `happens?`, `byteOutline?`, `couldAffect?`, `pinned?`, `annotate?(side, index) => CellNote`, `interactive?` (default false)
- Returns null when either array is empty

`app/algorithms/aes/ui/AddRoundKeyGrids.tsx`
- `AddRoundKeyGrids(props)`. Props: `before`, `after`, `roundKey` (16 values each), `round`, `byteIndex?` (default 0), `onOpenKeySchedule(round)`
- Returns null when any array is empty

`app/algorithms/aes/ui/OperationPicture.tsx`
- Unchanged props. Still returns null for AddRoundKey (`ark`, `ark0`, `ark-last`), which plan 25 mounts through `AddRoundKeyGrids`

## Task commits

The three planned tasks share one stylesheet, one StateGrid API and the picture refactor the orchestrator asked for, so they are in one code commit:

1. `e67b75a` feat(02-26): cue layer on the state grid, before and after pair and AddRoundKey picture

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Happens sentence collapsed to one character per line**
- **Found during:** screenshot review at 320px
- **Issue:** the happens sentence has `contain: inline-size` and `justify-items: start`, so it had zero width in the stacked layout
- **Fix:** the sentence stretches across the pair (`justify-self: stretch`)

**2. [Rule 1 - Bug] Key-role bit cells were unreadable**
- **Found during:** screenshot review at 320px and 1280px
- **Issue:** 2px dashed borders on 12px and 16px bit cells left no room for the digit, so the key row rendered as garbled glyphs
- **Fix:** bit cells are 18px on phone and 26px from 640px, with a 13px and 16px digit, using a rule that beats the BitsView sizes

**3. [Rule 1 - Bug] Pair widened the page at 768px**
- **Found during:** the no-sideways-scroll test
- **Issue:** the spanning happens sentence fed its long line into the column sizes
- **Fix:** `contain: inline-size` on the sentence, so it wraps to the pair's width

### Plan and orchestrator deviations

**4. [Plan deviation] Props `changedCells` and `pending` are not added**
- The cell model already carries `changed` and a null value, so the cue is derived from the cells. This avoids two sources of the same fact. `couldAffect` and `pinned` are props, as planned.

**5. [Plan deviation] Pair layout follows the picture's width, not the viewport**
- The UI spec's 640px breakpoint assumes the arrow only. Row and column labels in OperationPicture cost about 40px per frame, so side by side needs a wrapper of at least 572px (48px cells) or 636px (56px cells). A container query on the wrapper chooses the layout and the cell size. The AddRoundKey arrangements still use viewport breakpoints, as the spec gives them.

**6. [Plan deviation] Happens sentence sits below the pair when side by side**
- In the DOM the sentence sits between the Before side and the After side, so the reading order is Before, what happens, After. Visually, at the side-by-side width, it spans below the two grids. This keeps the arrow and the 40px gap that the grid fit sums rely on.

**7. [Orchestrator decision] Picture grids are read-only by default**
- `BeforeAfterPair` and `AddRoundKeyGrids` pass `interactive={false}` to their grids. A read-only grid takes no tab stop and handles no keys. The AES page's live grid keeps the plan 08 roving model.

**8. [Orchestrator decision] Operations test assertions changed in selector and label only**
- Grid lookups now use `data-part`, `data-marked`, `data-wraps` and `data-index`, not the old visual classes. The MixColumns panel names read "Before MixColumns" and "After MixColumns", as the plan requires. No check was removed or relaxed. A new check asserts that the wrap tag and index stay inside their cells at 320px.

**9. [Plan deviation] copy.ts not edited**
- The link sentence for the key schedule is built in `AddRoundKeyGrids.tsx`, because `app/algorithms/aes/copy.ts` is not in this plan's file list.

**10. [Plan deviation] AddRoundKeyGrids has no `direction` or `nr` prop**
- Neither changes the picture. The AddRoundKey labels are the same in both directions, and the round key comes from `roundKey`.

**11. [Plan deviation] Start picture keeps its own stage**
- The Start picture's Before side is the input list in order, not a 4 by 4 grid, so it keeps the stage layout. Its After side is a read-only StateGrid with axis labels.

**12. [Plan deviation] Text sizes**
- New grid text uses the typography sizes 13px and 16px. The 11px, 12px and 15px sizes of plan 17 are gone from the state grid and the bit cells. The rest of the type-size correction stays in plan 27.

### Auth gates

None.

## Test results

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0 with 26 warnings. Plan 17 left 21, so 5 are new from this plan: `aria-role` on the `role` prop of StateGrid (a false positive, the prop is a grid role), `prefer-tag-over-role` on `role="img"` for the XOR and equals signs, and the `row` role on the axis rows. These match the existing pattern of the grid.
- `npx prettier --check` on every file this plan touched: clean.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/addRoundKey.test.tsx tests/ui/aes/operations.test.tsx tests/ui/aes/grid.test.tsx tests/ui/aes/tracer.test.tsx`: 4 files, 61 tests passed.
- The same run with `tests/ui/tabula-follow.test.tsx` and `tests/ui/vigenere-regression.test.tsx` (the Vigenère guards): 11 files, 182 tests passed.
- Full `--project ui` run, once: 24 files, 308 tests passed.
- Engine project not run. No engine file changed.
- No sideways page scroll is asserted at 320, 375, 768, 1024 and 1280px for the operation pictures and for AddRoundKeyGrids.
- Screenshots: 24 full-height images at 320px and 1280px, light and dark, covering AddRoundKey (encrypt round 1 and decrypt round 0), SubBytes, ShiftRows, MixColumns and a grid with every cue. They were reviewed and kept outside the repository, not committed. The temporary screenshot test was removed.

## Known Stubs

None. Every value on screen comes from the values passed in or from the engine.

## Threat Flags

None. The change adds no network, storage or trust boundary. The link is a button and does not write the URL.

## Open Items

- The AES page's live grids have aria names but no visible "Before" and "After" labels. Plan 25 mounts the pictures with visible labels.
- `OperationPicture` still returns null for AddRoundKey. Plan 25 mounts `AddRoundKeyGrids`.
- The dependency highlight is not wired. The `couldAffect` and `pinned` props are built and tested, but no hover, focus or pin handler sets them. PLAY-04 stays open for that wiring.
- The broken-windows ledger (`.planning/WINDOWS.md`) was not written. It is outside this plan's file list.
- The 5 new lint warnings listed above were accepted, not suppressed.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/ui/BeforeAfterPair.tsx`, `app/algorithms/aes/ui/AddRoundKeyGrids.tsx`, `tests/ui/aes/addRoundKey.test.tsx`.
- Code commit `e67b75a` is on branch `worktree-agent-a62e18b33d48f716f`, one commit after the base `759b03a`.
