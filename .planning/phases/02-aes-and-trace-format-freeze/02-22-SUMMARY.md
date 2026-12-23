---
phase: 02-aes-and-trace-format-freeze
plan: 22
subsystem: trace
tags: [trace-envelope, format-freeze, format-contract, curve-pane, ecc, trials, invariants, segments]
status: complete

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 05
    provides: words and bits panes, the from-reference check, the segment helpers
  - phase: 02-aes-and-trace-format-freeze
    plan: 07
    provides: the four trials (SHA-256, RC4, ECC, streaming) and the findings record
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: the AES encrypt and decrypt traces, byte granularity, links and the key trace
  - phase: 02-aes-and-trace-format-freeze
    plan: 13
    provides: avalancheRounds, the engine output that the bits example is built from
  - phase: 02-aes-and-trace-format-freeze
    plan: 24
    provides: the key schedule words panes and the round key segments
provides:
  - TRACE_FORMAT_VERSION = 1 in app/trace/version.ts
  - app/trace/FORMAT.md, the written contract of the frozen envelope
  - the curve pane kind, its point shape and label adapter in app/trace
  - tests/engine/trace-freeze.test.ts, which ties the contract to the code and to real traces
affects: [every algorithm page built on the trace (AES, Vigenere and later pages), shared links (version 1 must stay readable), PLAY-05 player rendering]

# Actuals (#2632): chars/4 over the realized diff (base to the last code commit), same scale as the estimate.
actuals:
  tokens: 16534
  tasks: 3
  commits: 4

# Commit ledger (#3968): measured with git rev-list against the expected base, before this SUMMARY commit.
commits: 4
plan_head_before: ab2ea1cc886c80068c7247964595a775bcab6523
plan_head_after: 7a40f3c94766a531ddd506421af03b1aaf56f881

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "The contract is a file (FORMAT.md) that a test reads, so the prose cannot drift from the Pane union, the adapters, the trial record or the real traces"
    - "Each freeze example is a real pane, rebuilt by the test and compared as text, with bigint written as digits and n"
    - "A pane kind joins the frozen envelope only when the trial that decides it has passed, and the freeze test reads that trial record"

key-files:
  created:
    - app/trace/version.ts
    - app/trace/FORMAT.md
    - tests/engine/trace-freeze.test.ts
  modified:
    - app/trace/types.ts
    - app/trace/adapters.ts
    - tests/engine/trace-contract.test.ts
    - tests/trials/ecc.test.ts
    - tests/trials/traces/eccTrace.ts
    - .planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md
  deleted:
    - tests/trials/traces/curvePane.ts

key-decisions:
  - "Freeze at TRACE_FORMAT_VERSION = 1 with the five pane kinds tape, grid, words, bits and curve. The curve kind is in because the ECC trial passed (D-27, D-40)"
  - "CellId is narrowed from number or string to number. Every adapter returns positions and no shipped trace names a cell, so FORMAT.md can state the rule the checker enforces"
  - "A curve point is { x, y } in bigint, the string 'infinity', or null for not computed. The adapter reads a label: (x,y) in decimal, O for infinity, undefined for null (D-40)"
  - "A from reference always names a cell of the previous step (D-37). A forward reference cannot be written, because CellRef has no step field"
  - "Constant panes share one array across steps and a constant assignment has an empty from (D-38). filled and null both stay (D-39)"
  - "Attack progress is not in the trace. It follows the harness rule of D-41 and is written as a section of FORMAT.md"
  - "Zero-length segments are allowed. segmentAt never returns one, and segmentStartFor gives its start. AES-256 round key 1 is the case in the real traces"

patterns-established:
  - "FORMAT.md sections per pane kind carry an exact example between prettier-ignore markers, so prettier cannot reflow the JSON"
  - "The freeze test lists the mismatch sources it covers: the version, the Pane union, the adapter keys, the ECC record, the examples, the id schemes, the segment partition, quoted violation messages and the dash and path rules"

requirements-completed: [PLAY-05]  # Contract part only. The player that renders the envelope is in later plans.

# Metrics
duration: not recorded
completed: 2026-12-23
---

# Phase 02: AES and trace format freeze, Plan 22 Summary

**Trace format frozen at version 1: five pane kinds (tape, grid, words, bits, curve), the step, link and segment rules and the checked invariants are written in app/trace/FORMAT.md and tied to the code, the ECC trial record and real AES, key and Vigenere traces by a freeze test.**

## Performance

- **Duration:** not recorded (the start time was not captured at the start of execution)
- **Tasks:** 3 of 3 planned, plus one lint fix commit
- **Files:** 3 created, 6 modified, 1 deleted

## Accomplishments

