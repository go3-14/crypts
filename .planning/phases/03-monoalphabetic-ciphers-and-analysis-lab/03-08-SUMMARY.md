---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 08
subsystem: ui
tags: [caesar, monoalphabetic, chi-squared, frequency-analysis, attack-map, ranking]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-05 (Caesar engine, page frame, shift wheel and key area), plan 03-06 (attack anchors and technique ids), plan 03-04 (LetterBars), plan 03-01 (RankedTable direction, scoreNote and limit props)
provides:
  - rankShifts and lettersOf, the 26-shift chi-squared ranking (app/analysis/shiftRanking.ts)
  - CAESAR_ATTACK_MAP, three attack rows with technique ids and anchors
  - CaesarLeakCharts (What it leaks) and CaesarFrequencyBreak (How it breaks), with the decryption slider and the Rank all 26 shifts button
affects: 03-09 (Caesar reliability note, which reads the ranking), 03-10 (practice ciphertext, BreakSource toggle, hidden practice key), 03-31 (attack index reads the Caesar rows)

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 12027
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Ranking helper is pure and tested before the page uses it; the page only maps its rows to RankedTable candidates"
    - "The break ranking clears when its ciphertext changes, so a stale ranking is never shown for new text"
    - "Leak charts are computed once from the working example; the break computes from the learner's ciphertext"

key-files:
  created:
    - app/analysis/shiftRanking.ts
    - app/algorithms/caesar/attack-map.ts
    - app/algorithms/caesar/leak/CaesarLeak.tsx
    - app/algorithms/caesar/leak/CaesarLeak.css
    - tests/engine/shift-ranking.test.ts
    - tests/ui/caesar-leak.test.tsx
  modified:
    - app/algorithms/caesar/page.tsx
    - app/algorithms/caesar/manifest.ts
    - tests/ui/caesar-page.test.tsx

key-decisions:
  - "The sliding comparison sits under How it breaks, as D-02 and the UI spec place the break. Plan Task 2 wrote What it leaks; that heading now holds the two fixed charts the UI spec lists."
  - "The ciphertext bars slide and the English line stays fixed, as the UI spec's direction rule says. The plan's must-have described the reverse; the two read the same at any shift, so the spec was followed."
  - "The break works on the learner's own ciphertext: the output in Encrypt mode (made with the wheel's shift), the typed text in Decrypt mode. No practice text exists yet, so the break does not hide a key (plan 03-10)."
  - "rankShifts folds case and drops punctuation before scoring, so the ranking reads only the letters. Equal chi-squared values keep ascending shift order, tested with the exact tie of shift s and s + 13 on the text AN."
  - "Use this key sets the break's decryption shift, not the wheel, so the break stays the learner's own work (C27)."
  - "The attack map rows are static, and the manifest attacks read them, as the Vigenere manifest does (D-13)."
  - "The timing test measured the ranking at a median of 3.068 ms for 4000 letters (5 timed runs after a warm-up). Under the 100 ms threshold, so the ranking stays on the page thread and no worker registry entry was added (C26)."

patterns-established:
  - "Break views are separate DemoAnchor wrappers: demo-frequency wraps the slide, demo-brute-force wraps the ranking"
  - "Break copy that depends on a key the page does not yet hide is written from the UI spec and flagged as interim"

requirements-completed: []
# MONO-01 stays open. Still missing: the practice ciphertext and the Break this ciphertext toggle (plan 03-10), the Caesar reliability note with the measured rate (plan 03-09), the too-short example (12 letters), the Your pick row tag, the practice key row marker, the hash reader that scrolls to the attack anchors, and the catalogue flag.

# Metrics
duration: 8min
completed: 2026-12-24
status: complete
plan_head_before: 1a8c7b9844dd17e467d45774a4e8fe1720a2d53e
plan_head_after: 66ba754b960d8356b0b1774c7c274c5820cc0dc8
commits: 3
---

# Phase 03 Plan 08: Caesar break, sliding frequency comparison and 26-shift ranking Summary

**Chi-squared ranking of all 26 Caesar shifts, a decryption slider that slides the ciphertext bars against English with a live fit number, and three attack rows with anchors. The break runs on the learner's own ciphertext until the practice text arrives.**

## Performance

- **Duration:** 8 min
- **Started:** 2026-12-24T10:56:11Z
- **Completed:** 2026-12-24T11:04Z
- **Tasks:** 3 of 3
- **Files modified:** 9 (6 created, 3 modified)

## Accomplishments
- `rankShifts(text)` returns all 26 shifts, lowest chi-squared first. Ties keep ascending shift order. Fewer than two letters give an empty ranking. Case and punctuation do not change the result.
- Ranking on a Pride and Prejudice passage encrypted with shift 3 puts shift 3 first.
- The page's How it breaks section has the three attack rows (brute force over 26 shifts, letter frequency analysis, known plaintext) with anchors `attack-brute-force`, `attack-frequency`, `attack-known-plaintext`, the live demo wrappers `demo-frequency` and `demo-brute-force`, and no wrapper for the text-only known-plaintext row.
- The break has the "Decryption shift" slider (starts at 0), the overlay of ciphertext bars against the fixed English line, the fit line "Fit: {chi}. Lower is closer to English.", and the "Rank all 26 shifts" button. Nothing is ranked before the button is pressed.
- The ranking uses RankedTable with direction "lower", limit 26 and the chi-squared score note. It clears when the break ciphertext changes.
- What it leaks shows the plaintext and ciphertext letter charts of the working example on one shared 0 to 15 percent scale, with the summary and the statement of limits from the UI spec.

