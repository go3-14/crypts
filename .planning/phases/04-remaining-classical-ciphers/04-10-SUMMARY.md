---
phase: 04-remaining-classical-ciphers
plan: 10
subsystem: ui
tags: [playfair, manifest, trace, practice, share, attack-map]

requires:
  - phase: 04-05
    provides: app/engine/playfair.ts (square, prepare, encrypt, decrypt, pair rule)
  - phase: 03
    provides: affine page shapes (manifest, examples, practice, share, attack map) and the trace envelope
provides:
  - app/algorithms/playfair/manifest.ts: PLAYFAIR_MANIFEST (slug playfair, facts, two notes, attack rows)
  - app/algorithms/playfair/examples.ts: working example (302 letters, keyword PLAYFAIR)
  - app/algorithms/playfair/practice.ts: PLAYFAIR_PRACTICE (603 letters, hiddenKeyword BRIGHTEN), playfairDefaultView, PLAYFAIR_TOO_SHORT_PRACTICE (100 letters)
  - app/algorithms/playfair/trace.ts: buildPlayfairTrace (grid square, plaintext and ciphertext tapes, links to the square cell)
  - app/algorithms/playfair/share.ts: buildPlayfairPayload and applyPlayfairPayload
  - app/algorithms/playfair/attack-rows.ts: PLAYFAIR_ATTACK_ROWS (quadgram-anneal, pair-scoring)
  - app/algorithms/playfair/listing.ts: PLAYFAIR_LISTING_ID and PLAYFAIR_ENCRYPT_LINES
affects: [04-34 (Playfair visuals), 04-35 (Playfair page), 04-11 (search reads the practice ciphertext)]

status: complete

key-files:
  created:
    - app/algorithms/playfair/manifest.ts
    - app/algorithms/playfair/listing.ts
    - app/algorithms/playfair/examples.ts
    - app/algorithms/playfair/practice.ts
    - app/algorithms/playfair/trace.ts
    - app/algorithms/playfair/share.ts
    - app/algorithms/playfair/attack-rows.ts
    - app/algorithms/playfair/attack-map.ts
    - tests/engine/playfair-foundation.test.ts
  modified: []

key-decisions:
  - "Practice keyword BRIGHTEN is stored in practice.ts as hiddenKeyword. The default view is built by playfairDefaultView, which has no hiddenKeyword field."
  - "The too-short break text is the first 100 letters cut after the 100th letter (exact count, so the label reads 100). Only its ciphertext ships, so no practice plaintext is exported."
  - "The chapter 43 passage keeps its letters exactly (603 letters, cut at a word end). The one typographic apostrophe is written as a plain apostrophe."
  - "The share keyword is letters and spaces only, up to KEY_MAX_LETTERS (64) letters. Anything else is refused as cannot-read."

patterns-established:
  - "The attack index globs */attack-map.ts for an export ending in _ATTACK_MAP, so a page with rows in another file re-exports them from attack-map.ts."

requirements-completed: []
---

# Phase 4 Plan 10: Playfair page data Summary

Manifest, examples, hidden practice text, trace, share builder and attack rows for the Playfair page, with the foundation tests.

## Deviations from Plan

- The plan says the BRIGHTEN square starts P E M B R L Y. The engine gives B R I G H T E N A C D F K L M O P Q S U V W X Y Z, and the code follows the engine. The keyword stays BRIGHTEN.
- attack-map.ts re-exports PLAYFAIR_ATTACK_ROWS as PLAYFAIR_ATTACK_MAP. The attack index only reads files named attack-map.ts. Autokey (plan 04-08, attack-rows.ts) has the same gap, which the orchestrator should check.
- The too-short example lives in practice.ts, not examples.ts, so that examples.ts never exports practice plaintext.

## Gaps and notes

- The trace is checked by traceViolations and by its ciphertext, not by a screenshot. There is no UI in this plan.
- The catalogue entry is unchanged and stays available: false.
- The trace tests cover the working example only. The practice trace is not built here.
- The manifest facts text is in words, as the UI-SPEC gives it. The page plan decides how the Overview shows it.

## Self-Check: PASSED