- The freeze gate passed before any change under app/trace: the engine project ran 517 of 517 tests, the four trials ran 28 of 28 tests, and typecheck exited 0. The ECC trial passed, so the curve kind joined the envelope.
- The curve pane moved from tests/trials into app/trace. Its point shape and label adapter follow D-40. The ECC trial now runs through the real traceViolations checker, and projectForChecker is gone.
- app/trace/version.ts exports TRACE_FORMAT_VERSION = 1.
- app/trace/FORMAT.md is the written contract. It has the envelope fields, the five pane kinds, one real example per kind, the step id schemes for AES encrypt, decrypt, the key schedule and Vigenere, the link rules (D-37 to D-39 and the two facts from the build), the segment rules, the invariants that traceViolations enforces, and the attack progress rule (D-41).
- tests/engine/trace-freeze.test.ts (19 tests) checks the version, the pane kinds from the Pane union, the adapter keys and FORMAT.md (which must agree), the ECC trial record, the example text against freshly built panes, every AES, key and Vigenere trace against the checker, the id schemes, the segment partition, the quoted violation messages, and the dash and home path rules.
- The freeze decision is recorded in 02-TRIAL-FINDINGS.md with the version, the date 2026-12-23, the kinds and the curve decision.

## Task Commits

1. **Task 1: gate check and the curve decision** - `01bb417` (docs): records the gate results and the curve decision in the findings file.
2. **Task 2: the curve pane in the frozen envelope** - `eeefaa8` (feat): curve kind, its point shape, label adapter and contract tests; the ECC trial ported; curvePane.ts removed; CellId narrowed to number.
3. **Task 3: version, contract and freeze test** - `39e80d4` (feat): version.ts, FORMAT.md, trace-freeze.test.ts and the freeze decision in the findings file.
4. **Lint fix for the freeze test** - `7a40f3c` (fix): explicit comparators on the sorts.

**Plan metadata:** this SUMMARY is committed separately after the code commits.

## Files Created/Modified

- `app/trace/version.ts` - the frozen TRACE_FORMAT_VERSION
- `app/trace/FORMAT.md` - the written contract, with the examples between prettier-ignore markers
- `tests/engine/trace-freeze.test.ts` - the freeze test
- `app/trace/types.ts` - the curve kind, CurvePoint, CellId as number, the five-kind union
- `app/trace/adapters.ts` - INFINITY_POINT, pointLabel, parsePointLabel, curveValue, the curve adapter, the switch cases
- `tests/engine/trace-contract.test.ts` - curve label, unlinked curve point, empty curve pane and zero-length segment tests
- `tests/trials/traces/eccTrace.ts` - builds the frozen Step with curve panes of bigint points
- `tests/trials/ecc.test.ts` - runs the real checker; the same assertions over a numeric view of the points
- `tests/trials/traces/curvePane.ts` - deleted; its content is now in app/trace
- `.planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md` - Freeze gate, Freeze decision and the updated Freeze status

## Decisions Made

- **Curve kind in version 1.** The ECC trial passed under D-27, so the curve kind is part of the frozen envelope. The freeze test reads the ECC result from the findings file, so the kind list follows the record.
- **CellId is a number.** The first draft allowed names such as 'a' or 'R', but every adapter returns positions and no shipped trace uses a name. Keeping the type wider than the checker would have made FORMAT.md describe behaviour the code does not have. This is a type-level change before the freeze, with no runtime change.
- **Point shape.** `{ x, y }` in bigint, the string 'infinity', or null for a point not computed yet. The label is `(x,y)` in decimal or `O`. A null point reads as undefined, so it never shares a label with infinity.
- **Checker and contract agree.** FORMAT.md lists what traceViolations checks and, separately, what it does not check (see Open items). The freeze test confirms that each violation message quoted in FORMAT.md is produced by invariants.ts.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Example pane for bits built from engine output**
- **Found during:** Task 3 (freeze test examples)
- **Issue:** The plan asks for "one short real example of each pane kind, taken from a real trace". No shipped trace emits a bits pane. The only bits pane is in tests/engine/trace-contract.test.ts.
- **Fix:** The bits example is the real output of `avalancheRounds` (Appendix B key and block, input bit 0 flipped, round 0), placed in a bits pane with the layout FORMAT.md describes. FORMAT.md says so in the bits section.
- **Files modified:** app/trace/FORMAT.md, tests/engine/trace-freeze.test.ts
- **Verification:** the freeze test rebuilds the pane and compares the text.
- **Committed in:** `39e80d4`

**2. [Rule 1 - Bug] Sorts without a comparator**
- **Found during:** lint after Task 3
- **Issue:** `require-array-sort-compare` flagged the bare sort calls in the new freeze test.
- **Fix:** explicit comparator that sorts names as text.
- **Committed in:** `7a40f3c`

### Other deviations

