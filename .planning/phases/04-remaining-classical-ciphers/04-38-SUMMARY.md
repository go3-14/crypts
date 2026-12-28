---
phase: 04-remaining-classical-ciphers
plan: 38
subsystem: ui
tags: [enigma, staged-search, plugboard, replay, reliability, timing, attack-runner]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: staged search job enigma/staged-search and climb (plan 16), measured rates (plan 20), shared attack UI (plan 51)
provides:
  - StagedSearchPanel: intro, plugboard cap field, reliability note, run through AttackRunner, stage 1 and stage 2 panels, check, replay and limits
  - enigma/staged-search takes an optional cap (0 to 4) and returns the replay of the best restart and every restart's score
  - app/algorithms/enigma/timing.json (provisional, from one browser worker at 300 letters)
  - stagedFourPairsReading, shortestFourPairsLength and longestPairRow in app/algorithms/enigma/reliability.ts
affects: [enigma page (plan 42), enigma publish (plan 47)]

key-files:
  created:
    - app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx
    - app/algorithms/enigma/ui/breaks/StagedSearchPanel.css
    - app/algorithms/enigma/ui/breaks/StageTables.tsx
    - app/algorithms/enigma/ui/breaks/stagedView.ts
    - app/algorithms/enigma/ui/breaks/stageSnapshot.ts
    - app/algorithms/enigma/attacks/quadgramTable.ts
    - app/algorithms/enigma/timing.json
    - tests/ui/enigma-search-ui.test.tsx
    - tests/engine/enigma-stage-replay.test.ts
  modified:
    - app/algorithms/enigma/attacks/stageSearch.ts
    - app/engine/enigma-search.ts
    - app/algorithms/enigma/reliability.ts
    - app/ui/attacks/AttackRunner.tsx

requirements-completed: []

actuals:
  tokens: 14318
  tasks: 3
  commits: 1

status: complete
---

# Phase 4 Plan 38: Enigma staged search panel Summary

**Staged ciphertext-only search panel for the Enigma break: each stage shows its own result, the plugboard cap is 0 to 4, the check reveals the practice settings only on a match, and every limit number comes from the committed reliability and timing files.**

## What was built

- `StagedSearchPanel.tsx` (`#demo-staged-search`): intro, the "Plugboard pairs to try" field (0 to 4, default 4) with the fixed rings text, the reliability note above Run, Run through `AttackRunner` with the registry key `enigma/staged-search`, the stage 1 and stage 2 panels, the decrypt preview line, "Check the top settings", the replay and the Limits panel (open after a run, always in the DOM).
- `stagedView.ts`: the copy that takes numbers, the check (`matchesPractice`), the curve builder, the preview and the limit sentences. No DOM, so the tests read the strings the page shows.
- `StageTables.tsx`: stage 1 top 10 table (rank, rotors, window, score, preview).
- `enigma-search.ts`: `climbRestart` takes an optional observer that sees the start board and each accepted board. The result is unchanged with or without it.
- `stageSearch.ts`: optional `cap`, and the result gains `replay` (boards of the best restart) and `restarts` (score of every restart). The finished curve is drawn from `restarts`.
- `timing.json`: stage 1 build 935 ms and search 1476 ms (medians of three runs), stage 2 median 4105 ms and max 4144 ms at 300 letters, in one headless Chromium worker. Marked `provisional`.
- `AttackRunner.tsx`: optional `runLabel`, `cancelledText`, `stoppedText`, `emptyTitle`, and `title={null}`. Defaults are unchanged.

## Verification

- `npm run typecheck`: exit 0.
- `npx vitest run --project ui tests/ui/enigma-search-ui.test.tsx tests/ui/enigma-crib-ui.test.tsx tests/ui/attack-runner.test.tsx`: 51 of 51 passing. The real-run test uses the worker on the 501-letter practice text.
- `npx vitest run --project engine tests/engine/enigma-stage-replay.test.ts tests/engine/enigma-search.test.ts tests/engine/enigma-crib.test.ts`: 23 of 23 passing.
- `prettier --write` and `oxlint --type-aware` on the touched files: lint exit 0, one warning kept (the worker-event effect that collects restarts).

## Deviations

- **Replay copy:** "Each accepted swap raised the score." ships. The climb also adds and removes pairs, not only swaps. Every accepted board raises the score by more than 1e-9, and the engine test checks that on a real run.
- **Reliability below 300 letters:** UI-SPEC says "below 300 letters: not measured". The file has rows at 100 and 200 letters (3 of 20, 17 of 20), so the note reads them. Lengths below 100 give the not-measured sentence with 100 as the shortest length. Between rows the note reads the lower measured row, through the shared `lookupReliability`.
- **Random rings sentence:** UI-SPEC says "3 restarts". The file records 20 restarts for every row, so the sentence reads 20.
- **Stage 2 seconds:** the must-have asks for the stage 2 time, which the UI-SPEC copy does not have. One added sentence reads it from `timing.json`.
- **New copy not in UI-SPEC:** "Enter a whole number from 0 to 4." (invalid cap), the curve labels "Score by restart", "Restarts run" and "Candidate", the "Limits" heading, and "The practice key is ..." after a reveal.
- **Stage 1 table:** `RankedTable` draws a "Use this key" button in every row, which does not apply here, so a plain table with the ranked-table classes is used.
- **Progress bar:** the job counts 60 orders and then 20 candidates, so the bar spans both stages. Stage 2 moves by candidate, not restart.
- **Timing:** the browser worker takes about 6.5 seconds for the whole search at 300 letters (stage 1 about 2.4 s, stage 2 about 4.1 s). The enigma-notes say about 12 seconds; the 11,840 ms in `reliability.json` is the Node trial median from plan 04-20, not a browser time. The panel shows the browser figures from `timing.json`.

## Gaps

- The timing is provisional until plan 04-24 writes the file again.
- Screenshots of the panel are taken with the page in plan 04-42 (light and dark at 1280 and 320 px).
- The page wires the break source, the give-up control and the practice text (plan 04-42).
