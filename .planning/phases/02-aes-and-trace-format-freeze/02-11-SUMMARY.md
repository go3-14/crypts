---
phase: 02-aes-and-trace-format-freeze
plan: 11
subsystem: algorithms
tags: [aes, fips-197, trace, links, dependencies, byte-granularity, key-schedule, decrypt]
status: complete

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 01
    provides: encryptStates, expandKey, the operation-level encrypt trace and AES_ENCRYPT_LISTING
  - phase: 02-aes-and-trace-format-freeze
    plan: 05
    provides: the trace envelope (Step, Link, Segment, Trace) and traceViolations
  - phase: 02-aes-and-trace-format-freeze
    plan: 06
    provides: decryptStates and the FIPS 197 vector tests
provides:
  - Byte-level helpers and a whole-state byte replay in the engine, checked against each operation's after state
  - Encrypt and decrypt traces at operation and byte granularity, for all three key sizes, with real links
  - Constant round key pane shared by every step, and link helpers for later AES views
  - Key schedule trace of words panes with its own listing
affects: [02-12 onward, AES player and dependency highlight (plan 18), decrypt listing (plan 20), key schedule view (plan 24), trace format freeze (plan 22)]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 13998
  tasks: 3
  commits: 3

# Commit ledger (#3968): measured from the per-plan ledger file, never narrated.
commits: 3
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: e78b07662dbab9b73f7a98ee497fc3c505148ac1

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Every step carries before (operation input), after (state so far) and one constant key pane shared by all steps"
    - "A link's from names cells of the previous step only (D-37); a cell with no link keeps its previous value, so a backward walk passes through unchanged steps"
    - "Byte mode writes one byte (or one column) per step into a full 16-byte state, so no grid is ever partial"
    - "Engine replay is the source of every byte value; the trace builder reads it and throws on disagreement"

key-files:
  created:
    - app/algorithms/aes/links.ts
    - app/algorithms/aes/keyTrace.ts
    - tests/engine/aes/trace.test.ts
    - tests/engine/aes/deps.test.ts
  modified:
    - app/engine/aes.ts
    - app/algorithms/aes/trace.ts

key-decisions:
  - "ShiftRows bytes read their source from the operation's before pane, not from the previous after pane. ShiftRows contains 4-cycles, so writing the state in place one byte at a time overwrites a source before it is read. The source is still a cell of the previous step, so D-37 holds"
  - "Byte steps keep pending bytes at their input value. The after grid is always a full 16-byte state (plan must-have), so the trace never clears a byte to null, which the invariant would report without a link"
  - "Segments are the rounds r0 to rNr with no start segment, following UI spec C3. The test line in plan 11 asking for a start segment is not followed"
  - "Decrypt trace ids reuse ark0 and ark-last as the plan says, and decrypt has its own notes for both"
  - "The before pane gets 16 copy links at each operation boundary (to before[i] from the previous after[i]), so the invariant holds without any unlinked change"
  - "Round 0 in encrypt and round Nr in decrypt hold the start step (segment membership), as UI spec C3 requires"
  - "The key schedule start step shows the Nk cipher key words (8 for AES-256), as UI spec Key schedule view says, rather than only round key 0"

patterns-established:
  - "Step ids: enc/start and dec/start; enc/r{n}/{op} and dec/r{n}/{op}, with op the listing id minus -last; byte steps add /b{k} (sub, shift, ark, inv-sub, inv-shift) or /c{j} (mix, inv-mix)"
  - "Key schedule step ids: key/start and key/w{i} for i from Nk to 4 * (Nr + 1) - 1"
  - "The byte helper replayStates(run) gives each unit's writes and full state; the builder never computes a byte value itself"

requirements-completed: []  # PLAY-04 and PLAY-05 are covered at the data layer only (links, counts, segments). Their UI parts are in later plans, so they are not marked complete here. The orchestrator decides.

---

# Phase 2 Plan 11: AES trace with links, byte granularity, decrypt and key schedule Summary

