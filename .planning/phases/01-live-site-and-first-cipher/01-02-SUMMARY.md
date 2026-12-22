---
phase: 01-live-site-and-first-cipher
plan: 02
subsystem: trace
tags: [trace, pseudocode, vigenere, invariants, fast-check, typescript]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Pure Vigenere engine, key rules, length limits and the engine test project (plan 01-01)"
provides:
  - "Trace envelope types with the ran field, typed panes (tape and grid), links, marks, formulas and the Adapters mapped type"
  - "tapeValue, gridIndex and the tape and grid adapters, honouring the filled count"
  - "traceViolations, the generic invariant checker for ids, lines, ran lists and links"
  - "arrayTrace, the array-backed Trace implementation"
  - "vigenereLines for encrypt and decrypt with ten unique line ids, and buildVigenereTrace with one step per displayed character"
  - "tests/engine/trace-contract.test.ts with 19 invariant and behaviour checks"
affects: [01-07, 01-10, 01-11, 01-12]

# Actuals (#2632): chars/4 over the files this plan authored (25872 characters). Not a harness token count.
actuals:
  tokens: 6468
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns: [one step per displayed character, ran list per step, generic invariant checker over adapters, shared tape arrays with a filled count, trace checked against the engine]

key-files:
  created:
    - app/trace/types.ts
    - app/trace/adapters.ts
    - app/trace/invariants.ts
    - app/trace/index.ts
    - app/algorithms/vigenere/listing.ts
    - app/algorithms/vigenere/trace.ts
    - tests/engine/trace-contract.test.ts
  modified: []

# Key decisions
key-decisions:
  - "Split the UI contract's duplicate id pass into pass-output and pass-continue, so every listing line id is unique in both modes"
  - "Step ids are enc/start, enc/c<k> and dec/start, dec/c<k>, so the id of position k never changes when the text is extended"
  - "The output tape is one shared array per trace, limited per step by filled, so no step copies the tape"
  - "The builder checks its output tape against the engine and throws if they differ, so a trace cannot silently disagree with the cipher"
  - "Decrypt explanation uses the ciphertext wording: C is ciphertext letter c, the plaintext is (c - k) mod 26 = p, which is P"
  - "A passed-through last character ends with Done. The last character has been processed. (planner variant, flagged here as the plan asked)"
  - "Worked values are signed numeric differences in decrypt, for example (0 - 11) mod 26 = 15, with no separate normalisation step"

patterns-established:
  - "Pane kinds are a closed union; the Adapters mapped type and the exhaustive switch in cellsOf and readCell make a new kind without an adapter fail to compile"
  - "Trace values are plain strings, numbers and typed roles only; the step JSON has no angle brackets or style text"
  - "Every step lists the listing lines it executes in ran, and the main line is always one of them"

# Requirement IDs copied verbatim from the plan frontmatter. The orchestrator's ready-ids gate decides when they are marked complete; this plan did not edit REQUIREMENTS.md.
requirements-completed: [PLAY-02, PLAY-03]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Trace envelope types, adapters, invariant checker and array trace compile under the engine project and pass type-aware lint"
    requirement: "PLAY-02"
    verification:
      - kind: other
        ref: "npx tsc -p tsconfig.engine.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/trace"
        status: pass
    human_judgment: false
  - id: D2
    description: "Vigenere listing has ten unique line ids in both modes, and every step carries a main line and a ran list that the invariant checker validates"
    requirement: "PLAY-02"
    verification:
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#Vigenere trace: invariants and published values"
        status: pass
    human_judgment: false
  - id: D3
    description: "Each letter step has the formula, worked values, output link and explanation; each passed-through character has its own step, link and explanation"
    requirement: "PLAY-03"
    verification:
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#gives a letter step its ran list, the worked formula and the shift line"
        status: pass
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#makes every non-letter a passed-through step for 123 !? with key KEY"
        status: pass
    human_judgment: false
  - id: D4
    description: "Invariants hold for built traces: unique stable ids, find returns the index, every changed cell is the to cell of a link, and a missing ran id or missing link is reported"
    requirement: "PLAY-02"
    verification:
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#reports a violation when a step's ran list omits its main line"
        status: pass
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#reports a changed output cell that has no link into it"
        status: pass
    human_judgment: false
  - id: D5
    description: "The last output tape equals the engine output in both modes, decrypt reads ATTACKATDAWN back from LXFOPVEFRNHR, and arbitrary text and keys keep the invariants"
    requirement: "PLAY-03"
    verification:
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#decrypts LXFOPVEFRNHR with key LEMON back to ATTACKATDAWN with no violations"
        status: pass
      - kind: unit
        ref: "tests/engine/trace-contract.test.ts#holds the invariants and the engine agreement for arbitrary text and keys"
        status: pass
    human_judgment: false
  - id: D6
    description: "Rendered highlight of the pseudocode and the explanation panel, as a visitor sees them"
    requirement: "PLAY-02"
    verification: []
    human_judgment: true
    rationale: "This plan delivers trace data only. The visual highlight and the explanation panel are built in plans 01-07 and 01-10 and need a visual check there."

