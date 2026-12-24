---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 10
subsystem: ui
tags: [caesar, practice-ciphertext, break-source, ranking, reliability, privacy]

# Dependency graph
requires:
  - phase: 03-08
    provides: Caesar page frame, the 26-shift ranking and the Rank all 26 shifts reveal
  - phase: 03-09
    provides: Caesar reliability table and copy
provides:
  - Seeded Caesar practice ciphertext (200 letters, hidden shift) in app/algorithms/caesar/practice.ts
  - Shared BreakSource toggle (Break this ciphertext) for the monoalphabetic breaks
  - Break source wiring on the Caesar page, with the practice key revealed only by the ranking
  - RankedTable optional props for the learner's pick, the score heading and decimals
affects: [03-11 Caesar page completion, 03-13 affine page, 03-14 affine break, 03-21 and 03-22 substitution page, 03-23 and 03-24 substitution practice]

# Actuals (#2632), chars/4 over the final content of the 12 files changed
actuals:
  tokens: 21627
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Break source state lives in the page; the break remounts on a source change, which clears the pick, ranking and reveal"
    - "Optional RankedTable props (pickRank, scoreHeading, scoreDecimals, practiceKeyRow) keep the default output unchanged"

key-files:
  created:
    - app/algorithms/caesar/practice.ts
    - app/ui/attacks/BreakSource.tsx
    - tests/engine/caesar-practice.test.ts
    - tests/ui/caesar-practice.test.tsx
  modified:
    - app/algorithms/caesar/page.tsx
    - app/algorithms/caesar/leak/CaesarLeak.tsx
    - app/algorithms/caesar/reliability.ts
    - app/algorithms/caesar/examples.ts
    - app/ui/attacks/RankedTable.tsx
    - app/ui/attacks/attacks.css
    - tests/ui/caesar-leak.test.tsx
    - tests/ui/caesar-reliability.test.tsx

key-decisions:
  - "The practice ciphertext is a Pride and Prejudice passage (chapter 1, the paragraph beginning Mr. Bennet was so odd, 305 letters) cut to 200 letters at the end of a word. It is a different part of the book from the working example"
  - "The stored seed is 1814, which draws shift 11. Seed 1813 drew shift 0, which left the practice text unencrypted, so it was not used"
  - "Changing the break source remounts the break (page key), so the learner's decryption-slider pick, the ranking and any reveal all clear"
  - "The practice row is marked Matches the practice key, and the pick line names the practice shift, only after Rank all 26 shifts is pressed"
  - "The reliability note sits inside the break, directly above the Rank all 26 shifts button, so it is visible before the ranking runs"
  - "A text with no letters gets no rate and the note says there are no letters to rank. A text shorter than the shortest measured length keeps the 10-letter sentence, gives no band for the learner's text, and says such texts were not measured"
  - "The empty break shows the UI-SPEC empty attack copy (No attack run yet...) until the Rank button is pressed"
  - "The too-short example is the 12-letter phrase a good fortune from the opening, shift 3, labelled Too-short example, 12 letters"

patterns-established:
  - "BreakSource: a labelled ToggleGroup with two options. It holds no page logic and no cipher wording, so the affine and substitution pages can reuse it"
  - "Practice text: makePractice(seed, length) with a seeded generator, a typed PracticeLengthError (too-short, too-long) and no Math.random"

requirements-completed: []
# MONO-01 is not marked here. This plan delivers the practice text and the break source. Copy link, the hash reader, the attack anchors and the catalogue flip that complete the Caesar page are in 03-11, so the orchestrator should mark MONO-01 after 03-11.

# Metrics
duration: 12min
completed: 2026-12-24
status: complete
---

# Phase 3 Plan 10: Caesar practice ciphertext and the shared break source Summary

**Seeded 200-letter Caesar practice ciphertext whose shift stays hidden until the ranking reveals it, behind a shared Break this ciphertext toggle that reads either the practice text or the learner's own ciphertext**

## Performance

