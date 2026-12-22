---
phase: 01-live-site-and-first-cipher
plan: 09
subsystem: ui
tags: [vigenere, attacks, attack-map, reliability, ranked-candidates, known-plaintext, attack-runner, react, base-ui, vitest-browser]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    plan: 03
    provides: "Icon component and the design tokens used by the attack styles"
  - phase: 01-live-site-and-first-cipher
    plan: 05
    provides: "AttackMapRow and AttackState types, and the useAttack hook the runner receives"
  - phase: 01-live-site-and-first-cipher
    plan: 06
    provides: "reliabilityFor, ciphertextOnly, knownPlaintext and bruteForce result types"
provides:
  - "VIGENERE_ATTACK_MAP: the six Vigenere attack rows in table order"
  - "AttackMap table with eight columns and the stacked phone form"
  - "bruteTimeCopy, formatKeyCount and formatDuration with the research speed labelled"
  - "ReliabilityHint: band in words, tabulated numbers quoted, not-measured copy with no percentage"
  - "RankedTable: top ten candidates, gap line, Use this key, recovered role only for a match"
  - "KnownPlaintextView: covered key letters in the recovered role, uncovered letters as ?"
  - "AttackRunner shell: mode toggle, run and cancel, progress bar, Escape to cancel, and every state copy"
affects: [01-10, 01-11, 01-12]

# Actuals (#2632): chars/4 over the 12 files changed by this plan (48701 characters)
actuals:
  tokens: 12175
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Attack components take their data and callbacks as props; the runner never creates a worker or a timer"
    - "Vigenere numbers and wording live in app/algorithms/vigenere and reach the shared components as props"
    - "Recovered role (star marker, green) only for values the page verifies; intermediate role (hollow square, grey) for everything else"
    - "Table rows become stacked label and value blocks below 640px with CSS and data-label attributes, so the DOM has one table"

key-files:
  created:
    - app/algorithms/vigenere/attack-map.ts
    - app/algorithms/vigenere/bruteTime.ts
    - app/ui/attacks/AttackMap.tsx
    - app/ui/attacks/ReliabilityHint.tsx
    - app/ui/attacks/RankedTable.tsx
    - app/ui/attacks/KnownPlaintextView.tsx
    - app/ui/attacks/AttackRunner.tsx
    - app/ui/attacks/Markers.tsx
    - app/ui/attacks/attacks.css
    - tests/ui/attack-map.test.tsx
    - tests/ui/reliability-ranked.test.tsx
    - tests/ui/attack-runner.test.tsx
  modified: []

key-decisions:
  - "The reliability note takes its two not-measured limits (31 letters, key length 12) as props from attack-map.ts, so the shared component carries no Vigenere numbers"
  - "The reliability copy reads 'Often fails' with the not-measured sentence for a long key, and gives no percentage, because reliabilityFor returns a null probability there"
  - "The brute force feasibility cell shows the note alone when the note already names the feasibility, so 'toy parameters only' is not repeated"
  - "The runner shows the page's progress label when given one, otherwise the engine's label, otherwise 'Scoring key lengths: 0 of 20'"
  - "A generic worker stop message ('The attack stopped.') is not repeated inside the error sentence"
  - "The known plaintext key is an ordered list with one item per key position, so screen readers hear the positions in order"
  - "The matched candidate also keeps its row highlight and Top label when it is rank 1"
  - "Shape markers (star, hollow square) sit beside every role colour so no role is identified by colour alone"

patterns-established:
  - "Attack map row: one AttackMapRow per attack, cause and feasibility each with their own note"
  - "Reliability reading is quoted from the measured cell (rowN and columnM), never from the current text length, except in the too-short sentence"
  - "Brute force time copy always names its speed: the research figure (null) or this browser's run (a number)"

requirements-completed: [ATTK-01, ATTK-02, ATTK-04, ATTK-05, ATTK-06]

