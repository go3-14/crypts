---
phase: 02-aes-and-trace-format-freeze
plan: 13
subsystem: engine-and-ui
status: complete
tags: [avalanche, aes, bits, round-state, aria, flip-one-bit, layout]
affects: [AddRoundKey bit picture (plan 26, reuses BitsView), AES page How it works section]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: encryptStates per-operation steps (plan 01), BitsPane shape (plan 05), useRovingGrid (plan 08)
provides:
  - flipBit, the bit numbering helper (most significant bit first)
  - avalancheRounds, the per-round changed-bit flags for an input or key flip
  - BitsView, a general rows-by-columns bit grid in the BitsPane shape, with its own stylesheet
  - Avalanche, the flip one bit panel with round grids, an enlarged grid, a collapsible table, an announcement and the bit range note

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 12180
  tasks: 3
  commits: 5

# Commit ledger (#3968): measured with git rev-list against the expected base.
commits: 5
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: 0c580e6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Avalanche compares the state after each round: the last operation of a round number carries its state"
    - "Out-of-range flips return ok false with a message and change nothing; the helper throws only on a caller bug"
    - "Changed bits are named in words and shown as 1 or 0 text, so the state does not rest on colour alone"
    - "Bit field keeps the typed value and says which bit the view uses, rather than replacing it silently"

key-files:
  created:
    - app/engine/avalanche.ts
    - app/ui/views/BitsView.tsx
    - app/ui/views/bits.css
    - app/algorithms/aes/ui/Avalanche.tsx
    - app/algorithms/aes/ui/avalanche.css
    - tests/engine/aes/avalanche.test.ts
    - tests/ui/aes/avalanche.test.tsx
  modified: []

# Decisions
key-decisions:
  - "The round state is the after value of the last operation with that round number (ark0 for round 0, ark for rounds 1 to Nr-1, ark-last for round Nr). The final round state equals the ciphertext."
  - "avalancheRounds returns a union: ok true with rounds and round0Changes, or ok false with an error message. It does not throw for a bad flip, so the view can show the message."
  - "The Avalanche prop that holds the cipher key is named cipherKey, because React reserves the prop name key."
  - "The bit field allows out-of-range text (allowOutOfRange), keeps it visible, and the view uses the clamped bit. The range line beside the field says which bit is used."
  - "Bit cell styling has its own stylesheet (bits.css). The panel has its own (avalanche.css). player.css is not changed."

requirements-completed: []  # PLAY-06 behaviour and layout are in place; closing it waits on approval of the out-of-range sentence (deviation 1)

# Metrics
duration: n/a
completed: 2026-12-23
---

# Phase 2 Plan 13: Flip one bit and watch it spread Summary

**Single-bit input and key flips run through the real AES states, with changed bits counted per round and checked at round Nr against node:crypto ciphertexts. The panel lays out at phone, tablet and desktop widths with no sideways scrolling.**

## Performance

- **Tasks:** 3 of 3 completed, each committed on its own. A follow-up round added the styling, the layouts and the range note.
- **Commits:** 5 from the expected base (3 for the tasks, 1 styling and layout commit, 1 first SUMMARY commit)

## Accomplishments

- `flipBit` flips one bit using the bit numbering of the plan (bit i is bit 7 - i mod 8 of byte floor(i / 8)) and returns a copy.
- `avalancheRounds` runs the original and the flipped run through `encryptStates` and returns, for each round 0 to Nr, the 128 changed-bit flags and their count. Round 0 for a key flip from bit 128 upward is 0, because round key 0 is the first 16 key bytes.
- `BitsView` is a general grid of bits in the BitsPane shape. Large cells show 1 or 0 as text. Small cells show only the fill and outline. Its stylesheet sets the sizes, the fill, the dotted outline and the 250ms transition.
- `Avalanche` shows the Flip toggle, the Bit field with its steppers and the allowed range, the computed round 0 line and note, one small grid per round with its count out of 128, the enlarged 16 by 8 grid for the selected round, a table that is collapsed on tablet and desktop and always shown on phone, a polite announcement and the required copy.
- The final round count is checked in tests against `node:crypto` ECB ciphertexts for AES-128, AES-192 and AES-256 with input and key flips.
- Browser tests measure the cell sizes and the grid widths at 320, 375, 768, 1024 and 1280 px, and check that neither the page nor the panel scrolls sideways.

