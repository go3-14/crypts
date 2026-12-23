---
phase: 02-aes-and-trace-format-freeze
plan: 19
subsystem: attacks
tags: [aes, square-attack, balanced-sum, web-worker, attack-map, side-channel, stages]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 03
    provides: useAttack with preload and the attack worker hook
  - phase: 02-aes-and-trace-format-freeze
    plan: 06
    provides: encryptStates round states checked against FIPS 197
  - phase: 02-aes-and-trace-format-freeze
    plan: 15
    provides: the 4-round cut, squareAttack and the aes-square-4 registry entry
provides:
  - AES_ATTACK_MAP with the three AES rows
  - AesAttacks, the How it breaks container (map, run view, sums view, demo box, side channel)
  - sumsForRound, the balanced sums of the state after rounds 1 to 3
  - SumsView, SideChannel, DemoBox
  - SquareResult.stages, the run's recorded stages for stepping after a run
affects: [plan 26 (AES page composition), plan 22 (trace freeze), /gsd-verify-work for ATTK-03]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 17980
  tasks: 3
  commits: 5

# Commit ledger (#3968): base and head measured from git after the task commits.
commits: 5
plan_head_before: 759b03a273a815958758b600ad8f763df8b84e53
plan_head_after: b96d296c71cb40be49b64a2dc12375fd6bda329b

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A run that finishes faster than the harness progress throttle (one report per 50 ms) reports its stages in the result, so the page can step through them after the run (D-44)"
    - "Sums and side-channel values are computed from real encryptions or the page key and block, never typed in"

key-files:
  created:
    - app/algorithms/aes/attack-map.ts
    - app/algorithms/aes/attacks/sums.ts
    - app/algorithms/aes/ui/AesAttacks.tsx
    - app/algorithms/aes/ui/SumsView.tsx
    - app/algorithms/aes/ui/SideChannel.tsx
    - app/algorithms/aes/ui/DemoBox.tsx
    - app/algorithms/aes/ui/attacks.css
    - tests/engine/aes/sums.test.ts
    - tests/ui/aes/attacks.test.tsx
  modified:
    - app/attacks/types.ts
    - app/ui/attacks/AttackMap.tsx
    - app/algorithms/aes/attacks/square.ts
    - tests/engine/aes/square.test.ts

key-decisions:
  - "The result of the square attack carries four stages (start, set-1, set-2, check) with the candidate count per byte. The harness posts progress at most once every 50 ms and the run takes a few milliseconds, so the progress snapshots alone cannot show the stages (D-44)."
  - "Balanced-sum caption corrected. The UI spec says the sums after one and two rounds are shown as computed and implies they differ. They are 00 for all 16 bytes after rounds 1, 2 and 3, for any key and block (probe on the Appendix B key, and by the linearity argument in the summary of the probe). The caption now says so and states that the property is not claimed after round 4's SubBytes, where the sums are not 00."
  - "Demo box, full AES column: the Status cell says 'No practical attack known, as of 2026-12-23' instead of 'Secure', because the page cannot assert security. The Work cell shows no figure, because 2^128 would be a work claim without a cited source (D-31). The 2^128 key-space size stays in the attack map complexity column, as the plan says."
  - "Full AES attack map row: causeNote is empty, so the cell reads 'None known' as the UI spec table does. The plan text asked for the note 'No weakness known in the full cipher.', which would repeat the Exploits column."
  - "The square attack's progress labels follow the UI copy and D-35: 'Encrypting set 1 of 2: N of 256 plaintexts', 'Eliminating candidates for round key 4, byte 0, 1 of 16: N left', 'Recovering round key 4 from the candidates: i of n'."
  - "Props are named keyBytes, not key, because React reserves the prop name key."
  - "The attack builds its oracle from the page key, so any run that succeeds returns the page key and the comparison always matches. The 'Not matched' branch is reached only by a result that does not match the page key. The check is kept because the plan requires it, and the test covers the branch with a scripted worker."

patterns-established:
  - "Attack UI copy that depends on the run comes from the run's stages or snapshot, and bytes are named as D-35 sets"
  - "Browser tests of a worker-backed attack use a scripted worker for states that a real run cannot reach deterministically (cancel, not-matched, errors)"

