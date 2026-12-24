---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 15
subsystem: ui
tags: [affine, reliability, measurement, share-link, catalogue]

requires:
  - phase: 03-09
    provides: Caesar measurement script pattern, scripts/measure-common.mjs helpers, shared reliability lookup
  - phase: 03-11
    provides: Copy link component, version 1 share codec and the wrong-cipher banner
  - phase: 03-14
    provides: affine page with the key search, the solve panel and the break controls

provides:
  - scripts/measure-affine.mjs, which measures the page's own bigram ranking over all 312 keys
  - app/algorithms/affine/attacks/reliability.json, the measured affine success rates with source and corpus digest
  - the affine reliability note above Try all 312 keys, read through the shared lookup
  - Copy link on the affine page, with restore, step, section and banner handling
  - the affine catalogue entry flipped to available, with its subtitle

affects: [03-20 lab hand-off, 03-25 substitution page (same header removal), 03-32 phase verification]

actuals:
  tokens: 22059
  tasks: 3
  commits: 6
  plan_head_before: 56ea4140e485bc985b42faccaf77f72e8a33c9c9
  plan_head_after: cbd9f3aca2b44219e5c8ba3d8ce029120934958b

tech-stack:
  added: []
  patterns:
    - "A measuring script drives the page's own attack generator to the end and reads the first candidate"
    - "Affine share payload carries k as 'a,b' with each number from 0 to 25"

key-files:
  created:
    - scripts/measure-affine.mjs
    - app/algorithms/affine/attacks/reliability.json
    - app/algorithms/affine/reliability.ts
    - app/algorithms/affine/share.ts
    - tests/ui/affine-reliability.test.tsx
    - tests/ui/affine-share.test.tsx
  modified:
    - app/algorithms/affine/page.tsx
    - app/algorithms/affine/ui/KeySearch.tsx
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - tests/ui/affine-picture.test.tsx
    - e2e/routes.spec.ts

key-decisions:
  - "The affine rate is the first-ranked candidate of the page's affineBruteForce run. A tie at the top goes to the earlier key in listAffineKeys order, as the page ranks it. No tie occurred in the measured samples."
  - "Measured affine rates (seed 2026, 1000 texts per length): 10 letters 0.771, 20 letters 0.996, 30 to 400 letters 1.000. The seed 7 and seed 99 runs agree within 0.02 at 10 letters and within 0.005 at 20 letters (see Verification)."
  - "The affine reliability copy says 'key' where the Caesar copy says 'shift', in its own module that reuses the shared lookup."
  - "The reliability note sits above the Try all 312 keys heading, so it is above Run attack and never disables it (D-10)."
  - "Link key field k is 'a,b'. A number outside 0 to 25 is refused with the cannot-read banner. A multiplier that is not valid (for example 2) is restored as typed, so the page shows its mapping and reason, as for the learner's own edits."
  - "Copy link is disabled with the reason when a or b is empty, and with Too long to share when the text exceeds 2,000 characters."
  - "The route draws the affine header and body, so the page draws neither. The catalogue entry gained its subtitle, which the route passes to the header."

patterns-established:
  - "Each measured row is read through lookupReliability; no rate is typed in code"
  - "Break state (source, checks, reveal, ranking) never reaches a share payload"

requirements-completed: [MONO-03]

duration: 10min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 15: Affine measured reliability, Copy link and open catalogue entry Summary

**The affine break now has a measured success rate from the page's own bigram ranking (77.1 percent at 10 letters, 99.6 percent at 20), a Copy link that restores a, b, the text and the step, and the affine page listed as open.**

## Performance

- **Duration:** about 10 min of execution (orchestrator timestamps 12:07 to 12:18 UTC)
- **Started:** 2026-12-24T12:07:24Z
- **Completed:** 2026-12-24T12:17:36Z
- **Tasks:** 3 planned, plus the orchestrator's additions (header removal, h1 e2e check)
- **Files modified:** 12 committed (see Files Created/Modified)

## Accomplishments

