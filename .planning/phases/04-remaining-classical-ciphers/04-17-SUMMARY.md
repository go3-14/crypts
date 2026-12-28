---
phase: 04-remaining-classical-ciphers
plan: 17
subsystem: algorithms
tags: [enigma, rotors, double-stepping, k-form, trace, share, practice]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: app/engine/enigma.ts (plan 06)
provides:
  - Enigma manifest, listing, working and double-step examples
  - k form parser and formatter (the only path from a link to settings)
  - Practice passage (chapter 35, 501 letters) with hidden settings
  - Enigma trace with a 3 by 26 wiring grid and a signal path tape
  - Share payload builder and reader
  - Attack map rows for crib dragging and the staged search
affects: [enigma page (plan 30), crib panel (plan 37), staged search (plan 38), break source (plan 42)]

key-files:
  created:
    - app/algorithms/enigma/manifest.ts
    - app/algorithms/enigma/listing.ts
    - app/algorithms/enigma/examples.ts
    - app/algorithms/enigma/keyForm.ts
    - app/algorithms/enigma/practice.ts
    - app/algorithms/enigma/attack-rows.ts
    - app/algorithms/enigma/trace.ts
    - app/algorithms/enigma/share.ts
    - tests/engine/enigma-foundation.test.ts
  modified: []

key-decisions:
  - "The k form is split on / and each group is trimmed, so a trailing slash for an empty plugboard round-trips"
  - "The trace is built for every letter of the message (up to the player limit), one step per signal stage, with shared history tapes; the signal and out tapes use filled"
  - "The trace is encrypt only: the Enigma is its own inverse"
  - "ENIGMA_PRACTICE holds the hidden plaintext for tests; enigmaPracticeView builds the default view from three fields only"

patterns-established:
  - "Practice data: a stored ciphertext literal checked against enigmaEncrypt in tests, hidden fields kept out of the view by an explicit constructor"

requirements-completed: []

duration: 25min
completed: 2026-12-28
status: complete
---

# Phase 4 Plan 17: Enigma page data Summary

**Enigma page data: k form parser that refuses malformed links, a 501-letter hidden-settings practice text, and a per-stage signal trace that passes the frozen checker**

## What was built

- `keyForm.ts`: `formatEnigmaKeyForm` and `parseEnigmaKeyForm`. Parsing is delegated to `validateEnigmaSettings`, so every refusal carries the engine's reason. Input over 120 characters is refused as `too-long`.
- `practice.ts`: `ENIGMA_PRACTICE` (ciphertext, hidden settings, `hiddenSettingsForm`, test-only `hiddenPlaintext`) and `enigmaPracticeView()`, which returns only `ciphertext`, `letters` and `source`.
- `examples.ts`: `ENIGMA_WORKING_TEXT` (302 letters), `ENIGMA_WORKING_SETTINGS`, `ENIGMA_WORKING_CIPHERTEXT`, `ENIGMA_DOUBLE_STEP`.
- `trace.ts`: `buildEnigmaTrace({ text, settings })`. Panes `in`, `wiring` (grid 3 by 26), `signal` (9 cells per letter, `filled`) and `out`.
- `share.ts`: `buildEnigmaPayload` and `applyEnigmaPayload`.
- `attack-rows.ts`: `ENIGMA_ATTACK_ROWS`, ids `crib-dragging` and `staged-search`.
- `manifest.ts` and `listing.ts` (`ENIGMA_LINE_IDS`, `ENIGMA_STAGE_LINE`).

## Verification

- `tests/engine/enigma-foundation.test.ts`: 28 tests, all passing. `traceViolations` returns zero for the working example.

## Deviations

- **Working window (gap against UI-SPEC):** the plan sets the working window to ADU. UI-SPEC "Enigma page" says window AAA. I followed the plan. The page owner must confirm which value ships.
- **Working text length:** `CAESAR_EXAMPLE` is 300 letters and ends at "daughte". The working text here is cut at the end of "daughters", which is 302 letters, as the plan and UI-SPEC state.
- **Share payload keys:** the frozen codec requires `v`, `m`, `s` and `f`. The tests check that the content lives in `a`, `i` and `k`, and that no other key appears.
- **Typography:** the practice passage and working text use ASCII. Curly quotes and dashes from the book are replaced.
- **Attack row copy:** UI-SPEC gives id, technique, cause, feasibility and demo for these rows only. The needs, exploits, result and complexity texts, and the two Collapsible note bodies in `manifest.ts`, were written here in plain English. They need copy review.

## Gaps

- The trace has no window pane. The window moves only in the step notes, so plan 30 may add a window tape if the page needs it.