requirements-completed: [ATTK-03]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The AES attack map has three rows with the eight columns, None known for the full-cipher cause, and simulated-below for the timing row"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/ui/aes/attacks.test.tsx#the attack map has the three AES rows, with None known and the simulated demo"
        status: pass
    human_judgment: false
  - id: D2
    description: "The balanced sums are 00 after rounds 1 to 3 for the Appendix B key and block, for any key and block, and round 4 is refused"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/engine/aes/sums.test.ts#sumsForRound"
        status: pass
    human_judgment: false
  - id: D3
    description: "The live square attack runs in the worker and the page compares the recovered key with its own key, finishing with 513 chosen plaintexts"
    requirement: "ATTK-03"
    verification:
      - kind: e2e
        ref: "tests/ui/aes/attacks.test.tsx#the page key is compared with the recovered key after a real run"
        status: pass
    human_judgment: false
  - id: D4
    description: "The stages of a finished run step through before any set, after set 1, after set 2 and the check block, with counts from the run"
    requirement: "ATTK-03"
    verification:
      - kind: unit
        ref: "tests/ui/aes/attacks.test.tsx#the stages of a finished run step with Back and Next"
        status: pass
      - kind: unit
        ref: "tests/engine/aes/square.test.ts#records the start, both sets and the check block as stages"
        status: pass
    human_judgment: true
    rationale: "The sentences and the grid are read by a learner; the screenshots were inspected by the executor, not by a learner"
  - id: D5
    description: "No sideways page scroll at 320, 375, 768, 1024 and 1280 px"
    requirement: "ATTK-03"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/attacks.test.tsx#no sideways page scroll at 320 px (and 375, 768, 1024, 1280)"
        status: pass
    human_judgment: false

# Metrics
duration: not measured
completed: 2026-12-23
status: complete
---

# Phase 2 Plan 19: How it breaks for AES, with the attack map, the live attack, the balanced sums, the demo box and the simulated side channel Summary

**AES How it breaks container: a live 4-round square attack in the worker that finishes with 513 chosen plaintexts and steps through its recorded stages, a balanced-sum view computed from real encryptions, a demo box that keeps the toy result apart from full AES, and a simulated side-channel model.**

## Performance

- **Duration:** not measured
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 13 (9 created, 4 modified)

## Accomplishments

- `AES_ATTACK_MAP` has the square attack (cause Parameters, 4 rounds; feasibility toy parameters only; demo live below), full AES key recovery (cause None known; no practical attack known; text only) and table-lookup timing (cause Implementation; practical on some implementations; simulated below).
- `AttackCause` gained `none-known` and `DemoKind` gained `simulated-below`. The Vigenere map is unchanged, and its tests pass.
- `sumsForRound` XORs 256 real encryptions per state byte, for rounds 1 to 3 only.
- `AesAttacks` renders the map, a view switch (Run the attack, Why the sums balance), the runner for `aes-square-4` (through `useAttack`, with the worker preloaded from an effect), the demo box beside the runner on desktop and stacked below on tablet and phone, and the side-channel block below.
- After a run, the stages are stepped with Back and Next. The 16 counts are a labelled grid by byte index, and each stage has a plain sentence built from the run's own numbers.
- Changing the key, key size or block drops a finished result. A running attack is cancelled and the page says so.

## Task Commits

1. **Square attack reports its stages** - `37d6cea` (feat). Deviation, see below.
2. **Attack map rows and kinds** - `3fb21bb` (feat), task 1.
3. **Balanced-sum view, side-channel model and demo box** - `8e11d7c` (feat), task 2.
4. **How it breaks container and its tests** - `5711179` (feat), task 3.

Plan metadata: this SUMMARY is committed separately.

## Files Created/Modified