- The affine measurement script runs the page's `affineBruteForce` to completion for every sampled text and counts a success only when the first-ranked key is the key used. A full 9-length run of 1000 texts each takes about 7 seconds.
- Measured affine table committed with the source record, corpus sha256 and seed. `--check` reproduces the 10-letter row exactly.
- The affine reliability note reads the committed table through `lookupReliability` and shows "Not measured" when the table is absent.
- Copy link sits in the affine input panel's action row. Its link carries a version 1 payload with `a` set to affine, `f` set to text, the input, `k` as `a,b`, the real step id and the section. Break state is never in a link.
- The affine page lost its duplicate header and body; the route draws them. Built-site check: one h1, no nested frame.
- The affine catalogue flag flipped to available. The open list is aes, affine, caesar and vigenere, with 4 open.

## Measured affine rates

Measured by `scripts/measure-affine.mjs` with the page's `affineBruteForce` ranking. Corpus: Pride and Prejudice, Project Gutenberg eBook 1342, sha256 `db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883`, 563,924 letters. 1000 texts per length.

| Letters | Seed 2026 (committed) | Seed 7 (not committed) | Seed 99 (not committed) |
|---|---|---|---|
| 10 | 771 of 1000 (0.771) | 790 of 1000 (0.790) | 770 of 1000 (0.770) |
| 20 | 996 of 1000 (0.996) | 991 of 1000 (0.991) | 992 of 1000 (0.992) |
| 30 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 40 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 60 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 80 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 120 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 200 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |
| 400 | 1000 (1.000) | 1000 (1.000) | 1000 (1.000) |

Bands from the shared thresholds: 10 letters is Marginal, 20 letters and above is Usually works.

**Ties at the top.** A scratch diagnostic (not committed) re-ran the page's ranking for all 9,000 seed 2026 texts and found no exact tie between the first and second candidate. The measure records the rule: the first candidate in listAffineKeys order (a ascending, then b ascending) is the page's answer, and only that key counts.

## Task Commits

1. **Task 1: Tracer, measurement script** - `5bef082` (feat). Smoke run with `--texts 5 --out /dev/null`: exit 0, all nine lengths printed, the 400-letter row 5 of 5.
2. **Task 2: Measured table and reliability note** - `9932728` (feat), with `1fd4f4b` (style) to format the script and the reliability test.
3. **Task 3: Copy link and catalogue flip** - `c618f11` (feat, Copy link, header removal, share module and test), `9b9cab1` (feat, catalogue subtitle and available flag, catalogue test).
4. **Built-site one-h1 check** - `cbd9f3a` (test).

**Plan metadata:** this SUMMARY is committed as a separate `docs(03-15)` commit. STATE.md and ROADMAP.md are not changed, per the orchestrator.

## Files Created/Modified

- `scripts/measure-affine.mjs` - bigram-ranking measurement with `--check`; refuses result files under 1000 texts per length, but allows a smoke run to /dev/null
- `app/algorithms/affine/attacks/reliability.json` - the measured table, source record, corpus digest and seed 2026
- `app/algorithms/affine/reliability.ts` - affine copy and lookup over the committed table
- `app/algorithms/affine/ui/KeySearch.tsx` - takes the reliability copy and renders it above the search heading
- `app/algorithms/affine/share.ts` - affine payload build and check; `k` as `a,b`
- `app/algorithms/affine/page.tsx` - reliability wiring, Copy link, restore, banner and step handling; header and body removed
- `app/catalogue/catalogue.json` - affine subtitle added and available set to true (no other entry changed)
- `tests/engine/catalogue.test.ts` - four available entries and four open pages
- `tests/ui/affine-reliability.test.tsx` - seven tests: 200 and 150 letter texts, placement above the heading, Run attack enabled, absent table, no letters, below range, 12 letters
- `tests/ui/affine-share.test.tsx` - five tests: payload fields, a=25 and b=25 restore, empty query and no break state, a=26 refused with banner, Caesar link names the Caesar page
- `tests/ui/affine-picture.test.tsx` - the page no longer draws an h1; the test now asserts none
- `e2e/routes.spec.ts` - built `/ciphers/affine` has one h1 and no nested frame

`scripts/measure-common.mjs` is listed in the plan's files but was not changed; the shared helpers already covered the need.

## Decisions Made

