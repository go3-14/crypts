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
  - AddRoundKeyGrids, the AddRoundKey picture (panel, grids, sentence, bit picture, key schedule link)
  - addRoundKeyHappens and ADD_ROUND_KEY_BITS, the AddRoundKey copy in copy.ts
  - OperationPicture grids that use BeforeAfterPair, and a Start After state with the same grid look
affects: [plan 25 (mounts OperationPicture and AddRoundKeyGrids in How it works), plan 27 (type-size correction), AES page How it works section]

# Actuals (#2632): chars/4 over the realized diff in app and tests, same scale as the estimate.
actuals:
  tokens: 26322
  tasks: 3
  commits: 4

# Commit ledger (#3968): measured with git rev-list from the base.
commits: 4
plan_head_before: 759b03a273a815958758b600ad8f763df8b84e53
plan_head_after: 493b63ab9d829229dfde08e0de6fb8d84a83f571

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A grid is interactive only when the caller asks for it. A picture grid takes no tab stop, handles no keys and shows no pointer cue"
    - "Cues carry a non-colour form: a weight and bar for changed (After grids only), a solid outline for byte mode, a dashed outline with its word for could-affect and pinned, a hatch with its word for filler, a middle dot for pending, and a glyph marker in the caption plus a border style for each role"
    - "Layouts that depend on the width a picture has use a container query on the picture's wrapper, not the viewport"
    - "Every wrapper of a picture grid is a grid with minmax(0, 1fr) columns, so a grid cannot push its panel wider than the panel"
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
    - app/algorithms/aes/copy.ts
    - app/algorithms/aes/page.tsx
    - tests/ui/aes/grid.test.tsx
    - tests/ui/aes/operations.test.tsx
    - tests/ui/aes/tracer.test.tsx

key-decisions:
  - "One before and after pair, not two. OperationPicture draws its grids with BeforeAfterPair, so the page does not show the same state twice (orchestrator decision)"
  - "Changed belongs to the After grid only (orchestrator decision, follow-up). The Before grids of the pair and of AddRoundKey show no bold weight, no bottom bar and no 'changed in this step' in their names. Tests assert this for both"
  - "Ordinary state cells have a 1px hairline, so the outlines that mean something (example, wraps, could affect, pinned) stand out. The state role is named by its marker and label in the caption. Key cells keep the 2px dashed amber border. Roles still do not depend on colour alone: each role has a glyph in its caption and its own border style (orchestrator decision, follow-up)"
  - "AddRoundKey is one panel with the same heading as the other pictures: title AddRoundKey, aria label AddRoundKey picture. The step's sentence comes first, from addRoundKeyHappens, so encrypt and decrypt are each right. The XOR sentence and the flipped-bits note sit above the bits (orchestrator decision, follow-up)"
  - "Bit rows drop the visible (intermediate) and (key) tags. The XOR and equals signs sit beside the rows, and from 640px the label and hex value sit next to their bits in one grid, so the bit columns line up and the three rows read as one sum (orchestrator decision, follow-up)"
  - "Cards fit the panel at 320 and 375px. The wrappers use minmax(0, 1fr) columns. Axis grids are 258px wide, with 2px column gaps, and phone pictures use 12px padding below 400px. Tests check that each card's right edge is inside the panel's content box and that no cell is clipped inside the grid's own scroll box (orchestrator decision, follow-up)"
  - "The Start picture's After state has the same heading (marker and name), the same state role and the same grid look as the pair. Its Before side keeps the input list in order (orchestrator decision, follow-up)"
  - "Picture grids are read-only: no tab stop, no keys, no pointer cue. The live AES page grid keeps the roving model of plan 08"
  - "Cell names are short, for example byte 4, row 0, column 1, value 13, changed in this step. Grid names follow the UI spec, for example State after SubBytes, round 1, 4 by 4. Column 0 is the first four bytes."
  - "The example byte is outlined in all three AddRoundKey grids. The link text reads Round key r is in the key schedule. Open words 4r to 4r+3. The link is a button that calls onOpenKeySchedule and does not write the URL"
  - "Row and column labels cost width, so the before and after pair is side by side only when its wrapper holds two frames with their labels and the arrow (572px with 48px cells, 636px with 56px cells). Narrower, it stacks with a down arrow"
  - "An empty value array renders no grid and no error (AddRoundKeyGrids and BeforeAfterPair). A null value renders the pending cell"

