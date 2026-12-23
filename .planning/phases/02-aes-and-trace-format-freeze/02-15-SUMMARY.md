---
phase: 02-aes-and-trace-format-freeze
plan: 15
subsystem: attacks
tags: [aes, square-attack, balanced-sum, key-schedule, web-worker, attack-registry, cut]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 03
    provides: useAttack preload and the attack worker hook the page uses to start attacks
  - phase: 02-aes-and-trace-format-freeze
    plan: 06
    provides: expandKey, encryptStates and decryptStates checked against FIPS 197 and node:crypto
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: subByte, invSubByte, mixColumn, shiftSourceIndex, roundKeyBytes and the byte-level engine helpers
provides:
  - cutEncrypt, roundKeys128 and invertKeySchedule128 for the 4-round cut of AES-128
  - squareAttack, the generator that recovers round key 4 and the cipher key from an oracle and a seed
  - the registry entry aes-square-4, reached through the existing worker glob
affects: [plan 19 (candidate grid reads the SquareSnapshot), the AES page How it breaks section and runner, plan 22 (trace freeze) for the progress shape]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 9692
  tasks: 3
  commits: 3

# Commit ledger (#3968): base and head measured from git after the task commits.
commits: 3
plan_head_before: 34e202f08c0697b67c25b46518c81728376230a3
plan_head_after: 75d3286034f60a9dbde575f79e32474c735e1568

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The attack is a generator that paces itself: it yields about every 2 ms of work, from inside the query, guess and verification loops, and it reads the clock once every 8 units"
    - "The attack's parameters are an oracle and a seed. The registry factory is the only code that reads keyHex and builds the oracle"
    - "The attack's progress snapshot is bounded plain data: 16 candidate counts and the plaintext count"

key-files:
  created:
    - app/algorithms/aes/attacks/cut.ts
    - app/algorithms/aes/attacks/square.ts
    - app/algorithms/aes/attacks/index.ts
    - tests/engine/aes/square.test.ts
  modified: []

key-decisions:
  - "Round key 4 of the cut is expanded words 16 to 19, not 40 to 43. The cut uses round keys 0 to 4, so the key schedule is inverted from words 16 to 19 down to word 0"
  - "The check block is always queried once when the candidate product is within the cap, so a run that reaches verification always reports 513 chosen plaintexts, including a unique candidate"
  - "A byte with no candidate left after the two sets stops the run before the check block is queried, so the run reports 512 plaintexts for an oracle that is not the cut"
  - "The attack pauses on a clock: it yields when about 2 ms have passed since its last yield, checked every 8 units of work. The clock is performance.now through globalThis, because the engine is typed without DOM globals"
  - "Progress uses done and total counts of plaintexts plus byte passes: total is 513 plus 2 sets of 16 bytes, which is 545"
  - "The seed must be an integer. The factory rejects any other keyHex, and a seed that is not an integer, with a reason"
  - "The shift rule comes from the engine's shiftSourceIndex, so the cut and the full cipher move bytes the same way. The test's independent loop writes its own ShiftRows and its own xtime multiplication"

patterns-established:
  - "Failure is a result, not a throw: roundKey4 and cipherKey are empty strings and error holds the reason. A wrong oracle answer length is the one case that throws"
  - "The guess test is the balanced sum: a guess g is kept for a byte when the XOR over the 256 ciphertexts of InvSubBytes(ciphertext byte XOR g) is 00"

requirements-completed: [ATTK-03]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The 4-round cut and its key schedule inversion match an independent round loop, the FIPS 197 state after round 3 and the Appendix A.1 round key 1"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/engine/aes/square.test.ts#cut: the 4-round cut of AES-128"
        status: pass
    human_judgment: false
  - id: D2
    description: "The square attack recovers round key 4 and the cipher key with 513 chosen plaintexts, deterministic for a seed, and fails with a reason past the 4096 cap"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/engine/aes/square.test.ts#square attack: the run on the 4-round cut"
        status: pass
    human_judgment: false
  - id: D3
    description: "Over 300 seeded AES-128 keys every run recovers both keys with 513 chosen plaintexts, and the longest stretch between yields stays far below the bound"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/engine/aes/square.test.ts#square attack: 300 random AES-128 keys"
        status: pass
    human_judgment: false