See key-decisions in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The smoke run conflicted with the 1000-text minimum**
- **Found during:** Task 1
- **Issue:** The plan's smoke command uses `--texts 5`, but the Caesar script refuses fewer than 1000 texts, and the plan asks this script to take the same arguments.
- **Fix:** The affine script accepts at least 1 text, and requires 1000 per length only when the output is a real file (not /dev/null).
- **Files modified:** scripts/measure-affine.mjs
- **Verification:** `--texts 5 --out /dev/null` exits 0; the committed run used 1000.
- **Committed in:** 5bef082

**2. [Rule 2 - Missing critical] Catalogue subtitle for the affine entry**
- **Found during:** Task 3 (header removal)
- **Issue:** The route draws the header from `entry.subtitle`. The affine entry had none, so the page would lose the UI-SPEC subtitle once its own header is removed. The plan said to change nothing else in catalogue.json; that was the only other field touched.
- **Fix:** Added the UI-SPEC subtitle to the affine entry.
- **Committed in:** 9b9cab1

**3. [Plan change on purpose] affine-picture h1 assertion**
- **Found during:** Task 3
- **Issue:** The test mounted the page alone and expected its h1, which the page no longer draws.
- **Fix:** The test now asserts that the page draws no h1; the built-site check covers the route title.
- **Committed in:** c618f11

**Total deviations:** 3 (1 blocking, 1 missing, 1 test change on purpose). No scope creep.

## Issues Encountered

- The scroll-into-view effect (copied from the Caesar page) triggers the lint rule `react(set-state-in-effect)`. The Caesar page has the same warning. Lint exits 0.
- Playwright's own browser build is not installed, so e2e ran with the cached headless shell at `ms-playwright/chromium_headless_shell-1255`, as the shared notes say.

## Verification

Commands and exit codes:

- `node scripts/measure-affine.mjs ... --out /dev/null --texts 5`: 0
- `node scripts/measure-affine.mjs ... --out app/algorithms/affine/attacks/reliability.json --seed 2026 --texts 1000` (committed run): 0, about 7 s
- Same with `--seed 7` and `--seed 99` written to scratchpad, not committed: 0
- `... --check`: 0, `check ok: 10 letters, 771 of 1000 (0.771), matches the stored row`
- `npx vitest run --project engine tests/engine/catalogue.test.ts`: 0, 15 tests
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/affine-reliability.test.tsx`: 0, 7 tests
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/affine-share.test.tsx`: 0, 5 tests
- `npx vitest run --project engine` (whole project): 0, 65 files, 998 tests
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole project): 0, 67 files, 865 tests
- `npm run typecheck`: 0
- `npm run lint`: 0 (warnings only, the scroll-effect one noted above)
- `npm run format:check`: 0
- `npm run build`: 0, 88 HTML files and 42 alias pages
- `env -u CHROME_EXE CHROME_EXE=<headless shell> npx playwright test e2e/routes.spec.ts e2e/smoke.spec.ts e2e/responsive.spec.ts e2e/a11y.spec.ts`: 0, 37 passed

Built-site checks on the affine page (screenshots and text in scratchpad, see Visual review):

- h1 count 1 at 1280 light, 1280 dark and 360 dark. Console errors 0.
- Page scroll width equals the viewport at 1280 and 360. No element in How it works or How it breaks extends past the viewport at 360 or 1280.

## Visual review

Screenshots were taken from the built site and reviewed. Files, in `/tmp/claude-1000/s/499901115786/scratchpad/aff15/shots/`:

- `affine-light-1280.png`, `affine-dark-1280.png`, `affine-dark-360.png` (full page; too tall to read in full)
- `sec-input-panel.png`, `sec-overview.png`, `sec-how-it-works.png`, `sec-what-it-leaks.png`, `sec-how-it-breaks.png` (1280 light, element shots)
- `letter-step-1280-light-how.png`, `letter-step-360-dark-how.png`, `invalid-a2-1280-light-how.png`, `own-cipher-1280-light-breaks.png`

Items reviewed against the UI-SPEC "Affine page" section, and their state:

Present and matching:
- Shared frame from the route: breadcrumb, title, subtitle, Broken badge with "as of 2026-12-23", teaching notice.
- Input panel: Encrypt and Decrypt, example select, Reset to example, a and b fields with the helper line and the Valid line, source line, Copy link with the warning and length line.
- Overview facts: formula (two KaTeX lines), key rule with 312, alphabet, input rule, Broken status, quantum marker, collapsed note "Why a must have no common factor with 26".
- Player: header "Encrypt, step N of M, letter X of Y", the tape with plaintext, key a, key b and ciphertext rows, the listing, the transport bar, and the letter-step explanation "{P} is plaintext letter {p}. Multiply by a = ... which is {C}." (checked at step 1: "I is plaintext letter 8. Multiply by a = 5 and add b = 8: (5 x 8 + 8) mod 26 = 22, which is W.").
- Invalid a = 2: error and "No output" copy, collision captions ("J and W both become A..."), collision tags ("A: 2 letters map here"), dashed collision lines, no player output.
- What it leaks: two letter charts with the English reference dashes, the summary, the limits copy, the link to the lab.
- How it breaks: attack map table with Brute force, Letter frequency analysis and Solve from two known letter pairs; break source toggle "Break this ciphertext" with the ciphertext box "Ciphertext to break" (4 lines with scroll); source line naming the passage without the key; reliability note; "Try all 312 keys" heading and body; "Run attack"; "Check this key"; "Give up and show the practice key"; the solve fields and the "Enter all four letters" message.
- Own-ciphertext note in Encrypt mode, which says the key is visible.

Missing or different from the UI-SPEC (not fixed in this plan):
1. **Mapping caption missing for a valid key.** UI-SPEC "How it works" item 1 asks for the caption "Each letter x in the top row joins a x + b (mod 26) in the bottom row." It appears only in the invalid-key state. No plan found that owns it.
2. **Row markers missing in the mapping picture.** UI-SPEC asks for a plaintext circle and a ciphertext triangle in the row labels. The labels read "Plaintext alphabet" and "Ciphertext alphabet" with no marker. This is in MappingPicture (plan 03-07 or 03-13).
3. **Mapping as text is not in the DOM while closed.** UI-SPEC says "always in the DOM". The Collapsible unmounts its panel when closed, so the 26 lines exist only after it is opened.
4. **Open in the lab is missing from row 3 of the input panel** on the affine page. Owned by plan 03-20 (affine is listed there).
5. **Passed-through explanation drops the character.** For a space, the copy reads "is not a letter from A to Z" because the character is blank. The template is "{char} is not a letter..."; a word such as "The space" would read better. Minor.
6. **Overview copy differs.** The summary adds a sentence about leaks that UI-SPEC keeps for the leak section. The "Block size" fact reads "None: letter by letter" where UI-SPEC says "None".
7. **Key area shows two rows, Key a and Key b,** not one "a = 5, b = 8" key cell. This is the wave 3 decision, recorded here as a deviation.
8. **Known-plaintext row names the example letters** ("I becomes W and T becomes Z in the working example") in Attacker needs. UI-SPEC has generic text.
9. **Solve panel adds "Missing: ..." after** "Enter all four letters to solve the pairs." UI-SPEC has the sentence alone.
10. **Not visually reviewed:** the ranked table rows and the score note, the Check this key messages, the give-up dialog, the solve result states, the Copy link too-long and blocked states, and 320 px. Each is covered by a test or by earlier plans, but I did not look at them in the built site.

## Known Stubs

None. The reliability copy reads only the committed table, and the Player and the picture are wired to the trace.

## Threat Flags

None. The share link adds no endpoint or storage. Its `k` field is checked by `parseKeyText` before use, and the break state is never written.

## Next Phase Readiness

- Plan 03-20 adds Open in the lab to the affine input panel.
- Plan 03-25 applies the same header removal to the substitution page.
- The phase verification step should review the items listed under Missing or different.

## Self-Check

Each created file exists (scripts/measure-affine.mjs, reliability.json, affine/reliability.ts, affine/share.ts, the two new UI tests, and this SUMMARY). Each commit listed under Task Commits is an ancestor of HEAD.

## Self-Check: PASSED
