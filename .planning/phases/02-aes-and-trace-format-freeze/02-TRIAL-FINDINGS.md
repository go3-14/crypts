# Phase 2 trial findings (plan 02-07, D-19)

Run on 2026-12-23 in the `trials` Vitest project (`npx vitest run --project trials`). The four trials live in `tests/trials/`, and nothing under `app/` imports them (checked with grep). All four trials pass. The format decisions below were made by the orchestrator and are recorded here; plan 22 applies them when it freezes the format. Nothing was added to `app/trace/` by this plan.

## Summary

| Trial | Result | Oracle | Main measured number | Format decision |
|-------|--------|--------|----------------------|-----------------|
| SHA-256 | pass | node:crypto sha256; published round-0 values | digest of abc matches; 0 violations on abc and on 200 messages | B and C (below) |
| RC4 | pass | RFC 6229 keystream | 16 bytes match; 3000-byte trace builds in 14 to 20 ms; 0 violations | B and C; words `filled` (below) |
| ECC | pass (counts under D-27) | toy curve: per-addition equations on plain numbers; P-256: node:crypto createECDH | 2G = (6, 3), 3G = (10, 6), 19G = infinity; P-256 3G matches; point shape holds both | D and E: point shape decided for plan 22 |
| Streaming | pass (cold start, 20 fresh processes) | runAttackJob contract; 100 ms threshold is ASSUMED | cold maximum gap 50.2 to 50.3 ms in every one of 20 processes | Harness fix and yield contract (below) |

## Orchestrator decisions recorded here

- **B:** `from` names only the previous step. The extra steps that this forces are accepted (SHA-256 has 130 steps, not 66).
- **C:** constants are shown as panes that share one array across all steps. An assignment of a constant may have an empty `from` (RC4 reset). This is the only empty-`from` link in the trials.
- **Words and tapes:** `filled` marks a shared backing array whose later cells are not produced yet. `null` marks one missing cell. Both stay, and the contract must say so. The keystream tape in RC4 uses `filled` on a shared array.
- **D and E (ECC):** the ECC trial counts as a pass under D-27. Plan 22 adds the curve kind to the format. A point is `{ x, y }` in bigint, a distinct infinity value, or `null` for a point not computed yet. The adapter reads a point as a label string: `"(x,y)"` in decimal, or `"O"` for infinity. This also covers 256-bit coordinates. The trial checks that this shape holds both the toy curve and P-256 (see Trial 3). Nothing was added to `app/` now.

## Trial 1: SHA-256 compression of abc

- result: pass
- Oracle: `createHash("sha256")` from node:crypto for abc and for 200 fixed messages of 0 to 55 bytes. The round-0 values a = 5d6aebcd and e = fa2a4622 come from the research notes.
- Measured: digest `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`. The trace has 130 steps: `init`, then `sched-t` and `round-t` for t = 0 to 63, then `digest`. traceViolations returns 0 on abc and on all 200 messages. The 200-message test takes about 500 ms.
- Format points:
  1. A `from` may only name cells of the previous step (decision B). Round t uses W[t], so W[t] is revealed in its own step first. This doubles the steps (66 to 130). Accepted.
  2. The constants K[0..63], the initial hash H0 to H7 and the input block are panes that share one array across steps (decision C). They are repeated in each step so that later steps can cite them.
  3. The intermediate sums T1 and T2 and the functions Sigma, Ch and Maj are not cells. They appear only in the link's `worked` text. A value that a later step needs must be a cell; a value that only explains a step can stay in text.
  4. Words use `filled` (shared array, later cells not yet produced) and `null` (one missing cell). Both stay (see decisions).

## Trial 2: RC4 key-scheduling and keystream

