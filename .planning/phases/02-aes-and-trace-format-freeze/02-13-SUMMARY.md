---
phase: 02-aes-and-trace-format-freeze
plan: 13
subsystem: engine-and-ui
status: complete
tags: [avalanche, aes, bits, round-state, aria, flip-one-bit]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    provides: encryptStates per-operation steps (plan 01), BitsPane shape (plan 05), useRovingGrid (plan 08)
provides:
  - flipBit, the bit numbering helper (most significant bit first)
  - avalancheRounds, the per-round changed-bit flags for an input or key flip
  - BitsView, a general rows-by-columns bit grid in the BitsPane shape
  - Avalanche, the flip one bit panel with round grids, an enlarged grid, a table and an announcement
affects: [AddRoundKey bit picture (plan 26, reuses BitsView), AES page How it works section]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 7740
  tasks: 3
  commits: 3

# Commit ledger (#3968): measured with git rev-list against the expected base.
commits: 3
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: db00f2ff0d428c7a366fe4e901ff59b69d1857d6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Avalanche compares the state after each round: the last operation of a round number carries its state"
    - "Out-of-range flips return ok false with a message and change nothing; the helper throws only on a caller bug"
    - "Changed bits are named in words and shown as 1 or 0 text, so the state does not rest on colour"

key-files:
  created:
    - app/engine/avalanche.ts
    - app/ui/views/BitsView.tsx
    - app/algorithms/aes/ui/Avalanche.tsx
    - tests/engine/aes/avalanche.test.ts
    - tests/ui/aes/avalanche.test.tsx
  modified: []

# Decisions
key-decisions:
  - "The round state is the after value of the last operation with that round number (ark0 for round 0, ark for rounds 1 to Nr-1, ark-last for round Nr). The final round state equals the ciphertext."
  - "avalancheRounds returns a union: ok true with rounds and round0Changes, or ok false with an error message. It does not throw for a bad flip, so the view can show the message."
  - "The Avalanche prop that holds the cipher key is named cipherKey, because React reserves the prop name key."

requirements-completed: []  # PLAY-06 behaviour is in place; closing it waits on the stylesheet gap in deviation 1

# Metrics
duration: n/a
completed: 2026-12-23
---

# Phase 2 Plan 13: Flip one bit and watch it spread Summary

**Single-bit input and key flips run through the real AES states, with changed bits counted per round and checked at round Nr against node:crypto ciphertexts.**

## Performance

- **Tasks:** 3 of 3 completed, each committed on its own
- **Commits:** 3 (engine, shared bit view, panel)

## Accomplishments

- `flipBit` flips one bit using the bit numbering of the plan (bit i is bit 7 - i mod 8 of byte floor(i / 8)) and returns a copy.
- `avalancheRounds` runs the original and the flipped run through `encryptStates` and returns, for each round 0 to Nr, the 128 changed-bit flags and their count. Round 0 for a key flip from bit 128 upward is 0, because round key 0 is the first 16 key bytes.
- `BitsView` is a general grid of bits in the BitsPane shape. Large cells show 1 or 0 as text. Small cells show only the fill and outline.
- `Avalanche` shows the Flip toggle, the Bit field with its steppers, the computed round 0 line and note, one small grid per round with its count out of 128, the enlarged 16 by 8 grid for the selected round, a table alternative, a polite announcement and the required copy.
- The final round count is checked in tests against `node:crypto` ECB ciphertexts for AES-128, AES-192 and AES-256 with input and key flips.

## Exact exports for later plans

**`app/engine/avalanche.ts`**
- `STATE_BITS` = 128
- `AvalancheFlip` = `{ target: "input" | "key"; bit: number }`
- `AvalancheRound` = `{ round: number; changed: Uint8Array (128 flags, 1 = changed); count: number }`
- `AvalancheResult` = `{ ok: true; rounds: readonly AvalancheRound[]; round0Changes: number } | { ok: false; error: string }`
- `flipBit(bytes: Uint8Array, bit: number): Uint8Array` (throws RangeError naming the bit)
- `avalancheRounds(key: Uint8Array, block: Uint8Array, flip: AvalancheFlip): AvalancheResult`

