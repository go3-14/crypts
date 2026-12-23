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

### Addition, 2026-12-24: the step player driven by the trials (gap G-1)

The player had not been driven by the trials when the format was first frozen on 2026-12-23. The freeze record above rests on trace-level evidence only: the format checker, the trace contracts and the attack runner. This addition is the first run of the real step player over the trial traces. It was made under the verification gap G-1 (02-VERIFICATION.md, success criterion 5).

Test fixtures (test-only, nothing under `app/` imports them): `tests/trials/traces/playerFixtures.ts` builds the three trial traces with their segments and listings, and `tests/ui/trialPlayer.tsx` mounts the real `Player` from `app/ui/player/Player.tsx` with the shared views.

**Engine, reducer and segment jumps** (`tests/engine/player-trials.test.ts`): 18 of 18 pass. For SHA-256 (130 steps), RC4 with 3000 keystream bytes (3258 steps) and the toy curve at 19G (19 steps), the tests step through every index in order, check Home and End and both ends for every kind of move, clamp jumps, land every segment jump on a real segment start in both directions, and run a seeded random walk of 3000 actions per trace. Every index stays in range.

**Browser, the real Player** (`tests/ui/player-trials.test.tsx`): 16 of 17 pass. The transport buttons, the arrows, Shift with the arrows, Home and End, the step slider dragged across each trace forward and back (15 positions per drag), and play and pause at 4x are driven. At each stop the counter, the header, the main listing line, the explanation and every pane are checked against the trace. The one failing test is a real defect, described as finding F1 below.

**Responsiveness** (`tests/ui/player-trials-timing.test.tsx`): the ordinary assertions do not depend on machine speed. Per Step forward the player reads one trace step (1 read a move for 16 and for 3000 bytes) and writes the same DOM (16.4 DOM writes a move in both). The state grid draws 256 cells at both lengths. The keystream tape draws every cell (16 and 3000), which is the linear cost in F2. The timings are logged, not asserted. Two complete runs on this machine (load average 1.0 to 1.2) gave these numbers for the 3000-byte trace at normal speed: step median 28.7 ms in both runs, step p95 63 ms, step max 78 to 80 ms, jump to end 138 to 140 ms, jump to start 549 to 1145 ms (the first jump of a process is the slow one), 17 to 19 long tasks over 50 ms, the longest 459 to 1055 ms. A scrub of 60 pointer positions covered 60 distinct steps, with a latency from pointer event to counter update of median 26 ms, p95 78 ms and max 79 ms. The 16-byte trace takes 4.3 ms a step (median) and has no long task. Under 4x CPU throttling (CDP `Emulation.setCPUThrottlingRate`, 3000-byte trace): step median 127 to 135 ms, p95 323 to 335 ms, jump to end 724 to 782 ms, jump to start 2.5 to 2.7 s, scrub latency median 220 to 228 ms, 99 long tasks, the longest 2.3 s. These are dev-build numbers (vitest serves React in development mode), so they are not production numbers.

**Streaming trial** (criterion 5, the streaming leg): the reading is that the streaming attack exercises the attack runner, not the player. `tests/trials/streaming.test.ts` imports only `runAttackJob` and the worker protocol, and the streaming progress carries an `unknown` snapshot, not a trace. Nothing under `app/attacks` or `app/workers` builds or reads a trace (checked by grep). So the player leg does not apply to a streaming attack in version 1. The runner's cadence is the cold-start measurement above.

**Findings from the player run:**