The AES trace now has real dependency links, byte and operation granularity in both directions for all three key sizes, and a separate key schedule trace. Every link names the previous-step bytes the target was computed from, and each link is checked against the FIPS 197 source bytes and the operation's result.

## Performance

- **Tasks:** 3 of 3 complete
- **Commits:** 3 (`87c2468`, `0ce5c93`, `e78b076`), plus this summary
- **Files changed:** 6 (4 created, 2 modified), 1414 insertions and 74 deletions in the plan commits

## Accomplishments

- The engine (`app/engine/aes.ts`) has single-byte and single-column helpers, a shared ShiftRows source index, and `replayStates`. The replay writes one byte or one column at a time and throws `byte replay disagrees with operation state` if the last unit of an operation differs from the operation's after state.
- `buildAesEncryptTrace` and `buildAesDecryptTrace` take `granularity` (`"operation"` by default, so the plan 01 output keeps its 41 positions and ids). Byte granularity adds one step per byte, or per column for the mix operations.
- Every link is real. Sub-bytes and AddRoundKey bytes link to the same index of the previous after pane, plus the round key byte from the constant key pane. ShiftRows bytes link to the operation input. Each MixColumns output byte links to its four column bytes.
- The round key pane is one array shared by all steps (D-38), so no step changes it.
- `buildAesKeyTrace` builds the key schedule as a words trace with 44, 52 or 60 words and one generated word per step. Each generated word links to `w[i - Nk]` and `w[i - 1]`.
- The deps tests check each link by meaning. They confirm the named source indices match FIPS 197, the target equals the operation applied to those sources, and changing any one source changes the target.

## Measured structure

| Key size | Encrypt operation positions (last index) | Decrypt operation positions | Encrypt byte positions (last index) | Decrypt byte positions | Key schedule steps (words) |
|---|---|---|---|---|---|
| AES-128 | 41 (40) | 41 (40) | 533 (532) | 533 (532) | 41 (44 words) |
| AES-192 | 49 (48) | 49 (48) | 637 (636) | 637 (636) | 47 (52 words) |
| AES-256 | 57 (56) | 57 (56) | 741 (740) | 741 (740) | 53 (60 words) |

Ids checked by tests (AES-128, byte): `enc/r1/sub` at 2 and `enc/r1/sub/b0` at 17 (matching the UI spec example), `enc/r10/ark/b15` at 532, `enc/r3/mix/c2` with four links, each with four from cells. The operation id is a prefix of every byte id.

## Exported names later plans need

`app/engine/aes.ts`
- New: `shiftSourceIndex(target: number, inverse: boolean): number`, `subByte(value: number): number`, `invSubByte(value: number): number`, `mixColumn(column: Uint8Array): Uint8Array`, `invMixColumn(column: Uint8Array): Uint8Array`, `roundKeyBytes(words: Uint32Array): number[]`, `isColumnOperation(id: AesOpId): boolean`, `AES_OP_IDS: readonly AesOpId[]` (14 ids), `interface AesByteUnit { operation; unit; writes; state }`, `replayStates(run: AesRun): AesByteUnit[]`
- Kept unchanged: `AesKeySize`, `NR_BY_KEY_SIZE`, `AesOpId`, `AesStateStep`, `AesRun`, `AesEncryptRun`, `keySizeForLength`, `expandKey`, `encryptStates`, `decryptStates`

`app/algorithms/aes/links.ts`
- `BEFORE_PANE = "before"`, `AFTER_PANE = "after"`, `KEY_PANE = "key"`
- `byteSource(index: number, pane?: "before" | "after"): CellRef` (default pane `after`)
- `mixColumnSources(column: number): CellRef[]` (four `after` cells of that column)
- `roundKeySource(round: number, index: number): CellRef` (pane `key`, cell `16 * round + index`)

`app/algorithms/aes/trace.ts`
- `AesGranularity = "operation" | "byte"`, `AesTraceInput { key; block; granularity? }`, `AesEncryptTraceInput` (alias of `AesTraceInput`)
- `buildAesEncryptTrace(input): Trace`, `buildAesDecryptTrace(input): Trace`