**`app/ui/views/BitsView.tsx`**
- `BitsView(props: BitsViewProps)`. Props:
  - `rows: number`
  - `cols: number`
  - `order?: "row" | "column"` (default `"row"`; index is `row * cols + col` for row, `row + rows * col` for column)
  - `cells: readonly (0 | 1 | null)[]` (length rows times cols; null is not yet computed)
  - `changed?: readonly boolean[]` (same length; when absent a cell is changed when it is 1)
  - `label: string` (the grid's accessible name)
  - `size?: "small" | "large"` (default `"large"`; small shows no text)
- `bitName(index, value, changed): string` (accessible name of one bit)
- Renders `role="grid"` with `role="row"` and `role="gridcell"` as the other grids do. It throws a RangeError when the cell count or the changed count does not match rows times cols.

**`app/algorithms/aes/ui/Avalanche.tsx`**
- `Avalanche(props: AvalancheProps)`. Props:
  - `cipherKey: Uint8Array` (16, 24 or 32 bytes)
  - `block: Uint8Array` (16 bytes)
  - `keySize: AesKeySize` (128, 192 or 256)
- Keeps its own state: flip target, bit, selected round and focused round. Mount it inside a section; it has no props for the page.

## Task Commits

1. **Engine helper and its tests:** `d66060e` (feat(02-13): avalanche engine helper for per-round changed bits)
2. **Shared bit grid:** `f77c2c6` (feat(02-13): shared bit grid view for avalanche and bit pictures)
3. **Flip one bit panel and its tests:** `db00f2f` (feat(02-13): flip one bit panel with per-round changed-bit grids)

## Files Created/Modified

- `app/engine/avalanche.ts`: flipBit, avalancheRounds, AvalancheFlip, AvalancheRound, AvalancheResult, STATE_BITS
- `app/ui/views/BitsView.tsx`: BitsView, BitsViewProps, bitName
- `app/algorithms/aes/ui/Avalanche.tsx`: Avalanche, AvalancheProps
- `tests/engine/aes/avalanche.test.ts`: 34 engine tests
- `tests/ui/aes/avalanche.test.tsx`: 7 browser tests

## Decisions Made

- **Round state.** Round r is the `after` of the last step whose round field is r. That is ark0 for round 0, ark for rounds 1 to Nr-1 and ark-last for round Nr. The state after round Nr is the ciphertext, which lets the tests check that count against node:crypto.
- **Error value, not a throw.** The plan's truths say an out-of-range flip returns an error value and changes nothing. So `avalancheRounds` returns `{ ok: false, error }` for a bad bit, a bad key length or a bad block length, and computes nothing. `flipBit` still throws a RangeError, since a caller that passes a bad bit has a bug. This changes the `AvalancheResult` shape named in the plan's Task 1 action, from a plain object to the union above.
- **Key bit range.** The key flip range is 0 to keySize minus 1, which gives 127, 191 or 255 as the UI spec says.
- **Clamping instead of rejecting.** The Bit field has min and max, and Base UI 1.9.0 clamps a direct entry to the range when the field commits. A value past the range therefore becomes 127 (input) or the key limit, and the state never holds an out-of-range bit. The component also clamps before it calls the engine.
- **Announcement round.** The announcement reads `after round {r}` with r set to the selected round, as the UI spec template says. At the default selection of round 0 it is the plan's literal "after round 0" sentence.
- **Round selectors.** The small round grids are `role="gridcell"` elements in one roving row, not `<button>` elements, because the shared hook sets the cell role. Enter and Space select the round the arrows are on, and a click selects too. Each gridcell is named "Round r: n of 128 bits changed.", and its picture is `aria-hidden`.
- **Prop name.** The cipher key prop is `cipherKey`, because React reserves `key`.

## Deviations from Plan

### Auto-fixed Issues

None in the code paths. One interpretation was needed (see the announcement round above).

### Deviations that need a decision

**1. [Scope, stylesheet not in files_modified] The visual spec is not implemented.**
- **Found during:** Task 2 and Task 3.
- **Issue:** The plan lists only `BitsView.tsx` as a file to change, and it says "class names only". The UI spec sizes cannot be met with the existing shared classes: `tape__cell` is 36 px, not the 8 px small cell and the 16 px enlarged cell the spec gives. The 250 ms fill transition is not set either: `tape__cell` transitions background-color over 200 ms. The phone reflow and the table that is collapsed on desktop and shown on phone are also not done. The panel and the bit grids have class names but no styling.
- **What was done instead:** `BitsView` and `Avalanche` reuse the existing `tape__cells`, `tape--state` and `tape__cell` classes from `player.css`, which `BitsView` imports as `StateGrid` does. Unchanged bits use `tape__cell--pending` to drop the fill and keep the dotted outline. The class also sets muted text colour, so the unchanged "0" uses `--text-3`. Its contrast is not checked here.
- **Fix needed:** A stylesheet entry for the bit sizes (8 px small, 16 px enlarged with a 4 px gap), a 250 ms fill transition that the reduced-motion rule sets to 0, and a phone layout. This needs `player.css` or a new stylesheet, which is outside this plan's files_modified. I did not add one, so this needs a decision from the orchestrator.
- **Commit:** not applicable (no styling change).

**2. [Rule 4 check, not triggered] The Avalanche panel is not placed in the page.**
- The UI spec puts the panel in How it works, below the key schedule. The page file is not in files_modified, so placement is left for the page plan. `Avalanche` takes its three props and renders on its own.

**3. [Table] Closed by default.**
- The table alternative is a `<details>` element, closed by default. It stays in the DOM, so the tests and the screen-reader table are present. The phone "shown" behaviour depends on the styling in item 1.

**4. [Dependency versions] Installed versions differ from the plan's notes.**
- The package.json pins @base-ui/react at 1.9.0, not the 1.10.0 named in the plan notes. The plan did not ask for an install, so none was run. The NumberField and ToggleGroup APIs used here exist in 1.9.0.

## Issues Encountered

- `npm ci --prefer-offline` ran once in the worktree (exit 0, 0 vulnerabilities). No package was installed or upgraded.
- Lint reports warnings in the new files, not errors: `jsx-a11y(prefer-tag-over-role)` for the `role="row"` and `role="gridcell"` markup, a `click-events-have-key-events` warning on the gridcell click, and a `prefer-tag-over-role` warning for the status region. The existing `StateGrid` has the same role-based markup warnings. No lint rule was disabled.

## Test Results

- `npx vitest run --project engine tests/engine/aes/avalanche.test.ts`: 34 passed, 0 failed.
  - Input flip at every bit 0 to 127: round 0 changes 1 bit.
  - Key flip at bit 127 (AES-128 and AES-256) and at bit 127 with a 24-byte key: 1 bit.
  - Key flip at bit 128 and 191 (AES-192) and at 255 (AES-256): 0 bits.
  - Final round count matches node:crypto for 12 input and key cases across the three key sizes.
  - Round count is Nr plus 1 for each key size. Invalid flips return ok false and leave the inputs unchanged.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/avalanche.test.tsx`: 7 passed, 0 failed (default input flip, polite region text, key flip at bit 128 with a 24-byte key, caption and limit sentence, table of 11 rows for AES-128, 11 round selectors with counts, bit field clamped to 127).
- `npm run typecheck`: exit 0 (both tsconfig files).
- `npm run lint`: exit 0, warnings only in the new and existing files (see Issues Encountered).
- `npx prettier --check` on the five new files: all formatted.

Not run: the full ui project and Playwright e2e. The engine and ui test files that matter were run, and no existing shared file was changed, so the Vigenère regression tests were not needed.

## Next Phase Readiness

- Plan 26 can reuse `BitsView` for the AddRoundKey bit picture. Pass `rows`, `cols`, `cells` and `label`, and set `order` to `"column"` if its cells follow the AES state layout.
- The stylesheet gap in deviation 1 must be closed before the phone and visual checks in the UI spec can pass.

## Known Stubs

None. Every value shown comes from the engine result.

## Threat Flags

None. The panel makes no network request and stores no state in the URL or storage.

## Self-Check: PASSED

- Created files exist in the worktree: `app/engine/avalanche.ts`, `app/ui/views/BitsView.tsx`, `app/algorithms/aes/ui/Avalanche.tsx`, `tests/engine/aes/avalanche.test.ts`, `tests/ui/aes/avalanche.test.tsx`.
- Commits `d66060e`, `f77c2c6` and `db00f2f` are ancestors of HEAD. The count from the expected base is 3.
- STATE.md and ROADMAP.md were not changed.