- result: pass
- Oracle: RFC 6229, key 0102030405, offsets 0 to 15. node:crypto has no rc4 in its default provider, so the RFC values are the oracle.
- Measured: keystream `b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8` matches exactly. The trace for 3000 bytes has 3258 steps: `init`, 256 key-schedule swaps, one generator reset, then one step per keystream byte. Building the 3000-byte trace takes 14 to 20 ms (budget 500 ms). traceViolations returns 0 on the 16-byte trace and on the 3000-byte trace (545 to 600 ms).
- Every link has a non-empty `from`, except the two links of the reset step.
- Format points:
  1. A swap writes two state cells, and the output byte is read from the state after the swap. Under decision B the output link cites the three pre-swap cells i, j and t = (S[i] + S[j]) mod 256. The link names the cells the value came from. Splitting each swap into a read step and a write step would double the steps; that was not done.
  2. The reset to i = 0 and j = 0 assigns constants, so its links have an empty `from` (decision C).
  3. The registers i and j live in a two-cell words pane, separate from the state grid.
  4. The keystream tape is one shared array with `filled` (decision on `filled`). Eager per-step copies would be about 9.8 million cells (3258 steps, up to 3000 cells each), so the sharing is required, not optional.
  5. The 16 by 16 state grid is copied in each step (256 cells). That is acceptable at this size.

## Trial 3: ECC on a toy curve and on P-256

- result: pass (counts as a pass under D-27)
- Oracle: the toy curve y^2 = x^3 + 2x + 2 mod 17 is checked with plain-number arithmetic that does not use the trial code. P-256 is checked against the uncompressed public key from `createECDH("prime256v1")` in node:crypto.
- Measured:
  - Toy curve: 2G = (6, 3), 3G = (10, 6), 19G = infinity, with 18G = (5, 16). The slopes are 13 for the tangent at G and 2 for the chord from 2G and G. All 18 additions for 19G are checked: each point is on the curve, each slope satisfies its chord or tangent equation, and each result matches the formulas for x3 and y3.
  - P-256: 3G has x = 5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6c and y = 8734640c4998ff7e374b06ce1a64a2ecd82ab036384fb83d9a79b127a27d5032. These equal the node:crypto public key and lie on the curve.
  - Point shape for plan 22 (decision E): `pointLabel` gives "(5,1)", "(6,3)", "(10,6)", "(5,16)" and "O" for the toy-curve points of the 19G trace. `parsePointLabel` reads each back to the same `{ x, y }` value, and infinity is read back as the distinct infinity value. `pointLabel(null)` is undefined, so "not computed yet" and infinity never share a label. For P-256 3G, the label holds the two 78-digit decimal coordinates as one string in a tape cell. `tapeValue` reads that string back, and `parsePointLabel` returns the original bigint pair exactly. The shape therefore holds both the toy curve and 256-bit coordinates.
  - All 12 ECC tests pass.
- Format points:
  1. The trial's own curve pane is still checked through a projection to a tape of point labels in the trial code. Plan 22 replaces the projection with the adapter above.
  2. A coordinate of P-256 cannot be a words cell (words are 32-bit numbers), so 256-bit coordinates need the label form in a tape. This is why the decided shape is a label string.
  3. The list of points is repeated in each step, so the cell count grows with the square of the number of additions. This is fine for 19 additions.
- The curve kind is not in `app/trace/types.ts`. Plan 22 adds it with the shape above.

## Trial 4: streaming attack and the progress cadence

- result: pass (cold-start measurement, 20 fresh processes, verdict PASS)
- Oracle: the runAttackJob contract (throttled progress, one done message, nothing after a cancel). The 100 ms threshold is ASSUMED (see Assumptions).

### What changed to fix the cause

- **Cause found:** the first version of the harness posted progress only at the end of each 40 ms slice. A generator yield was never split, so a 200000-candidate chunk (about 25 to 40 ms, sometimes 93 ms on a cold process) set the gap, and the slice schedule roughly doubled it.
- **Harness (`app/workers/harness.ts`):** progress is posted at the first yield after the 50 ms interval has passed, inside the slice. The gap between two progress messages is then at most the interval plus one yield. The slice length, the throttle, the single done or error message, and "no post once a cancel is seen" are unchanged.
- **Yield contract (`app/attacks/types.ts`, comment only):** an attack must yield often, with at most a few milliseconds of work between yields.
- **Trial attack (`tests/trials/streaming.test.ts`):** the same 3000000 candidates at the same cost (`MIX_ROUNDS = 64`). The attack now yields once per 2000 candidates (about 0.25 ms), not once per 200000. This follows the yield contract. The yield interval is the only change; it is a deviation from the plan's "every 200000" and is recorded in the deviations list.
- **Deterministic test (`tests/engine/harness.test.ts`):** a fake-clock test, with 7 ms of fake work per yield, checks that every gap between progress messages is at least 50 ms and at most 57 ms (interval plus one yield). On the previous harness this test fails: `expected 84 to be less than or equal to 57`. On the new harness it passes. The five existing harness tests pass unchanged on both versions.

