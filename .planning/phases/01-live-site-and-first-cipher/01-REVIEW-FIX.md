---
phase: 01-live-site-and-first-cipher
fixed_at: 2026-12-23
review_path: .planning/phases/01-live-site-and-first-cipher/01-REVIEW.md
iteration: 1
findings_in_scope: 29
fixed: 29
fixed_with_human_check: 0
skipped: 0
status: all_fixed
---

# Phase 1: Code Review Fix Report

**Source review:** `.planning/phases/01-live-site-and-first-cipher/01-REVIEW.md`
**Branch:** `worktree-agent-a958898dde7b26ae2` (base `1cbfc51`)
**Scope:** 3 critical, 24 warning, and two items added from the phase goal check (VG-01, VG-02). Info findings were not in scope.

Every finding was fixed. None was found to be wrong, so no finding was disputed. Where the review left a choice, the decisions given with the task were applied (listed under "Decisions applied").

## Verification (final run)

| Check                                            | Result                                                                                             |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `npm run typecheck`                              | Passes (0 errors)                                                                                  |
| `npm run lint`                                   | Passes (0 errors). 9 warnings remain, all in code that predates this fix (jsx-a11y and hook rules) |
| `npm run format:check`                           | Passes                                                                                             |
| `npx vitest run` (engine and ui projects)        | 26 files, 290 tests, all pass                                                                      |
| `npm run build`                                  | Passes; post-build CSP and cipher aliases written                                                  |
| `npm run test:e2e`                               | 25 of 25 pass                                                                                      |
| `scripts/smoke-live.mjs` against the local build | 7 of 7 pass                                                                                        |

Where verification ran: in the isolated worktree, with `node_modules` installed by `npm ci` inside the worktree, and with the system Chromium (`CHROME_EXE=/usr/bin/chromium`) for the browser projects and Playwright.

## Findings

Each row gives the finding, the fix, the test that covers it, and the commit. "Fails before" means the test was run against the code before the fix and failed there.

### Critical

| ID    | Finding                                                                  | Fix                                                                                                                                                                                                                                          | Test                                                                                                                                      | Commit  |
| ----- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| CR-01 | Shortening the text at a late step crashed the page                      | The player clamps the step while rendering; the header reads the last step from the trace. A route error boundary shows a short message and a "Reload this page" button (a React handler, allowed by the content policy)                     | Three browser tests (go to end then shorten, clear, load the too-short example) and a boundary test. Fails before: yes, with `RangeError` | ff6e35c |
| CR-02 | A finished attack kept its result after an edit                          | Any change to text, key, mode, example or attack settings resets a finished, cancelled or failed result to idle. A run in progress is cancelled and keeps its notice. Use this key shows "Key applied. Run the attack again to compare."     | Three browser tests (text, key, Use this key). Fails before: yes                                                                          | 5c61198 |
| CR-03 | The reliability sentence quoted a rate measured with the true key length | The copy names the condition: "texts of N letters with a m-letter key were fully recovered in p of 200 runs", then the estimate caveat. When the table has no column for the estimated length, the copy says which measured length stands in | Copy assertions in `tests/ui/reliability-ranked.test.tsx` (updated to the new wording)                                                    | 8755905 |

### Warning

