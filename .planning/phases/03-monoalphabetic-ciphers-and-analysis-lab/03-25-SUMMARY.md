---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 25
subsystem: ui
tags: [substitution, search, score-curve, attack-map, d3, react]

requires:
  - phase: 03-24
    provides: search worker, run state (useSearchRun, searchRun.ts), practice ciphertext, hand board and SearchRunner
  - phase: 03-22
    provides: substitution trace with the key row, inverse key and listings
provides:
  - SVG score curve with decimation to 500 points and restart markers (ScoreCurve.tsx, results.ts)
  - Results panel with best text and best key so far, ranked restarts, partial state, long-text note, check the top key and give-up with confirmation (ResultsPanel.tsx)
  - Three substitution attack map rows with technique ids and anchors, and no brute-force row (attack-map.ts)
  - Mapping picture with the current letter outlined in the player, and Mapping as text (page.tsx)
  - Run search disabled below four letters, with the reason shown (SearchRunner.tsx)
affects: [03-26 reliability note, 03-27 too-short example, 03-28 replay, 03-29 copy link, 03-30..03-32 catalogue and attack index]

actuals:
  tokens: 19641
  tasks: 3
  commits: 5
  plan_head_before: 56ea4140e485bc985b42faccaf77f72e8a33c9c9
  plan_head_after: 6994265958614e8d504c6e10e9014c6d324c7888

tech-stack:
  added: []
  patterns:
    - "Curve series built from restart records (startScore, accepted swaps at their tried position, bestScore), so each restart drop is drawn"
    - "Check against the practice key only on the letters that occur in the practice ciphertext"
    - "The viewBox of an SVG chart is the measured width of its box, so its text is not scaled on a phone"

key-files:
  created:
    - app/algorithms/substitution/results.ts
    - app/algorithms/substitution/ui/ScoreCurve.tsx
    - app/algorithms/substitution/ui/ResultsPanel.tsx
    - app/algorithms/substitution/attack-map.ts
    - tests/ui/search-results.test.tsx
    - tests/engine/substitution-rows.test.ts
  modified:
    - app/algorithms/substitution/page.tsx
    - app/algorithms/substitution/ui/SearchRunner.tsx
    - app/algorithms/substitution/page.css
    - app/catalogue/catalogue.json
    - tests/ui/substitution-page.test.tsx

key-decisions:
  - "The practice check compares only the letters that occur in the practice ciphertext (23 letters: J, X and Z do not occur). The match sentence says so, because the check cannot speak for the other three."
  - "The give-up control is offered only with the practice source. With the learner's own ciphertext the page has no hidden key, so the control is absent."
  - "Partial after Stop reads 'Partial. Cancelled after n of R restarts.' because the total swap count is unknown before the run."
  - "The ranked table shows the top ten restarts, with a Show all control when there are more (UI-SPEC row 41 and the plan's 'up to the chosen count')."
  - "The catalogue entry for substitution keeps available: false. Only its subtitle was added, because the route now draws the header."

patterns-established:
  - "Results state (check, reveal) is keyed by the top key it checked, so a later run cannot show a stale check"
  - "Pure result helpers (curve series, ranking, best so far, check) live in results.ts and are tested without React"

requirements-completed: []  # MONO-04 stays open: reliability note (03-26), too-short example (03-27), replay (03-28) and Copy link (03-29) are still to build.

duration: 17min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 25: Substitution search results, attack rows and mapping picture Summary

**Live and finished score curve with restart drops, best text and key so far, top-ten ranked restarts, a practice check that compares only the letters the ciphertext contains, a confirmed give-up, and three attack rows with no brute-force row**

## Performance

- **Duration:** about 17 min
- **Tasks:** 3 plan tasks, plus the orchestrator's assignments for 03-25 (mapping picture, Mapping as text, known-plaintext row and note, check the top key, give-up, Run disabled below four letters, finished curve from restarts, route frame removed)
- **Commits:** 5 (see Commits below)

## Accomplishments

