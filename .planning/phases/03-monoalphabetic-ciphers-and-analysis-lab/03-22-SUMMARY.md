---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 22
subsystem: ui
tags: [substitution, monoalphabetic, hand-board, hints, lock, trace, pseudocode, key-row, inverse-key]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-21 (substitution key check, trace, listing, page frame and frequency leak)
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-01 (lock icon and InputPanel shell)
provides:
  - Pure hand board reducer with 26 guesses and 26 lock flags, a refusal for a locked row and for a letter already used
  - Hints: letter ranks against the English order, the most common ciphertext pairs, and the fixed English pairs line
  - HandBoard component: 26 guess fields, 26 lock toggles, counts line, hints and the plaintext so far, with keyboard and pointer paths
  - Break section How it breaks with the board, breaking the output in Encrypt mode and the typed text in Decrypt mode
  - Substitution step player with a key row that repeats the cipher letter for each plaintext letter, the UI-SPEC pseudocode for both modes, the Show the inverse key collapsible and the last valid key banner
affects: [03-23 search reducer, 03-24 search worker, 03-25 results, mapping picture and attack rows, 03-29 catalogue flip, MONO-04]

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 12198   # 48,791 added characters of the realized diff, divided by 4
  tasks: 4        # three plan tasks and the orchestrator's substitution gap task
  commits: 5      # MEASURED: git rev-list --count 054380495476d01b81f025816b86293905db4f93..HEAD

# Plan commit ledger (#3968). The base is the start HEAD of this worktree.
plan_head_before: 054380495476d01b81f025816b86293905db4f93
plan_head_after: d020c84dcead13cd5f3a4f41d601c5912df24ab7

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Board state is a pure reducer. A refused action returns the same state and a typed reason, and the UI formats the copy"
    - "A refused guess is never kept: a letter already used for another row is refused and names that row (UI-SPEC C38)"
    - "Key row as a tape filled step by step, written by links from a constant alphabet pane (FORMAT.md constant plus link rules)"
    - "Per-mode listing ids from the UI-SPEC pseudocode: lookup (encrypt) and unshift (decrypt), with inv-key in decrypt"

key-files:
  created:
    - app/algorithms/substitution/hand/board.ts
    - app/algorithms/substitution/hand/hints.ts
    - app/algorithms/substitution/ui/HandBoard.tsx
    - tests/engine/hand-board.test.ts
    - tests/ui/hand-board.test.tsx
  modified:
    - app/algorithms/substitution/page.tsx
    - app/algorithms/substitution/page.css
    - app/algorithms/substitution/trace.ts
    - app/algorithms/substitution/listing.ts
    - app/algorithms/substitution/ui/SubstitutionKeyArea.tsx
    - tests/engine/substitution.test.ts
    - tests/ui/substitution-page.test.tsx

key-decisions:
  - "The board never changes the encryption key. Its guesses do not reach the key field, the valid key or the output (UI-SPEC: the learner's guesses must not overwrite the key). This replaces the plan's key_link and Task 3 tests 1 and 2"
  - "A letter already guessed for another row is refused with the UI-SPEC copy, and the refused guess is not kept. The reducer therefore never holds two rows with the same letter"
  - "The board breaks the output in Encrypt mode and the typed text in Decrypt mode, which is the UI-SPEC Ciphertext from the input source. The practice ciphertext is not on the page yet"
  - "Hints are two lines under the board, always shown (UI-SPEC C37), not buttons that reveal one hint at a time"
  - "The lock label names the ciphertext letter, as the UI-SPEC row header and its Your guess for {L} field do"
  - "The key row fills step by step. A constant alphabet pane holds the key, so each key cell is written by a link from it and the trace checker passes"
  - "The encrypt listing has six UI-SPEC lines and no init line, so the start step highlights the loop line"