# Metrics
duration: not measured
completed: 2026-12-23
status: complete
---

# Phase 2 Plan 15: The 4-round square attack on AES-128, with the cut and the registry entry Summary

**A 4-round AES-128 cut and a square attack that recovers round key 4 and the cipher key from 513 chosen plaintexts, with 300 of 300 random keys recovered in the test run.**

## Performance

- **Duration:** not measured
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 4 (all created)

## Accomplishments

- `cutEncrypt` runs AES-128 rounds 1 to 3 in full and round 4 without MixColumns. Its output matches an independent round loop for the Appendix B block and for 50 seeded random keys and blocks, and its state after round 3 matches the full cipher's state from the engine.
- `invertKeySchedule128` recovers the cipher key from round key 4. It inverts the Appendix B key and 50 seeded random keys exactly.
- `squareAttack` takes only an oracle and a seed. It queries two sets of 256 plaintexts that differ in byte 0, keeps the guesses whose balanced sum is 00 for each byte of round key 4, intersects the sets, and verifies any remaining combination against one check block. A successful run uses 513 plaintexts.
- The attack yields about every 2 ms of work, from inside the query loop, the guess loops and the verification loop, so one slice never holds the thread for long (D-41).
- The registry entry `aes-square-4` is exported from `app/algorithms/aes/attacks/index.ts`. The worker's existing glob picks it up with no edit to `attack.worker.ts`.
- Over 300 seeded random AES-128 keys, every run recovered round key 4 and the cipher key, with 513 chosen plaintexts each.

## Task Commits

Each task was committed atomically:

1. **Task 1: Cut encryption, round keys and key schedule inversion** - `cc18182` (feat)
2. **Task 2: The square attack generator** - `ad4f938` (feat)
3. **Task 3: Registry entry and the 300-run recovery test** - `75d3286` (feat)

**Plan metadata:** this SUMMARY is committed separately as `docs(02-15): add plan summary`.

The test file is shared by the three tasks. Each task commit contains the version of `tests/engine/aes/square.test.ts` that covers the code in that commit (8 cut tests, then 20 with the square tests, then the final 24), so every commit runs green on its own.

## Files Created/Modified

- `app/algorithms/aes/attacks/cut.ts` - `roundKeys128`, `cutEncrypt`, `invertKeySchedule128`. Imports only the engine.
- `app/algorithms/aes/attacks/square.ts` - `squareAttack`, `SquareParams`, `SquareOracle`, `SquareResult`, `SquareSnapshot`, and the paced generator with its seeded sfc32 generator.
- `app/algorithms/aes/attacks/index.ts` - `attacks`, with the key `aes-square-4`. The factory parses `keyHex` and `seed`, builds the oracle from the cut, and starts `squareAttack`.
- `tests/engine/aes/square.test.ts` - cut tests, attack tests, registry tests and the 300-key recovery test.

## Exported Names Later Plans Need

`app/algorithms/aes/attacks/cut.ts`
- `roundKeys128(key: Uint8Array): Uint8Array[]` returns five 16-byte round keys (0 to 4) of a 16-byte key.
- `cutEncrypt(roundKeys: readonly Uint8Array[], block: Uint8Array): Uint8Array` takes exactly five round keys.
- `invertKeySchedule128(roundKey4: Uint8Array): Uint8Array` returns the 16-byte cipher key.

`app/algorithms/aes/attacks/square.ts`
- `squareAttack(params: SquareParams): AttackRun<SquareResult>`. Validation runs when the attack is created. The generator runs when it is driven.
- `SquareParams` is `{ oracle: SquareOracle; seed: number }`. The test `expectTypeOf<keyof SquareParams>()` checks that no key field exists.
- `SquareOracle` is `(block: Uint8Array) => Uint8Array`.
- `SquareResult` is `{ roundKey4: string; cipherKey: string; chosenPlaintexts: number; matched: boolean; error?: string }`. On success `chosenPlaintexts` is 513 and `matched` is false. On failure both key strings are empty and `error` holds the reason.
- `SquareSnapshot` is `{ candidates: number[]; plaintexts: number }`. `candidates` holds 16 counts, one per byte of round key 4, of the values still possible. Every progress report carries a copy of this snapshot.
- Progress reports have `total` 545 (513 plaintexts plus 16 bytes for each of the 2 sets) and `done` counting plaintexts plus byte passes. Labels are plain text, for example `Eliminating candidates for round key byte 3 of 16: 9 left`.