- The score curve decimates to 500 points, keeps the first and last, and draws restart markers. A finished run's curve is built from the restart records, so the drop at each restart is visible. While running, it uses the live points.
- The results panel shows the best text decrypted over the full input and the best key so far, labelled "Best so far". The words solved, correct and true key do not appear. It also shows the ranked restarts through RankedTable (Restart column, score note), the Partial state after Stop, and the long-text note.
- Check the top key compares the top key with the practice key on the letters that occur in the practice ciphertext. A match reveals the key with the sentence "...for the 23 letters that occur in the practice text. The key is revealed." A mismatch says so and keeps the key hidden.
- Give up and show the practice key opens the UI-SPEC confirmation dialog. The key appears only after confirmation, with a line stating that J, X and Z do not occur in the text and cannot be recovered.
- The attack map has three rows: frequency (live below, anchor demo-frequency on the hand board), language-score-search (live below, anchor demo-language-score-search on the search and results), and known-plaintext (text only). The note explains why there is no brute-force row.
- The player's visual column shows the mapping picture, with the current letter's line and cells outlined. Mapping as text lists all 26 pairs.
- Run search is disabled for a text under four letters, and the page says why.
- The route draws the header and body, so the page no longer draws them. The substitution catalogue entry gained its subtitle.

## Commits

- `8825859` feat(03-25): score curve decimates to 500 points and marks restarts
- `2bc651d` feat(03-25): substitution attack map has three rows and no brute-force row
- `581e3af` feat(03-25): search results with best text, ranked restarts, check and give-up
- `8b0a782` feat(03-25): substitution page shows the attack map, mapping picture and results
- `6994265` fix(03-25): results fit the phone width and the curve stays legible

## Checks run

| Check | Result |
|---|---|
| `bash wtcheck.sh` (worktree branch) | ok, exit 0 |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/search-results.test.tsx` | 17 passed, exit 0 |
| `npx vitest run --project engine tests/engine/substitution-rows.test.ts` | 5 passed, exit 0 |
| `npx tsc -p tsconfig.json --noEmit` (via `npm run typecheck`) | exit 0 |
| `npm run lint` | exit 0 (53 existing warnings, none in files this plan touched) |
| `npm run format:check` | exit 0 |
| `npx vitest run --project engine` (whole project) | 66 files, 1003 tests passed, exit 0 |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole project) | 66 files, 871 tests passed, exit 0 |
| `npm run build` (with a temporary catalogue flip, reverted) | exit 0, substitution pre-rendered |
| Built site: console errors, page width | 0 errors; 360px scrollWidth 360, 1280px scrollWidth 1280 |
| Built site: practice key absent before the run | absent (checked on the page text) |

Screenshots (after a finished search, practice source, default 20 restarts), each viewed:
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/after/curve-1280-dark.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/after/curve-360-light.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/after/results-1280-dark.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/after/results-360-light.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/after/reveal-1280-dark.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-25/before/substitution-dark-1280.png` (page before any run)

## Deviations from the plan and the UI-SPEC

1. **Check the top key wording.** The UI-SPEC match sentence is "The top key is the practice key. The key is revealed." The page adds "for the 23 letters that occur in the practice text", because J, X and Z do not occur and the check cannot speak for them (orchestrator assignment). The plan's wording (a readable-English quadgram check) was replaced by the UI-SPEC and orchestrator wording.
2. **Give-up scope.** The plan says "working example and practice text". The UI-SPEC says "Practice mode only". The control is shown when the practice source is selected, and is absent for the learner's own ciphertext.
3. **Partial copy.** "Partial. Cancelled after {n} of {R} restarts." replaces "...of {total} swaps tried", because the swap total of unfinished restarts is unknown.
4. **Ranked rows.** The UI-SPEC says the top ten rows. The plan says all restarts up to the chosen count. The table shows the top ten, and a "Show all N restarts" control appears only above ten.
5. **Label.** The UI-SPEC label "Best key so far" with the tag "Best so far" is used, not the plan's "Best candidate so far".
6. **Long-text sentence.** "The best text decrypts all {n} letters with this key." is added beside the best text (UI-SPEC row 44). The scoring-cap note from 03-24 stays above Run.
7. **Use this key.** The ranked table's "Use this key" writes the candidate into the key area. The UI-SPEC lists the column, and no plan item specified the action.
8. **Mapping picture placement.** The UI-SPEC places the picture first in the visual column, above the header line and tape. It is rendered through the player's renderViews (orchestrator assignment), so it sits below the tape and above the transport, as the affine page does.
9. **Mapping as text** is kept in the DOM while closed, as the UI-SPEC requires (`keepMounted`).
10. **Hash reader.** The page scrolls to a section or attack anchor named in its address after loading (UI-SPEC Anchors). No test covers it.

