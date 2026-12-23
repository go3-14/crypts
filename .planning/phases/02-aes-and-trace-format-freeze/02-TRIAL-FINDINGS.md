# Phase 2 trial findings (plan 02-07, D-19)

Run on 2026-12-23 in the `trials` Vitest project (`npx vitest run --project trials`). The four trials live in `tests/trials/`, and nothing under `app/` imports them (checked with grep). The trace format is not frozen. Three trials pass, but they show format changes that the freeze must decide. The streaming trial fails its progress-gap assertion on a cold start, so the blocker at the end must be resolved before plan 22.

## Summary

| Trial | Result | Oracle | Main measured number | Format change implied |
|-------|--------|--------|----------------------|-----------------------|
| SHA-256 | pass | node:crypto sha256; published round-0 values | digest of abc matches; 0 violations on abc and on 200 messages | Yes: a link may only cite the previous step, and constants must be repeated in every step |
| RC4 | pass | RFC 6229 keystream | 16 bytes match; 3000-byte trace builds in 14 to 20 ms; 0 violations | Yes: same-step read-after-write, and links with no source cell |
| ECC | pass with the trial-only curve pane, conditional on a projection for the checker | Toy curve: per-addition equations on plain numbers; P-256: node:crypto createECDH | 2G = (6, 3), 3G = (10, 6), 19G = infinity; P-256 3G matches | Yes: a curve kind needs an adapter and a point value type; P-256 cannot be a words pane |
| Streaming | fail (cold start) | runAttackJob contract; 100 ms threshold is ASSUMED | cold max gap 128.5 to 146.6 ms; warm gaps 50 to 52 ms | No envelope change; the harness progress cadence needs a decision |

## Trial 1: SHA-256 compression of abc

- result: pass
- Oracle: `createHash("sha256")` from node:crypto for abc and for 200 fixed messages of 0 to 55 bytes; the round-0 values a = 5d6aebcd and e = fa2a4622 from the research notes.
- Measured: digest `ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad`. The trace has 130 steps: `init`, then `sched-t` and `round-t` for t = 0 to 63, then `digest`. traceViolations returns 0 on abc and on each of the 200 messages. The 200-message test takes about 500 ms.
- Awkward points and workarounds:
  1. A from reference may only name cells of the previous step. Round t uses W[t], so W[t] has to be revealed in its own step first. That doubles the steps (from 66 to 130).
  2. The constants K[0..63], the initial hash H0 to H7 and the input block must be shown as panes in every step, so that later steps can cite them. That repeats 88 words in 130 steps.
  3. The intermediate sums T1 and T2 and the functions Sigma, Ch and Maj are not cells. They appear only in the link's `worked` text.
  4. Words use both `null` ("no value yet") and `filled` (the count of produced cells) to hide values that are not yet produced. Only one of them is needed.
- Format changes implied: decide whether from may name any earlier step or only the previous one; decide how constants are shown (a fixed pane, or citation of step 0); decide whether an intermediate value needs a cell or the `worked` text is enough; drop one of the two ways of marking an unproduced word.

## Trial 2: RC4 key-scheduling and keystream

- result: pass
- Oracle: RFC 6229, key 0102030405, offsets 0 to 15. node:crypto has no rc4 in its default provider, so the RFC values are the oracle.
- Measured: keystream `b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8` matches exactly. The trace for 3000 bytes has 3258 steps: `init`, 256 key-schedule swaps, one generator reset, then one step per keystream byte. Building the 3000-byte trace takes 14 to 20 ms (budget 500 ms). traceViolations returns 0 on the 16-byte trace and on the 3000-byte trace (545 to 600 ms).
- Awkward points and workarounds:
  1. A swap writes two state cells, and the output byte is read from the state after the swap. The envelope only cites the previous step, so the output link cites the three pre-swap cells i, j and t = (S[i] + S[j]) mod 256. The link names the cells the value came from, not the cell that was read after the swap. Splitting each swap into a read step and a write step would double the steps.
  2. The reset to i = 0 and j = 0 has no source cell. Its two links have an empty `from` list. The checker accepts this. These are the only links without a source. The test allows the exception for the reset step only.
  3. The registers i and j are not part of the state grid, so they live in a separate two-cell words pane.
  4. If the 3000-byte keystream were copied into every step, the trace would hold about 9.8 million cells (3258 steps, up to 3000 cells each). The trace shares one backing array and shows bytes through `filled`. Readers must respect `filled`, and the freeze contract must say so.
  5. The 16 by 16 grid is copied in every step (256 cells). That is acceptable at this size.
