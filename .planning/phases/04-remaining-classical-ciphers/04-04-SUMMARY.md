---
phase: 04-remaining-classical-ciphers
plan: 04
subsystem: engine
tags: [transposition, rail-fence, columnar-transposition, typescript, vitest]

# Dependency graph
requires:
  - phase: 04-remaining-classical-ciphers
    provides: none (plan depends_on is empty; reuses lettersOf from the Phase 1 to 3 Vigenere engine)
provides:
  - Rail fence engine (RAIL_MIN, RAIL_MAX, railGrid, railEncrypt, railDecrypt, RailCountError)
  - Columnar transposition engine (COLUMN_WIDTH_MIN, COLUMN_WIDTH_MAX, columnarOrderFromKeyword, columnarGrid, columnarEncrypt, columnarDecrypt, ColumnarError)
affects: [rail-fence page, columnar-transposition page, columnar and rail attack searches, text analysis lab]

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 3809
  tasks: 2
  commits: 5

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Typed RangeError subclass per refused input, with a code field and a fixed UI message"
    - "Transposition engines move letters only: lettersOf folds and drops non-letters, no filler is added"
    - "Refusals run before any loop, so a bad count or width does no work"

key-files:
  created:
    - app/engine/railfence.ts
    - app/engine/columnar.ts
    - tests/engine/railfence.test.ts
    - tests/engine/columnar.test.ts
  modified: []

key-decisions:
  - "Rail count and columnar width are refused outside 2 to 10 and 2 to 12. The plan behaviour block also asked for a count of 30 to work, which conflicts with the refusal rule; the refusal rule was kept and the property is tested with in-range counts."
  - "The columnar keyword length uses the width message 'Enter a whole number from 2 to 12.' for both a too-short and a too-long keyword, because the width is the keyword length. No separate copy was given in the plan or UI-SPEC."
  - "A repeated keyword letter is read left to right by a stable sort with index tie-break (C89)."
  - "Rail fence and columnar take their letters from lettersOf in vigenere.ts, which folds ASCII a to z and drops every other character. Keywords are not normalised that way: they are refused unless they are ASCII letters."

patterns-established:
  - "Engine errors are RangeError subclasses with a stable code and a UI message fixed in the constructor"

requirements-completed: [TRAN-03, TRAN-04]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Rail fence engine: published 3-rail vector both ways, refusals outside 2 to 10, letter counts kept for every count from 2 to 10, grid of exactly rails rows"
    requirement: "TRAN-03"
    verification:
      - kind: unit
        ref: "tests/engine/railfence.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Columnar engine: ZEBRAS vector both ways, TOTAL keyword order [3,4,1,0,2], repeated letters read left first, keyword refusals, short final row not padded"
    requirement: "TRAN-04"
    verification:
      - kind: unit
        ref: "tests/engine/columnar.test.ts"
        status: pass
    human_judgment: false

# Metrics
duration: 3min
completed: 2026-12-28
status: complete
---

# Phase 4 Plan 04: Rail fence and columnar transposition engines with published vectors and refusals

**Rail fence and columnar transposition engines that move letters only, reproduce the published WECRLTEERDSOEEFEAOCAIVDEN and EVLNACDTESEAROFODEECWIREE vectors both ways, and refuse out-of-range rail counts and column widths before any work**

## Performance

- **Duration:** about 3 min
- **Started:** 2026-12-28T11:29:00Z
- **Completed:** 2026-12-28T11:32Z
- **Tasks:** 2
- **Files modified:** 4 (all created)

## Accomplishments

- Rail fence encryption and decryption pass the published 3-rail vector in both directions.
- Rail counts outside 2 to 10 are refused with RailCountError and the copy "Enter a whole number from 2 to 10.", before any loop runs.
- Letter counts of rail fence output equal those of the input for every rail count from 2 to 10.
- Columnar encryption and decryption pass the published ZEBRAS vector in both directions.
- Column order for TOTAL is [3, 4, 1, 0, 2]; a repeated keyword letter reads the left column first.
- Keywords outside 2 to 12 letters, or with a non-letter, are refused with ColumnarError and the matching copy ("Enter a whole number from 2 to 12." or "Use letters only.").
- A short final row leaves its missing cells null; columns are one letter shorter and no filler is added.

## Task Commits

Each task was committed atomically. TDD tasks have a test commit followed by a feat commit.

1. **Task 1: Rail fence engine** - `f77e835` (test, RED), `be1970a` (feat, GREEN)
2. **Task 2: Columnar transposition engine and keyword order** - `9162ba2` (test, RED), `f072d98` (feat, GREEN), `e081cd4` (style, Prettier formatting of the columnar test file)

Plan metadata: the docs commit for this SUMMARY is the final commit on the branch (its hash is reported in the completion message, since a commit cannot name itself).

## Files Created/Modified