- **F1, blocker for SHA-256 display (WordsView ignores `filled`).** `app/ui/views/WordsView.tsx` maps the whole words array and ignores the pane's `filled` count. The SHA-256 schedule pane is a words pane with `filled`, so at step 0 it shows W[0] = 61626380 and the rest of the schedule, where the trace says "not yet computed". At step 2 it shows 63 words early, and at step 64 it shows 32. At step 129 the schedule is complete and matches. The failing test pins this. The fix is to read `wordValue(pane, index)` in WordsView, which returns undefined past `filled`. It is one line, but it is outside `app/ui/player`, so it was not made in this addition. The owner decides.
- **F2, responsiveness above 100 ms at normal speed (cause found, fix not made).** Jumps across the keystream take 140 ms (to end) and 550 to 1150 ms (to start, first of a process). Some steps and scrub positions take over 100 ms in the long tail. The profile (a Chromium trace and CPU samples, from a scratch test that is not committed) puts the cause in the views: `TapeWindow` renders every line of the tape, and `TapeRow` is not memoised, so every move re-renders all 3000 keystream cells. The DOM writes per move are the same for 16 and 3000 bytes (16.4), so the growth is React work, about 4 ms a step for 16 bytes against 29 ms for 3000. A jump that moves many cells also pays native layout and paint (the trace shows Layout and Paint for each jump). The fix belongs in `app/ui/views/TapeWindow.tsx` and `app/ui/views/TapeRow.tsx` (memoised rows, or a window of visible lines). It is outside `app/ui/player`, so it was not made. The owner decides whether the trial's responsiveness is accepted at this size, or whether the fix is made before the first release.
- **F3, format field not honoured by the shared views.** FORMAT.md says `format` tells the reader how to show a value. `TapeRow` prints every value with `String(value)`, so the RC4 keystream (format `hex`) is shown in decimal. `WordsView` throws for any format other than `hex`, so the RC4 registers (`dec`), the toy-curve scalar (`bin`) and slopes (`dec`) cannot use it, and the trial draws them as plain text. This is a view gap, not a format gap: the format offers what is needed.
- **F4, the trial traces carry no write marks.** Every trial step has `marks: []`, so the player's follow of the written cell (`currentCell`) was not driven by the trials. The AES and Vigenere pages exercise it. A trial that adds marks would cover it.
- **F5, Shift with Left from inside a segment.** The reducer goes to the start of the previous segment, not the current one (`tests/engine/player-reducer.test.ts`). The trial tests pin this as the current rule. It is the reading that `02-REVIEW-UI.md` item 2 asks the owner to confirm.
- **F6, the check the orchestrator asked for.** The player needed nothing from the trace format that version 1 does not offer. The gaps found are in the shared views (F1, F2, F3), and one trace property is not exercised (F4).

**Verdict on criterion 5 after this addition.** The player is now driven by all three trial traces, and the engine and browser tests show that the step, line, segment, jump, Home and End moves stay in range and read the trace correctly, except for the SHA-256 schedule display (F1). Long traces do not stay below 100 ms in every move at normal speed (F2). Criterion 5 therefore stays open on F1 and F2, pending the owner's decision on the two view fixes. The format itself is not changed by this addition.

### Addition 2, 2026-12-24: the findings closed, the final numbers, and criterion 5

This addition supersedes the verdict of addition 1. The orchestrator decided F1 to F5 on 2026-12-24, and each decision is applied below. Commits: `19630fb` (F1), `cbd9af4` (F3), `d3257e3` (F2, memoised rows), `48890ab` (F2, windowed long tapes), `bc96c8d` (F4), `b6153d2` (the bounded-work test). The record commit is this one.

**F1, words past `filled` (fixed).** `WordsView` reads each word through `wordValue`. A word past `filled`, or a null word, shows "not yet computed" in the item's text, so the state does not depend on colour. A produced word looks as before. The AES key schedule has no `filled`, so its look is unchanged (see the page comparison below). Audit of the other shared views for the same mistake: `StateGrid` shows a middle dot and names the cell "not yet computed" for a null cell (no change). `BitsView` shows the pending mark and names the bit "not yet computed" (no change). `TapeRow` honours `filled` through `tapeValue`, but a pending cell shows only a middle dot and gives no text a reader gets. This is recorded as a gap, not changed. Test: `tests/ui/words-view.test.tsx`, and the SHA-256 schedule test, which now passes at four steps (0, 2, 64, 129).

**F3, `format` honoured (fixed).** Tape cells and words now show the pane's format, through `app/trace/cellText.ts` (pure, so the engine tests read it). A tape cell: a string as it is (the Vigenere letters, format `char`); a number in `hex` as two lowercase digits (more for a larger value), `dec` as decimal, `bin` as eight binary digits. A word: `hex` as eight digits (the key schedule's format, unchanged), `dec` as decimal, `bin` as 32 binary digits, `char` as its four bytes, each printable ASCII or a middle dot. `WordsView` accepts every format the type allows. **FORMAT.md is unclear on these cases, and the format itself is not changed.** The unfixed points, which are choices of `cellText.ts`: the padding widths (two digits for a hex byte, eight for a bin byte, 32 for a bin word), what a number in `char` means (its decimal text, since no trace has one), and the `char` rule for a word (the four bytes). The Vigenere tapes are `char` with string cells, and the AES pages draw grids and hex words, so their text is unchanged (see below).