coverage:
  - id: D1
    description: "Six attack rows in table order; the brute force row reads toy parameters only and up to 5 letters; the map shows the same eight columns with cause and feasibility separate"
    requirement: "ATTK-01"
    verification:
      - kind: automated_ui
        ref: "tests/ui/attack-map.test.tsx#AttackMap renders six body rows and eight header cells"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/attack-map.test.tsx#the brute force row reads toy parameters only and up to 5 letters"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/attack-map.test.tsx#cause and feasibility sit in separate columns"
        status: pass
    human_judgment: true
  - id: D2
    description: "Brute force time copy names the research speed when nothing ran, and this browser's speed after a run; key counts use comma separators"
    requirement: "ATTK-06"
    verification:
      - kind: automated_ui
        ref: "tests/ui/attack-map.test.tsx#bruteTimeCopy quotes the research speed when nothing ran on the page"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/attack-map.test.tsx#bruteTimeCopy names this browser's speed when a run has finished"
        status: pass
    human_judgment: false
  - id: D3
    description: "Reliability hint quotes the tabulated cell (198 of 200 at 300 letters and key length 6), names Often fails for 31 letters at key length 3 (58 of 200), and says key lengths above 12 were not measured with no percentage"
    requirement: "ATTK-06"
    verification:
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#ReliabilityHint quotes the tabulated cell for 300 letters and key length 6"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#ReliabilityHint for key length 13 says not measured and gives no rate"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#ReliabilityHint for the 31 letter example at key length 13 reads often fails with no percentage"
        status: pass
    human_judgment: false
  - id: D4
    description: "Ranked table shows the gap between rank 1 and rank 2 (0.041), Use this key passes the row's key, and a matching candidate reads Matches the key you used"
    requirement: "ATTK-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#RankedTable shows the gap between rank 1 and rank 2"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#Use this key passes the row's key to onUseKey"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#a matching candidate is labelled Matches the key you used"
        status: pass
    human_judgment: false
  - id: D5
    description: "Known plaintext view covers key positions 1, 2 and 3 of 5 and shows ? for the uncovered positions; a complete key reads as recovered"
    requirement: "ATTK-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#KnownPlaintextView covers key positions 1, 2 and 3 and shows ? for the rest"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/reliability-ranked.test.tsx#KnownPlaintextView marks a complete key as recovered"
        status: pass
    human_judgment: false
  - id: D6
    description: "Attack runner shows the disabled reason, running progress with Cancel attack, the partial count, the error sentence, the idle heading, Escape to cancel, and Run attack calling onRun with the mode"
    requirement: "ATTK-04"
    verification:
      - kind: automated_ui
        ref: "tests/ui/attack-runner.test.tsx"
        status: pass
    human_judgment: false

# Metrics
duration: approximately 60 min
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: 088f0c9f63e677919e85c04bb95db85fef4d08e4
plan_head_after: f6029b416c52f78fb0fca8b4d6188a6d9ff6b615
---

# Phase 1 Plan 09: Attack Map, Reliability Note, Ranked Results and Attack Runner Summary

**Attack map table with a phone stacked form, reliability note quoting measured cells, ranked candidates with a gap line and a verified-only recovered role, known plaintext coverage, and the attack runner shell with progress, cancel and every state**

## Performance

- **Duration:** approximately 60 min
- **Tasks:** 3 of 3
- **Files:** 12 created, 0 modified

## Accomplishments