- Format changes implied: the same-step citation rule (see point 1); a form for a constant assignment that has no source cell; a written convention for a shared backing array with `filled`.

## Trial 3: ECC on a toy curve and on P-256

- result: pass with the trial-only curve pane, conditional on the projection described below. The curve kind has NOT been added to the frozen format.
- Oracle: the toy curve y^2 = x^3 + 2x + 2 mod 17 is checked with plain-number arithmetic that does not use the trial code. P-256 is checked against the uncompressed public key from `createECDH("prime256v1")` in node:crypto.
- Measured:
  - Toy curve: 2G = (6, 3), 3G = (10, 6), 19G = infinity, with 18G = (5, 16). The slope is 13 for the tangent at G and 2 for the chord from 2G and G. All 18 additions for 19G pass the checks: each point is on the curve, each slope satisfies its chord or tangent equation, and each result equals the formula for x3 and y3.
  - P-256: 3G has x = 5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6c and y = 8734640c4998ff7e374b06ce1a64a2ecd82ab036384fb83d9a79b127a27d5032. These equal the node:crypto public key and lie on the curve.
  - All 9 ECC tests pass.
- Verdict on the curve pane, with the evidence:
  - The trial passes with the trial-only curve pane. The geometry is shown to be correct by the trial's own assertions, which cover each addition.
  - The frozen checker cannot read the curve pane. `cellsOf` and `readCell` have no curve case, so traceViolations cannot take a trace that contains one. The traces were checked after `projectForChecker` turned the curve pane into a tape of point labels with the same cell indices (for example "(6,3)" and "O" for infinity). That projection gives 0 violations for scalars 3 and 19. So the links are sound, but the checker does not verify the geometry; the trial does.
  - This is a conditional pass. The curve kind meets D-27's test of passing the ECC trial, but it cannot join the frozen format until the checker can read it.
- Awkward points and workarounds:
  1. The `Adapters` type needs `cells` and `read` for every pane kind. A curve adapter would have to return points as cell values, and `Value` (number, bigint or string) cannot hold a point. The workaround is the label string used in the projection.
  2. A point at infinity cannot be stored as a null word, because null in a words pane means "no value yet". The projection uses "O" in a tape to avoid that clash.
  3. A P-256 coordinate has 256 bits. `WordsPane` cells are 32-bit numbers, and `Value` allows bigint or string only in a tape. A P-256 trace therefore cannot be a words pane. Only a tape with bigint or string cells could hold a coordinate. No P-256 trace was built; the P-256 check is on values only.
  4. The list of points is repeated in every step, so the cell count grows as the square of the number of additions. This is fine for 19 additions.
- Format changes implied: do not freeze a curve kind until there is an adapter, a point value type and checker support for it. Decide whether points are stored as a Value or as coordinate cells. Decide how a 256-bit coordinate is shown. The decision on the curve kind is for the orchestrator, and nothing in `app/trace/types.ts` was changed.

## Trial 4: streaming attack and the progress cadence

- result: fail (the largest progress gap is over the threshold on a cold start)
- Oracle: the runAttackJob contract (throttled progress, one done message, cancel stops the run). The 100 ms threshold is ASSUMED (see Assumptions).
- Workload: 3,000,000 candidates with a progress snapshot every 200,000. Each candidate costs `MIX_ROUNDS = 64` rounds of an integer mixing loop. That cost makes one chunk about 25 to 40 ms and the whole run about 600 ms, which is longer than the 313 ms window the research measured. The cost was chosen for the run length and not tuned to pass the gap assertion.
- Measured, cold start (first test of the file, first run in a fresh process):
  - 146.6 ms in the first full trials run; 130.1 and 128.5 ms in two later full runs; 130.7, 134.4 and 131.6 ms in three isolated runs.
  - Run wall time about 600 ms. Progress reports in the first 313 ms: 3.
