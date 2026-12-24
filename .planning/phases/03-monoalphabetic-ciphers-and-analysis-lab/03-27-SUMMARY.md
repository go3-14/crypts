---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 27
subsystem: ui
status: partial   # placement check (Task 3) and the separate block of the plan are not built; see deviations
tags: [substitution, search, comparison, worker, teaching-example]

requires:
  - phase: 03-24
    provides: the search worker, its registry entry, the run state and the Run search path
  - phase: 03-26
    provides: the committed reliability table and the reliability note
provides:
  - a 40 letter too-short example, reached through the example select, that shows the search's best key next to the key used
  - the UI-SPEC comparison block "Your key and the search result" with its three cases
  - an optional compare key on the search job, scored by the worker over the same first 400 letters
affects: [03-25 results panel, 03-24 search worker, phase 03 verification of MONO-04]

actuals:
  tokens: 9141   # chars/4 over the 36563 character diff from base 9c243d8 to HEAD
  tasks: 2       # plan tasks 1 and 2 done; task 3 placement tests not written (see deviations)
  commits: 5     # MEASURED: git rev-list --count 9c243d8..HEAD

tech-stack:
  added: []
  patterns:
    - "Optional compare key on the search job: scored in the worker, never on the page thread"
    - "Keys that decrypt the text to the same letters are the same result"

key-files:
  created:
    - app/algorithms/substitution/short-example.ts
    - app/algorithms/substitution/comparison.ts
    - app/algorithms/substitution/ui/KeyComparison.tsx
    - tests/engine/substitution-short.test.ts
    - tests/ui/short-example.test.tsx
  modified:
    - app/algorithms/substitution/examples.ts
    - app/algorithms/substitution/page.tsx
    - app/algorithms/substitution/page.css
    - app/algorithms/substitution/ui/ResultsPanel.tsx
    - app/algorithms/substitution/attacks/searchJob.ts
    - app/algorithms/substitution/attacks/search.worker.ts
    - app/algorithms/substitution/ui/useSearchRun.ts
    - app/algorithms/substitution/searchRun.ts
    - tests/engine/search-job.test.ts
    - tests/engine/search-run.test.ts
    - tests/ui/search-results.test.tsx

key-decisions:
  - "The too-short example is the 40 letter sentence 'Has he, has my nephew, made you an offer of marriage?' (Pride and Prejudice, Chapter 56) with the key JHNLKARBDTVOWXYFSEGCUMIPQZ, replacing the first 42 letter choice, which did not give a higher-scoring wrong key with seed 7000 (coordinator decision, UI-SPEC C44)."
  - "No special seed. The example runs like any text, with a fresh seed each run, so no lesson depends on a chosen seed."
  - "The comparison is one block in the search results, with the three UI-SPEC cases, drawn only for a finished run that scored the key used in Encrypt mode with the input source. The separate auto-running block of the plan is not built (UI-SPEC places the comparison in the results)."
  - "'The search found your key' is shown when the best key decrypts the text to the same letters as the key used. When the keys differ only for letters that do not occur, a line says those letters cannot be determined."
  - "The key used is scored by the worker for the same first 400 letters the search scored."

patterns-established:
  - "Comparison copy is computed in a pure module (comparison.ts) and the component only renders it."

requirements-completed: []  # MONO-04 is only partly covered here (the too-short comparison). Left open for the orchestrator. Still missing for MONO-04: the placement and reliability-note check of plan Task 3.

coverage:
  - id: D1
    description: "A 40 letter too-short example, reached through the example select, loads the sentence and its key and switches the break to the input"
    requirement: "MONO-04"
    verification:
      - kind: automated_ui
        ref: "tests/ui/short-example.test.tsx#choosing the too-short example loads its sentence and key"
        status: pass
  - id: D2
    description: "Over 40 seeds at 20 restarts, the best key decrypts the sentence differently from the true key and scores strictly higher"
    requirement: "MONO-04"
    verification:
      - kind: unit
        ref: "tests/engine/substitution-short.test.ts#too-short example over many seeds at 20 restarts"
        status: pass
  - id: D3
    description: "The comparison block shows the three UI-SPEC cases with the engine's scores"
    requirement: "MONO-04"
    verification:
      - kind: unit
        ref: "tests/engine/substitution-short.test.ts#the comparison copy for the search result and the key used"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/short-example.test.tsx#the block shows the wrong-key-higher copy when the best key scores higher"
        status: pass
  - id: D4
    description: "The worker scores the key used over the first 400 letters; absent without a compare key"
    verification:
      - kind: unit
        ref: "tests/engine/search-job.test.ts#the compare score on the done message"
        status: pass

## Performance

- **Duration:** about 13 minutes of wall clock (13:00:50Z to 13:13:24Z, not counting the stop for the coordinator's decision)
- **Commits:** 5 (1704080, 7fa11c6, 39abe89, 16d6826, 8829b9d)

## Accomplishments

- Engine test over 40 seeds at 20 restarts: the best key differs from the true key on the sentence's letters and scores strictly higher, scored with the committed quadgram table. No score is typed in the test.
- Worker: optional `compareKey` on the start message, and `compareKey` and `compareScore` on the done message, both null for a run with no valid key. Scored over the first 400 letters, as the search does.
- Example select option "Too-short example, 40 letters", with the UI-SPEC source line. Choosing it loads the sentence and key and switches the break to the ciphertext from the input.
- Results block "Your key and the search result" with the three UI-SPEC cases, and the absent-letters note when a key differs only in letters that do not occur.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] First example did not behave as the plan describes**
- **Found during:** Task 1 (engine test with seed 7000 and 20 restarts)
- **Issue:** The 42 letter sentence gave a best candidate scoring -174.00 against -168.17 for the true key. The premise did not hold.
- **Fix:** Stopped and reported. Coordinator decision: replace the sentence with the 40 letter one, drop the seed, and test over 40 seeds. The 40 seed test passes.
- **Commit:** 1704080

