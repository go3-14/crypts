---
phase: 04-remaining-classical-ciphers
plan: 40
subsystem: algorithms
tags: [hill, page, trace, matrix, known-plaintext, classical-ciphers]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Hill engine (04-03), Hill trace, examples, share and attacks (04-12), matrix, determinant and change pictures (04-28), known-plaintext and brute-force parts (04-29)
provides:
  - Hill page component at app/algorithms/hill/page.tsx (default export HillPage), still behind the catalogue flag
  - HILL_ATTACK_MAP (app/algorithms/hill/attack-map.ts) and hillPictureOf(step) (app/algorithms/hill/step-picture.ts)
  - HillKeyArea and KeyEntries (app/algorithms/hill/ui/HillKeyArea.tsx)
affects: [04-46 publish, hill-visuals]

key-files:
  created:
    - app/algorithms/hill/page.tsx
    - app/algorithms/hill/page.css
    - app/algorithms/hill/attack-map.ts
    - app/algorithms/hill/step-picture.ts
    - app/algorithms/hill/ui/HillKeyArea.tsx
    - app/algorithms/hill/ui/HillKeyArea.css
    - tests/ui/hill-page.test.tsx
    - tests/engine/hill-step-picture.test.ts
  modified:
    - app/algorithms/hill/trace.ts
    - app/algorithms/hill/ui/MatrixSteps.tsx
    - app/algorithms/hill/examples.ts
    - app/algorithms/hill/share.ts
    - tests/engine/hill-foundation.test.ts

decisions:
  - "The Hill trace has one step for the start, then one step per row of each block (ids enc/bN/rR). The picture follows the player step by step."
  - "MatrixSteps takes optional filled and activeRow. Absent, it draws the whole result, as the 04-28 static tests expect."
  - "The 3 by 3 example loads the text ACT with key GYBNQKURP, so the picture shows ACT becomes POH."
  - "The block field from the first draft is gone. The picture reads its block from the trace."

metrics:
  completed: 2026-12-28
status: complete
requirements-completed: []
---

# Phase 04: Remaining classical ciphers, plan 40 Summary

**Hill page: key matrix with 2 by 2 and 3 by 3 sizes, a step-driven matrix picture, refusal of keys with no inverse, known-plaintext solve and a text-only brute-force note**

## Accomplishments
- The page follows the UI-SPEC sections, copy and states. The catalogue flag stays off until plan 04-46.
- The picture follows the player: step 0 shows the key and an empty result (dots), each row step marks its key row and block and fills its letter, and the last row shows "IT becomes DH." (or "ACT becomes POH.").
- A key with no inverse keeps its entries, gets the danger frame, the explanation and "No output: the key has no inverse mod 26."
- Checked at 1280 and 320, light and dark, with no horizontal scroll and no console errors.

## Deviations
- Trace granularity changed from one step per block to one per row (04-12 foundation test updated).
- Decrypt mode has no step player or picture (the trace builder is encrypt-only). It shows the decrypted text line.
- Working text is 300 letters (04-12 deviation). The 3 by 3 example replaces the text with ACT.
- Copy "Decrypted text: ..." and the sub-headings "Known-plaintext solve" and "Brute force over 2 by 2 keys" are new.

## Gaps against UI-SPEC
- Solved-key result is plain bold text, not the recovered star.
- "Change one letter" cannot be changed by typing (04-28 component).
- No 320px viewport test; the 248px frame is checked by DOM width at the test viewport.
- Keyboard and screen-reader checks were not run with a real assistive technology.
- ChangeOneLetter.tsx keeps two jsx-a11y warnings from 04-28.
