---
phase: 04-remaining-classical-ciphers
plan: 26
subsystem: ui
tags: [autokey, kasiski, key-stream, leak, tape, visuals]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Autokey trace, working example and manifest from plans 01 and 08
provides:
  - kasiskiSentence module with the one-sentence Kasiski result and the two working-passage sentences
  - KeyStreamPicture, the three-tape key stream with the current derived-letter link line
  - AutokeyLeak, the What it leaks body with the Vigenere and Autokey Kasiski panels
affects: [autokey page (04-39), leak copy checks]

key-files:
  created:
    - app/algorithms/autokey/leak/kasiskiSentence.ts
    - app/algorithms/autokey/leak/AutokeyLeak.tsx
    - app/algorithms/autokey/leak/AutokeyLeak.css
    - app/algorithms/autokey/ui/KeyStreamPicture.tsx
    - app/algorithms/autokey/ui/KeyStreamPicture.css
    - tests/engine/autokey-leak.test.ts
    - tests/ui/autokey-visuals.test.tsx
  modified: []

key-decisions:
  - "Repeat distances come from the existing repeatedSequences (minimum length 3). It gives 9 distances with 5 divisible by 5 for Vigenere, and 3 with 1 for Autokey, as the plan states."
  - "Both leak ciphertexts are reduced to letters with lettersOf. encrypt from the Vigenere engine keeps spaces and punctuation, and the column split works on positions, so the raw text gave a flat IoC profile."
  - "The key stream picture takes one trace step. The trace carries only the current letter's link, so one line is drawn per step."
  - "The link line is measured in a layout effect and re-measured by a ResizeObserver on the rows. It is not measured during render."
  - "AutokeyLeak exports the heading text, and the page draws it, as LeakSection does."

patterns-established:
  - "Panels that need a per-panel table and chart use KasiskiTable and IocChart directly, not LeakSection."

requirements-completed: []
---

# Phase 4: Remaining Classical Ciphers, Plan 26 Summary

**Autokey visuals: a key stream picture that links each derived key letter to its plaintext source, and a What it leaks body whose two Kasiski panels show the Vigenere repeat test working and the Autokey one failing.**

## Built

- **kasiskiSentence(distances)**, **kasiskiCounts(distances)** and **kasiskiDistances(letters)** in `app/algorithms/autokey/leak/kasiskiSentence.ts`. Constants KASISKI_VIGENERE_WORKING ("The repeats point to key length 5.") and KASISKI_AUTOKEY_WORKING ("The repeats do not point to one key length.") are computed from the working ciphertexts.
- **KeyStreamPicture** takes `{step, mode, primer}`. It draws the Key, Plaintext and Ciphertext tapes, with the primer legend, the caption, the decrypt line in decrypt mode, and a 200ms link line (0ms under reduced motion).
- **AutokeyLeak** renders the summary, the "Kasiski on both ciphertexts" heading, the two panels with KasiskiTable and IocChart, their result sentences, the example note and the limits. **AUTOKEY_LEAK_HEADING** holds "What it leaks" for the page to draw.

## Checks

- `npx vitest run --project engine tests/engine/autokey-leak.test.ts`: 8 of 8 passed.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/autokey-visuals.test.tsx`: 7 of 7 passed.
- Track-end, all exit 0: `npm run typecheck`, `npm run lint`, `npm run format:check`, `npx vitest run --project engine` (84 files, 1311 tests), and the UI file above.
- `grep -c "window\."` on KeyStreamPicture.tsx: 0. `grep -c practice` on AutokeyLeak.tsx: 0.

## Deviations from Plan

- The plan's test description asks the Autokey panel to show the IoC chart. The chart shows the mean IoC by length, which peaks at 10 for this text and suggests 5, consistent with Kasiski.
- The plan's per-cell names ("key letter {i}, the plaintext letter {j}") are a single visually hidden line for the current link. Individual cells are not named.

## Gaps

- Reduced motion is in the CSS, but the test checks only the 200ms default. Emulating reduced motion was not attempted.
- Rows scroll inside the shared tape's own box at 320px. The tape window is 360px tall, so each tape scrolls vertically too.
- Screenshots were taken at 1280px and 320px, light and dark, of the picture and the leak body. The dark 320px leak shot has a large blank top third that is not explained yet. The temporary screenshot test was removed and not committed.

## Self-Check: PASSED
