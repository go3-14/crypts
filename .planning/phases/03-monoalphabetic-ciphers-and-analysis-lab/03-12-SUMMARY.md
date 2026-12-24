---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 12
subsystem: engine
tags: [affine, cryptanalysis, known-plaintext, brute-force, property-test, typescript]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: affine.ts from plan 03-07 (encryptAffine, mappingLines, validMultipliers, AffineKeyError)
provides:
  - listAffineKeys(): the 312 valid affine keys, a from the twelve valid multipliers and b from 0 to 25
  - solveFromPairs(p1, c1, p2, c2): the two known letter pair solve, with outcome zero, one or several
  - Brute-force proof of the solver over every combination of two known letter pairs
affects: [03-13 affine page two-pair solve, 03-14 known-plaintext attack row]

# Actuals (#2632), chars/4 over the two files changed
actuals:
  tokens: 4907
  tasks: 2
  commits: 2

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Solver tries every valid multiplier in turn; no modular inverse shortcut"
    - "Engine returns candidates only, with the outcome and the count of refused a values"
    - "Brute force truth built from the mapping picture (allows refused a), cross-checked against encryptAffine"

key-files:
  created:
    - tests/engine/affine-solve.test.ts
  modified:
    - app/engine/affine.ts

key-decisions:
  - "solveFromPairs returns { outcome, keys, rejectedCount, conflict }. rejectedCount counts a values with a common factor with 26 that also fit both pairs, for the UI-SPEC 'Solve, rejected' line (C32)"
  - "Same plaintext letter with the same cipher letter returns twelve keys and conflict false, as the plan truths require. The page (03-13) must detect the identical pair itself and show the 'say the same thing' copy"
  - "The property test runs the full grid of 26 to the power 4 letter combinations (456,976 cases), not a sample"
  - "AffineKeyError names the solve fields p1, c1, p2 and c2, and reason 'not-letter' is added. Both are additive"

patterns-established:
  - "Two-pair solve outcomes are typed as 'zero' | 'one' | 'several', so the page must branch on all three"
  - "Brute-force property tests run in the engine project with an explicit 60 second timeout"

requirements-completed: []  # MONO-03 is only partly done. The engine solve is complete here. The page two-pair solve and its copy are in plan 03-13.

# Metrics
duration: 3min
completed: 2026-12-24
status: complete
---

# Phase 3 Plan 12: The 312-key list and the two-pair solve for affine

**Affine 312-key list and a two-pair solver that returns zero, one or several keys, proven equal to a brute force filter over every combination of two known letter pairs (456,976 cases)**

## Performance

- **Duration:** 3 min (wall clock, 11:09:21Z to 11:12:16Z)
- **Started:** 2026-12-24T11:09:21Z
- **Completed:** 2026-12-24
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- `listAffineKeys()` returns exactly 312 unique keys, each with a from the twelve valid multipliers and b from 0 to 25.
- `solveFromPairs(p1, c1, p2, c2)` solves e = a d (mod 26) by trying each valid multiplier, then checks each candidate b against both pairs.
- Outcome rules are tested: zero keys for a conflicting plaintext letter, twelve keys for an identical pair, twelve keys for letters thirteen apart, one key for a unique solution, and zero keys with refused a values counted for a shared factor.
- The property test checks every (p1, c1, p2, c2) combination, 26 to the power 4, against filtering all 26 by 26 (a, b) pairs. It compares the full key lists, the refused count, the outcome and the conflict flag. It finished in under one second.
- A deliberate mutation of the refused-a check was caught by both the outcome test and the grid, and the file was then restored.

## Exported names and types (for plan 03-13)

From `app/engine/affine.ts`:

```ts
export interface AffineKey { a: number; b: number }
export function listAffineKeys(): AffineKey[]          // 312 keys, ascending a then b
export type AffineSolveOutcome = "zero" | "one" | "several"
export interface AffineSolveResult {
  outcome: AffineSolveOutcome
  keys: AffineKey[]          // valid keys that fit both pairs; candidates only, never a true key
  rejectedCount: number      // refused a values (common factor with 26) that also fit both pairs
  conflict: boolean          // same plaintext letter, different cipher letters
}
export function solveFromPairs(p1: string, c1: string, p2: string, c2: string): AffineSolveResult
export type AffineKeyField = "a" | "b" | "p1" | "c1" | "p2" | "c2"   // widened
export type AffineKeyReason = "not-whole" | "out-of-range" | "shares-factor" | "not-letter" // widened
export class AffineKeyError  // field: AffineKeyField; value: number | string (widened); reason: AffineKeyReason
```

`solveFromPairs` throws `AffineKeyError` (field p1, c1, p2 or c2, reason "not-letter") for any input that is not one letter from A to Z, in either case. The page must collect all four letters before calling it.

## Task Commits

1. **Task 1: Tracer, the solver returns one key for a unique pair and the brute force agrees** - `71953ec` (feat)
2. **Task 2: Outcome rules and the brute force property test** - `54c50ac` (test)

**Plan metadata:** not committed separately. This SUMMARY is committed as a docs commit (see Self-Check).

## Files Created/Modified
- `app/engine/affine.ts` - adds listAffineKeys, solveFromPairs, the solve result types, and a letter check in AffineKeyError
- `tests/engine/affine-solve.test.ts` - 16 tests: tracer, key list, outcome rules, letter refusal, and the full brute force grid

## Checks run

