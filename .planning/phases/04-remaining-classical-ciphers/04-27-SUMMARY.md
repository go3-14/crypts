---
phase: 04-remaining-classical-ciphers
plan: 27
subsystem: ui
tags: [autokey, attacks, primer-hill-climb, probable-word, per-chain, reliability, replay]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Autokey attacks from plan 09, measured reliability from plan 18, AttackRunner and ReplayPanel from plan 51
provides:
  - PrimerClimbPanel, ProbableWordPanel and PerChainPanel for How it breaks, with ids demo-primer-hill-climb, demo-probable-word and demo-per-chain
  - AutokeyLimits, the limits paragraph under the three attacks
  - Replay log of the best restart in the primer climb result (steps capped at 200)
  - Default-run trials on the practice text (SISTER ranked first; MYDEARLIZZY at primer 6 fixes SISTER)
affects: [autokey page (04-39)]

key-files:
  created:
    - app/algorithms/autokey/ui/breaks/PrimerClimbPanel.tsx
    - app/algorithms/autokey/ui/breaks/ProbableWordPanel.tsx
    - app/algorithms/autokey/ui/breaks/PerChainPanel.tsx
    - app/algorithms/autokey/ui/breaks/shared.ts
    - app/algorithms/autokey/ui/breaks/AutokeyBreaks.css
    - tests/ui/autokey-breaks.test.tsx
  modified:
    - app/algorithms/autokey/attacks/primerHillClimb.ts
    - app/ui/attacks/AttackRunner.tsx
    - tests/trials/autokey.test.ts

key-decisions:
  - "The panels take the ciphertext and the practice primer as props. The practice primer is used only by the check and is never rendered before a matching check."
  - "The climb records each accepted letter change of the best restart. The random draws are unchanged, so the committed rates from plan 18 still apply."
  - "The primer climb has its own ranked table. RankedTable always draws a Use this key action and a substitution footer, which the UI-SPEC table does not have."
  - "AttackRunner takes three optional props (runLabel, modeLabel, emptyHeading). Defaults keep every existing page unchanged."
  - "The quadgram table is fetched by the panel in an effect and passed to the climb job, because the generic attack worker cannot fetch it synchronously."
  - "The probable word reliability note says Not measured for any word that does not fix the whole primer: the file measures only the first 11 letters of each sample."

patterns-established:
  - "Break panels read reliability through reliabilityFor and show band words from BAND_WORDS only."

requirements-completed: []

actuals:
  tokens: 15000
  tasks: 3
  commits: 2

status: complete
---

# Phase 4 Plan 27: Autokey break panels Summary

**Three Autokey attack panels (primer hill climb, probable word check, per-chain chi-squared) run through the shared runner, show their measured reliability before each run, and keep the practice primer hidden until a matching check.**

## Built

- **PrimerClimbPanel**: Try every length and One length, with the reliability sentence from the file, Run the primer search, a ranking of Rank, Length, Primer, Score and Preview with Top on row 1, the result line, Check the top primer, and Replay the best restart.
- **ProbableWordPanel**: the word field (2 to 12 letters), the primer NumberField, the rule text, the three result sentences, the reliability note and Run the word check. It runs on the main thread.
- **PerChainPanel**: the primer NumberField, the body text, the reliability sentence and a table of the best three letters with chi-squared values per position.
- **AutokeyLimits**: the limits paragraph.

## Checks

- `npx vitest run --project ui tests/ui/autokey-breaks.test.tsx`: 17 of 17 passed.
- `npx vitest run --project ui tests/ui/attack-runner.test.tsx`: 12 of 12 passed.
- `npx vitest run --project trials tests/trials/autokey.test.ts`: 8 of 8 passed.
- `npx vitest run --project engine`: 87 files, 1353 tests passed.
- `npm run typecheck`, `npm run lint`, `npm run format:check`: exit 0.
- Screenshots of all three panels, light and dark, at 1280 and 320 px, were looked at. Fixed at 320 px: the word input overflowed, and the preview cells did not wrap.

## Deviations from Plan

- **Ranking table.** PrimerClimbPanel renders its own table in the attacks.css classes, not RankedTable (see key decisions).
- **Copy not in UI-SPEC** (needs a copy review): the field label "Length of the primer", the replay notice "The log stops at 200 steps...", the per-chain button "Run the per-chain test", the result line "The chains give the primer X.", the table-load failure line, the word-too-long line, and "Not measured for this word and primer length" reused for any partial word.
- **Practice-text run.** The plan names a 400-letter practice run, but the practice passage is 200 letters. The trials check the 200-letter default runs instead.
- **Per-chain 400 letters.** Measured per-chain succeeds at primer 12 in 16 of 20 runs at 400 letters, so the page must not claim per-chain always fails above primer 9.

## Gaps

- "How it breaks" and its intro are page copy and belong to plan 04-39.
- The word-check and climb previews decrypt the practice text once a learner runs a check. This is the learner's own discovery, but it shows the passage opening after a run.

## Self-Check: PASSED