### Measured cold start (the verdict)

Method: `tests/trials/measure-cold-start.sh 20 <file>` runs 20 fresh vitest processes. Each process runs the stream attack once cold (the first attack run in the process) and once warm, and records the largest gap between consecutive progress messages. The load average is the 1-minute value at the start of each process. The verdict is PASS only if every cold maximum gap is at most 100 ms.

Final run (code as committed in 9428c7f):

| Run | Load (1 min) | Progress messages | Cold max gap (ms) | Warm max gap (ms) | Cold messages in first 313 ms |
|-----|--------------|-------------------|-------------------|-------------------|-------------------------------|
| 1 | 4.35 | 9 | 50.2 | 50.2 | 7 |
| 2 | 4.35 | 9 | 50.3 | 50.3 | 7 |
| 3 | 4.48 | 9 | 50.3 | 50.3 | 7 |
| 4 | 4.48 | 9 | 50.2 | 50.3 | 7 |
| 5 | 4.48 | 9 | 50.3 | 50.2 | 7 |
| 6 | 4.44 | 9 | 50.3 | 50.3 | 7 |
| 7 | 4.44 | 9 | 50.3 | 50.2 | 7 |
| 8 | 4.44 | 9 | 50.3 | 50.2 | 7 |
| 9 | 4.65 | 9 | 50.3 | 50.4 | 7 |
| 10 | 4.65 | 9 | 50.3 | 50.2 | 7 |
| 11 | 4.65 | 9 | 50.3 | 50.3 | 7 |
| 12 | 4.60 | 9 | 50.3 | 50.2 | 7 |
| 13 | 4.60 | 9 | 50.2 | 50.2 | 7 |
| 14 | 4.60 | 9 | 50.3 | 50.2 | 7 |
| 15 | 4.60 | 9 | 50.3 | 50.3 | 7 |
| 16 | 4.71 | 9 | 50.3 | 50.2 | 7 |
| 17 | 4.71 | 9 | 50.3 | 50.2 | 7 |
| 18 | 4.71 | 9 | 50.3 | 50.2 | 7 |
| 19 | 4.89 | 9 | 50.3 | 50.3 | 7 |
| 20 | 4.89 | 9 | 50.3 | 50.3 | 7 |

- Cold maximum gap over 20 fresh processes: minimum 50.2 ms, median 50.3 ms, maximum 50.3 ms. Every process recorded 9 progress messages and 0 vitest failures. Verdict: PASS.
- An earlier run of the same 20-process measurement, on the code before the ECC shape edit, gave the same range (50.2 to 50.3 ms, load 4.0 to 4.5).
- The machine is shared with other sessions, and the load average was between 4.0 and 4.9 during these runs. The result holds at that load. It has not been measured at a higher load, and it has not been measured in a browser.
- For comparison, the previous harness with one yield per 200000 candidates gave cold maxima of 128 to 147 ms (the first version of this file, committed in e451542).

### Other streaming checks

- Result: the run returns the iteration count, 3000000, with no error (CI test).
- Cancel: after the first progress message is posted, no further message is posted and no done message follows (CI test, deterministic: exactly one progress message).
- CI does not assert any real-time gap. A wall-clock maximum can flake on a loaded machine, so the 100 ms verdict rests on the 20-process measurement, not on CI.

### Format points for the streaming shape

1. No trace is built for the streaming attack. `ProgressMessage.snapshot` is `unknown`, so the trace envelope is not exercised by this shape. Nothing in the format decisions changes because of it.
2. The page's progress rate depends on how often the attack yields. The yield contract in `app/attacks/types.ts` states that requirement. The existing attacks in `app/algorithms/*/attacks/` were not audited against it in this plan.