- `app/algorithms/aes/attack-map.ts` - `AES_ATTACK_MAP`, three rows, no work figure.
- `app/algorithms/aes/attacks/sums.ts` - `sumsForRound(keyBytes, block, round)` returns `{ sums, zeroCount }`. Rounds 1 to 3 only.
- `app/algorithms/aes/ui/AesAttacks.tsx` - `AesAttacks`, the container. Props: `keyBytes`, `keyHex`, `keySize`, `block`, `onKeySizeChange(size)`.
- `app/algorithms/aes/ui/SumsView.tsx` - `SumsView({ keyBytes, block })`.
- `app/algorithms/aes/ui/SideChannel.tsx` - `SideChannel({ keyBytes, block })` and `touchedLines(keyBytes, block)`.
- `app/algorithms/aes/ui/DemoBox.tsx` - `DemoBox()`, no props.
- `app/algorithms/aes/ui/attacks.css` - the section's styles. Existing tokens only.
- `app/attacks/types.ts` - `AttackCause` adds `none-known`; `DemoKind` adds `simulated-below`.
- `app/ui/attacks/AttackMap.tsx` - labels for `none-known`; `demoText(row)` falls back to the demo word when a row has no note.
- `app/algorithms/aes/attacks/square.ts` - `SquareStage` and `SquareResult.stages`; progress labels follow the UI copy and D-35.
- Tests: `tests/engine/aes/sums.test.ts` (6 tests), `tests/engine/aes/square.test.ts` (one new stages test, one assertion added to the cap test), `tests/ui/aes/attacks.test.tsx` (22 browser tests).

## Exported Names Later Plans Need

- `AesAttacks` props: `keyBytes: Uint8Array`, `keyHex: string` (32 hex characters), `keySize: AesKeySize`, `block: Uint8Array`, `onKeySizeChange: (size: AesKeySize) => void`. The page must pass the key in both forms and must apply its own key size rules when `onKeySizeChange(128)` is called.
- `SquareResult.stages: SquareStage[]`, where `SquareStage` is `{ id: "start" | "set-1" | "set-2" | "check"; plaintexts: number; candidates: number[] }`.
- `sumsForRound(keyBytes, block, round: 1 | 2 | 3)`.
- `touchedLines(keyBytes, block): Set<number>`.

## Decisions Made

- The stages are reported in the result, because the harness throttles progress to one message per 50 ms and the run is shorter than that interval. The page's live candidate grid therefore shows little during a run, and the stepper after the run carries the detail.
- The sums caption is corrected (see Deviations 2). The sums after rounds 1 and 2 are 00 too, so the three-round view shows 16 of 16 for every round it offers.
- The full AES demo column does not say "Secure" and shows no work figure (see Deviations 3).
- The runner keeps its own status lines. "Finished." comes from the shared runner, and the page's sentence follows it. The cancelled line reads "Partial. Cancelled after N of 545 units of work." from the runner, followed by the page's "Cancelled during set s of 2. No key recovered yet."

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical data for D-44] Stages not reachable from progress snapshots**
- **Found during:** Task 3 (measuring the run in Chromium)
- **Issue:** The harness posts progress at most every 50 ms (`progressIntervalMs`). The run finishes in about 28 to 48 ms in Chromium, so the page receives one or two progress snapshots and cannot show the stages.
- **Fix:** `squareAttack` records four stages in its result. The page steps through them. The worker, the harness and `useAttack` are unchanged.
- **Files modified:** `app/algorithms/aes/attacks/square.ts`, `tests/engine/aes/square.test.ts`. Both outside the plan's `files_modified`, justified by the brief's D-44 note and its allowance for the square file.
- **Committed in:** `37d6cea`

### Plan and UI-spec corrections

**2. [UI spec claim wrong] Balanced sums after rounds 1 and 2**
- **Claim:** "The sums after one and two rounds are shown as computed. The balanced-sum property is claimed only after three full rounds." This implies the one- and two-round sums differ from the three-round sums.
- **Evidence:** A temporary engine probe on the Appendix B key and block with byte 0 varied over 256 values printed the XOR of each state byte after the AddRoundKey of each round. Rounds 0, 1, 2 and 3 each gave 16 zero sums. The state after round 4's SubBytes gave `7e93428d3e0feae2e7d2ad0bdc052d6b`, which is not zero. The same linearity argument holds for any key and block: each state byte after rounds 1 to 3 is a GF(2)-linear function of sum-zero functions of byte 0, and XORing a constant over 256 values gives 0.
- **Correction used:** The caption now reads "The sums are 00 after one, two and three full rounds, for any key and block. That is the balanced-sum property the attack uses. It is not claimed beyond three full rounds: after round 4's SubBytes the sums are not 00 in general." The engine test "does not hold after round 4's SubBytes" pins the last part.
- **Committed in:** `8e11d7c` (caption), `8e11d7c` (test)

