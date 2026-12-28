---
phase: 04-remaining-classical-ciphers
plan: 31
subsystem: algorithms
tags: [rail-fence, ui, ranking, number-field, accessibility, vitest-browser]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: rankRails and railDecrypt (plans 04-13, 04-04), the rail reliability lookup (plan 04-21)
provides:
  - HandRail: the "Try a rail count" field and its reading
  - RailRanking: the ranking button, table, reliability note and pick result
  - RailBreaks: the live panel holding the typed count, with the demo anchor demo-brute-force-rails
  - quadgramScore.ts: the page's own quadgram table, loaded on the first press
  - rankingReliability(letters): the ranking's rate, pooled over counts 2 to 10 at the measured length
affects: [rail fence page (04-43)]

tech-stack:
  added: []
  patterns:
    - "A ranking result is stored with the text it was made from, so a stale result is never shown"

key-files:
  created:
    - app/algorithms/rail-fence/ui/breaks/HandRail.tsx
    - app/algorithms/rail-fence/ui/breaks/RailRanking.tsx
    - app/algorithms/rail-fence/ui/breaks/RailBreaks.tsx
    - app/algorithms/rail-fence/ui/breaks/RailBreaks.css
    - app/algorithms/rail-fence/attacks/quadgramScore.ts
    - tests/ui/rail-breaks.test.tsx
  modified:
    - app/algorithms/rail-fence/reliability.ts

key-decisions:
  - "The ranking's reliability pools the nine counts at the measured length (the text's length rounded down to a measured one): 180 runs, not one count's 20."
  - "The pick result compares the count typed in the hand field with the practice count, and is written only after the ranking is shown."
  - "A table of Rank, Rails, Score and Preview, with no Use this key buttons, because the rail rows are not interactive (UI-SPEC)."

patterns-established:
  - "RailBreaks owns the typed count, so the hand reading and the pick result share one value."

requirements-completed: []

status: complete
---

# Phase 4 Plan 31: Rail fence hand count and ranking

**The rail fence break: a typed rail count that shows the text read with it, and a ranking of counts 2 to 10 by quadgram score with its reliability and the pick result.**

## Built

- `HandRail`: NumberField "Try a rail count" (2 to 10, default 2). A valid count shows "With {n} rails the text reads: {preview}." with 32 letters. Anything else shows "Enter a whole number from 2 to 10." and no result. Nothing is clamped.
- `RailRanking`: "Rank the rail counts" button, the hidden copy before it, the caption, the table (Rank, Rails, Score, Preview, row 1 "Top"), "Higher is closer to English", the reliability note and the pick result. Rows are read from `rankRails` for counts up to the text length.
- `RailBreaks`: the container with `id="demo-brute-force-rails"`. It holds the typed count, which both the hand reading and the pick result use.
- `quadgramScore.ts`: fetches the committed quadgram table once, on the first press, and passes it to `loadQuadgrams`.
- `rankingReliability(letters)` in `reliability.ts`: the nine per-count readings pooled at the measured length.

## Checks

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/rail-breaks.test.tsx`: 13 of 13 pass, exit 0.
- `npm run typecheck`: exit 0. `oxlint --type-aware` on the touched files: no new warnings. `prettier --check`: exit 0.
- The 104-letter practice text ranks count 4 first. The note reads "At 100 letters ... 180 of 180 runs".

## Deviations

- The plan says to use `RankedTable`. It has Use this key buttons, a gap line and key copy, which the rail rows must not have. A rail table of its own was used instead.
- UI-SPEC item 3 puts the reliability note above the button. The C56 rule in the same UI-SPEC says a hand ranking's note sits under the ranking, after it is pressed. This follows the C56 rule and the plan. The conflict is reported to the orchestrator.
- The number of rails in the reliability note is pooled over counts 2 to 10, because the lookup is per length and the ranking tries every count. This is not a rate the file states on its own.
- The score is shown to two decimal places. Invented copy: the load error "The English score table did not load. Press the button to try again.", the busy line "The ranking is running.", and the band phrases "the usually-works band", "the marginal band" and "the often-fails band" (UI-SPEC gives "This is {band}." only).
- An invalid hand value shows no result. It does not keep the last valid one.

## Gaps

- The page that places these components (heading, intro, attack map row, break source) is plan 04-43.
- Screenshots are taken with the page in 04-43, not here.