deviations-recorded-for-orchestrator:
  - "deviation: plan 03-22 Task 3 asked the board's valid key to become the page key. Not built, because the UI-SPEC and the orchestrator note keep the encryption key fixed. Task 3 tests were rewritten to assert that a guess changes neither the key field nor the output"
  - "deviation: plan Task 1 asked a conflicting guess to be kept and flagged. Not built, because UI-SPEC C38 says the entry is refused"
  - "deviation: plan Task 2 asked for hint buttons that reveal one hint at a time. The UI-SPEC shows both hint lines under the board"

patterns-established:
  - "Hand board copy: refusal and conflict texts are one pure function (refusalText) in the component, following UI-SPEC wording exactly"
  - "Tests that check the layout set the window width (page.viewport) as well as the wrapper, because the stacked phone layout follows the window"

requirements-completed: []
# MONO-04 is not finished by this plan. The search (03-23, 03-24), the results, the replay, the mapping picture, the attack rows,
# the break source and the practice text (03-25 to 03-28) and the catalogue flip (03-29) are still missing. MONO-04 stays open.

# Metrics
duration: 11min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 22: Hand Board Summary

**Hand board for the simple substitution break: 26 guess fields with lock toggles, refusal of repeated guesses, counts and hints, wired to the page's output, plus the step player's key row, UI-SPEC pseudocode, inverse-key collapsible and last valid key banner**

## Performance

- **Duration:** 11 min (wall clock, `date -u` at start 11:09:39Z and at summary write 11:20:29Z)
- **Tasks:** 4 (three from the plan, one substitution gap from the orchestrator)
- **Commits:** 5
- **Files:** 5 created, 7 modified

## Accomplishments
- The board reducer holds 26 guesses and 26 lock flags. A locked row refuses any change and keeps its guess. A letter already guessed for another row is refused and the message names that row.
- The hints give the letters ranked by count against the English order, the most common ciphertext pairs, and the fixed English pairs line. Hints never fill the board.
- The board renders with pointer, touch and keyboard paths. A letter sets the guess, Enter locks a guessed row, Backspace clears an unlocked row, and each lock is a labelled toggle with pressed state, the lock icon and the word Locked.
- At 768 pixels the table fits and each row keeps its field and toggle on one line. At 360 pixels the rows stack as label and value pairs, with 44 pixel targets.
- The page's How it breaks section holds the board. Its guesses never change the key field, the valid key or the output.
- The step player's key row repeats the cipher letter for each plaintext letter and fills as the steps run. Encrypt and decrypt use the UI-SPEC pseudocode, decrypt with its own inverse-key line. Show the inverse key is a closed Collapsible under the key field. A banner shows the last valid key while the typed key does not check.

## Task Commits

Each task was committed atomically:

1. **Plan Task 1: hand board reducer, conflict rule and hints** - `9d3ab9c` (feat)
2. **Plan Task 2: HandBoard component with lock toggles, hints and the counts line** - `7b89551` (feat)
3. **Plan Task 3: wire the board into How it breaks** - `798f6b6` (feat)
4. **Orchestrator gap: key row, full pseudocode, inverse key collapsible and last valid banner** - `d474af7` (feat)
5. **Width check for the board at 768 and 360 pixels** - `d020c84` (test)

## Files Created/Modified
- `app/algorithms/substitution/hand/board.ts` - pure reducer: guesses, locks, refusals, counts and plaintext so far
- `app/algorithms/substitution/hand/hints.ts` - letter ranks, top pairs, pairs sentence, English rank line
- `app/algorithms/substitution/ui/HandBoard.tsx` - the board component
- `app/algorithms/substitution/page.tsx` - break section, key row tape, banner, inverse key wiring
- `app/algorithms/substitution/trace.ts` - alphabet pane, per-character key row, per-mode line ids
- `app/algorithms/substitution/listing.ts` - UI-SPEC pseudocode for encrypt (six lines) and decrypt (seven lines)
- `app/algorithms/substitution/ui/SubstitutionKeyArea.tsx` - Show the inverse key Collapsible
- `app/algorithms/substitution/page.css` - board, banner and inverse key styles
- `tests/engine/hand-board.test.ts` - 17 reducer and hint tests
- `tests/ui/hand-board.test.tsx` - 15 board, page wiring and width tests
- `tests/engine/substitution.test.ts` - updated for the UI-SPEC ids and the key row
- `tests/ui/substitution-page.test.tsx` - updated slice-1 break test; inverse key and banner tests added