## Exact exports for later plans

**`app/engine/avalanche.ts`**
- `STATE_BITS` = 128
- `AvalancheFlip` = `{ target: "input" | "key"; bit: number }`
- `AvalancheRound` = `{ round: number; changed: Uint8Array (128 flags, 1 = changed); count: number }`
- `AvalancheResult` = `{ ok: true; rounds: readonly AvalancheRound[]; round0Changes: number } | { ok: false; error: string }`
- `flipBit(bytes: Uint8Array, bit: number): Uint8Array` (throws RangeError naming the bit)
- `avalancheRounds(key: Uint8Array, block: Uint8Array, flip: AvalancheFlip): AvalancheResult`

**`app/ui/views/BitsView.tsx`** (imports `./bits.css`)
- `BitsView(props: BitsViewProps)`. Props:
  - `rows: number`
  - `cols: number`
  - `order?: "row" | "column"` (default `"row"`; index is `row * cols + col` for row, `row + rows * col` for column)
  - `cells: readonly (0 | 1 | null)[]` (length rows times cols; null is not yet computed)
  - `changed?: readonly boolean[]` (same length; when absent a cell is changed when it is 1)
  - `label: string` (the grid's accessible name)
  - `size?: "small" | "large"` (default `"large"`; small shows no text, 8px cells, no gap)
- `bitName(index, value, changed): string` (accessible name of one bit)
- Classes: `bits-view`, `bits-view--small`, `bits-view--large`, `bits-view__row`, `bits-view__cell`, `bits-view__cell--changed`, `bits-view__cell--unchanged`, `bits-view__cell--pending`.
- Renders `role="grid"` with `role="row"` and `role="gridcell"`. It throws a RangeError when the cell count or the changed count does not match rows times cols.

**`app/algorithms/aes/ui/Avalanche.tsx`** (imports `./avalanche.css`)
- `Avalanche(props: AvalancheProps)`. Props:
  - `cipherKey: Uint8Array` (16, 24 or 32 bytes)
  - `block: Uint8Array` (16 bytes)
  - `keySize: AesKeySize` (128, 192 or 256)
- Keeps its own state: flip target, bit as typed, selected round, focused round and table open. It has no page-level props.

## Task Commits

1. **Engine helper and its tests:** `d66060e` (feat(02-13): avalanche engine helper for per-round changed bits)
2. **Shared bit grid:** `f77c2c6` (feat(02-13): shared bit grid view for avalanche and bit pictures)
3. **Flip one bit panel and its tests:** `db00f2f` (feat(02-13): flip one bit panel with per-round changed-bit grids)
4. **First SUMMARY:** `146e55e` (docs(02-13): summary for flip one bit avalanche view)
5. **Styles, layouts and bit range note:** `0c580e6` (feat(02-13): avalanche and bit grid styles, layouts and bit field range note)

## Files Created/Modified

- `app/engine/avalanche.ts`: flipBit, avalancheRounds, AvalancheFlip, AvalancheRound, AvalancheResult, STATE_BITS
- `app/ui/views/BitsView.tsx`: BitsView, BitsViewProps, bitName
- `app/ui/views/bits.css`: bit grid sizes, fills, outlines, phone size, transition
- `app/algorithms/aes/ui/Avalanche.tsx`: Avalanche, AvalancheProps
- `app/algorithms/aes/ui/avalanche.css`: panel layout, controls, range line, round selectors, collapsible table
- `tests/engine/aes/avalanche.test.ts`: 34 engine tests
- `tests/ui/aes/avalanche.test.tsx`: 15 browser tests

## Layout and Visual Checks

Sizes follow the UI spec "Spacing Scale" and "Layout and Breakpoints" tables. The browser tests assert them by measurement, not by reading the CSS:

| Width | Enlarged cell | Enlarged grid (16 columns) | Small cell | Small grid | Table |
|-------|---------------|----------------------------|------------|------------|-------|
| 320 px | 12 px | 252 px | 8 px | 128 px | shown |
| 375 px | 12 px | 252 px | 8 px | 128 px | shown |
| 768 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |
| 1024 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |
| 1280 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |

Overflow: at each width the page scroll width and the panel scroll width are at most the client width. The panel is tested inside a 16px page gutter, so 320 px leaves 262 px inside the panel for the 252 px enlarged grid and for two small round grids side by side (128 px each with a 4 px gap).

Screenshots were taken in both themes at 320, 768 and 1280 px and reviewed. They are not committed. The desktop screenshot showed the 16 by 8 grid, the small round grids with counts, the selected round outline and the table toggle. The phone screenshot showed the 12 px enlarged grid and the table shown in full.

## Contrast

Computed from the token values in `app/ui/tokens.css` with the WCAG relative luminance method (script run during this round, not committed):

| Pair | Light | Dark | Needed |
|------|-------|------|--------|
| On-accent text on changed fill (`--on-accent` on `--state-graphic`) | 5.36:1 | 8.11:1 | 4.5:1 |
| Changed fill on panel (`--state-graphic` on `--surface-1`) | 4.91:1 | 7.58:1 | 3:1 |
| Unchanged 0 text (`--text-2` on `--surface-1`) | 8.71:1 | 10.84:1 | 4.5:1 |
| Pending dot (`--text-3` on `--surface-1`) | 5.98:1 | 7.14:1 | 4.5:1 |
| Range line (`--text-2` on `--surface-1`) | 8.71:1 | 10.84:1 | 4.5:1 |
| Out-of-range message (`--danger` on `--surface-1`) | 6.02:1 | 7.84:1 | 4.5:1 |
| Selected round outline (`--accent` on `--surface-1`) | 16.58:1 | 15.98:1 | 3:1 |
| Field border (`--ctrl` on `--bg`) | 3.47:1 | 4.50:1 | 3:1 |
| Main text (`--text` on `--surface-1`) | 16.58:1 | 15.98:1 | 4.5:1 |

All pairs pass in both themes. The spec's own figures (5.36, 8.11, 4.91, 7.58) reproduce.

## Decisions Made

- **Round state.** Round r is the `after` of the last step whose round field is r. That is ark0 for round 0, ark for rounds 1 to Nr-1 and ark-last for round Nr. The state after round Nr is the ciphertext, which lets the tests check that count against node:crypto.
- **Error value, not a throw.** The plan's truths say an out-of-range flip returns an error value and changes nothing. So `avalancheRounds` returns `{ ok: false, error }` for a bad bit, a bad key length or a bad block length, and computes nothing. `flipBit` still throws a RangeError. This changes the `AvalancheResult` shape named in Task 1 of the plan, from a plain object to the union above.
- **Key bit range.** The key flip range is 0 to keySize minus 1, which gives 127, 191 or 255 as the UI spec says.
- **Bit field, out-of-range entry.** The UI spec has no message for an out-of-range Bit entry, so the field follows the coordinator's rule. The field keeps the typed value (`allowOutOfRange`), so nothing is replaced silently. The view clamps the bit to the range for the engine, the field border switches to the danger style, and the range line beside the field says which bit the view uses. The announcement names the clamped bit, so the polite region and the grids agree with what the view shows.
- **Table disclosure.** On tablet and desktop the table sits behind a button with `aria-expanded`. On phone the button is hidden and the table is always shown, as the UI spec asks. The table stays in the DOM in both cases.
- **Round selectors.** The small round grids are `role="gridcell"` elements in one roving row, not `<button>` elements, because the shared hook sets the cell role. Enter and Space select the round the arrows are on, and a click selects too. Each gridcell is named "Round r: n of 128 bits changed.", and its picture is `aria-hidden`.
- **Unchanged bits.** Unchanged bits have no fill and a dotted outline, in `--state-graphic`. The text is `--text-2`.
- **Prop name.** The cipher key prop is `cipherKey`, because React reserves `key`.

## Deviations from Plan

### Resolved in the styling round

- **Visual spec.** The earlier round left the panel unstyled and used the 36px `tape__cell` classes from `player.css`. Now `BitsView` has `app/ui/views/bits.css` and the panel has `app/algorithms/aes/ui/avalanche.css`, as the coordinator directed. `player.css` is not changed, and `aes.css` is not created.
- **Phone layout and collapsed table.** Done, and asserted by the browser tests (see Layout and Visual Checks).
- **Transition.** 250ms on the fill, set in `bits.css`. The reduced-motion rule in `base.css` already sets transitions to 0ms, and `bits.css` repeats that for the bit cells.

### Open items that need a decision

**1. [New copy, not in the UI spec] The out-of-range sentence needs approval.**
- The Bit field's out-of-range note reads "Allowed: 0 to 127. 200 is outside that range, so the view uses bit 127." The UI spec has no copy for this case, so the wording is new. It is ASCII only, with no dashes. Please approve it, or send wording to use.

**2. [Spec item not built] No transition while the Bit field is stepped quickly.**
- The UI spec says the fill does not transition while the number field is being stepped quickly. The stepping runs through the same 250ms transition. This is not implemented, so a fast run of steps can lag the picture by the transition length. The threat register item T-02-24 (rapid stepping) is therefore not fully mitigated. The fix is a short "scrubbing" flag that sets the transition to 0ms while steps arrive, which needs a timer. This is a follow-up.

**3. [Round selectors] Gridcells, not buttons.**
- The spec says "buttons". The shared hook sets the role, so these are gridcells with click and keyboard handling. A later plan can change this if the screen-reader model needs it.

**4. [Page placement] The panel is not in the page.**
- The UI spec puts the panel in How it works, below the key schedule. The page file is not in files_modified, so placement is left for the page plan. `Avalanche` takes its three props and renders on its own.

**5. [Dependency versions] Installed versions differ from the plan's notes.**
- The package.json pins @base-ui/react at 1.9.0, not the 1.10.0 named in the plan notes. No install was run for this round. The NumberField (with `allowOutOfRange`), ToggleGroup and Toggle APIs used here exist in 1.9.0.

## Issues Encountered

- `npm ci --prefer-offline` ran once in the worktree in the first round (exit 0, 0 vulnerabilities). No package was installed or upgraded in this round.
- Lint has no errors. The two warnings in `BitsView.tsx` are `jsx-a11y(prefer-tag-over-role)` on the `role="row"` and `role="gridcell"` markup, the same pattern `StateGrid` uses. No lint rule was disabled.
- The screenshot helper saves into `tests/ui/aes/`. The throwaway test that took them was deleted, and the PNGs were moved to the scratchpad before the commit. Nothing from it is committed.

## Test Results

- `npx vitest run --project engine tests/engine/aes/avalanche.test.ts`: 34 passed, 0 failed (from the first round, unchanged since).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/avalanche.test.tsx`: 15 passed, 0 failed. This covers the round 0 copy for input and key flips, the polite region, the key flip at bit 128, the caption and limit, the 11-row table, the 11 round selectors, the out-of-range bit field, the allowed-range line, the fill and outline styles with the 250ms transition, the cell sizes and grid widths and overflow at 320, 375, 768, 1024 and 1280 px, and the collapsed table on desktop and its phone display.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: the full ui project, 17 files and 161 tests, all passed (exit 0).
- `npm run typecheck`: exit 0 (both tsconfig files).
- `npm run lint`: exit 0, with the two warnings noted above and no errors.
- `npx prettier --check` on the seven files of this plan: all formatted.

Not run: Playwright e2e. The engine project was run for the avalanche test file only, since no engine file changed in this round.

## Next Phase Readiness

- Plan 26 can reuse `BitsView` for the AddRoundKey bit picture. Pass `rows`, `cols`, `cells` and `label`, and set `order` to `"column"` if its cells follow the AES state layout. The picture then takes `bits-view` styling from `bits.css` with no further CSS.
- Open items 1 and 2 need a decision before PLAY-06 can be closed.

## Known Stubs

None. Every value shown comes from the engine result.

## Threat Flags

None. The panel makes no network request and stores no state in the URL or storage.

## Self-Check: PASSED

- Created files exist in the worktree: `app/engine/avalanche.ts`, `app/ui/views/BitsView.tsx`, `app/ui/views/bits.css`, `app/algorithms/aes/ui/Avalanche.tsx`, `app/algorithms/aes/ui/avalanche.css`, `tests/engine/aes/avalanche.test.ts`, `tests/ui/aes/avalanche.test.tsx`.
- Commits `d66060e`, `f77c2c6`, `db00f2f`, `146e55e` and `0c580e6` are ancestors of HEAD. The count from the expected base is 5 before this SUMMARY commit.
- STATE.md and ROADMAP.md were not changed.