patterns-established:
  - "StateGrid cue props are additive. The page passes none of them and keeps its plan 08 behaviour"
  - "Operation picture tests read cells from the part of the picture they sit in (data-part) and from data attributes (data-index, data-marked, data-wraps, data-changed), not from a visual class"
  - "Fit tests measure real boxes at 320 and 375px: the card edge against the panel's content edge, and the grid's scroll width against its client width"

requirements-completed: []  # BLCK-05 needs the mounted page (plan 25) to show the pictures. PLAY-04 needs the dependency highlight hover and pin wiring, which is a later plan. The cue layer is built here.

# Metrics
completed: 2026-12-23
---

# Phase 2 Plan 26: StateGrid cues, before and after pair, and the AddRoundKey picture Summary

**Every grid cue has a non-colour form, one before and after pair serves every operation picture except AddRoundKey, and AddRoundKey is one panel that draws its three grids, the step's sentence, its bit picture and its key schedule link at 48px in the UI spec arrangements.**

## Performance

- **Tasks:** 3 planned tasks, delivered in one feature commit, then a documentation commit, a follow-up feature commit for the orchestrator's six decisions, and a fix commit for 320px
- **Commits:** 4 measured from the base (`git rev-list --count 759b03a..HEAD`)
- **Files:** 11 changed in app and tests across the four commits

## Accomplishments

- StateGrid (`app/ui/views/StateGrid.tsx`) draws the cue layer of the UI spec table Cues on grid cells:
  - changed cells get weight 600 and a 3px ink bar on the bottom edge, and the word "changed" in the name. Only the After grids show changed cells
  - the current byte gets a 2px accent outline inside the cell, and the name says "current byte, N of 16"
  - could-affect and pinned cells get the surface-2 background and a 2px dashed ink outline, with "could affect" or "pinned"
  - filler cells get a hatch and the word "filler", and pending cells get a middle dot and "not yet computed"
  - ordinary state cells have a 1px hairline. The state role's marker (a square) is in the caption, with its label
- Each data role (plain, key, cipher, state, recovered) has its own border style, and key cells keep the dashed amber border. The role glyphs are in the captions, so no role depends on colour.
- Cells take a `tags` list (input, result, from, to, wraps), a `marked` bold outline and a `wraps` dashed outline, and each cell shows its byte index when `showIndex` is set.
- `axisLabels` adds "Col 0" to "Col 3" above the grid and "Row 0" to "Row 3" beside it.
- `BeforeAfterPair` draws the before and after grids with "Before {operation}" and "After {operation}" labels. Only the After grid shows changed cells. It has an arrow between them (right when side by side, down when stacked) and the happens sentence after the Before side, so the reading order is Before, what happens, After.
- `AddRoundKeyGrids` is one panel titled AddRoundKey. In reading order it shows the step's sentence (encrypt and decrypt each right), the Before grid (no change marks), the XOR sign, the round key (key role), the equals sign and the After grid (change marks). Below the grids it shows the XOR sentence, the flipped-bits note, the example byte as bits with the sign and label beside each row, and the key schedule link. The example byte is outlined in all three grids.
- The arrangements follow the UI spec: one row from 1280px, two rows from 640px, and stacked on phone, with the XOR and equals signs between the grids.
- `OperationPicture` uses `BeforeAfterPair` for SubBytes, ShiftRows and MixColumns, and their inverses. It keeps the small byte index, the row and column labels, the example outline, the input and result tags, the wrap markers with their legend, the S-box lookup chain and the MixColumns arithmetic. Its Start picture's After state has the pair's heading and state grid.
- Every picture wrapper is a grid with `minmax(0, 1fr)` columns, which stops a grid with axis labels from widening its panel. Axis grids fit a 320px phone picture with 48px cells.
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
- `AddRoundKeyGrids(props)`. Props: `direction` (`"encrypt"` or `"decrypt"`), `before`, `after`, `roundKey` (16 values each), `round`, `byteIndex?` (default 0), `onOpenKeySchedule(round)`
- Returns null when any array is empty

`app/algorithms/aes/copy.ts` (new exports at the end of the file only)
- `addRoundKeyHappens(direction, round)`: the step's sentence. Encrypt round 0 uses the cipher key sentence, and every other step uses the sentence for its direction and round key
- `ADD_ROUND_KEY_BITS`: `{ xor, flipped }`, the XOR sentence and the flipped-bits note

