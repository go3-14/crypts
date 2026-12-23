---
phase: 02-aes-and-trace-format-freeze
plan: 13
subsystem: engine-and-ui
status: complete
tags: [avalanche, aes, bits, round-state, aria, flip-one-bit, layout]
affects: [AddRoundKey bit picture (plan 26, reuses BitsView), AES page How it works section (plan 25 mounts the panel)]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: encryptStates per-operation steps (plan 01), BitsPane shape (plan 05), useRovingGrid (plan 08)
provides:
  - flipBit, the bit numbering helper (most significant bit first)
  - avalancheRounds, the per-round changed-bit flags for an input or key flip
  - BitsView, a general rows-by-columns bit grid in the BitsPane shape, with its own stylesheet
  - Avalanche, the flip one bit panel: round grids with labels, an enlarged grid with a heading, a collapsible table, the stepping rule, an announcement and the bit range note

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 14424
  tasks: 3
  commits: 7

# Commit ledger (#3968): measured with git rev-list against the expected base.
commits: 7
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: acaf7b6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Avalanche compares the state after each round: the last operation of a round number carries its state"
    - "Out-of-range flips return ok false with a message and change nothing; the helper throws only on a caller bug"
    - "Changed bits are named in words and shown as 1 or 0 text, so the state does not rest on colour alone"
    - "Bit field keeps the typed value and says which bit the view uses, rather than replacing it silently"
    - "Quick steps of the Bit field switch the fill transition off; a timer restores it and is cleared on unmount"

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
  - "The bit field allows out-of-range text (allowOutOfRange), keeps it visible, and the view uses the clamped bit. The range line beside the field says which bit is used. The sentence was approved by the coordinator."
  - "Bit cell styling has its own stylesheet (bits.css). The panel has its own (avalanche.css). player.css is not changed."
  - "The fill transition is switched off while the Bit field is stepped quickly (UI spec, Flip one bit, Fill transition). Changes within 300ms of each other count as quick, and the transition returns after 300ms with no change."

requirements-completed: [PLAY-06]  # complete at component level; mounting in the AES page is plan 25

# Metrics
duration: n/a
completed: 2026-12-23
---

# Phase 2 Plan 13: Flip one bit and watch it spread Summary

**Single-bit input and key flips run through the real AES states, with changed bits counted per round and checked at round Nr against node:crypto ciphertexts. The panel labels every round, lays out at phone, tablet and desktop widths with no sideways scrolling, and stops the fill transition during quick steps of the Bit field.**

## Performance

- **Tasks:** 3 of 3 completed, each committed on its own. Two follow-up rounds added the styling and layouts, then the stepping rule and the orchestrator's visual decisions.
- **Commits:** 7 from the expected base (3 for the tasks, 1 styling and layout, 1 first SUMMARY, 1 stepping rule and visual decisions, plus the SUMMARY that follows)

## Accomplishments

- `flipBit` flips one bit using the bit numbering of the plan (bit i is bit 7 - i mod 8 of byte floor(i / 8)) and returns a copy.
- `avalancheRounds` runs the original and the flipped run through `encryptStates` and returns, for each round 0 to Nr, the 128 changed-bit flags and their count. Round 0 for a key flip from bit 128 upward is 0, because round key 0 is the first 16 key bytes.
- `BitsView` is a general grid of bits in the BitsPane shape. Large cells show 1 or 0 as text. Small cells show only the fill and outline. Its stylesheet sets the sizes, the fill, the dotted outline (off on phone for unchanged bits) and the 250ms transition.
- `Avalanche` shows the Flip toggle, the Bit field with its steppers and the allowed range, the computed round 0 line and note, one small grid per round with a "Round N" label and its count out of 128, the enlarged 16 by 8 grid under a heading that names the selected round, a table that is collapsed on tablet and desktop and always shown on phone, a polite announcement and the required copy.
- The stepping rule: while the Bit field is stepped quickly the fill does not transition. A timer clears on unmount.
- The final round count is checked in tests against `node:crypto` ECB ciphertexts for AES-128, AES-192 and AES-256 with input and key flips.
- Browser tests measure the cell sizes and grid widths at 320, 375, 768, 1024 and 1280 px, check that neither the page nor the panel scrolls sideways, and check the round gap and wrap.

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
- Keeps its own state: flip target, bit as typed, selected round, focused round, table open, and the stepping flag. It has no page-level props. Plan 25 mounts it in How it works.

## Task Commits