| ID    | Finding                                                                      | Fix                                                                                                                                                                                                                                                                                                                                         | Test                                                                                                                                                                                           | Commit                        |
| ----- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| WR-01 | Contradictory known letters reported as recovered                            | Conflicts are recorded per key position; the key shows "?" there; no recovery is reported; the view names the positions and says the known text or its position is probably wrong. The alert is styled as a problem                                                                                                                         | Engine: `knownPlaintext conflicts (WR-01)` (3 tests). UI: `tests/ui/known-plaintext-view.test.tsx`                                                                                             | 61c2bd6, aa59782              |
| WR-02 | The known-plaintext attack was given the typed key's length                  | A "Key length to assume" field defaults to the suggested length and follows it until edited. The typed key's length is never passed. In encrypt mode a full cover is reported only if its length and letters match the key used                                                                                                             | UI: three `WR-02` tests in `known-plaintext-view.test.tsx`; page test that the assumed length does not take the typed key's length                                                             | 61c2bd6, b503836              |
| WR-03 | The ciphertext-only progress bar went backwards                              | One total for the whole run: 20 length scores, then one step per kept column. The bar never decreases                                                                                                                                                                                                                                       | Engine: `WR-03` progress test in `vigenere-ciphertext.test.ts`. Fails before: yes                                                                                                              | f19e95c                       |
| WR-04 | A cancelled brute force run showed no candidates and said "candidates"       | The last progress snapshot is shown as the best keys tried, under a note that the run was partial. The status line says "keys tried"                                                                                                                                                                                                        | Browser test `WR-04` in `tests/ui/page.test.tsx` (runs five letters, cancels). Fails before: yes                                                                                               | f19e95c                       |
| WR-05 | A text with fewer than two letters "tried" every key and produced a speed    | Brute force refuses fewer than two letters with a reason. Run is disabled with the reason. No speed is recorded                                                                                                                                                                                                                             | Engine: refusal test. UI: `WR-05` test. Both fail before: yes. The old test "gives no candidates for a text with one letter" asserted the buggy behaviour and was replaced by the refusal test | f19e95c                       |
| WR-06 | The key-length warning ignored repeating keys                                | The warning uses the shortest repeating unit of the key                                                                                                                                                                                                                                                                                     | UI: `WR-06` test (21-letter key warns; a repeated 6-letter key does not). Fails before: yes                                                                                                    | f19e95c                       |
| WR-07 | "Often fails" with no number of letters and no reason for long keys          | One sentence for every often-fails reading: the letter count, the reason, the 12-letter rule, and "Try a longer text". "Not measured" is kept for the not-measured band only                                                                                                                                                                | Copy assertions in `reliability-ranked.test.tsx`                                                                                                                                               | 8755905                       |
| WR-08 | Decrypt mode loaded plaintext for two of three examples                      | Every example carries its ciphertext. Switching mode carries the current output across as the new input, so encrypt then decrypt is a round trip                                                                                                                                                                                            | UI: two `WR-08` tests. Engine: `every example can be decrypted` (3 tests)                                                                                                                      | b322151                       |
| WR-09 | Choosing an example replaced typed input without asking                      | The example list uses the Reset confirmation when typed input would be lost. Keep my input keeps it                                                                                                                                                                                                                                         | UI: two `WR-09` tests                                                                                                                                                                          | b322151                       |
| WR-10 | Focus was lost to the page body when a run started                           | Focus moves to Cancel when a run starts from the run area, and back to Run when it ends, unless the learner has moved elsewhere                                                                                                                                                                                                             | UI: two `WR-10` tests (start and cancel; quick finish)                                                                                                                                         | fb73c5a                       |
| WR-11 | Attack status was not announced; the histogram readout was `aria-live="off"` | One polite status region announces start, finish with the top result, cancel and failure. Progress ticks are not announced. The histogram announces keyboard moves only, through a separate polite region                                                                                                                                   | UI: `WR-11` (attack status, page) and `WR-11` (histogram, `histograms.test.tsx`)                                                                                                               | fb73c5a, f5edfec              |
| WR-12 | The tabula kept a cell moved by the arrow keys after the step changed        | The focused cell belongs to the step it was set on. Any step change returns the table to following the step                                                                                                                                                                                                                                 | UI: `tests/ui/tabula-follow.test.tsx`                                                                                                                                                          | fc78bc7                       |
| WR-13 | Alt and Ctrl chords (Alt + Left is Back) moved the player                    | The keymap ignores any key pressed with Ctrl, Alt or Meta                                                                                                                                                                                                                                                                                   | Engine: three `WR-13` tests in `player-reducer.test.ts`                                                                                                                                        | ab5460e                       |
| WR-14 | Run was disabled with no reason for text with no letters                     | Every disabled state gives its reason                                                                                                                                                                                                                                                                                                       | UI: `WR-14` test (text with no letters)                                                                                                                                                        | f19e95c                       |
| WR-15 | "Show all" for Kasiski repeats could never appear                            | The page passes up to 50 repeats; the first ten rows stay the default view                                                                                                                                                                                                                                                                  | UI: `WR-15` test (key A on the English text gives 23 repeats; Show all reveals them)                                                                                                           | 0151aa8                       |
| WR-16 | The demo note said "linked" but no link was rendered                         | The key-reuse row renders a router link to `/ciphers/one-time-pad`                                                                                                                                                                                                                                                                          | UI: `WR-16` test in `attack-map.test.tsx`                                                                                                                                                      | 0151aa8                       |
| WR-17 | The brute-force speed constant did not match its cited measurement           | 1.4 million keys per second (456,976 keys in 0.33 s is about 1,384,776 per second)                                                                                                                                                                                                                                                          | Engine: `brute-time.test.ts`; copy assertions in `attack-map.test.tsx` updated to "1.4 million"                                                                                                | 9e7a4b7                       |
| WR-18 | The example source was recorded but never shown                              | The Gutenberg example shows its source under the text field, with a link (`rel="noreferrer"`). The worked example has no public source and shows none                                                                                                                                                                                       | UI: `WR-18` test in `page.test.tsx`                                                                                                                                                            | b322151                       |
| WR-19 | Vigenere code sat in shared folders                                          | InputPanel, ReliabilityHint, KnownPlaintextView and RankedTable moved to `app/algorithms/vigenere/ui/`. The attack runner takes its wording as a copy prop. The player takes its tape ids and output pane id as props. `app/analysis` is unchanged, as the phase 3 lab uses it. A lint rule blocks `app/ui` from importing `app/algorithms` | Lint: the rule was checked to fire on a probe file under `app/ui`, then removed. Existing tests re-pointed to the new paths                                                                    | 470e619                       |
| WR-20 | The deploy job rebuilt the site instead of deploying the tested one          | The test job uploads `build/client` as an artifact; the deploy job downloads it and uploads those bytes without building                                                                                                                                                                                                                    | Workflow parsed as valid YAML. Not run on GitHub (see Not verified)                                                                                                                            | 879604f                       |
| WR-21 | No post-deploy check                                                         | A smoke job runs `scripts/smoke-live.mjs` against the deployed URL, with six attempts about 15 seconds apart. Rollback is not included, as the task required                                                                                                                                                                                | Script run against the local build: 7 of 7 pass. Not run against the live URL (see Not verified)                                                                                               | 879604f                       |
| WR-22 | Tests that would pass with the features broken                               | Regression tests for CR-01, CR-02, the cancelled snapshot, and the source line are in the browser project. The smoke script reads the page and family counts from the catalogue and checks that the home page lists every catalogue page                                                                                                    | Tests listed under each finding; smoke script                                                                                                                                                  | 879604f and the commits above |
| WR-23 | Necessity: four popup selectors could never match                            | Removed `listbox`, `combobox`, `option` and `menu` from the player's own-keys list. Kept button, input, select, textarea, `a[href]`, slider and grid                                                                                                                                                                                        | Covered by the modifier and existing CSP tests                                                                                                                                                 | ab5460e                       |
| WR-24 | Necessity: an unreachable branch in the worker                               | Replaced with one lookup: a name that is not an own key gets the unknown-attack error                                                                                                                                                                                                                                                       | Existing worker and harness tests                                                                                                                                                              | ab5460e                       |