- `app/engine/railfence.ts` - Rail fence engine: zigzag rail of each index, grid, encrypt and decrypt, RailCountError
- `app/engine/columnar.ts` - Columnar engine: keyword validation and stable column order, grid with null cells, encrypt and decrypt, ColumnarError
- `tests/engine/railfence.test.ts` - Published vector, refusals, letter-count invariant, grid shape and read-back
- `tests/engine/columnar.test.ts` - Published vector, TOTAL and ZEBRAS orders, keyword refusals, short final row

## Decisions Made

- Rail count and column width are refused outside their ranges. The plan behaviour block asked for a 30-rail count to return the input; that conflicts with the explicit refusal rule (2 to 10), so the rule was kept. The "rails at least the text length" property is tested with counts inside the range.
- The keyword-length refusal reuses the width copy, since the width is the keyword length. The plan and UI-SPEC give no separate copy for it.
- Repeated keyword letters use a stable sort with an index tie-break, which gives the left-to-right reading (Open Item 4, C89).
- Letters come from `lettersOf` in `app/engine/vigenere.ts`. Keywords are not normalised that way; they must be ASCII letters or they are refused.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] No letter-normalisation helper in format.ts**
- **Found during:** Task 1 (Rail fence engine)
- **Issue:** The plan says to normalise text with "the helper in app/engine/format.ts". `format.ts` is the AES byte codec and has no letter helper.
- **Fix:** Reused `lettersOf` from `app/engine/vigenere.ts`, which already folds ASCII letters to capitals and drops other characters. `format.ts` was not changed.
- **Files modified:** app/engine/railfence.ts, app/engine/columnar.ts
- **Verification:** Engine project passes (74 files, 1158 tests); published vectors pass.
- **Committed in:** be1970a, f072d98

**2. [Rule 1 - Bug in plan] Behaviour case conflicts with the refusal rule**
- **Found during:** Task 1 (Rail fence engine, first GREEN run)
- **Issue:** The behaviour block expected a rail count of 30 with 25 letters to return the input. The action and must-haves refuse any count outside 2 to 10, so this case could not pass.
- **Fix:** Kept the refusal rule. The "rails at least the text length" property is tested with a 10-rail count on 8 letters and a 5-rail count on 5 letters, and a test asserts that 30 is refused.
- **Files modified:** tests/engine/railfence.test.ts
- **Verification:** railfence tests pass (24 of 24).
- **Committed in:** be1970a

**3. [Formatting, no rule] Prettier formatting of the columnar test**
- **Found during:** Final checks (`npm run format:check`)
- **Issue:** tests/engine/columnar.test.ts had a formatting violation.
- **Fix:** `npx prettier --write` on that one file. Commit `e081cd4`.
- **Verification:** `npm run format:check` exits 0.
- **Committed in:** e081cd4

---

**Total deviations:** 3 (1 blocking helper substitution, 1 plan conflict resolved, 1 formatting)
**Impact on plan:** No scope change. Both published vectors and all refusals are covered. The plan's stated invariants hold.

## Issues Encountered

- The rail fence test for a 30-rail count was written from the behaviour block, failed on the refusal rule, and was corrected as described in deviation 2. The test was edited after the RED run, before the GREEN commit.
- `npm run lint` exits 0 with warnings. All warnings are in files outside this plan (atbash, vigenere, affine pages, affine-solve and hand-board tests, lab-timing e2e). None are in files touched here.

## Verification Results

| Command | Exit code | Result |
|---------|-----------|--------|
| `bash .../wtcheck.sh 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3` | 0 | worktree branch check ok |
| `npm ci --prefer-offline` | 0 | installed, no package changes |
| `npm run typegen` | 0 | |
| `npx vitest run --project engine tests/engine/railfence.test.ts` | 0 | 24 passed |
| `npx vitest run --project engine tests/engine/railfence.test.ts tests/engine/columnar.test.ts` | 0 | 42 passed (plan verification) |
| `npm run typecheck` | 0 | tsconfig.json and tsconfig.engine.json both pass |
| `npm run lint` | 0 | warnings only, none in touched files |
| `npm run format:check` | 0 | after the style commit |
| `npx vitest run --project engine` (whole project) | 0 | 74 files, 1158 tests passed |

No UI files were touched, so no UI or E2E run was needed. This plan owns no UI-SPEC items; it is engine only.

## Known Stubs

None.

## Threat Flags

None. The engines are pure functions with no network, auth or file access. The rail count and keyword are refused before any loop, which covers T-04-08 and T-04-09. No package was installed (T-04-SC).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The rail fence and columnar engines are ready for the page plans (rail fence and columnar transposition pages) and for the columnar anagram search, which needs `columnarOrderFromKeyword` and `columnarGrid`.
- Not done by this plan: STATE.md, ROADMAP.md and WINDOWS.md were left for the orchestrator, as the executor rules require.

---
*Phase: 04-remaining-classical-ciphers*
*Completed: 2026-12-28*