| Check | Command | Result |
|-------|---------|--------|
| Tracer and rules | `npx vitest run --project engine tests/engine/affine-solve.test.ts` | exit 0, 16 passed |
| Existing affine tests | `npx vitest run --project engine tests/engine/affine.test.ts` | exit 0, 33 passed together with the solve file |
| Typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0, 38 warnings, all in files this plan did not touch (ColumnHistograms, Vigenere page) |
| Format | `npm run format:check` | exit 0 |
| Whole engine project | `npx vitest run --project engine` | exit 0, 54 files, 897 tests passed |
| Mutation check | solver's refused-a check changed to `a === 0`, then restored | 2 tests failed as expected, file restored to commit state |

Brute force grid: 456,976 combinations checked. All three outcomes occur in the grid (the test asserts this), so the check is not trivially degenerate.

## Decisions Made
- **Refused count.** The UI-SPEC "Solve, rejected" line needs a count of solutions with a shared factor. `rejectedCount` gives it. Each refused a gives at most one b, so the count of a values is the count of refused solutions.
- **Identical pairs.** Two identical pairs give twelve keys with `conflict` false, as the plan truths state. This is a correct mathematical outcome, but the learner sees "several". Plan 03-13 must detect the identical pair and show the "These two pairs say the same thing" copy.
- **Full grid.** The plan allowed a sample only if the full grid exceeded the time budget. It runs in under a second, so the full 26 to the power 4 grid is used.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the plan example] Tracer pairs corrected**
- **Found during:** Task 1
- **Issue:** The plan's Test 2 says the key a = 5, b = 8 is found from the pairs A to F and B to G. Under the engine's cipher, a = 5 and b = 8 map A to I and B to N. The plan's pairs fit a = 1, b = 5, not a = 5, b = 8.
- **Fix:** The tests use A to I and B to N. The test first asserts `encryptAffine("A", 5, 8) === "I"` and `encryptAffine("B", 5, 8) === "N"`, so the example is checked against the cipher.
- **Files modified:** tests/engine/affine-solve.test.ts
- **Verification:** The solve returns exactly `{ a: 5, b: 8 }`, and encryption of both plaintext letters gives the cipher letters.
- **Committed in:** 71953ec

**2. [Rule 2 - Missing functionality required by the UI-SPEC] Refused count added**
- **Found during:** Task 1
- **Issue:** The UI-SPEC "Solve, rejected" line and the C32 check need the count of refused a values that also fit. The plan's return shape had no such field.
- **Fix:** Added `rejectedCount` to the result.
- **Files modified:** app/engine/affine.ts
- **Verification:** The factor-trap test (A to A and C to A) gives 2, for a = 0 and a = 13. The brute force grid checks the count for all 456,976 cases.
- **Committed in:** 71953ec

**3. [Rule 3 - Blocking] AffineKeyError widened for letters**
- **Found during:** Task 1
- **Issue:** The plan requires `solveFromPairs` to throw AffineKeyError for a missing or non-letter input. The error's field was typed "a" | "b" and its value was a number, so it could not name a letter.
- **Fix:** The field type is widened to name p1, c1, p2 and c2, the value may be a string, and the reason "not-letter" is added. Existing uses, which read `reason` and never `value` as a number, are unchanged.
- **Files modified:** app/engine/affine.ts
- **Verification:** The existing affine test file (33 tests together with the solve file) and the whole engine project pass.
- **Committed in:** 71953ec

**4. [Process deviation] Solver written before its outcome tests**
- **Found during:** Task 2
- **Issue:** Task 2 is marked tdd="true". The solver with all its rules was written in Task 1, so the Task 2 tests were not written first and did not fail before the code existed.
- **Fix:** Task 2 tests were written against the committed solver and then run. The mutation check above shows they fail when the rule is broken, which is the evidence the red step would have given.
- **Files modified:** none beyond the above
- **Committed in:** 54c50ac (test only)

**Total deviations:** 4 (1 plan example corrected, 1 additive field, 1 additive error widening, 1 process order)
**Impact on plan:** All changes are additive or correct the plan's example to the engine's actual cipher. No scope creep. No existing behaviour changed.

## Issues Encountered
- `node_modules` was absent in the worktree. `npm ci --prefer-offline` and `npm run typegen` ran once and succeeded. No package was added, removed or upgraded.
- The plan's example pairs did not match the cipher (see deviation 1). Resolved by using the cipher's real output.

## Threat Flags

None. The only new input is the four typed letters, which are checked and refused when they are not A to Z (threat T-03-18, mitigated by the typed AffineKeyError and tested).

## Known Stubs

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness
- Plan 03-13 can call `solveFromPairs` with the four letters and branch on `outcome` ("zero", "one", "several"). It shows `rejectedCount` for the "Solve, rejected" line and `conflict` for the conflict copy. It must also detect an identical pair itself, because the engine returns twelve keys for that case.
- MONO-03 remains open until the page solve in 03-13 is built. The engine part is complete.
- The page needs the 312-key search from `listAffineKeys()`, which is available now.

## Self-Check: PASSED

- FOUND: app/engine/affine.ts
- FOUND: tests/engine/affine-solve.test.ts
- FOUND: .planning/phases/03-monoalphabetic-ciphers-and-analysis-lab/03-12-SUMMARY.md
- FOUND commit: 71953ec (feat, Task 1)
- FOUND commit: 54c50ac (test, Task 2)
- Commits measured from the plan ledger: 2 (plan_head_before 054380495476d01b81f025816b86293905db4f93, plan_head_after 54c50acb42f906c6cd1529b298cd68489b7aa0cd)

---
*Phase: 03-monoalphabetic-ciphers-and-analysis-lab*
*Completed: 2026-12-24*