## Decisions Made
See `key-decisions` in the frontmatter. The main ones: the board never touches the encryption key, a repeated letter is refused rather than kept, and the board breaks the page's own ciphertext until the practice text arrives.

## Deviations from Plan

### Auto-fixed Issues

None needed for correctness. The fixes during the run were test and style fixes that stayed inside the new files:
- Prettier reformatted the new files before each commit (format only).
- A lint warning about `role="status"` on the banner was fixed by using the `output` element (same behaviour, no new rule disabled).
- The 768 and 360 pixel tests first failed because the stacked layout follows the window width, not the wrapper. The tests now set the window with `page.viewport`, as other tests in the project do.

### Deviations from the plan's wording (recorded for the orchestrator)

**1. The board does not become the page key.** The plan's key_link and Task 3 asked that a complete, conflict-free board become the page key. UI-SPEC and the orchestrator note keep the encryption key fixed, so the guesses are a separate exercise. Task 3 tests 1 and 2 were rewritten to assert that a guess changes neither the key field nor the output. The board's ciphertext is the page's output in Encrypt mode and the typed text in Decrypt mode.

**2. A repeated letter is refused, not kept.** The plan's Task 1 test 4 and must-have said a conflicting guess is kept and flagged. UI-SPEC C38 says the entry is refused. The reducer follows UI-SPEC, so the state never holds a conflict. The refusal names the other row, and the copy is the UI-SPEC copy.

**3. Hints are always shown.** The plan's Task 2 test 3 asked for hint buttons that reveal one hint at a time. UI-SPEC C37 shows both hint lines under the board, so they are always shown.

**4. The lock label names the ciphertext letter.** The plan's must-have said "Lock guess for {L}" with L the plaintext letter. The UI-SPEC row header, the "Your guess for {L}" field and the rest of the board identify a row by its ciphertext letter, so the label uses the ciphertext letter.

**5. The count line shows filled and locked totals.** The plan's must-have said the check count shows filled and locked totals. The page shows "2 of 26 letters guessed. 1 locked." The UI-SPEC "Check the board" control counts matches and is practice-only, so it is not built here (see Not done).

**6. The break source is fixed to Ciphertext from the input.** The practice ciphertext and the Break this ciphertext toggle are not on this page yet. The board breaks the output in Encrypt mode and the typed text in Decrypt mode.

**7. Body copy trimmed.** The "Break it by hand" body keeps its first two sentences. The third sentence, "Locked guesses stay when you run the search", is left for the search plan, because no search exists yet.

**8. Singular for one.** The pairs line reads "1 time" for a count of one. UI-SPEC shows only "times".

**9. English rank line reading.** The UI-SPEC row line is "Rank {r} in your text. English rank {e}: {E}." The row shows the English letter expected at the row's rank, with e equal to r, because the spec leaves the reading open.

**10. Trace shape change, same envelope.** The constant 26-letter key pane became a constant alphabet pane (id `alpha`). A new key row (id `key`) holds one cell per displayed character, as the Caesar key row does. Each key cell is written by a link from its alphabet cell, and a passed-through character's key cell has an empty link. The line ids follow the UI-SPEC pseudocode: `lookup` in encrypt and `unshift` in decrypt, with `inv-key` in decrypt. The encrypt start step highlights `loop`, because the UI-SPEC encrypt listing has no init line. TRACE_FORMAT_VERSION is unchanged, because no new pane kind or envelope field was added.

**11. Slice-1 test changed on purpose.** The test "How it breaks has its heading and no attack rows or search in this slice" asserted zero buttons and no "Break it by hand" text. The section now holds the board, so the test asserts 26 lock toggles, the h3 heading and no Run search button.