1. **Engine helper and its tests:** `d66060e` (feat(02-13): avalanche engine helper for per-round changed bits)
2. **Shared bit grid:** `f77c2c6` (feat(02-13): shared bit grid view for avalanche and bit pictures)
3. **Flip one bit panel and its tests:** `db00f2f` (feat(02-13): flip one bit panel with per-round changed-bit grids)
4. **First SUMMARY:** `146e55e` (docs(02-13): summary for flip one bit avalanche view)
5. **Styles, layouts and bit range note:** `0c580e6` (feat(02-13): avalanche and bit grid styles, layouts and bit field range note)
6. **Stepping rule and visual decisions:** `acaf7b6` (feat(02-13): stepping rule, round labels, enlarged heading and phone outline)
7. **Updated SUMMARY:** this commit (docs(02-13): summary for the stepping rule and visual decisions)

## Files Created/Modified

- `app/engine/avalanche.ts`: flipBit, avalancheRounds, AvalancheFlip, AvalancheRound, AvalancheResult, STATE_BITS
- `app/ui/views/BitsView.tsx`: BitsView, BitsViewProps, bitName
- `app/ui/views/bits.css`: bit grid sizes, fills, outlines, phone size and phone outline rule, transition
- `app/algorithms/aes/ui/Avalanche.tsx`: Avalanche, AvalancheProps, the stepping timer
- `app/algorithms/aes/ui/avalanche.css`: panel layout, controls, range line, round labels and gap, enlarged heading, collapsible table, scrub rule
- `tests/engine/aes/avalanche.test.ts`: 34 engine tests
- `tests/ui/aes/avalanche.test.tsx`: 23 browser tests

## Orchestrator Decisions

The coordinator set these after reviewing the screenshots. They override the UI spec where it differs.

1. **Round labels.** Each small round grid has a visible "Round N" above its count, so the grids can be told apart.
2. **Gap between small grids.** 16px, so neighbours and the selection outline do not touch. Two grids per row at 320px need 272px, and the panel has 262px there, so 320px wraps to one per row. From 375px two fit per row.
3. **Enlarged heading.** A heading over the enlarged grid reads "Round N, all 128 bits" and follows the selection.
4. **Phone outline.** Below 640px the unchanged bits drop their dotted outline. Changed and unchanged bits are told apart by the fill and the digit. The accessible names are unchanged.
5. **Caption.** The caption now reads "These are the bits that really changed for this input and this flip." It replaces "Measured for this input and this flip. Structure (could affect) is a separate view."

## Layout and Visual Checks

Sizes follow the UI spec "Spacing Scale" and "Layout and Breakpoints" tables. The browser tests assert them by measurement, not by reading the CSS:

| Width | Enlarged cell | Enlarged grid (16 columns) | Small cell | Small grid | Table |
|-------|---------------|----------------------------|------------|------------|-------|
| 320 px | 12 px | 252 px | 8 px | 128 px | shown |
| 375 px | 12 px | 252 px | 8 px | 128 px | shown |
| 768 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |
| 1024 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |
| 1280 px | 16 px | 316 px | 8 px | 128 px | collapsed until opened |

The small grids wrap to one per line at 320 px and two per line from 375 px (the test measures both). The screenshots show the wrap at 1280 px.

Overflow: at each width the page scroll width and the panel scroll width are at most the client width. The panel is tested inside a 16px page gutter.

Screenshots were taken at 320 and 1280 px in both themes (and earlier at 768 px) and reviewed. The 320 px shots are the full height of the panel. They are not committed; they are in the scratchpad folder `/tmp/claude-1000/s/459737508419/scratchpad/avalanche-shots/`. The 320 px shots show the round labels, one grid per line with the gap, the enlarged heading, the phone cells without outlines and the table. The 1280 px shots show two rows of labelled round grids, the 16 by 8 grid under its heading, and the table toggle.

## Contrast

Computed from the token values in `app/ui/tokens.css` with the WCAG relative luminance method (script run in the scratchpad, not committed). The colour choices are unchanged since the styling round:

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
- **Bit field, out-of-range entry.** The field keeps the typed value (`allowOutOfRange`), so nothing is replaced silently. The view clamps the bit to the range for the engine, the field border switches to the danger style, and the range line beside the field says which bit the view uses. The announcement names the clamped bit. The coordinator approved the sentence.
- **Stepping rule.** Every change to the bit goes through one function. A change within 300ms of the previous one sets the panel's scrubbing class, which sets the cell transition to none. A timer clears the class 300ms after the last change. The timer is cleared on unmount, and a test checks that.
- **Table disclosure.** On tablet and desktop the table sits behind a button with `aria-expanded`. On phone the button is hidden and the table is always shown, as the UI spec asks. The table stays in the DOM in both cases.
- **Round selectors.** The small round grids are `role="gridcell"` elements in one roving row, not `<button>` elements, because the shared hook sets the cell role. Enter and Space select the round the arrows are on, and a click selects too. Each gridcell is named "Round r: n of 128 bits changed.", and its picture is `aria-hidden`.
- **Unchanged bits.** Unchanged bits have no fill and a dotted outline, in `--state-graphic`, except below 640px where the outline is dropped (orchestrator decision 4). The text is `--text-2`.
- **Prop name.** The cipher key prop is `cipherKey`, because React reserves `key`.

