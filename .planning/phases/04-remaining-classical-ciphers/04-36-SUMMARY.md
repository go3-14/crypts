---
phase: 04-remaining-classical-ciphers
plan: 36
subsystem: ui
tags: [enigma, signal-path, rotor-windows, double-step, facts, react, ui-test]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: enigmaPressKey and enigmaStepWindow (plan 06), Enigma trace and examples (plan 17), committed facts (plan 20)
provides:
  - SignalPath with the flat path, roles, header, caption and screen reader list
  - RotorWindows with the three named windows and notch marks
  - DoubleStepExample with the jump button and the press table
  - FivePresses with outputs and repeat sentence read from facts.json
affects: [Enigma page (plan 30), What it leaks (page section)]

key-files:
  created:
    - app/algorithms/enigma/ui/SignalPath.tsx
    - app/algorithms/enigma/ui/SignalPath.css
    - app/algorithms/enigma/ui/RotorWindows.tsx
    - app/algorithms/enigma/ui/RotorWindows.css
    - app/algorithms/enigma/ui/DoubleStepExample.tsx
    - app/algorithms/enigma/leak/FivePresses.tsx
    - app/algorithms/enigma/leak/FivePresses.css
    - tests/ui/enigma-visuals.test.tsx
  modified: []

key-decisions:
  - "SignalPath takes the engine steps for one press and an activeIndex, so the picture cannot drift from enigmaPressKey"
  - "DoubleStepExample takes one onShow callback with the jump (settings, message, mode, position). The page applies it"
  - "The repeat sentence in FivePresses reads facts.repeatOfA, a field the facts mode of plan 04-20 now writes from the engine"

patterns-established:
  - "Box roles on the signal path: plaintext (in), ciphertext (out), key (rotors and plugboard, plugboard dashed), intermediate (reflector)"

requirements-completed: []

status: complete
---

# Phase 4 Plan 36: Enigma visuals Summary

**Flat signal path, rotor windows, double step example and the five presses picture, each built from the engine's steps or the committed facts file**

## What was built

- `SignalPath.tsx`: Letter in, nine stage boxes and Letter out. Desktop: one row, forward line above, return line below. Phone (under 641px): one column, forward line down the left edge, dotted return line up it. Header `Letter {n} of {total}. {stage}.`, caption and a visually hidden ordered list in the must-have order.
- `RotorWindows.tsx`: three windows named Left, Middle and Right, window letter in mono 20px with no transition, notch letter with a triangle and the word notch. The group has the window name sentence as its label.
- `DoubleStepExample.tsx`: the Show the double step button, a three-row table whose windows come from `enigmaStepWindow`, and the closing sentence.
- `FivePresses.tsx`: row of five A (plaintext) and row of the five outputs (ciphertext), both from `facts.json`. Sentences and the limits sentence as in UI-SPEC.
- `tests/ui/enigma-visuals.test.tsx`: 12 cases, all passing.

## Verification

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/enigma-visuals.test.tsx`: 12 of 12 passing.
- `npm run typecheck`: exit 0.
- Copy grep: every owned UI-SPEC string is present in the source on one line. `BDZGO` does not appear in FivePresses.tsx.
- Screenshots (not committed; kept in the ignored `.vitest` folder): the four variants of the stacked components were checked, light and dark at 1280 and at 320px. The 320px light and dark views show one column with no horizontal scroll.

## Deviations

- **Repeat sentence source:** the sentence needs the first repeat of A, which the facts file did not hold. The facts mode of plan 04-20 now writes `repeatOfA` (letter B, presses 1 and 13) from the engine. Nothing is typed in the page.
- **Double step interface:** one `onShow` callback carries the settings, message, mode and position, instead of separate setters. The page applies the jump.
- **Press table:** rendered as a table with no header row, one sentence per row.
- **Arrows:** rotor boxes show a direction arrow (aria-hidden). The words forward and back appear only in the header and the list.

## Gaps

- The Next and Previous letter buttons, the window fields and More settings (plan 04-42), and the About the checks sentence (plan 04-42) are not in this plan.
- Not mounted on the page yet; the Enigma page (plan 04-30) composes these components.