**12. Plan commit ledger written late.** The plan's ledger step (protocol 0c) was not run before the first commit. The ledger was written after the fifth commit with the worktree's expected base `054380495476d01b81f025816b86293905db4f93`, which is the HEAD this run started from. The measured commit count is therefore exact.

**13. Tests and code in one commit per task.** The plan marks Task 1 as a tracer and does not set `tdd="true"`, and workflow.tdd_mode is false. Each task's tests were written first and committed with its code.

## Auth gates
None.

## Known Stubs
None. The board's search, break source, practice text and mapping picture are not stubs in this plan. They are unbuilt sections, listed under Not done.

## Threat Flags

None. The board takes typed letters and a ciphertext, with no network, storage or new trust boundary. No package was added, so `package.json` is unchanged. The plan's threat register:
- T-03-35 (true key loaded into the board): mitigated. The board takes only the ciphertext. A test asserts the How it breaks section holds no working key text.
- T-03-36 (conflicting guesses used as the page key): mitigated. The board never feeds the key, and a conflicting guess is refused.
- T-03-SC (npm installs): mitigated. No package added.

## Not done or not verified

Owners are the later plans in this phase, as read from their PLAN.md files and the orchestrator notes:
- **Mapping picture and "Mapping as text"** (How it works item 1): plan 03-25, per the orchestrator note.
- **Search, curve, replay, ranked restarts, too-short example, reliability note, the cancel and run controls**: plans 03-23, 03-24, 03-25, 03-26, 03-27 and 03-28.
- **Attack map rows and the frequency demo anchor**: plan 03-25.
- **Give up and show the practice key, and Check the top key**: plan 03-25.
- **Check the board** (practice only, counts matches): needs the practice text. No plan I read names the substitution practice text, so this has **no owner found** and needs an orchestrator decision.
- **Break this ciphertext toggle on the substitution page**: the shared BreakSource is built in plan 03-10 and used by the affine page in plan 03-14. No plan I read names it on the substitution page, so the owner is **not found**.
- **Copy link and Open in the lab**: plan 03-29.
- **Known-plaintext attack row**: not in this slice. The plans read did not name an owner for the substitution row.
- **E2E (Playwright) not run.** The substitution catalogue entry is still `available: false`, and no e2e spec names this page. The production build passes and pre-renders the page.
- **Layout at 1280 px and the full site width check** (e2e/responsive.spec.ts) not run. The 768 and 360 pixel checks are in the UI tests, under the test runner's window.

## Checks run

| Check | Result |
|-------|--------|
| Worktree branch check (wtcheck.sh) | ok, exit 0 |
| `npm ci --prefer-offline` | exit 0 |
| `npm run typegen` | exit 0 |
| `npx vitest run --project engine tests/engine/hand-board.test.ts` | 17 passed, exit 0 |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/hand-board.test.tsx` | 15 passed, exit 0 |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/substitution-page.test.tsx tests/ui/hand-board.test.tsx` | 29 passed (before the width tests), exit 0 |
| `npx vitest run --project engine tests/engine/substitution.test.ts tests/engine/trace-contract.test.ts` | 78 passed, exit 0 |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 (warnings only, in app/algorithms/aes/ui/Avalanche.tsx and app/algorithms/vigenere/page.tsx, which this plan did not change) |
| `npm run format:check` | exit 0 |
| `npx vitest run --project engine` (whole project) | 54 files, 898 tests passed, exit 0 |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole project) | 56 files, 739 tests passed, exit 0 |
| `npm run build` (react-router build and postbuild) | exit 0, 88 HTML files |

## Self-Check

- Commits 9d3ab9c, 7b89551, 798f6b6, d474af7 and d020c84 exist on the worktree branch.
- Created files exist: app/algorithms/substitution/hand/board.ts, app/algorithms/substitution/hand/hints.ts, app/algorithms/substitution/ui/HandBoard.tsx, tests/engine/hand-board.test.ts, tests/ui/hand-board.test.tsx.
- STATE.md and ROADMAP.md were not changed.

## Self-Check: PASSED