- **Duration:** 12 min
- **Started:** 2026-12-24T11:30:04Z
- **Completed:** 2026-12-24T11:42:00Z
- **Tasks:** 3 (plus the orchestrator's ranking, reliability and example additions, in the same commits)
- **Files:** 12 (4 created, 8 modified)

## Accomplishments

- `makePractice(seed, length)` builds a reproducible practice ciphertext from a Pride and Prejudice passage with a seeded generator. It refuses lengths below 200 letters with a typed error.
- The stored seed's shift ranks first in the 26-shift ranking, which is checked by a test.
- `BreakSource` is a shared labelled ToggleGroup (Break this ciphertext: Practice ciphertext, default, and Ciphertext from the input). It has no page logic and no Caesar wording.
- The Caesar break reads the chosen source. The practice shift is absent from the rendered page, its attributes and the address until Rank all 26 shifts is pressed. After the ranking, the practice row carries "Matches the practice key" and the pick line names the practice shift.
- Ranking table: the learner's pick is tagged "Your pick" with a 2px accent outline, the score column is headed "Chi-squared" with one decimal, and the practice row uses the new `practiceKeyRow` prop only after the reveal.
- Reliability: the note sits above the Rank button. A text with no letters gets no rate. A text shorter than the shortest measured length gets no band.
- The example select offers "Too-short example, 12 letters".

## Task Commits

1. **Task 1: Tracer, seeded practice text ranks its key first** - `36c8e24` (feat)
2. **Task 1 correction: the stored seed gives a non-zero shift** - `b4680a6` (fix)
3. **Task 2: Shared BreakSource toggle and its wiring into the Caesar break** - `000278d` (feat)
4. **Task 3: Hidden key rules, reveal and privacy checks** - `e587e56` (test)

**Plan metadata:** recorded by the orchestrator in STATE.md and ROADMAP.md (not changed here). This SUMMARY is committed separately.

## Files Created/Modified

- `app/algorithms/caesar/practice.ts` - seeded practice text: `makePractice`, `CAESAR_PRACTICE`, the passage, the source record and `PracticeLengthError`
- `app/ui/attacks/BreakSource.tsx` - the shared break source ToggleGroup, with `BreakSourceValue` ("practice" or "input")
- `app/algorithms/caesar/page.tsx` - holds the break source state, builds the break text and the practice shift, renders BreakSource, passes the reliability note and practice props to the break
- `app/algorithms/caesar/leak/CaesarLeak.tsx` - `CaesarFrequencyBreak` takes optional `practiceKey`, `practiceSourceLine` and `reliability`; reliability note above the Rank button; practice note, practice pick line and `practiceKeyRow`; empty copy before the ranking
- `app/algorithms/caesar/reliability.ts` - copy for no letters and for texts shorter than the shortest measured length
- `app/algorithms/caesar/examples.ts` - the too-short example added to the example list (see Deviations)
- `app/ui/attacks/RankedTable.tsx` - optional `pickRank`, `scoreHeading`, `scoreDecimals`; default output unchanged
- `app/ui/attacks/attacks.css` - pick row outline, pick label, break toggle spacing
- `tests/engine/caesar-practice.test.ts` - 7 engine tests: length, reproducibility, stored-seed ranking, shift not 0, typed refusals, the shift outside the ciphertext
- `tests/ui/caesar-practice.test.tsx` - 11 UI tests: toggle, clearing on source change, empty input, hidden key before and after the ranking, pick line, Chi-squared and pick tag, no request, no address or fragment, too-short example
- `tests/ui/caesar-leak.test.tsx` - the E-place test now selects Ciphertext from the input first, because the break defaults to the practice text
- `tests/ui/caesar-reliability.test.tsx` - the 200 and 150 letter tests select Ciphertext from the input first; three pure copy tests added for no letters, below range and 12 letters

## Decisions Made

- The practice passage is the Pride and Prejudice paragraph beginning "Mr. Bennet was so odd", chapter 1 (Project Gutenberg eBook 1342, public domain in the United States, retrieved 2026-12-24). The italics marks of the source are removed. The working example is the opening of chapter 1, so the two do not overlap.
- The seed chooses the shift only. The passage is fixed, and the same seed gives the same ciphertext.
- The break remounts when the source changes. This clears the decryption-slider pick, the ranking and the reveal in one step, as the UI-SPEC requires.
- The practice pick line appears after the ranking and keeps the existing "Your pick is rank N" line beside it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Stored seed gave shift 0**
- **Found during:** Task 1 (the UI privacy test caught attribute values that matched the key)
- **Issue:** Seed 1813 draws shift 0, so the "practice ciphertext" was the plaintext itself and the puzzle was trivial
- **Fix:** Seed 1814 draws shift 11. An engine test now asserts the stored shift is not 0
- **Files modified:** `app/algorithms/caesar/practice.ts`, `tests/engine/caesar-practice.test.ts`
- **Commit:** `b4680a6`

### Orchestrator assignments (binding additions, implemented as written)

- **Ranking wording and tags:** `pickRank` ("Your pick" tag and 2px outline), `scoreHeading` ("Chi-squared") and `scoreDecimals` (1), and `practiceKeyRow` only after the ranking shows it. Commit `000278d`.
- **Reliability for empty and very short texts:** implemented, with tests. See the points below for how this differs from the UI-SPEC rule.
- **Too-short example:** added to `examples.ts`. That file is not in the plan's `files_modified` list, so this is a minimal change beyond the plan. It is listed here.

### Choices to confirm

- **BreakSource location.** The plan names `app/ui/attacks/BreakSource.tsx`, and I followed it. The UI-SPEC shared-component table names `app/ui/analysis/BreakSource.tsx`. Plans 03-14 and 03-21 must import from the path that exists, which is `app/ui/attacks/BreakSource.tsx`.
- **Texts shorter than the shortest measured length (under 10 letters).** The orchestrator note says to keep the 10-letter sentence and give no band for the learner's text. The UI-SPEC reliability rule says such texts show "Not measured" and no rate. I followed the orchestrator note. The note still gives the 10-letter figure, says it does not apply to this text, and says such texts were not measured.
- **Empty break.** With no letters, the break shows the UI-SPEC empty attack copy ("No attack run yet. Run the attack to rank candidate keys for this text. Results appear here.") until Rank all 26 shifts is pressed. Pressing it shows the existing "Not enough letters to rank the shifts yet" line. The UI-SPEC does not give separate copy for an empty ranking.
- **Behaviour change on purpose.** The break now defaults to the practice ciphertext, so three existing tests that read the learner's own text select "Ciphertext from the input" first. Their assertions are unchanged.

## Verification

Checks run in the worktree after the last code change, with exit codes:

| Check | Result |
|-------|--------|
| `bash wtcheck.sh` (worktree branch) | exit 0 |
| `npm ci --prefer-offline`, `npm run typegen` | exit 0 |
| `npx vitest run --project engine tests/engine/caesar-practice.test.ts` | exit 0, 7 passed |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` on the Caesar practice, leak, reliability, wheel and page tests | exit 0, 54 passed |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 (warnings are pre-existing in other files; the CaesarLeak warnings are the existing LetterBars role props) |
| `npx prettier --check app tests scripts e2e` | exit 0 |
| `npx vitest run --project engine` (whole project) | exit 0, 58 files, 931 tests passed |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole project) | exit 0, 60 files, 783 tests passed |
| `grep Math.random app/algorithms/caesar/practice.ts` | no matches |

Not run: end-to-end tests and the built-site responsive check at 1280px and 360px. The plan does not require them. The pick outline and the toggle layout have not been looked at in a browser.

## UI-SPEC coverage check (Caesar)

Built here: the shift wheel and its readout (earlier plans), the leak charts (earlier plans), the break view, the decryption slider and fit line, the break source toggle, the practice pick result, the ranking table with the pick tag, the Chi-squared column and the practice row, the reliability note above the Rank button, the practice note and source line, the too-short example.

Built by later plans:
- Copy link on the Caesar input panel, the restore rules, the catalogue flag and the hash reader and anchors for the attack map: **03-11**
- Open in the lab on the Caesar input panel: **03-20**

Not verified here: the phone stacking of the ranking table, and the pick outline at 1280px and 360px.

## Known Stubs

None introduced by this plan.

## Threat Flags

None. The practice text is bundled with the site, and nothing in the practice path makes a request, reads or writes storage, or puts the text or the shift in the address.

## Self-Check: PASSED

- Files exist: `app/algorithms/caesar/practice.ts`, `app/ui/attacks/BreakSource.tsx`, `tests/engine/caesar-practice.test.ts`, `tests/ui/caesar-practice.test.tsx`
- Commits exist: `36c8e24`, `b4680a6`, `000278d`, `e587e56`
- STATE.md and ROADMAP.md are not changed by this plan