## Deviations from Plan

### Resolved

- **Visual spec.** `BitsView` has `app/ui/views/bits.css` and the panel has `app/algorithms/aes/ui/avalanche.css`, as the coordinator directed. `player.css` is not changed, and `aes.css` is not created.
- **Phone layout and collapsed table.** Done, and asserted by the browser tests.
- **Transition.** 250ms on the fill, set in `bits.css`. The reduced-motion rule in `base.css` sets transitions to 0ms, and `bits.css` repeats that for the bit cells.
- **Out-of-range sentence.** Approved by the coordinator.
- **Stepping rule.** Built, with a test for the transition during fast steps, the return to 250ms afterwards, and the timer cleared on unmount.

### Open items (no change to PLAY-06 completion)

**1. [Round selectors] Gridcells, not buttons.**
- The spec says "buttons". The shared hook sets the role, so these are gridcells with click and keyboard handling. A later plan can change this if the screen-reader model needs it.

**2. [Page placement] The panel is not in the page.**
- Plan 25 mounts `Avalanche` in How it works, below the key schedule. The page file is not in this plan's files_modified. `Avalanche` takes its three props and renders on its own.

**3. [Dependency versions] Installed versions differ from the plan's notes.**
- The package.json pins @base-ui/react at 1.9.0, not the 1.10.0 named in the plan notes. No install was run in this round. The NumberField (with `allowOutOfRange`), ToggleGroup and Toggle APIs used here exist in 1.9.0.

## Issues Encountered

- `npm ci --prefer-offline` ran once in the worktree in the first round (exit 0, 0 vulnerabilities). No package was installed or upgraded in later rounds.
- Lint has no errors. The two warnings in `BitsView.tsx` are `jsx-a11y(prefer-tag-over-role)` on the `role="row"` and `role="gridcell"` markup, the same pattern `StateGrid` uses. The panel's warnings are the same kind (a status region and the round row) plus one click-handler warning on the round selectors. No lint rule was disabled.
- A failed run left a `.vitest/` attachment folder in the worktree. It was removed before the commit.
- The screenshot helper saves into `tests/ui/aes/`. The throwaway test that took them was deleted, and the PNGs were moved to the scratchpad before the commit.
- One browser test needed the desktop viewport pinned, since the default iframe is narrower than 640px and the new phone rule applies there. The test now sets 1280px.

## Test Results

- `npx vitest run --project engine tests/engine/aes/avalanche.test.ts`: 34 passed, 0 failed.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/avalanche.test.tsx`: 23 passed, 0 failed. This covers the round 0 copy for input and key flips, the polite region, the key flip at bit 128, the caption, the 11-row table, the 11 round selectors with labels, the enlarged heading following the selection, the out-of-range bit field and its range line, the allowed-range line, the fill and outline styles and the 250ms transition, the phone outline rule, the cell sizes and grid widths and overflow at 320, 375, 768, 1024 and 1280 px, the round gap and wrap at 320, 375 and 1280 px, the collapsed table on desktop and its phone display, the transition off during fast steps and back on afterwards, and the timer cleared on unmount.
- `npm run typecheck`: exit 0 (both tsconfig files).
- `npm run lint`: exit 0, no errors. Warnings only, as noted above.
- `npx prettier --check` on the seven files of this plan: all formatted.
- The full ui project was last run in the styling round: 17 files and 161 tests, all passed. It was not rerun in this round, per the coordinator's list. This round changed only the avalanche panel, its tests and `bits.css`, and only the avalanche code uses `BitsView`.

Not run: Playwright e2e.

## Next Phase Readiness

- Plan 25 mounts `Avalanche` in the AES page How it works section, below the key schedule.
- Plan 26 can reuse `BitsView` for the AddRoundKey bit picture. Pass `rows`, `cols`, `cells` and `label`, and set `order` to `"column"` if its cells follow the AES state layout. The picture then takes `bits-view` styling from `bits.css` with no further CSS.

## Known Stubs

None. Every value shown comes from the engine result.

## Threat Flags

None. The panel makes no network request and stores no state in the URL or storage. The stepping timer is local to the component and cleared on unmount.

## Self-Check: PASSED

- Created files exist in the worktree: `app/engine/avalanche.ts`, `app/ui/views/BitsView.tsx`, `app/ui/views/bits.css`, `app/algorithms/aes/ui/Avalanche.tsx`, `app/algorithms/aes/ui/avalanche.css`, `tests/engine/aes/avalanche.test.ts`, `tests/ui/aes/avalanche.test.tsx`.
- Commits `d66060e`, `f77c2c6`, `db00f2f`, `146e55e`, `0c580e6` and `acaf7b6` are ancestors of HEAD. The count from the expected base is 7 before this SUMMARY commit.
- STATE.md and ROADMAP.md were not changed.