- The six Vigenere attack rows live in `app/algorithms/vigenere/attack-map.ts`, with cause and feasibility in separate columns and the brute force row marked toy parameters only, up to 5 letters.
- `AttackMap` renders the eight columns in one table. Below 640px the CSS turns each row into a block with the attack name as a heading and the other seven fields as label and value pairs. Between 640px and 1023px the table scrolls inside its box with a sticky header.
- `bruteTimeCopy` quotes "about 1.3 million keys per second, the speed measured on our test machine" when nothing has run, and "the speed this browser just ran" when a run has finished. It never presents the constant as this browser's speed.
- `ReliabilityHint` names the band in words and quotes the tabulated row and column. Key lengths above 12 and texts under 31 letters are reported as not measured, with no percentage.
- `RankedTable` shows the top ten candidates, the gap between rank 1 and rank 2, a Use this key button per row, and the recovered role (star, green) only on the row that equals the key used in encrypt mode.
- `KnownPlaintextView` shows covered key letters in the recovered role and uncovered positions as dashed "?" cells in the intermediate role.
- `AttackRunner` shows the title, the Attack toggle, the mode controls, Run attack (disabled while running or when not runnable, with the reason beside it), Cancel attack only while running, a 4px progress bar with no transition, Escape to cancel, and the idle, done, partial, error and unsupported states.

## Rendered Hint Text (analysis example)

The analysis example (300 letters, key CIPHER) ranks CIPHER first and reads at key length 6:

> **Usually works.** In our tests with 300 letters and key length 6, the page recovered the full key in 198 of 200 texts. Check the gap between rank 1 and rank 2 before trusting it.

The 31-letter example at suggested length 13 reads:

> **Often fails.** Key lengths above 12 were not measured, so there is no success rate to show.

## Browser and Checks

- Browser tests ran in headless Chromium at `/usr/bin/chromium`, passed through `CHROME_EXE`. The path is not written into any committed file.
- `npx vitest run --project ui tests/ui/attack-map.test.tsx tests/ui/reliability-ranked.test.tsx tests/ui/attack-runner.test.tsx`: 3 files, 27 tests, all pass.
- `npx tsc -p tsconfig.json --noEmit`: exit 0.
- `npx prettier --check` on every new file: pass.
- `npx oxlint --type-aware --config .oxlintrc.json` on the new files: exit 0, with 3 jsx-a11y warnings in `AttackRunner.tsx` (see Deviations).
- Screenshots (not committed) were checked by eye in light and dark: the attack map at 1200px and at 390px, a finished ranked table with CIPHER matched, a running state with progress and the cancel button, known plaintext with covered and uncovered letters, and the not-measured and often-fails notes.

## Task Commits

1. **Task 1: Attack map rows, the table, and the brute force time copy** - `955891f` (feat)
2. **Task 2: Reliability hint, ranked table and known plaintext view** - `477f413` (feat)
3. **Task 3: Attack runner shell and its behaviour test** - `f6029b4` (feat)

## Files Created

- `app/algorithms/vigenere/attack-map.ts` - the six rows and the reliability limits (31 letters, key length 12)
- `app/algorithms/vigenere/bruteTime.ts` - research speed, key count and duration formatting, brute force time copy
- `app/ui/attacks/AttackMap.tsx` - the attack map table and its stacked phone form through CSS
- `app/ui/attacks/ReliabilityHint.tsx` - reliability note
- `app/ui/attacks/RankedTable.tsx` - ranked candidates table with the gap line and the match note
- `app/ui/attacks/KnownPlaintextView.tsx` - known plaintext key cells and preview
- `app/ui/attacks/AttackRunner.tsx` - runner shell
- `app/ui/attacks/Markers.tsx` - star and hollow square markers for the recovered and intermediate roles
- `app/ui/attacks/attacks.css` - styles for all the attack components, using tokens only
- `tests/ui/attack-map.test.tsx`, `tests/ui/reliability-ranked.test.tsx`, `tests/ui/attack-runner.test.tsx` - browser tests

## Decisions Made

- The reliability note takes its not-measured limits as props, supplied from `attack-map.ts`, so the shared component carries no Vigenere numbers. The plan's `keyLength` prop was dropped because the copy quotes the tabulated `columnM`.
- The long-key case reads "Often fails" when the band is often-fails, with the not-measured sentence and no percentage. The reliability table has no value above key length 12.
- Feasibility shows the note alone when the note already contains the word (brute force: "toy parameters only (short keys)"), so the cell does not repeat itself.
- The runner's progress label prefers the page's `progressLabel`, then the engine label, then the default.

