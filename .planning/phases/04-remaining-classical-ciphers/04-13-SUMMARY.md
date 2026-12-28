---
phase: 04-remaining-classical-ciphers
plan: 13
subsystem: algorithms
tags: [rail-fence, transposition, trace, quadgrams, brute-force, typescript, vitest]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: rail fence engine (railGrid, railEncrypt, railDecrypt, RAIL_MIN, RAIL_MAX) from plan 04-04
provides:
  - Rail fence manifest, listing, working example, practice data with the hidden count, encrypt trace, share payload, brute-force ranking and attack row
affects: [rail-fence page (04-43), rail visuals (04-30), attack index]

tech-stack:
  added: []
  patterns:
    - "Hidden practice count: the default view is a function with no hiddenRails field; only RAIL_PRACTICE carries it"
    - "Ranking takes a ScoreFn from loadQuadgrams, so the caller loads the table and the module stays pure"

key-files:
  created:
    - app/algorithms/rail-fence/manifest.ts
    - app/algorithms/rail-fence/listing.ts
    - app/algorithms/rail-fence/examples.ts
    - app/algorithms/rail-fence/practice.ts
    - app/algorithms/rail-fence/trace.ts
    - app/algorithms/rail-fence/share.ts
    - app/algorithms/rail-fence/attack-rows.ts
    - app/algorithms/rail-fence/attacks/bruteForceRails.ts
    - tests/engine/rail-foundation.test.ts
  modified: []

key-decisions:
  - "Practice passage: chapter 3 from 'Miss Bingley, declined being introduced', cut at the end of the word that reaches 104 letters. It gives exactly 104 letters. The hidden count is 4, as the plan says."
  - "Trace: one start step, one step per letter placed on its rail, one step per output letter read. Grid is row-major with rowLabels 'Rail 1' to 'Rail n'. Only grid and tape panes."
  - "Empty text gives a zero-step trace, because a grid with no column fails the trace checker (rows and cols must be positive)."
  - "rankRails(ciphertext, score) takes the ScoreFn from loadQuadgrams and runs on the main thread. Ties keep the smaller count first."
  - "Share payload: a 'rail', m, s, i (text as typed, in either mode, as affine does), f 'text', k the count as a digit string, sec when set."

patterns-established:
  - "railPracticeDefaultView() is what a page may render before the break; RAIL_PRACTICE is read only for the ranking or a give-up"

requirements-completed: []

status: complete
---

# Phase 4 Plan 13: Rail fence data, zigzag trace, share payload and brute-force ranking

**Rail fence page data: a zigzag trace on grid and tape panes, a 104-letter practice text with its count hidden, and a quadgram ranking over counts 2 to 10 that keeps letter counts.**

## Built

- `manifest.ts`: `RAIL_MANIFEST` (slug `rail-fence`, the UI-SPEC summary sentence, facts, attacks). `notes` is empty.
- `listing.ts`: `RAIL_LISTING_ID`, `RAIL_LISTING_LINES` (ids check, loop, place, read, emit).
- `examples.ts`: `RAIL_WORKED_TEXT` (WEAREDISCOVEREDFLEEATONCE), `RAIL_WORKED_RAILS` (3), `RAIL_EXAMPLE`, `RAIL_EXAMPLES`.
- `practice.ts`: `RAIL_PRACTICE` (ciphertext literal, `letters` 104, `hiddenRails` 4), `RAIL_PRACTICE_PASSAGE`, `RAIL_PRACTICE_SOURCE`, `railPracticeDefaultView()` (no count).
- `trace.ts`: `buildRailTrace({ text, rails })`, encrypt only.
- `share.ts`: `RAIL_SHARE_TEXT_LIMIT` (2000), `buildRailPayload`, `applyRailPayload` (refuses counts outside 2 to 10).
- `attacks/bruteForceRails.ts`: `rankRails(ciphertext, score)` returns `{ rails, score, decrypt }[]`, best first.
- `attack-rows.ts`: `RAIL_ATTACK_ROWS` with one row, id `brute-force-rails`, technique `brute-force-keys`, demo `live-below`.

## Checks

- Practice ciphertext equals `railEncrypt(passage, 4)`, and the default view has no `hiddenRails`.
- Working example trace: zero `traceViolations`; grid 3 by 25; output WECRLTEERDSOEEFEAOCAIVDEN.
- Ranking puts 3 first on the working ciphertext; every candidate keeps the letter counts.
- Practice ranking puts the hidden count 4 first (test passes; rank 1).

## Deviations

- The plan asks for the manifest to carry name, family and four page sections. `AlgorithmManifest` has no such fields; name and family come from the catalogue entry, which stays `available: false`. The sections belong to the page (04-43).
- `facts.formulaDecrypt` is empty. UI-SPEC gives the formula in words only, with no decrypt formula.
- The two UI-SPEC notes ("Why the letters do not change", "Why the zigzag has empty cells") have titles but no body copy, so `notes` is empty. They belong to 04-43.
- Trace notes and listing wording are planner text. UI-SPEC gives no copy for them.
- `requirements-completed` is empty: TRAN-03 needs the page and the leak picture (04-30, 04-43).

## Gaps

- The page, the attack index entry and the catalogue flip are not done (plan 04-43).
- Engine and UI-lint checks run at the end of the track.