**3. [Prohibition in the plan and an overstatement in the UI spec] Full AES column of the demo box**
- The UI spec's Work cell for full AES says "2^128 keys for exhaustive search". The plan prohibits literature work figures in the demo box. The cell now says "Not applicable" (orchestrator decision, see the follow-up section).
- The UI spec's Status cell says "Secure, as of 2026-12-23". The page cannot assert security, so the cell says "No practical attack known, as of 2026-12-23".

**4. [Plan text vs UI spec] Cause note for the full-AES row**
- The plan gives the cause note "No weakness known in the full cipher.". The UI spec table gives "None known" alone. The cell reads "None known" alone, which is the UI spec's text.

**5. [Plan contradiction] Prop name `key`**
- The plan names the prop `key`. React reserves that prop name, so the props are `keyBytes` and `keyHex`.

**6. [Brief direction] Progress labels**
- The plan said to choose the progress copy from four Copywriting Contract rows. The labels now come from the engine, which was changed to match those rows and D-35. The page passes the worker label straight to the shared runner.

### Orchestrator decisions (follow-up, commit `b96d296`)

After the first report, the orchestrator asked for seven changes. Each is recorded here with where it lives.

1. **Why the sums balance (`app/algorithms/aes/attacks/sums.ts`, `SumsView.tsx`).** The view offers After round 1, 2, 3 and 4. `sumsForRound` now accepts rounds 1 to 4 and returns a class for each byte over the 256 values: "same" (one value), "all 256" (every value once) or "mixed". Each cell shows its class word above the XOR sum. The small square glyphs are dropped. One sentence per round is computed from the class counts. Round 4 says "in general", since a single byte can be 00 by chance. The engine test that required round 4 to throw now tests the new contract (round 0 and round 5 still throw). Measured for Appendix B: round 1 has 4 "all 256" and 12 "same", round 2 has 16 "all 256", round 3 has 16 "mixed" with 16 of 16 sums at 00, and after full round 4 the sums are not 00.
2. **One guess tested (`square.ts`, `AesAttacks.tsx`).** The run records, for set 1 and each byte, the lowest guess that stays and the lowest guess that is ruled out, with their sums (`setOneChecks` in the result). The stage after set 1 shows a byte selector (default byte 0, "Byte 0, 1 of 16") and two lines from that data: the staying guess with sum 00, and the ruled-out guess with its sum (for Appendix B byte 0, the ruled-out line shows a non-zero sum, not 00). The page reads only these bounded values from the run. The attack still never receives the key. An engine test recomputes both sums from the oracle's own answers.
3. **Grid order and caption (`AesAttacks.tsx`, `attacks.css`).** The candidate grid lays out byte indexes down the columns (0 4 8 12 across), matching the sums grid and the state grids. It carries the caption "Possible values left for each byte of round key 4". The grid is 300 px at most and its cards are a quarter of that width, so the card is only as wide as its grid.
4. **Story order.** After a run the stepper opens at stage 1 ("Before any set") and sits above the round key and cipher key. The finished line "The attack used 513 chosen plaintexts." stays first. The live announcement from the shared runner is unchanged.
5. **Copy.** The check sentence reads "The 1 combination left is run" for one combination and "The N combinations left are run" for more. The demo box full-AES Work cell reads "Not applicable".
6. **Side channel.** The block ends with "An attacker who knows the plaintext byte and sees which line one lookup touched learns the first hex digit of that key byte."
7. **ECB link.** Under the attack map: "Most real AES failures come from how blocks are chained, which the ECB page will cover." The link goes to `/ciphers/ecb`, the same way Vigenere links its planned one-time-pad page through `demoLink`. This resolves WR-16 below.