## Deviations from Plan

### Auto-fixed or planned variations

**1. [Rule 2 - Missing critical] Attack runner error sentence avoids a doubled phrase**
- **Found during:** Task 3
- **Issue:** `useAttack` reports "The attack stopped." when the worker itself fails. Inserting that into "The attack stopped: {reason}." would repeat the phrase.
- **Fix:** `stoppedCopy` substitutes "the worker stopped unexpectedly" for that generic message and strips a trailing full stop from other messages.
- **Files modified:** `app/ui/attacks/AttackRunner.tsx`
- **Committed in:** `f6029b4`

**2. [Planned variation] Extra files**
- `app/ui/attacks/attacks.css` and `app/ui/attacks/Markers.tsx` were not named in `files_modified`. The brief allows a styles file next to the component; the marker component is shared by the ranked table and the known plaintext view.

**3. [Planned variation] Prop changes**
- `ReliabilityHint` takes `limits` instead of `keyLength` (see Decisions).
- `KnownPlaintextView` takes the `KnownPlaintextResult` type from plan 01-06 and renders its `label` with a full stop.
- `RankedTable` declares its own `RankedCandidate` shape, so it does not import the Vigenere candidate type.

### Copy not applied (for the coordinator)

**4. [Copy conflict] Partial count without thousands separators**
- The plan's test expects "Partial. Cancelled after 1240 of 4000 candidates." The UI spec's surface example shows "1,240 of 4,000". This plan follows the plan's test text. The engine's own progress labels already use commas, so the runner and the engine label differ in style. The page in plan 01-11 or the coordinator should decide one format.

**5. [Copy not implemented here] Accepted candidate copy**
- The UI spec's "Accepted candidate, not verified" label belongs to the page composition in plan 01-11. Use this key calls the callback only.

### Lint warnings left in place (not errors)

**6. [Lint] Three jsx-a11y warnings in `AttackRunner.tsx`**
- `no-static-element-interactions` on the section that handles Escape, `prefer-tag-over-role` on the progress bar (`progressbar` role), and on the status line (`status` role). Converting the progress bar to a `<progress>` element and the status line to `<output>` would change the styling, so the roles were kept. Lint exits 0.

## Issues Encountered

- The plan's `reliabilityFor(300, 6)` assertion (198 of 200) holds against the measured table (row 300, column 6 is 0.99). The brief's corrections (key length 7 is 0.97; the 31-letter example at key length 13 is often-fails with long-key) were implemented as given; the code already matched them.
- The first run of the reliability test failed because the sentence sits inside a paragraph with the bold lead, so an exact text match missed it. The test lookups now use substring matching. The expected sentences are unchanged.
- Vitest screenshots could only be written inside the test project directory, so the temporary screenshot harness wrote to a folder under `tests/ui`. That harness and its output were removed before the commits, and the images were copied to the scratchpad.

## Known Stubs

None. Every row, state and copy string is wired to real data or to the plan's copy.

## Deferred Issues

None.

## Threat Flags

None. Candidate keys and previews are rendered as text only. The recovered role is applied only by the `RankedTable` match prop and the `KnownPlaintextView` coverage, as the threat register requires; the page logic that sets those props is tested in plan 01-11.

## Requirement Notes

- `requirements-completed` lists the plan's frontmatter IDs. `.planning/REQUIREMENTS.md` and `.planning/WINDOWS.md` were not edited, as the parallel-wave rule requires.
- ATTK-04's edge case is covered: the runner disables Run while a run is active.

## Self-Check

- Files: all 12 created files exist and are committed (`git status` is clean for them).
- Commits: `955891f`, `477f413` and `f6029b4` are ancestors of HEAD on `worktree-agent-a6d83e0ca3039e987`.
- Checks: the three browser test files pass (27 of 27), and the type check exits 0.
- Policy: no em dashes in the files, no home directory paths, no personal details in the commit messages.

## Self-Check: PASSED