- Measured, warm (a second test that runs one warm-up first): passes the 100 ms assertion. Timing probes (temporary files, removed before the commit) measured gaps of 50 to 52 ms on every warm run, with every chunk at about 25 ms.
- One probe in a cold process showed two chunks of 92 and 94 ms, against about 25 ms for the others. Those two chunks gave gaps of 118 ms and 96 ms. The load average on the shared machine was 6 to 7 at the time, so the cause is not separated from machine load or JIT warm-up.
- Sensitivity to candidate cost (cold, first test of the file):

  | MIX_ROUNDS | Run wall time | Largest gap | Reports in first 313 ms |
  |-----------|---------------|-------------|-------------------------|
  | 16 | 136 to 157 ms | 84 to 91 ms | 2 |
  | 32 | 267 to 276 ms | 94 to 100 ms | 3 |
  | 64 | about 600 ms | 128 to 147 ms | 3 |
  | 128 | about 1300 ms | 234 ms | not measured |

- Cancel: after the first progress message, no further message is posted, and the run returns within the 100 ms bound. The test passes.
- Why the gap is set this way: the harness checks its 50 ms interval only at the end of each 40 ms slice, and a generator chunk is never split. A slice therefore lasts as long as the chunks in it, and a single slow chunk sets the gap. The research measured 46 ms on its machine; this machine gives 50 to 52 ms warm and 128 to 147 ms cold.
- Awkward points:
  1. The trace envelope does not describe attack progress. `ProgressMessage.snapshot` is `unknown`, so this trial builds no trace, and traceViolations does not apply. The streaming shape is not exercised by the envelope at all.
  2. The page cannot promise a progress rate that the generator does not control. The rate depends on how the attack splits its work.
- Format changes implied: none in the trace envelope. The harness cadence needs a decision. Options include finer yields in the attack, a throttle that checks on each yield, a longer threshold, or a warm-up when the worker is created (D-22). Any change to `app/workers/harness.ts` is outside plan 07 and was not made.

## Assumptions

- A-trial-threshold: the 100 ms progress gap is ASSUMED. The research measured 46 ms on its machine. This run measured 50 to 52 ms warm and 128 to 147 ms cold, so the threshold is not settled. It has not been measured in a browser, and the PLAY-05 long-task measurement has not been run.
- The machine is shared with other sessions, so the timing numbers vary from run to run.
- The toy-curve checks use plain-number arithmetic that is independent of the trial code. The P-256 check uses node:crypto as the oracle.

## Deviations from plan 02-07

- SHA-256: additions are done as a sum followed by `>>> 0`. Math.imul multiplies, so the plan's note about Math.imul for additions does not apply.
- SHA-256: 130 steps instead of 66, because of the previous-step rule (Trial 1, point 1).
- SHA-256: the research criterion of 200 messages is tested with 200 fixed-seed messages. The plan named abc only.
- RC4: a generator reset step (i = 0, j = 0) was added. The plan did not list it, and without it the keystream was wrong. This was the first failure found while building the trial.
- ECC: traceViolations runs on a projection in which the curve pane becomes a tape of point labels, because the checker cannot read the curve kind (Trial 3).
- Streaming: the candidate cost is `MIX_ROUNDS = 64`, which the plan did not specify; the 3,000,000 candidates and the 200,000 report interval are unchanged. A warm-up test and a cancel test were added. A guard asserts that the run lasts longer than the 313 ms window.
- The research notes place the trials in the engine project. The plan puts them in a separate `trials` project, and the plan was followed.

## Blocker

The streaming trial fails its assertion that the largest gap is at most 100 ms (cold start, measured 128 to 147 ms). By the plan's rule, a failing trial stops the freeze at plan 22. The orchestrator needs to decide one of these: change the harness or the attack's yield schedule (outside plan 07); revise the ASSUMED threshold with measured numbers; or accept the cold start as a known limit with a warm-up on worker creation (D-22).

The other decisions also need the orchestrator's answer before the freeze: the same-step citation rule (SHA-256 and RC4), the constant form (SHA-256 and RC4), and whether the curve kind joins the frozen format (ECC).

## Freeze status

Not frozen. No file under `app/trace/` was changed by plan 07.