### Added at the phase goal check

| ID    | Finding                                      | Fix                                                                                                                                                                                               | Test                                                                                                                            | Commit  |
| ----- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ------- |
| VG-01 | The too-short example did not explain itself | "Often fails. This text has 31 letters, too few for the letter patterns to show. Even 12-letter keys fail more than half the time at this length, and longer keys are harder. Try a longer text." | Browser test `VG-01` (loads the 31-letter example, runs the attack, checks the note, checks CIPHER is not ranked first). Passes | 8755905 |
| VG-02 | Key counts lost precision above 2^53         | Counts are BigInts; the displayed count for 26 to the power of 12 is 95,428,956,661,682,176                                                                                                       | Engine: exact output for lengths 1, 5, 11 and 12 (`brute-time.test.ts`)                                                         | 9e7a4b7 |

## Decisions applied

- CR-01: the step is clamped during render, and the route has an error boundary with a plain message and a reload button.
- CR-02: a run in progress is cancelled and keeps the existing notice. Use this key shows the key-applied notice after it clears the result.
- CR-03: the rate is labelled as measured with a key of the table's length, and the estimate caveat follows it. Band words are kept.
- WR-01: a conflict at one position is reported by position; the rest of the key is still shown.
- WR-02: the assumed length starts at the suggested length. It is never set from the typed key.
- WR-04: the partial brute force table uses the last snapshot and says "keys tried".
- WR-08: switching mode carries the output across, so encrypt then decrypt is a round trip.
- WR-09: the example list and the Reset button share one confirmation.
- WR-19: the four components with Vigenere wording moved into the Vigenere folder rather than being generalised. The shared runner and player take labels and ids as props.
- VG-01: the often-fails reading quotes no rate, so the note matches the example's wording exactly.