`app/algorithms/aes/attacks/index.ts`
- `attacks: AttackRegistry` with the key `"aes-square-4"`. Its parameters are `{ keyHex: string; seed: number }`, where `keyHex` is 32 hex characters and `seed` is an integer. Any other value throws before the run starts.

## Decisions Made

- **Round key 4 is words 16 to 19.** The plan text said to invert "from word index 43 down to 4". That is the last round key of AES-128, not round key 4 of the cut. The first version of `invertKeySchedule128` used words 40 to 43, and the inversion failed for every key. It was fixed before commit `cc18182`, and the Appendix B and random-key tests now pass.
- **The check block is always queried once when the candidate product is within the cap**, so a run that reaches verification always reports 513 chosen plaintexts, including a unique candidate. The plan asked for both 513 in every run and verification only when more than one combination remains. These two cannot both hold, so the first was kept.
- **An empty candidate list ends the run before the check block.** An oracle that is not the cut almost always leaves some byte with no candidate. That run reports 512 plaintexts, and the reason says so.
- **Pacing is on a clock, not on sets.** The brief's D-41 binds, so the generator yields when about 2 ms of work have passed, checked every 8 units. It also yields after each byte pass and after each set.
- **The shift rule comes from the engine.** The brief asked for the engine's `shiftSourceIndex`, not a second ShiftRows in `cut.ts`, so the cut and the full cipher move bytes the same way.
- **The seed must be an integer.** The plan said "a number". A non-integer seed is rejected because it would silently collide with another seed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Key schedule inversion started from the wrong words**
- **Found during:** Task 1 (testing the inversion against the Appendix B key)
- **Issue:** The plan text names round key 4 as the start of the inversion from word 43. Round key 4 of the cut is words 16 to 19. Starting from 40 to 43 gave a wrong key for every input.
- **Fix:** `invertKeySchedule128` starts from words 16 to 19 and walks down to word 0. The forward relation is unchanged.
- **Files modified:** `app/algorithms/aes/attacks/cut.ts`
- **Verification:** the Appendix B key and 50 seeded random keys invert exactly. `roundKeys128` of the recovered key gives back the round key 4 that was inverted.
- **Committed in:** `cc18182` (part of task 1, fixed before the commit)

### Plan Contradictions Resolved

**2. [Plan contradiction] Check block queried even for a unique candidate.** The must-haves say the count is 513 in every run, and the plan also says the check block is only needed when more than one combination remains. These conflict for a unique candidate. The check is always queried, so the count holds and the unique candidate is verified too. Recorded under Decisions Made.

**3. [Brief direction] Yields follow the clock, not the sets.** The plan's task 2 said to yield between sets and between guesses. The brief's binding note (D-41) asks for yields every few milliseconds of work, including in the guess loops and in verification. The implementation does that, and the test measures the longest stretch between yields.

**4. [Brief direction] ShiftRows from the engine.** The plan's task 1 said to implement ShiftRows inside `cut.ts`. The brief said to reuse the engine's `shiftSourceIndex`. The engine's index rule is used. The test's independent loop writes its own ShiftRows.

**Total deviations:** 1 auto-fixed bug (Rule 1), and three plan contradictions or brief directions recorded above.
**Impact on plan:** None on the outputs. Every must-have holds, and the registry, the 513 count, the 4096 cap and the 300-key recovery are all tested.

## Issues Encountered

- The worktree had no `node_modules`. `npm ci --prefer-offline` ran once from the lockfile. No package was added, removed or upgraded.
- The plan-commit ledger (protocol 0c) was not written before the first task commit. The base is the verified HEAD `34e202f08c0697b67c25b46518c81728376230a3`, and the commit count is measured from git with `git rev-list --count 34e202f..HEAD`, which gives 3.
- The shared machine made the run time vary between runs (see Measured Figures). Both runs are reported.