## Assumptions

- A-trial-threshold: the 100 ms progress gap is ASSUMED. The research measured 46 ms on its machine. This plan measured 50.2 to 50.3 ms cold and warm, in 20 fresh processes, at load 4.0 to 4.9. The threshold is not measured in a browser, and the PLAY-05 long-task measurement has not been run.
- The machine is shared with other sessions, so timing values vary between runs.
- The toy-curve checks use plain-number arithmetic that is independent of the trial code. The P-256 check uses node:crypto as the oracle.

## Deviations from plan 02-07

- SHA-256: additions are done as a sum followed by `>>> 0`. Math.imul multiplies, so the plan's note about Math.imul for additions does not apply.
- SHA-256: 130 steps instead of 66, because of decision B.
- SHA-256: the research criterion of 200 messages is tested with 200 fixed-seed messages. The plan named abc only.
- RC4: a generator reset step (i = 0, j = 0) was added. The plan did not list it, and without it the keystream was wrong (the first failure found, fixed in 3825a68).
- ECC: traceViolations runs on a projection in which the curve pane becomes a tape of point labels, because the checker cannot read the curve kind. This projection is replaced in plan 22 by the adapter (decision E).
- Streaming: the attack yields once per 2000 candidates, not once per 200000 as the plan states. The total work and the candidate cost are unchanged. A first version with 4 rounds per candidate finished inside one slice and never posted progress, so the cost was raised to 64 rounds (fixed by the same harness change, not by tuning the gap).
- Streaming: the real-time assertions of the first version are not in CI. The verdict is taken from the 20-process cold-start measurement.
- The research notes place the trials in the engine project. The plan puts them in a separate `trials` project, and the plan was followed.

## Open items

- The existing attacks under `app/algorithms/*/attacks/` were not audited against the new yield contract. A coarse yield there still works, but its progress gap is longer than the contract allows.
- No browser measurement was taken (PLAY-05 long-task measurement).
- The 100 ms threshold stays ASSUMED until a browser measurement exists.

## Freeze gate

Recorded by plan 02-22, Task 1, on 2026-12-23, at base ab2ea1c with no code change.

- Engine project (`npx vitest run --project engine`): 29 files, 517 of 517 tests pass. This includes the AES tests in `tests/engine/aes`, the trace contract tests and the Vigenere tests.
- Trials project (`npx vitest run --project trials`): 4 files, 28 of 28 tests pass.
- Typecheck (`npm run typecheck`, both tsconfig files): exit 0.
- Trial results: SHA-256 result: pass. RC4 result: pass. Streaming result: pass. ECC result: pass (counts under D-27).
- Curve pane: in the frozen envelope. The ECC trial passed with the point shape decided above, so the curve kind joins version 1.

All required gates pass, so the freeze runs.

## Freeze status

Frozen by plan 02-22 at trace format version 1. See the Freeze decision section below and `app/trace/FORMAT.md`. The trial traces in `tests/trials/` are kept as test fixtures. Nothing in `app/` imports them.

## Freeze decision

Recorded by plan 02-22, Task 3, on 2026-12-23.

- Trace format version: TRACE_FORMAT_VERSION = 1, in `app/trace/version.ts`.
- Written contract: `app/trace/FORMAT.md`. The freeze test `tests/engine/trace-freeze.test.ts` checks it against the code, the real traces and this record.
- Pane kinds in the frozen envelope: tape, grid, words, bits, curve.
- Curve pane: in the frozen envelope. The ECC trial passed (D-27), and the point shape of D-40 is in `app/trace/types.ts`, with its label adapter in `app/trace/adapters.ts`.
- Decisions D-37 to D-41 are written into FORMAT.md. D-37 and D-38 are in the Links and Shared arrays sections, D-39 is in Shared arrays, D-40 is in the curve section, and D-41 is in Attack progress.
- Any change to the envelope after this date needs a new TRACE_FORMAT_VERSION and a new section in FORMAT.md, as FORMAT.md states.