## Task Commits

1. **Task 1: rank all 26 Caesar shifts by chi-squared (helper, tests, timing)** - `c8daf23` (feat)
2. **Task 2 and 3, attack rows and manifest** - `748e383` (feat). Split from the plan's Task 3 so the rows commit before the page that renders them.
3. **Task 2 and 3, sliding comparison, leak charts, ranking button, page wiring and tests** - `66ba754` (feat). Plan Tasks 2 and 3 share the page file, so they land in one commit.

**Plan metadata:** `docs(03-08): ...` commit that adds this SUMMARY and the ledger entries (follows this file).

## Files Created/Modified
- `app/analysis/shiftRanking.ts` - `rankShifts`, `lettersOf`, the ShiftScore type
- `app/algorithms/caesar/attack-map.ts` - `CAESAR_ATTACK_MAP`, three rows with technique ids
- `app/algorithms/caesar/leak/CaesarLeak.tsx` - `CaesarLeakCharts`, `CaesarFrequencyBreak`, `slideBars`
- `app/algorithms/caesar/leak/CaesarLeak.css` - layout for the leak charts and the break, on the type scale (13, 16, 20 and 28 px)
- `app/algorithms/caesar/page.tsx` - mounts the leak charts, the attack map and the break; computes the break ciphertext
- `app/algorithms/caesar/manifest.ts` - attacks now read `CAESAR_ATTACK_MAP` (outside the plan's file list, a one-line change)
- `tests/engine/shift-ranking.test.ts` - 8 tests: 26 entries, true shift first, exact ties in ascending order, empty and one-letter input, case, the minimum chi first, agreement with the columns helper, and the timing
- `tests/ui/caesar-leak.test.tsx` - 14 tests: fixed leak chart, fixed English line, E place carries the H bar at shift 3, summary text, fit line, slide mapping, ranking after the press, pick line, Use this key, too-short and empty text, long-text previews, and the anchors
- `tests/ui/caesar-page.test.tsx` - changed on purpose, see Deviations

## Decisions Made
See `key-decisions` in the frontmatter. The main ones are the placement under How it breaks, the direction of the slide as the UI spec gives it, and the break on the learner's own ciphertext until the practice text exists.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Case and punctuation changed the chi-squared count**
- **Found during:** Task 1
- **Issue:** `chiSquared` counts uppercase A to Z only, so lower-case input would score as having no letters.
- **Fix:** `rankShifts` folds the letters to capitals and drops everything else before decrypting. `lettersOf` is exported, so the page uses the same letters.
- **Files modified:** `app/analysis/shiftRanking.ts`
- **Verification:** the "ranks lower case and upper case input identically" test passes.
- **Committed in:** `c8daf23`

### Deviations from the plan's wording (placement and direction)

**2. [D-02 and UI spec] Sliding comparison placed under How it breaks, not What it leaks**
- **Found during:** Task 2
- **Issue:** Plan Task 2 said to put the comparison under What it leaks. D-02 (locked) says the break is hands-on, then the ranking. The UI spec puts the overlay under "Break it by frequency" in How it breaks, and gives What it leaks two fixed charts.
- **Fix:** the slider, overlay, fit line and ranking are under How it breaks. What it leaks holds the two fixed charts of the working example.
- **Files modified:** `app/algorithms/caesar/leak/CaesarLeak.tsx`, `app/algorithms/caesar/page.tsx`
- **Verification:** the page test checks the section order and the anchors; the leak test checks that the What it leaks chart does not move with the wheel.
- **Committed in:** `66ba754`

**3. [UI spec] Ciphertext bars slide, English line fixed**
- **Found during:** Task 2
- **Issue:** the plan's must-have says the ciphertext bars stay fixed and the English line slides. The UI spec's direction rule says the bars move left as the decryption shift increases, with the English line fixed.
- **Fix:** built per the spec. `slideBars` moves the bars, and the English reference is drawn at fixed places. At shift 3 the E place carries the bar of the ciphertext H, the same alignment the plan described.
- **Verification:** "at decryption shift 3, the E place carries the bar of the ciphertext H" and "the English reference line stays fixed" tests.
- **Committed in:** `66ba754`

**4. [Shared component limit] RankedTable cannot show the "Your pick" tag or the 1-decimal score**
- **Found during:** Task 3
- **Issue:** the UI spec asks for a "Your pick" tag on the row and chi-squared to one decimal. RankedTable has no pick prop and formats the score to three decimals. Changing it would touch a shared file outside this plan.
- **Fix:** the pick is stated under the table ("Your pick, shift N (L), is rank R." or "Your pick is the top rank."). The score column shows three decimals. The fit line above the slider shows one decimal, as the spec says.
- **Files modified:** none (RankedTable unchanged)
- **Verification:** "the pick line appears only after the ranking" test.
- **Committed in:** `66ba754`

**5. [Plan contradiction, carried to the test file] Existing page test changed on purpose**
- **Found during:** Task 3
- **Issue:** `caesar-page.test.tsx` asserted that the page has no "practice shift" text and no "Rank all 26 shifts" button before the break. The break now has the button and the UI-spec copy "The ranking is also where the practice shift is shown."
- **Fix:** the test now asserts that the button is visible and that no ranking table exists before the press. The slider lookup uses `exact: true`, because the new "Decryption shift" slider contains the word "shift" and the name match is substring.
- **Files modified:** `tests/ui/caesar-page.test.tsx`
- **Verification:** the Caesar page tests pass with 7 tests.
- **Committed in:** `66ba754`

**6. [Scope] manifest.ts outside the plan's file list**
- **Found during:** Task 3
- **Issue:** D-13 says the attack index derives from the attack maps. The Caesar manifest had an empty `attacks` array.
- **Fix:** `attacks: CAESAR_ATTACK_MAP`, as the Vigenere manifest does.
- **Committed in:** `748e383`

---

**Total deviations:** 6 (1 auto-fixed bug, 3 spec-led placement and direction choices, 1 shared-component limit, 1 scope change)
**Impact on plan:** Items 2 and 3 follow the locked decision and the approved UI spec over the plan's wording. Items 4 to 6 keep shared files and the test contract intact. No behaviour the plan required was dropped.

## Known Stubs

- `app/algorithms/caesar/leak/CaesarLeak.tsx`: the break runs on the learner's own ciphertext (the output in Encrypt mode, the typed text in Decrypt mode). The practice ciphertext, the "Break this ciphertext" toggle and the hidden practice key are plan 03-10. The copy "The ranking is also where the practice shift is shown" is from the UI spec and refers to that practice text, which does not exist yet.
- `app/algorithms/caesar/leak/CaesarLeak.tsx`: the empty-attack state copy ("No ranking yet. Press Rank all 26 shifts to see every shift in order of fit.") is not rendered. The pre-press hint is shown instead.
- The Caesar reliability note (ATTK-06) is plan 03-09 and is not on the page.
- The "Too-short example, 12 letters" option is not in the example selector.

These are recorded in `.planning/WINDOWS.md` as a stub and a deviation, through the ledger tool.

## Threat Flags

None. The ranking is pure and reads only the learner's own text. Every label is a React text node, so no raw HTML reaches the ranking or the table (T-03-12). No package was added (T-03-SC).

## Issues Encountered
- **Interim disclosure, for the verifier:** the working example's key is already visible on the page (the wheel and the key area show shift 3 in Encrypt mode). The break uses that ciphertext, so the ranking's first row matches the visible key. This is not the practice key, which plan 03-10 hides. The leak charts' summary (for example "Plaintext: E is the most common letter") also names the working example's letters, as the UI spec says. Both are the working example, not the practice text.
- **Lint:** `npm run lint` exits 0. The `jsx-a11y(aria-role)` warning on the `role` prop of `LetterBars` appears on the two new usages in CaesarLeak.tsx. The same warning already appears on the existing usages (36 warnings before this plan, from the shared prop).
- **Ledger timing:** the plan-start ledger for the commit count was written after the first commit. Its base is the worktree HEAD recorded by the worktree branch check (`1a8c7b9`), so the measured count of 3 is correct.

## Checks Run

| Check | Command | Exit |
|---|---|---|
| Worktree branch | `wtcheck.sh 1a8c7b9…` | 0 (worktree ok) |
| Ranking tests | `npx vitest run --project engine tests/engine/shift-ranking.test.ts` | 0 (8 passed) |
| Caesar UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/caesar-leak.test.tsx tests/ui/caesar-page.test.tsx` | 0 (21 passed) |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 (warnings only, see Issues) |
| Format | `npm run format:check` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (50 files, 816 tests passed) |
| Whole UI project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 (52 files, 698 tests passed) |

## Timing for C26

`rankShifts` on a 4000-letter text, after a warm-up, five timed runs: 2.983, 2.993, 3.068, 3.073 and 3.153 ms. Median 3.068 ms. Under the 100 ms threshold, so the ranking stays on the page thread and `app/algorithms/caesar/attacks/index.ts` is not created.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Plan 03-09 can read `rankShifts` and the break's ranking to measure the Caesar success rate, and can add the reliability note under the ranking.
- Plan 03-10 adds the practice ciphertext, the BreakSource toggle and the hidden key. The break already takes its ciphertext from one place (`breakText` in page.tsx), so the practice text replaces that one source.
- MONO-01 is not complete. Still missing after this plan: the practice ciphertext and toggle (03-10), the reliability note with the measured rate (03-09), the too-short example, the "Your pick" row tag, the practice key row marker, and the hash reader that scrolls to the attack anchors (the Copy link work).

## Self-Check

Checked after writing this file, before the docs commit.

Self-check: PASSED. All 10 created or modified files exist, and commits c8daf23, 748e383 and 66ba754 are on this branch.
