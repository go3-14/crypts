---
phase: 04-remaining-classical-ciphers
plan: 35
subsystem: ui
tags: [playfair, attack, square-search, quadgram, reliability, timing]

requires:
  - phase: 04-11
    provides: PlayfairAnneal search in app/engine/playfair-search.ts
  - phase: 04-19
    provides: reliability.json measured rates per length and scorer
provides:
  - Square search panel on the Playfair page with scorer choice, budget line, reliability note
  - Search log of best squares, thinned score curve and replay, capped and reported
  - usuallyWorksFrom and measuredLengthAtOrBelow reliability helpers
  - Provisional timing.json with measured times per length and scorer
affects: [04-41, 04-24]

status: complete
---

# Phase 4 Plan 35: Playfair square search panel Summary

**Square search panel with a fixed iteration budget, a ranked list of found squares, and a checkable best square**

## Performance

- **Tasks:** see plan
- **Files modified:** 14 (plus new panel, timing, quadgram table files)

## Accomplishments

- The search engine reports each new best square through an optional listener; the attack job keeps at most 200 bests and a score curve of at most 500 points, and says when the log was cut.
- The panel runs the quadgram search by default and the letter-pair search on request, reads the budget and reliability from files, and states the length from which the search usually recovers the square.
- Cancel keeps the best square so far and says it is partial.
- The check compares the decryption of the ciphertext under the best square with the decryption under the practice key. The keyword is shown only after a match.

## Decisions Made

- The budget is a fixed iteration count per length (2,000,000,000 letter iterations divided by the length), so results do not depend on the machine.
- Reliability rows use the largest measured length at or below the text length; below 100 letters the note says the rate is not measured.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Timing measured on the page thread, not in a worker**
- **Found during:** timing.json task
- **Issue:** A worker-based timing run stalled silently in the browser test harness.
- **Fix:** Timed the same search job on the main thread in headless Chromium, three trials per cell. The file is marked provisional, and plan 04-24 replaces it.
- **Impact:** The budget line says "in the measured browser" and no longer says "on one worker".

**2. Note: 100-letter quadgram maximum above target**
- The measured maximum at 100 letters with quadgram scoring is 19.4 s, above the 15 s target and below the 20 s hard limit. The budget was not lowered; the rule belongs to plan 04-24 and is not applied here.

## Deferred Issues

- The page does not use the StateGrid "intermediate" role; the best square cells use the key role.
- Timing is provisional until plan 04-24 re-measures in a worker.

## Self-Check: PASSED