**F2, responsiveness (fixed on the views).** Two changes in `app/ui/views`. First, `TapeRow` is memoised on values, not object identity, because each step builds new panes: the row's range, its values and group starts, the current cell when it is in the row, the bar, the label, the role, the format and the click handler. A move re-renders only the rows whose cells or marks changed. Second, a tape of more than 64 lines (`WINDOW_THRESHOLD_LINES`) is windowed: the lines on screen with 6 lines of overscan (`WINDOW_OVERSCAN_LINES`), the current line with its overscan when the current line is off screen (a jump), and empty spacers of the right height for the lines between. The total height and the scroll position are those of a window that draws every line (checked to within 1 px against a window that draws every line). The line that holds the written cell is always drawn. A tape of at most 64 lines draws every line, as before.

The threshold is 64 lines, chosen from measurements. A 1024-byte RC4 trace is 64 lines at 16 letters a line and is drawn in full: its jump to end is 48 ms median in production, under the 100 ms target. A 400 character Vigenere text at 320 px is 50 lines (8 letters a line, the minimum), so it is never windowed, and a test checks that it draws all 50 lines. The RC4 keystream of 3000 bytes is 188 lines and is windowed.

**For a windowed tape, find-in-page and screen readers reach only the drawn lines.** The other lines are not in the DOM, so a text search or a screen reader does not reach them until they are drawn. The RC4 page (Phase 5) must therefore offer its full output as text, next to the tape. The Vigenere and AES pages are unaffected at their usual lengths, since they are below the threshold.

Keyboard: the tape cells are not focusable (the step keys move the step), so keyboard movement is unchanged. The tape has no row or column roles, so there are no accessible row and column counts to keep. The rows keep their labels and their click jump, and the written cell is always drawn.

Tests for the windowing (`tests/ui/tape-windowing.test.tsx`, real browser, 7 tests): for each drawn state, no spacer covers the window's client rectangle, and every drawn line that meets the client rectangle holds cells. The states are: the current line on the first line, scrolled to the middle and to the end by `scrollTop` and by wheel; a jump to the last cell from the top, checked before the next frame; playback; a resize that changes the letters per line; a shorter tape; the total height against a full window; and the 400 character text at 320 px. A mutation that draws only the current line's run makes two of the scroll tests fail, so the invariant does catch the blank-line bug.

Bounded work (`tests/ui/player-trials-timing.test.tsx`): for the same step on a 1100-byte trace (69 lines) and a 3000-byte trace (188 lines), both windowed, a move renders 71 function components and writes 19 DOM nodes, at both lengths. The views before the memo rendered 70 components on a 16-byte trace and 666 on a 3000-byte trace (the test fails there), so the test is not a measure of the machine.

**F4, the write mark (done).** Each keystream step of the RC4 trial carries one write mark, on the keystream byte it writes. The browser trial test checks the marked cell is drawn and is the one the step writes, at every checked step and at the end of the 3000-byte trace and one step back. A scroll through the keystream window shows the trace's bytes wherever it lands.

**F5, Shift with Left (accepted).** Shift with Left from inside a segment goes to the start of the previous segment, as the round strip does. The reducer, its engine test and the trial tests pin this. Nothing is changed.

**Production measurements (decisive for the targets).** The numbers come from a test-only harness: the real `TrialPlayer` built with Vite in production mode (React in production), outside `app/` and the site, not committed, and driven by Playwright with the system Chromium. The 3000-byte RC4 trace, warm, normal speed, 60 steps, 8 jumps each way, 60 pointer moves of a scrub, two runs:

| Build | Step median (p95, max) | Jump to end median | Jump to start median | Scrub latency median | Long tasks over 100 ms |
| --- | --- | --- | --- | --- | --- |
| Final: windowed, memoised | 0.8 and 0.9 ms (p95 4.5 to 4.7, max 5.3) | 16 and 19 ms (p95 about 21) | 13 and 14 ms (p95 about 21) | 4.0 and 4.1 ms | 0 and 0 |
| Before windowing (memo, marks) | 5.1 and 5.8 ms (p95 about 10) | 74 and 81 ms | 11 ms | 6.7 and 6.8 ms | 2 and 5 |

At 4x CPU throttling (CDP `Emulation.setCPUThrottlingRate`, reported, not asserted), the final build gives a step median of 10.8 ms (p95 17.5), a jump to end of 62 ms, a jump to start of 51 ms, a scrub median of 16 ms, and no long task over 50 ms. The build before windowing gives a step median of 37 ms, a jump to end of 514 ms, a jump to start of 1915 ms, and 18 long tasks over 100 ms. The original pre-memo build (no marks), measured earlier, gave a step median of 39 ms at 4x and a jump to start of 2.1 s.

The targets: a step under 50 ms, a jump and a scrub under 100 ms, and no long task over 100 ms, all warm at normal speed. The final build meets all three in both runs. The earlier measurements in this file (28.7 ms a step) were React in development mode and are superseded by these production numbers.

**The tail, and what the profile says.** Earlier runs, before windowing, showed jump outliers of 0.5 to 1.1 s on a few of 40 jumps, on both builds and on the 16-byte trace. The sampled profile put that time in native work (`(program)`), not in the player's JavaScript. The jump tail was not reproduced in the final two runs, which had no long task. A cause is not confirmed, so this stays a doubt. Before windowing, the profile found the forced layout from `keepInView` (`getBoundingClientRect`, 443 ms over 24 jumps once the write marks moved the current line on every jump). Windowing removed that cost, because the tape it lays out is now a few dozen lines.

**Page comparison (F3 and the windowed build).** The built Vigenere and AES pages were captured before the change (the build at `8ec816e`) and after (the build at HEAD), at the first, middle and last step in both Encrypt and Decrypt. The text is identical in all 12 captures, with one exception that is not caused by the change: the share-link length line in Vigenere Decrypt read 471 characters in one capture and 472 in another of the same build, so it varies between captures. Once that number is masked, all 12 texts are identical. The screenshots of the Vigenere page and the AES key schedule, at 320 and 1280 px in light and dark, are pixel-identical in all 12 cases: 0 differing pixels (a comparison of the same page in light and dark gives 828,160, so the comparison does detect a change). The screenshots are in the scratchpad `view-shots` folder (`before`, `after`, `after2`, `after3`, and `diff`).

**Criterion 5 after addition 2.** The shared trace format, the attack runner (the streaming leg, with the reading in addition 1), and the step player are all driven by the trial traces. The player's reducer, its segment jumps and its real rendering are tested over SHA-256, RC4 (3000 bytes) and the toy curve, with the write mark on RC4. The one display defect found (F1) is fixed. The responsiveness targets are met on a production build at normal speed, warm, and the 4x numbers are reported. No test is failing: engine and trials 739 of 739 (44 files), UI 638 of 638 (46 files), typecheck and format check pass, and lint passes with 30 warnings in files this phase did not touch.

**Gates on the final code.** Engine and trials: 739 of 739 pass (44 files). UI: 638 of 638 pass (46 files). Typecheck passes. Format check passes. Lint passes with 30 warnings, all in files this phase did not touch. Production build passes. The full end-to-end suite passed twice in a row, 108 of 108 each time (33.3 s and 33.6 s).

**Open items the owner decides** (none of them blocks criterion 5 on this evidence): the padding and `char` choices in F3, which FORMAT.md does not fix; the pending TapeRow cells with no text (the gap in the F1 audit); the windowed tape's find-in-page and screen reader reach (Phase 5 must offer the full RC4 output as text); the jump tail of addition 1, which is not confirmed as gone on every machine; the 4x numbers, which are not asserted; and that the trial traces carry marks only for the keystream, so the state swaps are not marked, as stated above.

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
- Amending version 1 in place before its first release is accepted (orchestrator decision, 2026-12-24, gap W-2). From the first public release on, any change needs version 2.