`app/algorithms/aes/ui/OperationPicture.tsx`
- Unchanged props. Still returns null for AddRoundKey (`ark`, `ark0`, `ark-last`), which plan 25 mounts through `AddRoundKeyGrids`

## Task commits

1. `e67b75a` feat(02-26): cue layer on the state grid, before and after pair and AddRoundKey picture
2. `f0c2bb8` docs(02-26): summary for the StateGrid cues, before and after pair and AddRoundKey picture
3. `278f706` feat(02-26): AddRoundKey panel, After-only changes, aligned bit rows (orchestrator follow-up, decisions 1 to 4, 6 and the phone padding for decision 5)
4. `493b63a` fix(02-26): keep axis grids whole at 320px (the Start, ShiftRows and MixColumns grids were clipped in their own scroll box)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Happens sentence collapsed to one character per line**
- **Found during:** screenshot review at 320px
- **Issue:** the happens sentence had `contain: inline-size` and `justify-items: start`, so it had zero width in the stacked layout
- **Fix:** the sentence stretches across the pair (`justify-self: stretch`)

**2. [Rule 1 - Bug] Key-role bit cells were unreadable**
- **Found during:** screenshot review at 320px and 1280px
- **Issue:** 2px dashed borders on 12px and 16px bit cells left no room for the digit, so the key row rendered as garbled glyphs
- **Fix:** bit cells are 18px on phone and 26px from 640px, with a 13px and 16px digit, using a rule that beats the BitsView sizes

**3. [Rule 1 - Bug] Pair widened the page at 768px**
- **Found during:** the no-sideways-scroll test
- **Issue:** the spanning happens sentence fed its long line into the column sizes
- **Fix:** `contain: inline-size` on the sentence, so it wraps to the pair's width

**4. [Rule 1 - Bug] Picture grids overflowed their panel at 320px**
- **Found during:** the fit test added for the follow-up decision 5
- **Issue:** the wrappers (`.op-picture`, `.op-picture__body`, `.op-stage`, `.ba-pair__side`, `.ark__item`, `.ark`, `.ark__bits`, `.ark-bits`) were grids with an implicit `auto` column, which grew to the grid's max-content width
- **Fix:** each wrapper uses `grid-template-columns: minmax(0, 1fr)`

**5. [Rule 1 - Bug] Axis grids clipped their last column at 320px**
- **Found during:** the follow-up screenshots at 320px (Start, ShiftRows, MixColumns)
- **Issue:** the axis grid needs 264px of content inside a 252px box. The card sat inside the panel, so the box fit, but "Col 3" was cut off inside the grid's own scroll box
- **Fix:** 2px column gaps in axis grids and 12px picture padding below 400px. The grid is 258px and fits the 262px content box. Tests now check the grid's scroll width against its client width

### Orchestrator decisions (follow-up)

The coordinator sent six decisions after the first report. Each is recorded above under key decisions, with its test:

1. "Changed" belongs to the After grid only. Before grids (pair and AddRoundKey) show no change, and tests assert it for both.
2. Ordinary state cells have a 1px hairline. The state role's marker and label are in the caption. Key cells keep the dashed amber border.
3. AddRoundKey has the same panel and heading as the other pictures. Its sentence comes from `addRoundKeyHappens`, and the XOR sentence and the flipped-bits note are above the bits. The bit-row explanation text comes from `ADD_ROUND_KEY_BITS` in copy.ts.
4. The bit rows drop the "(intermediate)" and "(key)" tags. The signs sit beside the rows, and the bit columns line up from 640px.
5. Cards fit the panel's content box at 320 and 375px, and the test asserts it. The fix is described in deviations 4 and 5.
6. The Start picture's After state uses the pair's heading and state grid.

### Plan and orchestrator deviations (from the first report, still in force)

**6. [Plan deviation] Props `changedCells` and `pending` are not added**
- The cell model already carries `changed` and a null value, so the cue is derived from the cells. This avoids two sources of the same fact. `couldAffect` and `pinned` are props, as planned.

**7. [Plan deviation] Pair layout follows the picture's width, not the viewport**
- The UI spec's 640px breakpoint assumes the arrow only. Row and column labels in OperationPicture cost about 40px per frame, so side by side needs a wrapper of at least 572px (48px cells) or 636px (56px cells). A container query on the wrapper chooses the layout and the cell size. The AddRoundKey arrangements still use viewport breakpoints, as the spec gives them.

