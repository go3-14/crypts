# Phase 02 engine code review: what was done

Base: 98b4aa5. The review found no critical findings, four warnings (W) and eight info items (I). Each fix is its own commit, with its test. Four info items were left as decided, and the reasons are given below.

| ID | Severity | Finding | Outcome |
| --- | --- | --- | --- |
| W-01 | warning | Point labels. `pointLabel` accepted a negative coordinate, and `parsePointLabel` accepted a leading zero. | Fixed in 4eb962f. `pointLabel` throws a RangeError for a negative coordinate. `parsePointLabel` accepts only canonical decimal, so `(05,3)` is refused and `(0,3)` is accepted. FORMAT.md states the domain. |
| W-02 | warning | The Overview said every value can be checked against FIPS 197. That holds only for the Appendix B worked example, not for a learner's own input. | Fixed in 70cd9b1. The manifest and the Overview read one constant, `OVERVIEW_SUMMARY`. The claim now covers the worked example only. The UI spec row is corrected, and a test pins the constant to that row. |
| W-03 | warning | A preloaded worker that failed to load before Run left Run on "running" forever, because its error event fired before `start` attached a handler. | Fixed in 62a61a6. The handlers are attached when the worker is created. A preloaded worker that fails before Run is dropped without showing an error, and the next Run makes a new worker. A failure after a run starts shows the stopped message. |
| W-04 | warning | The trace checker did not check that a cell has one link, the grid order, the rows and columns of grid and bits panes, or that a pane keeps its layout from step to step. | Fixed in 04ea095 as checker rules 12 to 15, and extended in ca0a51b (see the follow-ups below). Version 1 is amended in place, because it is unreleased, so `TRACE_FORMAT_VERSION` stays 1, and the version history says so. Each rule has a damaged-trace test. The RC4 trial trace linked one cell twice when a swap had i equal to j, so it now emits one link for that step. The values are unchanged. |
| I-01 | info | The codec comment about the bounded inflate did not say that fflate stops at the buffer without throwing. | Fixed in 6e556b5. Comment only. A test pins that a large bomb inflates to one byte over the cap and is reported as too-large. |
| I-02 | info | Not changed. The codec behaviour is frozen. | Left as decided. |
| I-03 | info | Not changed. The codec behaviour is frozen. | Left as decided. |
| I-04 | info | Square attack progress reported 545 of 545 while the recovery stage still tested candidates. | Fixed in abf69c3. Recovery has one unit per candidate after the sets and the check block, and its total grows with the candidate count. The recorded stages are unchanged. |
| I-05 | info | The key schedule Rcon check required only zero low bytes, so a wrong constant in the top byte passed. | Fixed in e4f05a1. The whole word is compared with Rcon[i / Nk] from the FIPS 197 table. |
| I-06 | info | Duplication. | Left as decided. |
| I-07 | info | The standard line "FIPS 197 (2001), with the 2023 update" needs checking against NIST. | Checked against the NIST publication page: FIPS 197 dates from 2001 and was updated on 9 May 2023 with no technical change. The line is correct. |
| I-08 | info | The bigram generator uppercased the text before filtering, so some non-ASCII letters counted as ASCII letters. | Fixed in 9e8ff11. The filter keeps ASCII letters first, then uppercases. The bigram table is not regenerated. |

## Follow-ups after the coordinator's review

- Rule 13 covers bits panes as well as grid panes, because both have the same `order` field. Fixed in ca0a51b, with a damaged bits trace that fails on the old checker.
- Rule 16 reports a curve point with a negative coordinate as a message, and does not throw. The checker reads the point as bigint values and does not call `pointLabel`. Rules 9 and 10 skip such a point. `pointLabel` still throws. A damaged curve trace that also has an unlinked change reports both messages. Fixed in ca0a51b. The three new tests fail on the old checker, which threw.
- The phase branch `phase-02-aes-and-trace-format-freeze` (up to 8b82d08, after plan 23) is merged into this branch with a normal merge commit, 4c3b6cf. The only file both sides changed was `02-UI-SPEC.md`, and the merge resolved it without conflict.

## Not changed in other files

- The old overview sentence was in the AES manifest, the copy module and the UI spec. No e2e test quotes its last clause, and no row of 02-MOUNT-AUDIT.md quotes it. Row AES-11 of 02-MOUNT-AUDIT.md quotes only the first sentence, which is unchanged.

## Gates on the combined code

Run on the code at ca0a51b, which holds the merge of 8b82d08 (4c3b6cf) and the follow-up fixes. The two later commits only change this review file.

- typecheck (both tsconfigs): exit 0
- lint: exit 0, no errors, 30 warnings, none in a file changed by the review fixes
- format:check: exit 0
- engine: 37 files, 673 tests passed
- trials: 4 files, 28 tests passed
- ui (full project, CHROME_EXE=/usr/bin/chromium): 38 files, 588 tests passed
- build: exit 0, 86 HTML files, 42 cipher alias pages, 404.html written
- e2e (full, CHROME_EXE=/usr/bin/chromium, run once): 103 passed, exit 0