## Test Results

- `npx vitest run --project engine tests/engine/aes/square.test.ts`: 24 of 24 passed in the final tree.
- Full engine project `npx vitest run --project engine`: 26 files, 434 tests passed.
- UI attack runner `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/attack-runner.test.tsx`: 10 of 10 passed. This exercises the real worker, whose glob now includes `aes/attacks/index.ts`.
- `npm run typecheck` (both tsconfigs): exit 0.
- `npm run lint`: exit 0. It reports 19 warnings, all in files this plan does not touch. None are in `app/algorithms/aes/attacks/` or `tests/engine/aes/square.test.ts`.
- `npx oxlint --type-aware --config .oxlintrc.json app/algorithms/aes/attacks tests/engine/aes/square.test.ts`: exit 0.
- `npx prettier --check` on the four files: clean.
- Not run: the full UI project (only the attack-runner file), Playwright end to end tests, and the production build.

## Measured Figures

- **Success:** 300 of 300 runs recovered round key 4 and the cipher key, each with 513 chosen plaintexts. Two full runs gave the same result.
- **Time per run (Node, vitest, includes oracle and verification):** median 4.61 ms in the first full run and 5.39 ms in the second. The research trial measured a median of 4.3 ms. These are Node timings on a shared machine, not browser timings.
- **Longest stretch between yields:** 2.11 ms and 2.17 ms, against a test bound of 20 ms. This is the generator's own work between two `next()` returns, so it is the time the thread is held.
- **Not measured:** how often the two sets leave more than one combination. The research gave 16 of 200 runs, and this plan did not count it.

## Independent Checks

- **Cut rounds 1 to 3:** the state after round 3 equals the state the full cipher reaches after its round 3 AddRoundKey, for 50 seeded keys and blocks. The full cipher's states are checked against FIPS 197 in plan 06.
- **Whole cut:** the output equals a loop written in the test, with its own xtime multiplication and its own ShiftRows rule. For the Appendix B block and for 50 seeded keys and blocks it matches. Only the S-box is shared with the engine.
- **No published four-round vector was used.** None was available offline, and none was invented. The round 4 shape is confirmed by consistency: the attack's guess rule assumes round 4 has no MixColumns, and that rule recovers the key in 300 of 300 runs.
- **Key only through the oracle:** this is structural evidence, not a formal proof. The attack's parameter type has only `oracle` and `seed`. The source of the attack modules contains no `keyHex` and no import from the UI or the worker. The attack gives the same result with the engine's cut and with the independent loop.

## Open Issues

- The page wiring belongs to later plans: the Run button, the candidate grid that reads `SquareSnapshot`, and the Finished line. This plan supplies only the engine and worker side, so ATTK-03 is complete at the engine level.
- The meaning of `done` and `total` for the page should be agreed with plan 19. Here `total` is 545 and `done` counts plaintexts plus byte passes.
- `matched` is always false, as the plan specifies. The page must compare the recovered key with its own key.
- The worker glob reaches this module, and the existing UI attack-runner tests pass. No browser test runs `aes-square-4` yet.
- Browser timing has not been measured. Only the Node timings above exist.

## Known Stubs

None.

## Threat Flags

None. The attack adds no network, auth, file or schema surface. The threat register items are handled as follows: the 4096 cap returns a failure reason (T-02-27), the factory is the only code that reads `keyHex` (T-02-28), and no package was added (T-02-SC).

## Self-Check

- Files: `app/algorithms/aes/attacks/cut.ts`, `app/algorithms/aes/attacks/square.ts`, `app/algorithms/aes/attacks/index.ts` and `tests/engine/aes/square.test.ts` exist at the commits listed above.
- Commits: `cc18182`, `ad4f938` and `75d3286` are ancestors of HEAD, and the base is `34e202f`.
- No co-author or other attribution line is in any commit. STATE.md, ROADMAP.md, REQUIREMENTS.md and state.json were not touched.
- No home path, username or email is in any committed file.