**8. [Plan deviation] Happens sentence sits below the pair when side by side**
- In the DOM the sentence sits between the Before side and the After side, so the reading order is Before, what happens, After. Visually, at the side-by-side width, it spans below the two grids. This keeps the arrow and the 40px gap that the grid fit sums rely on.

**9. [Orchestrator decision] Picture grids are read-only by default**
- `BeforeAfterPair` and `AddRoundKeyGrids` pass `interactive={false}` to their grids. A read-only grid takes no tab stop and handles no keys. The AES page's live grid keeps the plan 08 roving model.

**10. [Orchestrator decision] Operations test assertions changed in selector and label only**
- Grid lookups now use `data-part`, `data-marked`, `data-wraps` and `data-index`, not the old visual classes. The MixColumns panel names read "Before MixColumns" and "After MixColumns", as the plan requires. No check was removed or relaxed. The wrap-tag check at 320px is still there.

**11. [Plan deviation] Start picture keeps its input list**
- The Start picture's Before side is the input list in order, not a 4 by 4 grid, so it keeps the stage layout. Its After side has the pair's heading and a read-only StateGrid with axis labels.

**12. [Plan deviation] Text sizes**
- New grid text uses the typography sizes 13px and 16px. The 11px, 12px and 15px sizes of plan 17 are gone from the state grid and the bit cells. The rest of the type-size correction stays in plan 27.

**13. [Plan deviation, superseded] copy.ts and direction**
- The first report said copy.ts was not edited and that AddRoundKeyGrids had no direction prop. Both are superseded: the orchestrator allowed new exports at the end of copy.ts, and AddRoundKeyGrids now takes `direction`.

### Auth gates

None.

## Test results

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. The output has 28 warning lines, in the families the plan already has (`aria-role` on the `role` prop of a grid, a false positive, and `prefer-tag-over-role` on `role="img"` for the XOR and equals signs). The first report recorded 26; the difference is the new AddRoundKey role props and signs, and none is suppressed.
- `npx prettier --check` on every file this plan touched: clean.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes`: 9 files, 183 tests passed. One run also failed `avalanche.test.tsx`, a timing test (the fill transition) on a file this plan does not touch. Run alone it passes (23 of 23), and the full run passed, so it is a timing flake under load.
- `npx vitest run --project engine tests/engine/aes`: 9 files, 201 tests passed. Engine copy changed (new exports in copy.ts only).
- Full `--project ui` run, the second of the two allowed: 24 files, 316 tests passed.
- The fit tests assert, at 320 and 375px, that each card's right edge is inside the panel's content box and that no cell is clipped inside the grid's own scroll box (AddRoundKey, and Start, SubBytes, ShiftRows and MixColumns). The pinned tag fits its cell with at least 2px clear of the outline at 320px.
- No sideways page scroll is asserted at 320, 375, 768, 1024 and 1280px for the operation pictures and for AddRoundKeyGrids.
- Screenshots: 28 full-height images at 320px and 1280px, light and dark, covering AddRoundKey (encrypt round 1 and decrypt round 0), Start, SubBytes, ShiftRows, MixColumns and a grid with every cue. The 320px set was retaken at 1900px height so nothing is cut off. They were reviewed and kept outside the repository, not committed. The temporary screenshot test was removed.

## Known Stubs

None. Every value on screen comes from the values passed in or from the engine.

## Threat Flags

None. The change adds no network, storage or trust boundary. The link is a button and does not write the URL.

## Open Items

- The AES page's live grids have aria names but no visible "Before" and "After" labels. Plan 25 mounts the pictures with visible labels.
- `OperationPicture` still returns null for AddRoundKey. Plan 25 mounts `AddRoundKeyGrids`, and passes it `direction`.
- The dependency highlight is not wired. The `couldAffect` and `pinned` props are built and tested, but no hover, focus or pin handler sets them. PLAY-04 stays open for that wiring.
- The broken-windows ledger (`.planning/WINDOWS.md`) was not written. It is outside this plan's file list.
- `avalanche.test.tsx` has a timing assertion that can fail under load. It is not part of this plan, and it is noted for the owner of that test.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/ui/BeforeAfterPair.tsx`, `app/algorithms/aes/ui/AddRoundKeyGrids.tsx`, `tests/ui/aes/addRoundKey.test.tsx`.
- Commits on branch `worktree-agent-a62e18b33d48f716f` after the base `759b03a`: `e67b75a`, `f0c2bb8`, `278f706`, `493b63a`.