`app/algorithms/aes/keyTrace.ts`
- `buildAesKeyTrace(key: Uint8Array): Trace`
- `AES_KEY_LISTING_ID = "aes-key"`, `AES_KEY_LISTING` (line ids `start` and `word`)

## Step ids, line ids and pane ids

- Start: `enc/start` or `dec/start`. Line id `load`. Segment: round 0 in encrypt, round Nr in decrypt.
- Operation steps (granularity operation): `enc/r{n}/{op}` or `dec/r{n}/{op}`, where op is the listing id minus `-last`. Encrypt ops: `ark0`, `sub`, `shift`, `mix`, `ark`. Decrypt ops: `ark0` (round Nr), `inv-shift`, `inv-sub`, `ark`, `inv-mix`. Round 0 of decrypt has no `inv-mix`. The last round uses the same ids (`enc/r10/ark`, `dec/r0/ark`). Line id is the listing id (`sub-last`, `ark-last` and so on).
- Byte steps: `{op id}/b{k}` for `sub`, `shift`, `ark`, `inv-sub`, `inv-shift` (k from 0 to 15), and `{op id}/c{j}` for `mix` and `inv-mix` (j from 0 to 3).
- Key schedule: `key/start`, then `key/w{i}` for i from Nk to 4 * (Nr + 1) - 1. Line ids `start` and `word`.
- Panes on every cipher step: `before` (grid, role state, 4 by 4, column-major, the operation input), `after` (grid, role state, the state so far), `key` (grid, role key, 4 rows by 4 * (Nr + 1) columns, column-major, one array shared by all steps; round r is at 16 * r to 16 * r + 15).
- Pane on every key schedule step: `words` (words pane, role key, null for a word not yet generated).
- Segments: `r0` to `rNr` in trace order (decrypt runs `r10` down to `r0`). The key schedule has one segment, `key`.
- Marks: each written byte of the after pane has a `write` mark. Links: `to` is in the after pane (or before for the operation-boundary copy), and `from` names previous-step cells only.

## Link rules (for the dependency walk in plan 18)

- Sub, ark and mix read the previous after pane. ShiftRows reads the previous before pane inside one operation, and the previous after pane at the boundary. In both cases the cell holds the operation input.
- A step does not link every cell. A cell with no link keeps its previous value. A backward walk must therefore pass through unchanged steps, using the most recent step that linked the cell. `deps.test.ts` does this. The one-hop rule `sources(prev, f)` alone does not reach the start in byte mode.
- A link with an empty `from` ends a walk. The start step uses this for the input bytes.

## Task Commits

1. **Task 1: byte helpers and whole-state byte replay in the engine** - `87c2468` (feat)
2. **Task 2: encrypt and decrypt trace builders with granularity, composed links and the key trace** - `0ce5c93` (feat)
3. **Task 3: trace and dependency tests** - `e78b076` (test)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Byte ShiftRows cannot read its source from the previous after pane**
- **Found during:** Task 2, before writing the links
- **Issue:** The plan's byte rule reads each source from the previous step's after pane. ShiftRows is a permutation with 4-cycles in rows 1 and 3, so a byte written in place overwrites a source that a later byte still needs. A link naming that cell would hold a value that was not used, so the meaning check would fail.
- **Fix:** A byte after the first of a ShiftRows or InvShiftRows operation reads its source from the previous step's before pane, which holds the operation input. The first byte reads from the previous after pane, which equals the input at that point. Both are cells of the previous step (D-37). `replayStates` reads from the operation's before state in the same way.
- **Files modified:** app/algorithms/aes/trace.ts, app/engine/aes.ts
- **Verification:** deps.test.ts checks the ShiftRows source index against FIPS 197 for every byte in both directions, and there is a dedicated test for `enc/r1/shift/b13`.
- **Commit:** `0ce5c93`

