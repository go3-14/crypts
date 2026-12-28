---
phase: 04-remaining-classical-ciphers
plan: 33
subsystem: ui
tags: [columnar-transposition, search, replay, reliability, react, vitest-browser]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar search (plan 04-15) and its measured reliability (plan 04-22)
provides:
  - ColumnSearchPanel, the width and order search panel with its reliability note, ranking, check and replay
  - columnarReliabilityAt and columnarReliabilityCopy, the length figures over widths 2 to 12
  - BestRestart and ClimbMove, the recorded accepted steps of the best climbed restart
affects: [04-44 columnar page]
status: complete
duration: 60min
completed: 2026-12-28
key-files:
  created:
    - app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel.tsx
    - app/algorithms/columnar-transposition/ui/breaks/ColumnSearchPanel.css
    - app/algorithms/columnar-transposition/measured-widths.ts
    - tests/ui/columnar-search.test.tsx
  modified:
    - app/algorithms/columnar-transposition/attacks/anagramSearch.ts
    - app/algorithms/columnar-transposition/reliability.ts
    - app/ui/attacks/AttackRunner.tsx
    - tests/engine/columnar-attack.test.ts
    - tests/trials/columnar.test.ts
key-decisions:
  - "The reliability note for a length adds the figures over widths 2 to 12, so it never names the hidden practice width. The band is the band of the weaker of the two rates."
  - "The climb records its accepted moves for the best restart. The log draws nothing from the generator, and the search output is identical to the output before the log (checked on the corpus and on the test passage)."
  - "The panel fetches the quadgram table once and passes it to the registry job, as the job's params require."
  - "AttackRunner gains two optional copy props, runLabel and emptyHeading, with their old defaults, so other pages are unchanged."
requirements-completed: []
---

# Phase 4 Plan 33: Columnar width and order search panel

**The width and order search panel runs the product search in the attack worker, shows the length reliability over every width, ranks the widths, checks the top one against the practice keyword, and replays the best climbed restart.**

## What was built

- `ColumnSearchPanel({ ciphertext, practiceKeyword })`: intro, reliability note above Run, shared runner with "Run the width and order search", RankedTable (Order as key numbers, Width as source column, Top row), result line, "Check the top width", limits sentence, and the replay.
- The check compares the top width and its order with the practice keyword. A match shows "Matches the practice key." and the keyword; a miss shows "This is not the practice key. The key stays hidden." and never the keyword.
- The replay steps through the best restart of the highest-scoring climbed width: step 0 is the start order, each later step is one recorded move or swap, and each step shows its score.
- The live container is the DemoAnchor `demo-anagram-columns`.

## Verification

- Engine: `anagramSearch` climb now records its moves. Pinned tests: the pinned result (order, score, visit count) and a replay of the best restart to the best order with the recorded scores.
- UI: 6 cases on the real search (copy, no key before a check, width-named check, miss, replay, 30-letter text note).
- Trials: 12 cases, including the length figures (220 texts at 200 letters).

## Deviations

- Copy not in UI-SPEC: the score note under the table, "The practice keyword is {K}." after a match, and the replay's "Width {w}, restart {r} of 30." note. Each is short and plain.
- Reliability is shown for the whole length, averaged over widths 2 to 12, instead of a per-width figure. The practice width must stay hidden.

## Gaps

- RankedTable always draws "Use this key" on each row. For this page that control does not belong; RankedTable has no prop to hide it yet.
- No Give up control here (plan 04-44 owns it).
- Screenshot review: light 1280 (before and after a run) and dark 320 (after a run). The replay block was not shot; it sits below the fold of the shots.
