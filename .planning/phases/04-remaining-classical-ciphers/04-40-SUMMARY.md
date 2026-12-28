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

## After review

1. **Two frames in the matrix picture.** Each matrix column has one frame now. The state grid draws no frame of its own in this picture, and the key frame keeps the danger border when the key has no inverse (test in `tests/ui/hill-review.test.tsx`).
2. **Key label.** The key matrix has a "Key" label above it, like Block and Result, and the three column tops line up.
3. **320px wrap.** Cells are 40px, so Key, Block and Result share one row for a 3 by 3 key at 320px.
4. **Example button.** "Load the 3 by 3 example" keeps its own width instead of stretching across the page (`hill-page__load-example`).
5. **Solve button.** "Solve the key" uses the shared secondary attack button (`attack-btn attack-btn--secondary`). Its pill shape is gone, and its radius is checked in the test.
6. **Block field spacing.** The block field groups are 16px apart on a phone (`.hill-breaks__pair`).
7. **Exploits superscript.** "K = C P-1" sets the -1 as a real superscript. `exploitsParts` on the attack row carries the parts, and `AttackMap` renders them with the same helper as the complexity column (tests in `tests/engine/hill-review.test.ts` and `tests/ui/hill-review.test.tsx`).
8. **Demo column.** The solve row shows "Live, below" and the brute-force row shows "Text only", from the legend, so the page-specific notes are removed.
9. **Listing marks.** Row 1 of a block marks only the read and multiply lines. The output line is marked on the last row of the block, when the block's letters are output (`tests/engine/hill-review.test.ts`).
10. **Change picture.** The caption says "This picture uses the 2 by 2 working key.", because the picture always uses that key.
11. **Key found.** The key is written row by row, "Key found: 3 3; 2 5.", instead of as a raw array (`tests/ui/hill-breaks.test.tsx`).

UI-SPEC section 4 (Hill) is updated for the label, frame, button, caption and key-format changes.

## After review, part A (review-A.md, A-07 to A-21 for Hill)

- A-07 fixed: a solved key with no inverse is refused (`cannot-solve`, with `side: "ciphertext"`), not announced. Engine tests and a UI test show the ciphertext-specific sentence.
- A-08 fixed: "two blocks for a 2 by 2 key, three for a 3 by 3 key" in the intro and the attack row (UI-SPEC updated).
- A-12 fixed: the catalogue lookup is optional like Enigma's, with a test that the hill entry exists.
- A-13 fixed: the count reads "The key agrees with the working example on N of M blocks." (UI-SPEC updated).
- A-15 fixed: Load the 3 by 3 example asks first through the replace dialog. The existing 3 by 3 flow test confirms the dialog.
- A-18 fixed: a negative or large expansion says its residue, "= -13, which is 13 mod 26".
- A-20 fixed: unused HILL_3_EXAMPLE_OUTPUT and HILL_WORKING_OUTPUT removed. `hill/brute-force-keys` kept: the registry test uses it.
- A-21 fixed for mod26 and letter parsing: the engine exports mod26 and letterIndexes; the picture and panel use them. The thousands-grouping helper is still repeated (across nine pages, not only Hill), so it was not merged.
Checks: typecheck, lint, engine project, Hill UI files passed. Hill at 1280 dark and 320 light looked at in a temporary build.