**2. [Design change - coordinator decision] Plan and UI-SPEC disagreed on the block**
- **Plan:** a separate ShortExample block that runs the seeded search itself, placed in How it breaks next to the reliability note.
- **UI-SPEC:** a comparison in the search results, shown with the input source in Encrypt mode, with three cases.
- **Resolution:** UI-SPEC followed, as the orchestrator's note asks. No separate auto-running block. `ShortExample.tsx` is not created; the block is `ui/KeyComparison.tsx`.

**3. [Scope - outside the plan's file list] Worker compare score**
- Approved by the coordinator. Touched `attacks/searchJob.ts`, `attacks/search.worker.ts`, `ui/useSearchRun.ts`, `searchRun.ts`, plus their tests, and `tests/ui/search-results.test.tsx` (a fixture gained the two new fields so it typechecks).

**4. [Scope - outside the plan's file list] `examples.ts`, `ResultsPanel.tsx`, `comparison.ts`, `page.css`** were changed to carry the example option, the block and its styles.

## Deviations not built (plan items still open)

- Plan Task 3 (placement next to the reliability note for the 40 letter row, and the check that the 40 letter lookup says so): not written. The reliability note is the existing `SearchRunner` note above Run, unchanged. The block sits in the search results.
- Plan Task 2's loading, stopped and worker-unavailable states for a separate block: not built, since there is no separate block. The search's own status copy covers those states, and the block is absent until a run finishes.
- Plan test "the block sits in How it breaks next to the reliability note": not met as written. The block is in How it breaks, inside the search results.

## Checks run

| Check | Command | Exit |
|---|---|---|
| Engine, the example and comparison tests (before the page work) | `npx vitest run --project engine tests/engine/substitution-short.test.ts` | 0 (44 passed) |
| Engine, the whole project (final) | `npx vitest run --project engine` | 0 (70 files, 1077 tests) |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 |
| Format | `npm run format:check` | 0 |
| UI, the whole project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 (73 files, 932 tests) |
| UI, the new example and block tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/short-example.test.tsx` | 0 (8 passed) |
| UI, substitution after the stylesheet change | the five substitution UI test files | 0 (71 passed) |
| E2E, accessibility and responsive, temporary build with the page open | `CHROME_EXE=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npx playwright test e2e/a11y.spec.ts e2e/responsive.spec.ts` | 0 (41 passed) |
| Build, temporary catalogue flip | `npm run build` | 0 |

The catalogue flip for the substitution page was restored before the final commit. `app/catalogue/catalogue.json` is unchanged.

## Screenshots

Taken on a temporary build with the page open, from `/home/gopi/Work/dev_shit/crypts/.claude/worktrees/agent-a05c356daa32c04fa` through the example select, then Run search:

- `/tmp/claude-1000/s/499901115786/scratchpad/a05-shots/cmp-1280-dark.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/a05-shots/cmp-1280-light.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/a05-shots/cmp-360-light.png`
- `/tmp/claude-1000/s/499901115786/scratchpad/a05-shots/cmp-360-dark.png`

All four showed the wrong-key-higher case with the block boxed and readable, no console errors, a page width equal to the viewport, and one h1.

## UI-SPEC items for this part: missing or different

1. **Block shown for every case.** UI-SPEC's text says the block "appears only when the best key differs and scores higher". Its own three cases include the other two. Built as the coordinator asked: all three cases, for any finished run in Encrypt mode with the input source. UI-SPEC wording to be reconciled.
2. **Copy row "Too-short, found the key used"** is "The search found your key." as written. The absent-letters note is an addition from the coordinator, with its own copy in `comparison.ts`.
3. **Placement.** UI-SPEC places the block after "Check the top key" and before "Replay the best restart". It sits after the practice controls. The Replay section is not in `ResultsPanel` at all (grep finds no "Replay the best restart" in `app/`). That is outside this part. No plan in my list owns it. Owner: none found.
4. **Worked case copy.** UI-SPEC (line 683) says the 40 letter row is "2 of 300" at 20 restarts. The committed `attacks/reliability.json` says 1 of 300. The page reads the file, so it shows 1 of 300. Needs a UI-SPEC correction.
5. **Example source copy.** Built exactly as the UI-SPEC row, including the second sentence about choosing it.
6. **Example label.** "Too-short example, 40 letters" as the UI-SPEC row says. The Caesar example still reads 12 letters, unrelated.

## Known Stubs

None.

## Threat Flags

None. The compare key is the learner's own key, validated in the engine before it is scored, and it is never rendered from the worker's output as HTML.

## Self-Check

- Files created and modified: checked by `git status` (clean after the last commit) and by the commits above.
- Commits exist: `git rev-list --count 9c243d8..HEAD` gives 5.
- STATE.md and ROADMAP.md not touched.
- No package added or changed.

## Self-Check: PASSED
