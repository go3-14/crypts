---
phase: 04-remaining-classical-ciphers
plan: 29
subsystem: ui
tags: [hill, known-plaintext, brute-force, attack, classical-ciphers]

# Dependency graph
requires:
  - phase: 04-remaining-classical-ciphers
    provides: Hill engine (04-03), Hill examples and known-plaintext wrapper (04-12), StateGrid (04-02)
provides:
  - KnownPlaintextPanel: 2 by 2 and 3 by 3 known-plaintext solve with success, refusal and empty states
  - BruteForceNote: text-only key-space sizes, computed from 26
  - HILL_3_PREFILL_INDEXES and HILL_3_PREFILL_DETERMINANT, and findHill3Prefill, the recorded 3 by 3 prefill search
  - HILL_3_EXAMPLE_KEY in examples.ts (the UI-SPEC 3 by 3 key)
affects: [hill-page]

# Metrics
status: complete

requirements-completed: []
---

# Phase 04: Remaining classical ciphers, plan 29 Summary

**Hill known-plaintext solve for 2 by 2 and 3 by 3 keys, with the check against the text and the refusal for blocks with no inverse, plus a text-only note on the key-space sizes**

## Accomplishments
- The 2 by 2 prefill (IT, RU and their ciphertext DH, HE) solves to [[3, 3], [2, 5]]. The check reads "150 of 150 blocks match."
- Blocks AA and AB give "...its determinant 0 shares the factor 26 with 26. Choose other blocks."
- The 3 by 3 prefill is blocks 1, 2 and 3 (ITI, SAT, RUT), with determinant 25 and ciphertext SUF, XIV, DDD under the UI-SPEC key. It solves to [[6, 24, 1], [13, 16, 10], [20, 17, 15]].
- The brute-force note computes 26 to the power 4 as 456,976 and 26 to the power 9 as about 5.4 trillion. It holds no typed number.
- `tests/ui/hill-breaks.test.tsx`: 7 cases, all pass.

## Deviations from Plan

**1. [Rule 1 - Plan figure] The check reads 150 of 150, not 151 of 151.** The shared passage has 300 letters, so 150 blocks (plan 04-12, deviation 1).

**2. The 3 by 3 prefill search is the first group in lexical order of block numbers.** The search is `findHill3Prefill`, and the recorded result (1, 2, 3; determinant 25) is checked by a test.

**3. Brute-force wording follows UI-SPEC.** The plan's shorter sentences are replaced by the UI-SPEC text, which governs copy.

**4. Results clear on any edit.** Changing a block clears the result, so a result never describes blocks no longer on screen (the CR-02 rule).

**5. The 2 by 2 check uses the working key, and the 3 by 3 check uses the UI-SPEC key.** The solved key is checked against the text's ciphertext under the example key of the same size. A solved key that cannot encrypt counts 0 matches. This is an edge case the plan does not cover.

## Notes for the page (04-40)
- The panel prefills once per mount, so the page must key it by size. A change of size needs a remount.
- The root element carries `id="demo-known-plaintext"`. The page owns the intro line and the attack map rows.
- The brute-force note is a separate component, so the page places it.

## Gaps
- Light-mode and desktop captures of the refusal and the note were not looked at. The phone captures listed below were.

## Screenshots looked at
- Light, phone 320px: `light-phone-2x2-found.png` (solved key and check line).
- Dark, phone 320px: `dark-phone-2x2-refused.png` (refusal in danger red), `dark-phone-3x3-note.png` (3 by 3 prefill and the computed note).

Shots are in `/tmp/claude-1000/s/499901115786/scratchpad/shots/`, not committed.

## Self-Check: PASSED
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/hill-breaks.test.tsx` : 0 (7 passed)
- `npm run typecheck` : 0
