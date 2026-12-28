---
phase: 04-remaining-classical-ciphers
plan: 28
subsystem: ui
tags: [hill, matrix, stategrid, katex, determinant, classical-ciphers]

# Dependency graph
requires:
  - phase: 04-remaining-classical-ciphers
    provides: Hill engine (04-03), StateGrid with rows and cols (04-02), Hill trace, examples and attacks (04-12)
provides:
  - MatrixSteps: key matrix, Block and Result columns and one step line with formula per output letter
  - DeterminantPanel: determinant sentences for a valid key and for a key with no inverse
  - ChangeOneLetter: the one-letter change picture for What it leaks, with computed caption
  - StateGrid valueFormat and noun props (AES defaults unchanged)
affects: [hill-page, hill-breaks]

# Metrics
status: complete

requirements-completed: []
---

# Phase 04: Remaining classical ciphers, plan 28 Summary

**Hill matrix, determinant and one-letter change pictures, with copy computed from the engine and a refusal state that gives no output**

## Accomplishments
- MatrixSteps shows the working example exactly as UI-SPEC: "Row 1: 3 × 8 + 3 × 19 = 81, and 81 mod 26 = 3, which is D.", "Row 2: ... which is H.", "IT becomes DH."
- DeterminantPanel gives the valid sentence for [[3, 3], [2, 5]] and the refusal sentence for [[2, 3], [2, 4]], with "No output: the key has no inverse mod 26." The panel only reads the key.
- ChangeOneLetter: "Add 13 to the first letter" moves IT to VT and DH to QH. The caption is computed, so it reads "moves from D to Q, and the second stays H, because 2 times 13 is 26, which is 0 mod 26." It holds whether or not the button is pressed.
- `tests/ui/hill-visuals.test.tsx`: 8 cases, all pass. `tests/ui/state-grid.test.tsx` still passes (5/5).

## Deviations from Plan

**1. [Rule 2 - Missing critical] StateGrid needed value formats.** StateGrid writes every value as two hex digits and names cells "byte". A Hill entry 3 would read "03". I added two optional props with the AES defaults: `valueFormat` (`hex` default, `decimal`, `letter`) and `noun` (`byte` default). AES output is unchanged, and the state-grid tests pass.

**2. [Rule 2] Key picture reads the output from the engine.** MatrixSteps imports `aes.css` for the StateGrid cell styles, as the StateGrid test does. Without it the grid has no styles.

**3. An invalid key shows no output.** With `invalid`, MatrixSteps keeps the key frame in danger, drops the Result column, the step lines and the result line. UI-SPEC says "No output", and the first draft printed "IT becomes VO."

**4. The changed word sits beside the letter, not in the cell.** A tag inside a 48px cell was clipped. The word now sits in a label column with one 48px row per output letter.

**5. The 3 by 3 frame width.** The plan's 248px figure does not match StateGrid geometry. At the phone cell size (48px) a 3 by 3 frame is 168px. The test checks it fits 288px.

## Gaps against UI-SPEC
- The 3 by 3 determinant sentence is new copy: "Determinant: {d} mod 26. The greatest common factor of {d} and 26 is 1, so the key has an inverse mod 26." UI-SPEC gives only the 2 by 2 sentences.
- "No output: the key has no inverse mod 26." sits under the determinant sentence, not on the frame.
- ChangeOneLetter takes a block and does not change letters by typing. The page (04-40) owns typing.
- The caption names the first two output letters only, so for a 3 by 3 key it does not describe the third row.
- Owned by 04-40, not here: the matrix NumberFields and the 3 by 3 example button.

## Screenshots looked at
- Light, phone 320px: `light-phone-matrix2.png` (working key, valid), `light-phone-change.png` (change picture with the changed label), `invalid-light-phone.png` (final invalid state: danger frame, refusal sentence, "No output", no result).
- Dark, phone 320px: `dark-phone-matrix3.png` (3 by 3 key, ACT becomes POH), `dark-phone-change.png`. `dark-phone-matrix-invalid.png` was looked at before the no-output gating (deviation 3), so it shows the old result line and is not the final state.
- Desktop 1280px light: `light-desk-matrix2.png` and `light-desk-change.png`.

Shots are in `/tmp/claude-1000/s/499901115786/scratchpad/shots/`, not committed.

## Self-Check: PASSED
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/hill-visuals.test.tsx` : 0 (8 passed)
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/state-grid.test.tsx` : 0 (5 passed)
- `npm run typecheck` : 0