- **CellId narrowed (decision, see Decisions Made).** Not in the plan text. Flagged for the orchestrator to confirm.
- **Trial curvePane.ts deleted.** Task 2 of the plan said to keep the trial file. The brief said to port the pane and remove projectForChecker, so the file was deleted and the trial now imports the frozen types.
- **Trial files edited, assertions kept.** tests/trials/ecc.test.ts reads the points through a numeric view, so the existing assertions still compare the same values. No check was removed or loosened. The brief allowed edits under tests/trials for this.
- **Zero-length segment tests placed in trace-contract.test.ts.** The plan lists tests/engine/player/segments.test.ts for segment work, but that file is not in this plan's files_modified. The tests are in a file that is.
- **Decrypt listing not checked against a listing.** The decrypt trace names its listing `aes`, the same as encrypt, and no decrypt listing exists yet. The freeze test checks decrypt line ids against AES_OP_IDS.
- **Plan acceptance grep mismatch.** Task 1's acceptance regex expects "Curve pane: (in|out) of the frozen envelope", while the same task's action text says "Curve pane: in the frozen envelope". The findings file follows the action text, so that regex finds no match. The plan's own wording is inconsistent.

**Total deviations:** 2 auto-fixed (1 Rule 2, 1 Rule 1). Plus the decisions and notes above.
**Impact on plan:** No scope creep. The bits example and the lint fix are needed for the freeze. CellId is a type narrowing that the orchestrator should confirm.

## Issues Encountered

- The first freeze-test run passed all 19 tests. To confirm the test can fail, two drifts were made on a backup copy of FORMAT.md: a renamed `### Pane kind: bits` heading (the kinds test failed) and a changed example value (the example test failed). The file was restored byte for byte.
- Prettier would reflow the JSON examples and the tables, which would break the exact example text. The examples are between prettier-ignore markers and the rest of FORMAT.md is formatted by prettier.

## Verification Results

| Check | Result |
|-------|--------|
| Gate before the freeze, `npx vitest run --project engine` | 29 files, 517 of 517 pass |
| Gate before the freeze, `npx vitest run --project trials` | 4 files, 28 of 28 pass (SHA-256, RC4, ECC, streaming) |
| Gate before the freeze, `npm run typecheck` | exit 0 |
| After the freeze, `npx vitest run --project engine` | 30 files, 542 of 542 pass (includes 19 freeze tests and 6 new contract tests) |
| After the freeze, `npx vitest run --project trials` | 4 files, 28 of 28 pass |
| `npx vitest run --project engine tests/engine/vigenere` | 4 files, 59 of 59 pass |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (full, once) | 26 files, 371 of 371 pass, including tests/ui/vigenere-regression.test.tsx |
| `npm run typecheck` (tsconfig.json and tsconfig.engine.json) | exit 0 |
| `npm run lint` | exit 0 (warnings only, all in files this plan did not touch) |
| `npx prettier --check` on every changed TypeScript file and FORMAT.md | all pass |
| Mutation: renamed pane heading in FORMAT.md | freeze test fails (kinds test), file restored |
| Mutation: changed example value in FORMAT.md | freeze test fails (examples test), file restored |
| Dash and home path scan of changed files | none |

Not run: the Playwright e2e suite (not required by this plan).

## Known Stubs

None.

## Threat Flags

None new. The register items map as follows. T-02-40 (silent envelope change) is covered by the freeze test. T-02-44 (curve kind without a passing trial) is covered because the freeze test reads the ECC record. T-02-SC: no package was added, installed or upgraded in this plan.

## Open items for the orchestrator

- **Unused envelope fields.** `CellRef.bit`, `Step.ask` and `Step.skipped` are in the frozen envelope, but no shipped trace sets them and the checker ignores them. FORMAT.md documents them as reserved. Removing any of them later needs a new version, so decide before a page depends on them.
- **Decrypt listing.** Plan 20 must add a decrypt listing that names the ids in AES_OP_IDS. The decrypt trace currently names the listing `aes`.
- **Checker limits written in FORMAT.md.** traceViolations does not check that a `to` cell exists, that a `from` cell has a value, marks, segments, or cells removed from a shrinking pane. The meaning of AES links is tested in deps.test.ts, not by the checker.
- **Bits pane has no trace yet.** Plan 26 (AddRoundKey bit picture) will be the first trace to emit a bits pane. Its example in FORMAT.md is the avalanche output.
- **Attack progress.** The existing attacks under app/algorithms/*/attacks were not audited against the yield contract (carried from plan 07). The 100 ms limit is still measured only in node, not in a browser.
- **Freeze test imports a trial fixture.** trace-freeze.test.ts imports buildToyEccTrace from tests/trials for the curve example. If the trials are removed, that import must move.

## Self-Check: PASSED

- Files exist: `app/trace/version.ts`, `app/trace/FORMAT.md`, `tests/engine/trace-freeze.test.ts`, `app/trace/types.ts`, `app/trace/adapters.ts` (checked with `ls` and `git merge-base --is-ancestor` on each commit).
- Commits exist and are ancestors of HEAD: `01bb417`, `eeefaa8`, `39e80d4`, `7a40f3c`.
- STATE.md, ROADMAP.md and REQUIREMENTS.md were not touched.