**Total deviations:** 1 auto-fixed (Rule 2 for D-44), 5 copy or plan corrections, plus the seven orchestrator decisions above.
**Impact on plan:** All must-haves hold. The stage data comes from the run's own reported result, and no value is invented.

## Open Issues

- **WR-16 link:** resolved by the orchestrator's decision 7. The sentence under the attack map links to the planned ECB page at `/ciphers/ecb`. The full-AES row stays text only.
- **Runner copy:** the shared runner's own "Finished." and "Partial. Cancelled after N of 545 units of work." lines appear above the page's sentences. The combined text is not one line as the copy table gives it. Changing the shared runner would touch Vigenere, so it is left as is.
- **Not matched branch:** through the page, a successful run always matches, because the oracle is built from the page key. The branch is tested only with a scripted worker.
- **Cancel with the real worker:** a real cancel cannot be timed reliably in a 30 ms run, so the cancel test uses a scripted worker that reports progress and never finishes.
- **Live candidate grid:** during a run the grid shows whatever progress arrived, which is usually the starting counts. This is a consequence of the 50 ms throttle. The full set of stages is shown after the run.
- **Work figure:** none is shown for the browser run in the demo box, as the plan requires. The measured browser time is shown in the runner only, and no figure is typed into the page.

## Browser timing (Chromium, real worker, Appendix B key, 8 runs)

- First run after `preload`: 48.1 ms from start to done, with a longest main-thread gap of 4.5 ms.
- Later runs: 28.4 to 28.7 ms each. Each finished run terminates its worker, so each later run also starts a new worker.
- Longest main-thread gap during a run, measured with a 1 ms interval timer: 4.1 to 4.2 ms in those runs. No long task (`longtask` entries) was reported.
- Node timing from the square attack's own test (engine) was 4.6 to 5.4 ms per run, excluding worker start-up.

## Test Results

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0 with no errors (existing warnings in other files). Lint for the changed files gave no new warnings.
- `npx prettier --check` on the changed files: clean.
- Follow-up run (after commit `b96d296`):
- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. The warnings are in `AttackRunner.tsx` and `SboxTable.tsx`, which this plan does not change.
- `npx prettier --check` on the changed files: clean.
- `tests/engine/aes`: 10 files, 213 tests, all passed (includes the new square and sums tests).
- `tests/ui/aes`: 188 tests, all passed (the count after the seven new tests). `tests/ui/aes/attacks.test.tsx` has 29 tests, including the new sums, worked-guess, order, grammar, side-channel, ECB and demo-box tests.
- Full UI project: 24 files, 321 tests, all passed. The Vigenere files (`tests/ui/attack-map.test.tsx`, `tests/ui/attack-runner.test.tsx`, `tests/ui/vigenere-regression.test.tsx`) are unchanged and pass.
- Not run: the Playwright end-to-end suite, and the production build.

## Visual check

Full-height screenshots were taken again after the follow-up changes, at 320 and 1280 px, in light and dark. The old set was deleted first. Each set has the map before a run, each of the four stages after a run (stage 2 shows the worked guess lines), the sums view for each of rounds 1 to 4, and the wrong key size. The 40 files are in `/tmp/claude-1000/s/459737508419/scratchpad/attack-shots/`, not committed. The sums view at 320 px fits without sideways scroll for all four rounds. The stage 2 worked lines wrap inside the card at 320 px. Fixes made after looking at them: the view switch overflowed at 320 px (now wraps and stretches on phone), the side-channel cells were cramped at 320 px (now four to a row on phone), and the stage stepper had a large default heading margin.

## Self-Check

- Commits `37d6cea`, `3fb21bb`, `8e11d7c`, `5711179`, `b96d296` are ancestors of HEAD, and the base is `759b03a`.
- Temporary tests and temporary screenshot files were removed from the repository before the commits. The screenshots are outside it.
- No em dashes, home paths or personal details are in the committed files.
- STATE.md, ROADMAP.md, REQUIREMENTS.md and state.json were not touched.