# Metrics
duration: "not recorded (the plan start time was not captured)"
completed: 2026-12-23
status: complete
commits: 3
plan_head_before: 8c716cc83eb463e115ffdaf50423bf01064d38aa
plan_head_after: f87a2d69fa98307f84512ee817ef8c57b9a9f885
---

# Phase 1 Plan 02: Trace Contract and Vigenere Trace Summary

**Shared trace envelope with a ran list per step, and a Vigenere trace that emits one checked step per displayed character, with formulas, links and explanations for passed-through characters too**

## Performance

- **Duration:** not recorded (the plan start time was not captured)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files modified:** 7 created, 0 pre-existing files modified

## Accomplishments

- The trace envelope in `app/trace/types.ts` carries `Step.ran` (every listing line a step executes, main line included), typed tape and grid panes, links, marks, optional formulas and the `Adapters` mapped type over the pane kinds.
- `traceViolations` checks unique step ids, `find` returning the index, every line id and ran id existing in the listing, the main line being in `ran`, and every changed cell being the `to` cell of a link. It returns an empty list for every trace built here.
- `buildVigenereTrace` emits one step per displayed character (the first 400 code points), so the trace length is the displayed count plus one. Letter steps run `loop, test, key, shift, emit, advance`. Passed-through steps run `loop, test, pass-output, pass-continue` and link the output cell to the input cell only.
- The output tape of the last step equals `encrypt` or `decrypt` from the engine. The builder throws if they differ.
- Decrypt mode reads back the plaintext: `LXFOPVEFRNHR` with key `LEMON` gives `ATTACKATDAWN`.
- Step ids are stable: extending the text leaves the ids of the earlier positions unchanged.

## Task Commits

Each task was committed atomically:

1. **Task 1: Trace envelope types, adapters, invariants and the array-backed trace** - `42f3fac` (feat)
2. **Task 2: Vigenere listing (both modes) and the per-character trace builder** - `77fa7ec` (feat)
3. **Task 3: Contract and behaviour tests for the Vigenere trace** - `f87a2d6` (test)

**Plan metadata:** added in the docs commit for this file.

## Files Created/Modified

- `app/trace/types.ts` - Role, CellRef, Format, Value, TapePane, GridPane, Pane, Link, Ask, Mark, Step (with ran), Segment, Trace, PaneAdapter and Adapters
- `app/trace/adapters.ts` - tapeValue (honours filled), gridIndex, the tape and grid adapters, and the exhaustive cellsOf and readCell dispatchers
- `app/trace/invariants.ts` - traceViolations, the generic checker
- `app/trace/index.ts` - arrayTrace, the array-backed Trace, plus re-exports of the three modules above
- `app/algorithms/vigenere/listing.ts` - VIGENERE_LISTING_ID and vigenereLines for both modes, ten lines each with the same ids
- `app/algorithms/vigenere/trace.ts` - VigenereTraceInput and buildVigenereTrace
- `tests/engine/trace-contract.test.ts` - 19 checks: the invariant run in both modes, the published vector, decrypt read-back, stable ids, empty text, passed-through characters, the 400 character cap, the key tape, ran lists, the worked formula, roles, plain data, the Done wording, two violation detectors and a fast-check property

## Decisions Made

- The UI contract's duplicate pseudocode id `pass` is split into `pass-output` and `pass-continue`, so all line ids are unique in both modes.
- Encrypt and decrypt share the same ids, so a highlight means the same line in either mode.
- Input tape cells keep the typed characters, so lower case shows as typed. Output and formula letters are capitals. The key tape holds the folded key letter for each letter and an empty string for each other character.
- Decrypt explanation variant: `{C} is ciphertext letter {c}. The key letter at this position is {K} ({k}). The plaintext is ({c} - {k}) mod 26 = {p}, which is {P}.`
- Final-step wording for a passed-through last character: `Done. The last character has been processed.` (the planner variant, flagged as the plan asked). A letter last character gets `Done. The last letter has been processed.`
- `arrayTrace` maps a duplicated id to its first position. The invariant checker reports the duplicate, so a duplicate never passes silently.