**2. [Rule 2 - Missing critical] Round key bytes must be in the links**
- **Found during:** Task 2
- **Issue:** AddRoundKey depends on a round key byte, but the plan's step panes did not include one, so the link could not name it and the meaning check would fail.
- **Fix:** One `key` pane is added to every step and shares one array (D-38), as a constant pane. AddRoundKey links name the key byte in it.
- **Commit:** `0ce5c93`

### Other differences from the plan text

- `replayStates` returns `AesByteUnit` records (`operation`, `unit`, `writes`, `state`) instead of a bare array of 16-byte states. The records carry the writes that the builder needs. `state` is the full 16-byte state for each unit.
- Byte-mode after grids hold pending bytes at their input values. The UI spec "Show each byte" section says pending bytes show as a middle dot. The plan's must-have says grids never show a partial state, and a null pending cell would need unlinked changes. The UI can show a middle dot from the step's unit position. See Open issues.
- The start has no separate segment. The plan's test line lists a `start` segment, but UI spec C3 rejects a separate Start chip, so the segments are `r0` to `rNr` only.
- The decrypt listing is not added to `app/algorithms/aes/listing.ts`, because that file is not in this plan's files_modified. Decrypt trace line ids are the operation ids in `AES_OP_IDS`. The decrypt tests use `AES_OP_IDS` for the invariant check, and the encrypt tests use the encrypt listing.
- The key schedule listing (`AES_KEY_LISTING`) lives in `keyTrace.ts` for the same reason. It has two lines, `start` and `word`.
- The "no window" test in the plan's trace test list was replaced by a grep. The changed files contain no `window` reference, and the engine test project runs in Node, so no DOM global is available to the builders.

### Authentication gates

None.

## Test results

- `npm run typecheck`: exit 0 (tsconfig.json and tsconfig.engine.json).
- `npx vitest run --project engine`: 23 files, 365 tests passed. The AES files (tests/engine/aes) are 5 files and 93 tests, including the 12 invariant checks, the link meaning checks and the backward walks.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes`: 2 files, 19 tests passed (the AES page reads the trace).
- `npx prettier --check` on the six files this plan touched: clean.
- `npx oxlint --type-aware --config .oxlintrc.json app tests/engine/aes`: exit 0. No warnings in files this plan touched. Other warnings in the repository were already there.
- Not run: the full ui project, e2e tests, and the Vigenere tests. None of the files this plan changed is shared with the Vigenere code (`app/trace/*` and `app/ui/player/*` are unchanged), so the Vigenere tests were not rerun. `npm run lint` on `scripts` and `e2e` was not run.

## Open issues

- **Pending bytes in byte mode.** The after grid shows the input value for bytes the operation has not reached. The UI must show those as a middle dot, using the step's unit position, not the grid value. Plan 18 or 25 should do this.
- **Changed-byte logic in the page.** `app/algorithms/aes/page.tsx` marks a byte as changed when its before and after values differ. In byte mode, `before` is the operation input, so every byte the operation has already written counts as changed. The page should use the `write` marks instead once byte mode is wired in. The current page only runs operation mode, so nothing is visible yet.
- **Decrypt listing.** The decrypt trace uses the ids `load`, `ark0`, `inv-shift`, `inv-sub`, `ark`, `inv-mix`, `inv-shift-last`, `inv-sub-last` and `ark-last`. Plan 20's `AES_DECRYPT_LISTING` must name all of them, or the decrypt invariant fails.
- **Segment wording.** Plan 18 says "segments start and r0 to rNr". This plan follows C3, so plan 18 should read the segments as `r0` to `rNr` only.
- **Key schedule listing.** Plan 24 may add arithmetic lines. It should keep the `start` and `word` ids, or update the key trace's line ids with them.
- **PLAY-04 and PLAY-05.** Only the data layer is covered (links, counts, segments). The UI parts belong to later plans, so the requirements are not marked complete here.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/links.ts`, `app/algorithms/aes/keyTrace.ts`, `tests/engine/aes/trace.test.ts`, `tests/engine/aes/deps.test.ts` (checked before commit).
- Commits exist: `87c2468`, `0ce5c93`, `e78b076` (on branch `worktree-agent-a66797818fda50b92`, base `afc1ecf`).
