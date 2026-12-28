---
phase: 04-remaining-classical-ciphers
plan: 45
subsystem: lab
tags: [identification, ranking, ties, accuracy, guess, lab]
requires:
  - 04-07 (statistics, rankFamilies)
  - 04-23 (profiles.json, tieRule.ts, accuracy.json, confusion.json)
  - 04-24 (timing decision, measured here instead, see Deviations)
  - 04-25 (lab view ids and view types)
provides:
  - IdentifyPanel (the which-cipher section), named export
  - analyseText(text): letters, measurements, key-length peak, ranking
  - findTie, rankedEntries, guessPlace, accuracyRow (app/lab/identify/report.ts)
  - MEASURE_INFO, textValue, cardValue, FAMILY_LABEL (app/lab/identify/measureInfo.ts)
affects: [04-49 (lab page places the section and owns the view state)]
requirements-completed: [LERN-04]
status: complete
---

# Phase 4 Plan 45: "Which cipher is this?" section Summary

**The identification section measures the lab text, ranks nine families on request, reports the fixed Autokey and Enigma tie from 200 to 400 letters and the closeness ties, and states measured accuracy only from committed files.**

## Built

- `analyse.ts`: `analyseText` cuts the text to the 4,000 character cap, keeps its A to Z letters (`lettersOf`), and runs the nine statistics and `rankFamilies` on the main thread.
- `report.ts`: the D-11 band (200 to 400 letters, both ends in), the closeness tie through `applyTieRule`, the ordered entries, the guess place and the accuracy row. Pure, so the engine project tests it.
- `IdentifyPanel.tsx` with `MeasurementTable.tsx`, `RankingList.tsx` and `GuessSelect.tsx`. The panel keys its body on the text, so a changed text clears a shown ranking and a guess.
- `statistics.ts`: `keyLengthPeak` returns the period as well as the value. The values are unchanged.
- `timing.json`: analysis median 4.0 ms on 4,000 letters, decision "main thread". No worker is built.

## Tests

- engine: `identify-analyse`, `identify-report`, `identify-timing`, and the existing `identify` (42 engine tests with the nav test).
- ui: `lab-identify.test.tsx` (10 tests: header, too-short line, letter count, table headers, show button and status, empty, cap, changed text, view link without fragment, fixed tie card).

## Deviations

- The section uses the lab's shared text box above. It has no text area of its own. The lead, the table caption and the empty copy are UI-SPEC's wording, not the plan's.
- The tie card is one list item. A band tie moves the other family of the pair up beside the top one (rank 1 covers both). The other families keep their numbers from 3.
- Added copy, from lab-notes: the accuracy line ends "Ties are not counted apart: the figure counts only the family ranked first. Figures as of {asOf}." The closeness tie card adds one line with the gap in inter-quartile units.
- timing.json was written from one browser test (HeadlessChrome 158, 16 cores, Node 26.12.0). The plan 04-24 driver was not run.

## Gaps

- No "Measuring the text." live message: the analysis is synchronous and takes about 4 ms, so no running state is shown.
- No recovered star on "Matches your guess". The guess result sentences were checked by screenshot, not by a UI test.
- Screenshots (not committed) of empty, 120 letters, Vigenere 300 before and after the ranking, an Autokey 300 tie and a Playfair 1000 with a guess, at 1280 dark, and 320 light. The sticky nav covers the top of element screenshots, which is a capture artifact.

## After review

- The table caption is the plain sentence "The ranking uses all nine measurements. Each one links to the lab view that shows it." The "What it measures" column is in Label size and muted.
- The accuracy line says "the family ranked first was the right one for {p} percent of texts with {n} letters, the measured length closest below yours. Figures as of {asOf}." At a measured length the clause is dropped. A shown tie adds "A tie counts only the family ranked first."
- A tie card lists each family's Fits and Does not fit under the family's name.
- The first three places are open (a tie counts as two). The other families sit in a closed Collapsible, "Show the other {n} families". Its list starts at the next place number, and it opens when the guess is in it.
- Card bullets use the page's disc style, not nested circles.
- Guess result sentences (ranked first, in the tie, lower) have UI tests. This closes the matching gap above.

Review part C (fix-up):

- C-02: the fixed Autokey and Enigma tie is kept as D-11 sets. The tie card no longer says the measurements do not separate the two. It says the lab shows them as a tie from 200 to 400 letters by its fixed rule, gives the confusion counts at the length used (at 200 letters, 21 of 100 Autokey texts were called Enigma and 33 of 100 Enigma texts were called Autokey; at 400, 16 and 15), and shows the real gap between the scores. The tie holds places 1 and 2, so a family that the scores place second or third is shown lower. A guess that lands there reads its score place and names the tie (placeNote in app/lab/identify/report.ts). The trigger is unchanged: the fixed tie applies when Autokey or Enigma ranks first inside the band.
- C-08: the accuracy line says a shown fixed tie is not measured in the figures, which were scored with the closeness rule only. The band limits and the tie tolerance in the copy come from TIE_BAND_MIN, TIE_BAND_MAX and TIE_TOL, not typed numbers. A gap of 100 or more is shown as a whole number.
## Self-Check: PASSED