## Copy not in the UI-SPEC (written for this plan; check before release)

- Run disabled reason: "Run search needs at least four letters in the break text, because the score reads four-letter groups."
- Curve empty state: "The curve appears here once the search has scored a swap."
- Closest candidate sentence, shown only when no candidate equals the key used: "The closest candidate is rank {r}, with {c} of 26 letters matching your key."
- Curve table columns: Restart, Score at the restart, Best score so far.
- Letters sentence under a reveal: "{J, X and Z} do not occur in the practice text, and no attack can recover a letter that does not occur."
- Attack row technique name for language-score-search: "Language score search".

## UI-SPEC comparison, Substitution page (items missing or different)

Built as specified in this plan: the score curve (live and finished, 500-point cap, restart markers), the best text and key, the ranked restarts with Restart column, partial and long-text states, the practice check, the give-up confirmation, the three attack rows with anchors, the brute-force note, the mapping picture and Mapping as text, Run disabled below four letters.

Missing or different:
- **Reliability note above Run** (C56, D-10): not built. Owner: plan 03-26.
- **Too-short example and too-short comparison block** ("Your key and the search result", D-11, C44): not built. Owner: plan 03-27.
- **Replay the best restart** (D-09, C43): not built. Owner: plan 03-28.
- **Copy link** in the action row, and its share fragment: not built. Owner: plan 03-29.
- **Layout**: the mapping picture sits below the tape (see deviation 8). The phone results table scrolls sideways inside its own box rather than stacking rows (UI-SPEC stacks rows for the attack map, not the ranked table).
- **Curve height**: 240px on desktop and 200px on phone is decided by the measured box width (under 480px), not by a media query.
- **Practice row marking**: the ranked table does not mark a row "Matches the practice key" (not in the search section's copy).
- **Attack stopped copy**: the stop state uses the 03-24 wording, "The search stopped: Stop was pressed...". The UI-SPEC's "Partial" line appears above the results.
- **Known-plaintext row**: text only with its note, as the UI-SPEC says. The hand board takes locked guesses as the row's own text states.

## Conflict to decide (not resolved in this plan)

- **Practice key visible after a successful search.** The plan and the orchestrator notes say the practice key must not be on the page before a matching check or a confirmed give-up. When a search finds the practice key, the ranked table shows that candidate's key string before any check. This was reproduced in the built site (`keyAfterRunBeforeReveal: true`). The candidate is the learner's own search result, not a reveal, so the page does not hide it. A rule change is needed: either the ranked table masks keys equal to the practice key in practice mode, or the rule covers only the stored key and the orchestrator accepts the search result as a discovery. The page test for hidden keys uses a state with no run, so it passes.

## Not verified in a browser

- The live curve while a run is in progress (only the finished curve and the final state were captured).
- Use this key, the hash reader scroll, and Matches the key you used with the input source (code paths exist; tests do not cover them).
- Partial after Stop in a browser (covered by the unit-level panel test only).

## Files outside the plan's list (kept minimal)

- `app/algorithms/substitution/results.ts` (new): pure helpers for the curve, ranking, best so far and the check, tested through the UI test.
- `app/algorithms/substitution/ui/SearchRunner.tsx`: the four-letter rule (orchestrator's Run disabled assignment).
- `app/algorithms/substitution/page.css`: results and curve styles.
- `app/catalogue/catalogue.json`: subtitle only. The `available` flag is unchanged (false). The temporary flip used for the screenshots was reverted before any commit.

## Self-Check

- Commits exist: `git rev-list --count 56ea414..HEAD` = 5 (see the ledger in actuals).
- Created files exist: results.ts, ScoreCurve.tsx, ResultsPanel.tsx, attack-map.ts, tests/ui/search-results.test.tsx, tests/engine/substitution-rows.test.ts.
- STATE.md and ROADMAP.md are not changed in this plan.

## Self-Check: PASSED
