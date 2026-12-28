---
phase: 04-remaining-classical-ciphers
plan: 05
subsystem: engine
tags: [playfair, classical-cipher, digram, pure-typescript, vitest]

# Dependency graph
requires:
  - phase: 03-classical-ciphers-and-attacks
    provides: pure engine folder convention (app/engine, no DOM, engine tsconfig) and the engine test project
provides:
  - app/engine/playfair.ts: key square, text preparation, digram rule, encrypt, decrypt and letter count for Playfair
  - tests/engine/playfair.test.ts: 26 engine tests, including the published vector and a round trip for every ordered pair
affects: [playfair page, playfair digram attack, phase 04 plan 19 (D-14 measurement)]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 2979
  tasks: 2
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Playfair digram rule as one pure function (playfairPairRule) with encrypt and decrypt chosen by a flag"
    - "Letter normalisation by character code (A to Z only, J written as I), so no Unicode case mapping can add letters"

key-files:
  created:
    - app/engine/playfair.ts
    - tests/engine/playfair.test.ts
  modified: []

key-decisions:
  - "A space in a keyword is a word break and is dropped. Any other non-letter is refused with Use letters only. The must-have vector uses the keyword playfair example, so refusing spaces would make the published vector impossible."
  - "A final X is padded with Q, not X, so that no prepared digram repeats a letter. This follows the must-have that the engine never writes a digram with two equal letters."
  - "Decrypt refuses ciphertext with an odd number of letters (PlayfairError, code odd-length). The plan does not say what to do with one, and a pair cannot be decrypted without a partner letter."
  - "Decrypt does not prepare its input. Padding and split letters come out as they are, which the page must state."

patterns-established:
  - "PlayfairError extends RangeError with a typed code, the same shape as AffineKeyError"

requirements-completed: [TRAN-01]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Key square from the keyword, with J and I sharing one cell and no J in the square"
    requirement: "TRAN-01"
    verification:
      - kind: unit
        ref: "tests/engine/playfair.test.ts#playfair square"
        status: pass
    human_judgment: false
  - id: D2
    description: "Text preparation: doubled letters split with X (Q for X), odd final letter padded, J written as I"
    requirement: "TRAN-01"
    verification:
      - kind: unit
        ref: "tests/engine/playfair.test.ts#playfair preparation"
        status: pass
    human_judgment: false
  - id: D3
    description: "Encrypt and decrypt with the same-row, same-column and rectangle rules, matching the published vector"
    requirement: "TRAN-01"
    verification:
      - kind: unit
        ref: "tests/engine/playfair.test.ts#playfair encrypt and decrypt"
        status: pass
      - kind: unit
        ref: "tests/engine/playfair.test.ts#playfair digram rule"
        status: pass
    human_judgment: false
  - id: D4
    description: "Letter count for the attack, empty and digits-only input, and refusals for a bad keyword and odd-length ciphertext"
    requirement: "TRAN-01"
    verification:
      - kind: unit
        ref: "tests/engine/playfair.test.ts#playfair letter count"
        status: pass
    human_judgment: false

# Metrics
duration: 3min
completed: 2026-12-28
status: complete
commits: 4
plan_head_before: 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3
plan_head_after: 1e13ff2a61854cae8868853b5d8aac0a4e44ca5b
---

# Phase 04 Plan 05: Playfair engine with key square, digram rule and published vector

**Playfair engine (5 by 5 square, J and I sharing a cell, X and Q filler rules, same-row, same-column and rectangle digram rules) that reproduces the published vector BMODZBXDNABEKUDMUIXMMOUVIF and round-trips every ordered letter pair**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-28T11:24:18Z
- **Completed:** 2026-12-28T11:28:00Z
- **Tasks:** 2 (task 1 was TDD: one RED commit and one GREEN commit)
- **Files modified:** 2

## Accomplishments
- Key square built from the keyword (spaces dropped, J written as I), then the unused letters of A to Z without J. PLAYFAIR gives PLAYF, IRBCD, EGHKM, NOQST, UVWXZ.
- Text preparation: a doubled letter is split with X (with Q when the doubled letter is X), and an odd final letter is padded with X (with Q when that letter is X). TREE gives TR, EX, EX.
- Digram rule for encrypt and decrypt, with wrapping for the row and column rules. Checked for every ordered pair of different letters in the square.
- Published vector: encrypting "hide the gold in the tree stump" with "playfair example" gives BMODZBXDNABEKUDMUIXMMOUVIF, and decrypting it gives HIDETHEGOLDINTHETREXESTUMP.
- Letter count for the attack (A to Z after J is written as I; digits, spaces and accented letters are not counted), empty text returns empty text with no error.

## Task Commits

Each task was committed atomically:

1. **Task 1: Square, preparation and digram rule** - `d7a76fe` (test, RED), `3cee29a` (feat, GREEN)
2. **Task 2: Refusals and length rule for the attack** - `518faef` (feat)
3. **Lint cleanup (no spread over a string)** - `1e13ff2` (refactor)