## Test changes to existing assertions (deliberate)

These existing tests encoded behaviour or copy that the fixes change. Each change follows a decision above, and none weakens a check of the feature:

- `tests/ui/reliability-ranked.test.tsx`: the copy assertions for the measured reading and for the often-fails reading now match the new wording (CR-03, WR-07, VG-01).
- `tests/ui/attack-runner.test.tsx`: the cancelled-run assertion passes the unit explicitly ("keys tried") (WR-04).
- `tests/ui/attack-map.test.tsx`: the speed copy says 1.4 million (WR-17). The attack map renders inside a router, for the WR-16 link.
- `tests/engine/vigenere-ciphertext.test.ts`: the first progress total is the combined total, 20 plus the kept columns (WR-03).
- `tests/engine/vigenere-known-brute.test.ts`: removed "gives no candidates for a text with one letter", which asserted the bug in WR-05. Its replacement tests the refusal.
- `tests/engine/examples.test.ts`: the decrypt check compares against the plaintext with ASCII letters in capitals, because the engine writes capitals.

## Not verified

- The GitHub workflow (WR-20, WR-21) was checked only for valid YAML and for the smoke script against a local build. It has not run on GitHub. The artifact actions are pinned to `upload-artifact@v4` and `download-artifact@v4`; those versions could not be checked against the registry from this environment.
- The live URL was not checked. The smoke job needs a deploy first.
- Screenshots were taken in the default theme only. The dark theme was not screenshotted for these states; the e2e axe checks run in both themes and pass.
- Some tests were written in the same step as their fix rather than before it. The fail-first run was done for CR-01, CR-02, WR-03, WR-04, WR-05 and WR-06. The others were checked by reading the old code, not by running it.
- The section-navigation test failed once under full parallel load and passed three times in isolation. It is a scroll-timing test and was not changed.

## Commits

```
ff6e35c CR-01 clamp the player step while rendering and add a route error boundary
5c61198 CR-02 clear a shown attack result when the input, key, mode or settings change
8755905 CR-03 WR-07 VG-01 state the measured condition in the reliability note
9e7a4b7 VG-02 WR-17 exact key counts and the measured brute force speed
61c2bd6 WR-01 WR-02 report known-plaintext conflicts and use an assumed key length
f19e95c WR-03 WR-04 WR-05 WR-06 WR-14 progress, partial brute force, guards and reasons
b322151 WR-08 WR-09 WR-18 decrypt examples, example confirmation and the source line
ab5460e WR-13 WR-23 WR-24 ignore modifier chords, prune dead selectors and worker branch
0151aa8 WR-15 WR-16 Show all for Kasiski repeats and a real link to the one-time pad page
fb73c5a WR-10 WR-11 keep focus in the run area and announce the run once
fc78bc7 WR-12 the tabula follows the step again after any step change
470e619 WR-19 keep Vigenere code out of the shared UI
879604f WR-20 WR-21 WR-22 deploy the tested site, smoke-check the live URL, derive counts
f5edfec WR-11 announce histogram keyboard moves once, not pointer moves
b503836 WR-02 the assumed key length is the learner's value, not the typed key's length
aa59782 WR-01 show a conflict or a wrong length as a problem, not a recovery
fbc01f4 lint the attack announcement dependencies
2705b40 WR-11 derive the announcement during render and use output for live regions
ff95858 docs(01): code review fix report
```

---

_Fixed: 2026-12-23_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