## Deviations from Plan

### Auto-added

**1. [Rule 2 - Missing critical test] Added a 19th contract test for a missing link**
- **Found during:** Task 3
- **Issue:** The plan's list did not exercise the branch of `traceViolations` that reports a changed cell with no link into it. Without a test, that branch could regress silently.
- **Fix:** Added `reports a changed output cell that has no link into it`, which removes the links of step 1 and expects a message naming `out[0]`.
- **Files modified:** tests/engine/trace-contract.test.ts
- **Verification:** `npx vitest run --project engine tests/engine/trace-contract.test.ts` gives 19 passed; the whole engine project gives 41 passed.
- **Committed in:** f87a2d6

### Interpretations (no change to the outcome)

**2. Grid cell ids and the order field**
- **Found during:** Task 1
- **Issue:** The plan says a grid "reads row-major or column-major by order", but it does not say how a grid cell id maps onto storage. No Phase 1 trace uses a grid.
- **Fix:** A grid cell id is the storage index in `cells`. The grid adapter reads that index. `gridIndex(pane, row, col)` converts a row and column to a storage index using `order`, so later views can use it.
- **Files modified:** app/trace/adapters.ts
- **Verification:** tsc and oxlint pass. No test exercises grids in Phase 1.
- **Committed in:** 42f3fac

**3. tapeValue return type**
- **Found during:** Task 1
- **Issue:** The plan lists a null return for a null cell. Tape cells are typed `readonly Value[]` and cannot be null, so that branch does not apply to tapes. Null cells belong to grids.
- **Fix:** `tapeValue` returns `Value | undefined`, which is undefined for an out-of-range index or a cell at or beyond `filled`.
- **Files modified:** app/trace/adapters.ts
- **Committed in:** 42f3fac

### Plan check mismatch (no code change)

**4. Acceptance grep used an ASCII arrow**
- **Found during:** Task 2
- **Issue:** The acceptance criterion greps for `p <- (c - k) mod 26`. The plan's own truths require the real arrow character `←`, which the UI contract also uses, so the file contains `p ← (c - k) mod 26`.
- **Fix:** None. The file follows the truth. The ASCII grep is the mismatch.
- **Committed in:** 77fa7ec

**Total deviations:** 1 auto-added test, 2 interpretations and 1 plan-check mismatch. No expected value was changed, skipped or loosened. The plan's values were checked by running the tests: the published ciphertext LXFOPVEFRNHR, the step count 13 for ATTACKATDAWN, LP for AB with LONGKEY, and (0 + 11) in the first letter's worked form all matched.

**Impact on plan:** None on the trace contract. The format stays provisional until Phase 2, as the plan says.

## Issues Encountered

- None blocking. Typegen ran after `npm ci` and before the first type check, as the brief requires.

## Known Stubs

None. Every step in the Vigenere trace is computed from the input. `VigenereTraceInput.variants` is a reserved optional field with no value in Phase 1, which is not a stub.

## Threat Flags

None. The trace holds plain strings and typed roles only. Test `holds plain data only` checks that a step's JSON has no angle brackets and no style text, which is the T-01-03 mitigation.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plans 01-07 (player), 01-10 (page frame) and 01-11 (page assembly) can import `Trace`, `Step`, `Pane`, `tapeValue`, `gridIndex`, `traceViolations` and `buildVigenereTrace` from `app/trace/index.ts` and `app/algorithms/vigenere/trace.ts`.
- The shared ids for the listing and ran lists come from `vigenereLines` and `VIGENERE_LISTING_ID`. The player should use `Step.ran` for the dotted "ran" highlight and `Step.line.id` for the strong one.
- The `key` and `in` tapes are full-length arrays shared across steps. Only `out` changes, through `filled`.
- Requirements PLAY-02 and PLAY-03 are listed above. This plan did not run `requirements mark-complete`, and REQUIREMENTS.md was not edited. The orchestrator's ready-ids gate governs marking.

## Self-Check

Checked after writing this file.

- Files: all 7 created files exist under the worktree (checked below).
- Commits: `42f3fac`, `77fa7ec` and `f87a2d6` are ancestors of HEAD.
- Tests: `npx vitest run --project engine` gives 41 passed across 3 files.
- Policy: no em dashes and no home-directory paths in this file or in the commit messages.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