**Plan metadata:** committed in the SUMMARY commit that follows these four commits.

_Note: the GREEN commit `3cee29a` also carries corrections to the RED test file. The test input for the doubled X was wrong (AXXB aligns the X's across two pairs, so XXB is the right input). The keyword test changed to match the space rule above. A test for a final X was added._

## Files Created/Modified
- `app/engine/playfair.ts` - square, preparation, digram rule, encrypt, decrypt, letter count and the PlayfairError class. No DOM, React or UI imports.
- `tests/engine/playfair.test.ts` - 26 tests for the square, preparation, digram rule, published vector, refusals and letter count.

## Decisions Made
- A space in a keyword is dropped, and any other non-letter is refused with "Use letters only.". The plan asked for both a refusal on spaces and the published vector with the keyword "playfair example". The vector is the stronger requirement, so spaces are word breaks.
- A final X is padded with Q. The plan said X, but X after a final X would make a digram with two equal letters, which the plan forbids.
- Decrypt refuses an odd number of letters. The plan does not cover this case.
- The engine does not import `app/engine/limits.ts`. The threat register puts the text cap on the callers (PLAYER_CHAR_LIMIT), and the keyword cap is not enforced here. The page plan must apply KEY_MAX_LETTERS to the keyword field.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Keyword with a space conflicted with the published vector**
- **Found during:** Task 1
- **Issue:** The plan asks for a keyword containing a space to be refused, but its must-have vector uses the keyword "playfair example". Both cannot hold.
- **Fix:** Spaces in a keyword are dropped before the letters-only check. Digits and punctuation are still refused with "Use letters only.".
- **Files modified:** app/engine/playfair.ts, tests/engine/playfair.test.ts
- **Verification:** Published encryption and decryption vectors pass. The test "refuses a keyword with a digit or punctuation" and the test "drops spaces in a keyword" pass.
- **Committed in:** `3cee29a`

**2. [Rule 1 - Bug] Final X padding could repeat a letter**
- **Found during:** Task 1 (design check against the must-have that no digram has two equal letters)
- **Issue:** Padding a final single X with X gives XX, which breaks the must-have.
- **Fix:** A final X is padded with Q. Every other final letter is padded with X.
- **Files modified:** app/engine/playfair.ts, tests/engine/playfair.test.ts
- **Verification:** Test "pads a final X with Q, so the padding never repeats the letter" passes. Test "never writes a digram with two equal letters" passes for inputs that end in X.
- **Committed in:** `3cee29a`

**3. [Rule 3 - Blocking] Named helper does not exist**
- **Found during:** Task 1 (reading the required context)
- **Issue:** The plan says to reuse "the letter normalisation helper" in app/engine/format.ts. That file is the AES byte codec and has no such helper.
- **Fix:** The normalisation lives in app/engine/playfair.ts as a private helper. It works on character codes, so it cannot add letters through Unicode case mapping.
- **Files modified:** app/engine/playfair.ts
- **Verification:** Letter count test and preparation tests pass.
- **Committed in:** `3cee29a`

**Total deviations:** 3 auto-fixed (2 bugs, 1 blocking). **Impact:** The published vector and the every-pair rule are met as specified. The keyword and padding rules differ from the plan's wording, and each difference is stated above.

## Issues Encountered
- The first GREEN run failed five tests. Three came from the keyword space conflict, one from a wrong test input (AXXB), and one was a consequence of the first. All were resolved as described above.

## Verification Results

- `npx vitest run --project engine tests/engine/playfair.test.ts`: exit 0, 26 passed
- `npx vitest run --project engine`: exit 0, 73 files, 1142 tests passed
- `npm run typecheck`: exit 0
- `npm run lint`: exit 0 (after the lint cleanup, the new files produce no warnings)
- `npm run format:check`: exit 0

## Threat Model Check

- T-04-10 (denial of service on long text): the engine is linear in text length. Callers must apply PLAYER_CHAR_LIMIT. Not yet applied, since no caller exists in this plan.
- T-04-11 (tampering through a shared-link keyword): keywords are refused unless they are letters only, after spaces are dropped. The square always has 25 distinct letters, which a test checks.
- T-04-SC (package installs): no package was added, and package.json and the lockfile are unchanged. `npm ci` used the existing lockfile.

## Known Stubs
None.

## Threat Flags
None.

## Next Phase Readiness
- The Playfair page and its digram attack can import playfairSquare, playfairPrepare, playfairPairRule, playfairEncrypt, playfairDecrypt, playfairLetterCount and PlayfairError.
- TRAN-01 is only partly covered here. This plan delivers the engine. The page, the digram view and the search are in later plans.
- The page must state that decrypt does not re-prepare its input, and must apply KEY_MAX_LETTERS and PLAYER_CHAR_LIMIT.

## Self-Check: PASSED

---
*Phase: 04-remaining-classical-ciphers*
*Completed: 2026-12-28*
