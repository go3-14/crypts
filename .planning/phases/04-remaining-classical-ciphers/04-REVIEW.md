---
phase: 04-remaining-classical-ciphers
reviewed: 2026-12-29T00:00:00Z
depth: standard
diff_base: 8e88f9c
findings:
  critical: 4
  warning: 25
  info: 25
  total: 54
status: issues_found
---

# Phase 4: Code Review

Three reviewers read the new code in parts. What happened to each finding is in 04-REVIEW-DISPOSITION.md.

# Part A: engine, Enigma and Hill

**Branch:** phase-04-remaining-classical-ciphers
**Diff base:** 8e88f9c (`git diff 8e88f9c HEAD -- PATH`, read only)
**Scope:** app/engine (autokey, columnar, enigma, enigma-search, hill, playfair, playfair-search, railfence), app/algorithms/enigma, app/algorithms/hill, and their tests
**Depth:** standard, with deep cross-file tracing for the Enigma and Hill share, trace and attack paths
**Date:** 2026-12-28

## Summary

22 findings: 2 Critical, 10 Warning (2 of them necessity), 10 Info.

The engine maths is sound. Enigma rotor wiring, notches, double stepping, the ring offset, the signal path and the fast stage 1 table agree with each other. Hill adjugate, determinant and inverse are correct, and the Playfair and rail fence engines are correct. Both Critical findings are on the page or in the shipped bundle, not in the cipher maths:

- A-01: after a match or a give-up, the staged search shows a "decrypted text starts with" preview that is decrypted without the plugboard pairs the search found. The text is wrong in every run where stage 2 finds a pair.
- A-02: the built client bundle contains the practice plaintext and the hidden practice settings, which the page never needs.

The engine tests in scope pass (see Verification). The UI tests were not run (they need a browser).

## Findings

### A-01: Critical. Staged-search preview decrypts without the found plugboard pairs

**File:** `app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx:171-174` (preview), `:348-352` (render). Helper: `app/algorithms/enigma/ui/breaks/stagedView.ts:100-114`.
**What happens:** `preview` is computed as `previewOf(letters, result.best.order, result.best.window, [])`. The empty array is the stage 1 convention, but this is the stage 2 best result, which carries `result.best.pairs` (for example "BD EZ KP LM"). The preview is revealed when `check === "match" || givenUp` (line 170), and then the page prints "The decrypted text starts with: ...". The text printed is a decrypt with the wrong plugboard, so it is a wrong result, not a truncated one. It is wrong whenever stage 2 finds at least one pair.
**Proof (executed):** Practice ciphertext (501 letters), settings II IV V, window KEY, pairs EZ KP LM BD.
- Preview as the page computes it, pairs = []: `OMQEADZFHIWOPUYHWZZXCLLRNNNSBOHS`
- Decrypt with the real pairs: `ELIZABETHAWOKETHENEXTMORNINGTOTH`
Script: `a scratch script`.
**Fix:** Parse the pairs and pass them through.

```ts
const pairsOf = (text: string): PlugPair[] =>
  text.split(" ").filter((p) => p !== "")
    .map((p) => [p.charCodeAt(0) - 65, p.charCodeAt(1) - 65] as const);

const preview = result !== null
  ? previewOf(letters, result.best.order, result.best.window, pairsOf(result.best.pairs))
  : null;
```

Change `previewOf` to take the pair text, or export `pairsOf` from `stagedView.ts`. Add a test that the preview equals the engine decrypt with the found pairs (see A-10).

### A-02: Critical. Practice plaintext and hidden settings ship in the client bundle

**File:** `app/algorithms/enigma/practice.ts:34-35` (passage const), `:49-57` (exported `ENIGMA_PRACTICE` with `hiddenPlaintext`, `hiddenSettings`, `hiddenSettingsForm`). Imported by `app/algorithms/enigma/page.tsx:45`, which reads only `.ciphertext` (line 231).
**What happens:** The page's own rule is that the practice key and plaintext stay hidden until a match or a confirmed give-up. The comment at `practice.ts:33` says the plaintext is "Test-only ... Never rendered". It is not rendered, but it is in the shipped JavaScript. Nothing in the app reads `hiddenPlaintext` (grep of app/ finds only the definition). Anyone who opens the bundle or the devtools sources can read the answer before any check. The 501-letter plaintext is avoidable; the hidden key is needed by the client check, so it can only be protected by storing a fingerprint (see fix).
**Proof (static, from the built bundle):** `build/client/assets/page-CxCHbx9d.js` contains the strings `hiddenPlaintext`, `hiddenSettingsForm`, and `Elizabeth awoke the next morning to`, and a `hiddenSettings:` object.
**Fix:**
1. Move `PRACTICE_PASSAGE` and `hiddenPlaintext` into a test-only module (for example `tests/fixtures/enigma-practice.ts`). Keep only `ciphertext`, `letters` and `source` on the exported object the page imports.
2. For the key, store `sha256(formatEnigmaKeyForm(settings))` (or a fingerprint of the canonical key form) and compare the search result against it, so the key is not stored in the bundle in readable form. Reveal the key text only on match or give-up, as now.

### A-03: Warning. The staged-search intro gives a false mechanism for ring errors

**File:** `app/algorithms/enigma/ui/breaks/stagedView.ts:42-43` (`INTRO`).
**What happens:** The sentence says that when the real rings differ, "the middle and left rotors step at other points". Stepping depends only on the window letters and the notches, not on the rings. The rings shift the wiring relative to the window, so the letters decrypt wrongly. The engine says this itself at `app/engine/enigma.ts:356-357`.
**Proof (executed):** Same window ADU, order I II III, rings AAA against BQZ, 30 presses: `windowAfter` and `stepped` are identical at every press. Output: `ring change alters stepping: false`. Script: `.../scratchpad/revA/t2.ts`.
**Fix:** Replace the mechanism clause with: "when the real rings differ, the wiring is shifted against the window letters, so part of the message decrypts wrongly and the score ranks the wrong settings."

### A-04: Warning. Decrypt mode labels the ciphertext "Plaintext" and the plaintext "Ciphertext"

**File:** `app/algorithms/enigma/trace.ts:91-97` (`in` pane, label "Plaintext") and `:121-127` (`out` pane, label "Ciphertext"). Caller: `app/algorithms/enigma/page.tsx:219-222`, which passes `text` in both modes.
**What happens:** In decrypt mode `text` is the ciphertext, so the input tape holds ciphertext under the "Plaintext" label and the output tape holds plaintext under "Ciphertext". The player's mode label says "Decrypt" beside them (`page.tsx:519`). The trace never receives the mode.
**Proof:** Code path above. The trace builder has no mode parameter (`trace.ts:54`).
**Fix:** Add `mode: "encrypt" | "decrypt"` to `EnigmaTraceInput`. Choose the labels and roles from it (`in` = "Ciphertext" / cipher role in decrypt mode, and the reverse for `out`).

### A-05: Warning. Output, Copy link and Open in the lab use the last valid key while the fields show another

**File:** `app/algorithms/enigma/page.tsx:241-247` (`update` sets `shown` only when `buildPageSettings` succeeds), `:226-230` (`ciphertextNow` from `shown`), `:320-329` (`shareState`, `buildShare`), `:436-440` (Open in the lab).
**What happens:** When a field is invalid (blank window, a repeated rotor, a bad plugboard), the fields show the learner's new value, but `shown` keeps the old settings. The output, the share link and the lab handoff all use the old key. Only the field's own error line appears. The output carries no "stale" note. Compare the Hill page, which blanks the output for an invalid key (`hill/page.tsx:604-606`, `:608`).
**Proof (code path):** Start at I II III / AAA. Clear the left window letter (window error shows). Choose rotor III on the left select. The select shows III; the output and the copied link still use I II III / AAA. No setting in the UI reports that the output is out of date.
**Fix:** When `built.ok` is false, show a visible line such as "The output uses the last valid key, I II III / AAA. Fix the field to update it." and disable Copy link and Open in the lab until the fields are valid. Or blank the output as the Hill page does.

### A-06: Warning. The Enigma page ignores fragment changes; the other share pages do not

**File:** `app/algorithms/enigma/page.tsx:284-318` (one-time restore guarded by `restoredRef`, lines 285-286). Missing: `useAddressLink`, which the Hill page uses at `app/algorithms/hill/page.tsx:351-354` and nine other algorithm pages use (grep of `app/algorithms`).
**What happens:** A second link pasted into the address bar on the Enigma page, or Back and Forward between two Enigma links, changes `location.hash` without reloading. The Enigma page does not re-read it, so the page keeps the old text and key while the address shows the new link. A later "Copy link" then writes the old state.
**Proof (code path):** `restoredRef.current` is set on the first effect run and nothing clears it.
**Fix:** Move the restore into an `applyAddress(fromNavigation)` callback passed to `useAddressLink(ready, ...)`, as the Hill page does.

### A-07: Warning. Known-plaintext solve reports a non-invertible key as found

**File:** `app/engine/hill.ts:256-288` (`hillSolveKey` returns `ok: true` for `K = C P^-1` without checking K). Shown by `app/algorithms/hill/ui/breaks/KnownPlaintextPanel.tsx:176-179` and `:240-246`. The attack row promises otherwise: `app/algorithms/hill/attack-rows.ts:20` ("or a refusal when the blocks have no inverse").
**What happens:** When the ciphertext blocks are dependent (C singular), the solved K is singular. The panel prints "Key found: 0 0; 0 0." and "Check ... 0 of 150 blocks match". A key that cannot encrypt or decrypt is announced as the answer.
**Proof (executed):** `hillSolveKey("ITRU", "AAAA", 2)` returns `{ok:true, key:[[0,0],[0,0]], determinant:19}`. `hillCheckKey([[0,0],[0,0]])` returns `no-inverse`, determinant 0, factor 26. Script: `.../scratchpad/revA/t4.ts`. No test in `tests/engine/hill.test.ts` covers a singular ciphertext.
**Fix:** In `hillSolveKey`, after computing `key`, run `hillCheckKey(key)`. If it fails, return a refusal (reason `cannot-solve`, with the key's determinant and factor) saying that the ciphertext blocks do not come from an invertible key. Add the test above.

### A-08: Warning. The break copy says two known blocks suffice for every key size

**File:** `app/algorithms/hill/page.tsx:106-107` (`BREAKS_INTRO`: "Known plaintext solves the key when you know two blocks and their ciphertext."). Also `app/algorithms/hill/attack-rows.ts:11-12` ("Two known blocks of plaintext and their ciphertext, each the size of the key").
**What happens:** The 3 by 3 panel needs three blocks of three letters: `hill.ts:263` requires `size * size` letters, and `KnownPlaintextPanel.tsx:18` and the three-row panel (`:201-228`) show three blocks. The sentence is false for the 3 by 3 key, and the attack row misstates the requirement for both sizes.
**Proof:** `hillSolveKey("ITISATRUT", cipher3, 3)` solves, with nine letters. Two blocks of three (six letters) fail with `block-count`.
**Fix:** Write "size blocks of size letters" in both places, or "two blocks for a 2 by 2 key, three blocks for a 3 by 3 key".

### A-09: Warning. A staged search can run with no owner after the panel unmounts during the first table fetch

**File:** `app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx:182-197` (`await loadEnigmaQuadgramBinary()`, then `attack.start(...)` with no check that the component is still mounted). The panel is keyed by the whole ciphertext in "Your text" mode (`page.tsx:576-578`). `app/workers/useAttack.ts:197-199` terminates the worker only in the cleanup that already ran.
**What happens:** On the first Run of a session the quadgram table is fetched. If the learner edits the message during that fetch, the panel remounts and its cleanup runs. When the fetch resolves, `attack.start` creates a new worker on the unmounted hook. Nothing ever terminates it. Stage 1 alone is 60 table builds and about 1.05 million candidates, so the orphan keeps a core busy until it finishes.
**Proof (static code path, not executed in a browser):** Each of the three steps can be checked in the files above. The window is the fetch time, so it only matters on the first Run or on a slow connection.
**Fix:** Keep a `mountedRef` (or a job token) in `StagedSearchPanel`. After the `await`, return if it is false. Or make `useAttack.start` a no-op after unmount with a `disposedRef` set in the cleanup.

### A-10: Warning. Tests that cannot fail on the preview value, and a conditional assertion in the real run

**File:** `tests/ui/enigma-search-ui.test.tsx:209-212` (preview test checks only length 32 and the A to Z pattern), and `:237-259` (the real-run test wraps its match assertions in `if (after.includes("Matches the practice settings."))`).
**What happens:** The preview test would pass with the wrong text in A-01. The real-run test passes when the check misses, and on a match it asserts only that the heading "The decrypted text starts with" appears, not its value. So a run that reveals wrong text is green.
**Fix:** In the preview test, assert `previewOf(PRACTICE_LETTERS, "II IV V", "KEY", PRACTICE_PAIRS)` equals the first 32 letters of `enigmaDecrypt(PRACTICE_CIPHERTEXT, ENIGMA_PRACTICE_HIDDEN_SETTINGS)`. In the real run, after a match, assert that the preview text equals the engine decrypt with the displayed pairs. Replace the `if` with an assertion that the practice search result is the one the test expects (or a seeded fixture that reaches the match).

### A-11: Warning. Necessity: unreachable "no candidates" throw in the staged search

**Category:** necessity
**File:** `app/algorithms/enigma/attacks/stageSearch.ts:249-251`.
**What happens:** `stageOneTop(scores, ENIGMA_STAGE_ONE_KEEP)` returns exactly 20 entries, because `scores` has 60 * 17,576 = 1,054,560 values and `ENIGMA_STAGE_ONE_KEEP = 20` (`app/engine/enigma-search.ts:23`). The loop at `:186` therefore assigns `best` on its first pass. The throw cannot be reached.
**Why the state cannot occur:** the keep count is a constant and the score array is always at least 20 long, so `top.length` is always 20 (`enigma-search.ts:240-261`).
**Fix:** Remove the guard, or keep it as an assertion that the test suite covers. Do not present it as a runtime path.

### A-12: Warning. Necessity: a runtime throw for a catalogue entry that is a static import

**Category:** necessity
**File:** `app/algorithms/hill/page.tsx:111-118` (`hillEntry()` throws "The catalogue has no entry for hill").
**What happens:** `findEntry` reads `catalogue.json` (`app/catalogue/catalogue.ts:1-16`), which holds `"slug": "hill"` at line 80. The entry is a build-time constant, so the throw is unreachable. The Enigma page takes a different route for the same lookup (`enigma/page.tsx:115-116`, optional chaining with `?? ""`).
**Why the state cannot occur:** the catalogue is a committed JSON import with the entry present.
**Fix:** Use a single lookup with a test that asserts the entry exists (`expect(findEntry("hill")).toBeDefined()`), and drop the runtime branch.

### A-13: Info. The known-plaintext "N of M blocks match" compares the solved key with the hidden working key

**File:** `app/algorithms/hill/ui/breaks/KnownPlaintextPanel.tsx:109-129` (`countMatches` compares `hillEncryptBlocks(plain, key)` with `hillEncryptBlocks(plain, HILL_WORKING_KEY)`). The learner's typed ciphertext is not used after the solve.
**What happens:** The count is a comparison of the solved key with the example key over the passage. The page does not say that. "Check against the rest of the text: 150 of 150 blocks match" reads as a check of the learner's data.
**Fix:** Either say "The key agrees with the working example on N of M blocks", or drop the line. Only the first claim is accurate.

### A-14: Info. Give-up reveals the practice key while the break is on the learner's own text

**File:** `app/algorithms/enigma/ui/breaks/StagedSearchPanel.tsx:353-357`, shown whenever `givenUp` is true, regardless of `source`. The give-up button is always rendered (`app/algorithms/enigma/page.tsx:584-592`). The confirm copy says the text "is no longer a puzzle" (`page.tsx:88-94`).
**What happens:** On "Your text", giving up prints "The practice key is ..." beside an unrelated ciphertext, and the copy about the practice text does not fit.
**Fix:** Render the give-up button and the reveal only when `breakSource === "practice"`, or use copy that names the source.

### A-15: Info. Double-step and 3 by 3 example buttons overwrite the learner's text and key without confirmation

**File:** `app/algorithms/enigma/page.tsx:272-280` (`showDoubleStep` replaces text, mode and settings with no `differsFromExample` check). `app/algorithms/hill/page.tsx:404-410` (`loadThreeByThree` replaces text and the 3 by 3 key). The example select confirms first (`page.tsx:390-397`).
**Fix:** Route both buttons through the same reset dialog the example select uses.

### A-16: Info. Timing figures marked provisional are shown as measured

**File:** `app/algorithms/enigma/timing.json:2` (`"provisional": true`, with the comment in `reliability.ts:92-93` "Provisional until plan 04-24 writes the file again"). Shown without qualification by `app/algorithms/enigma/ui/breaks/stagedView.ts:201-210` ("In testing, stage 1 took ... seconds").
**Fix:** When `ENIGMA_TIMING.provisional` is true, say so in the sentence, or hide the figures until the file is final.

### A-17: Info. The step-player limit message counts raw characters, but the player counts letters

**File:** `app/algorithms/enigma/page.tsx:215-218` (`limitMessage` uses `Array.from(text).length > 400`). The player caps letters, not characters: `page.tsx:144` and `trace.ts:60-63` slice `enigmaLetters(text)` to 400.
**What happens:** A text of 380 letters with 30 spaces (410 characters) shows "Only the first 400 characters are shown in the step player.", but all 380 letters are shown. The message is false for that input.
**Fix:** Compute the message from `enigmaLetters(text).length > PLAYER_CHAR_LIMIT`, and say "letters".

### A-18: Info. The 2 by 2 determinant sentence shows a signed value, then a mod 26 gcd, without saying so

**File:** `app/algorithms/hill/ui/DeterminantPanel.tsx:13-19` (`expansionOf` returns the signed `a*d - b*c`), `:26`, `:31`, `:39-42`, `:46`.
**What happens:** For `[[1,5],[3,2]]` the panel prints "Determinant: 1 times 2 minus 5 times 3 = -13", then "The greatest common factor of 13 and 26 is 13". The reader is not told that -13 is taken mod 26.
**Fix:** Write "= -13, which is 13 mod 26" in the expansion line, or print the signed value only where it is also the determinant.

### A-19: Info. The stage 1 "Preview" column decrypts without a plugboard and is not labelled

**File:** `app/algorithms/enigma/ui/breaks/StageTables.tsx:45-48` (`previewOf(letters, row.order, row.window, [])`).
**What happens:** Stage 1 has no plugboard, so the preview is the decrypt with an empty board. For the correct rotors and window it is still not English (see A-01 for the same computation with pairs). The column header "Preview" does not say so.
**Fix:** Label the column "Preview without plugboard", or drop the column.

### A-20: Info. Dead code and test-only exports in scope

- `app/algorithms/enigma/examples.ts:12-20` `ENIGMA_EXAMPLE_SOURCE`: no uses.
- `app/algorithms/enigma/examples.ts:34-38` `ENIGMA_WORKING_CIPHERTEXT`: used only by tests.
- `app/algorithms/enigma/examples.ts:43-53` `ENIGMA_DOUBLE_STEP.windowsAfter`: test only. `DoubleStepExample.tsx` computes the windows itself.
- `app/algorithms/hill/examples.ts:22` `HILL_3_EXAMPLE_OUTPUT` and `:26` `HILL_WORKING_OUTPUT`: no uses.
- `app/algorithms/enigma/ui/breaks/stagedView.ts:141-143` `pairCountOf`: no uses.
- `app/engine/enigma-search.ts:416-432` `plugboardClimb`: used only by `tests/engine/enigma-search.test.ts`. The job uses `climbRestart` directly.
- `app/engine/playfair-search.ts:321-325` `decryptWithSquare`: no uses.
- `app/algorithms/hill/attacks/index.ts:23-26` registers `hill/brute-force-keys`, which no UI calls. `BruteForceNote.tsx` says this page does not run the search.

**Fix:** Delete the unused exports. For `plugboardClimb` and `ENIGMA_WORKING_CIPHERTEXT`, move them into the tests that use them. Keep the brute-force worker only if a UI will call it.

### A-21: Info. Duplicated helpers and copy

- The pair error text is in both `app/engine/enigma.ts:111` (`PAIR_MESSAGE`) and `app/algorithms/enigma/settings.ts:12-13` (`PLUG_PAIR_ERROR`). Export one.
- `mod26` and letter-index parsing are repeated in `app/engine/hill.ts:47-49, 128-136`, `app/algorithms/hill/trace.ts:28-30, 48-56`, `app/algorithms/hill/ui/hillMath.ts:7-20`, and `app/algorithms/hill/ui/breaks/KnownPlaintextPanel.tsx:26-43`. Use the engine versions.
- The thousands-grouping helper is repeated in `stagedView.ts:76-80` and `BruteForceNote.tsx:8-10`.
- The Enigma fast path `signal` (`enigma-search.ts:103-119`) re-implements `signalThrough` (`enigma.ts:314-341`). This is deliberate for speed, and the engine tests check the two agree. Say so in the comment.

### A-22: Info. Per-candidate seeds collide across base seeds

**File:** `app/algorithms/enigma/attacks/stageSearch.ts:190` (`seededRandom(params.seed + rank)`).
**What happens:** Seed 2026 at rank 2 and seed 2027 at rank 1 give the same generator. The job uses one fixed seed (`SEARCH_SEED = 2026`), so the effect is small, but the stated rule "the same seed and rank always give the same boards" does not say that different seeds give different streams.
**Fix:** Derive per-candidate seeds with a mix, for example `seededRandom(params.seed * 1009 + rank)`, or hash `(seed, rank)`.

## Verification

- Engine tests: `npx vitest run --project engine tests/engine/enigma tests/engine/hill tests/engine/share` gave 18 files and 200 tests, all passing. The run included `tests/engine/enigma-published.test.ts`, which only checks the no-claim wording and does not run a published vector.
- UI tests in `tests/ui/enigma-*` and `tests/ui/hill-*` were read, not run (they need the browser project).
- Throwaway checks (not written into the repo; scripts in `a scratch script`):
  - `t1.ts`: five presses of A give B D Z G O; the working passage has 302 letters.
  - `t2.ts`: practice ciphertext has 501 letters and decrypts under the hidden settings to the passage; ring change does not alter stepping; stage 1 fast table agrees with the engine decrypt on sampled starts (0 mismatches).
  - `t3.ts`: A-01 preview versus real decrypt.
  - `t4.ts`: Hill known-plaintext solves for the 2 by 2 and 3 by 3 examples; singular ciphertext returns an invalid key (A-07); 3 by 3 prefill determinant 25.
  - `t5.ts`: Playfair annealer decrypt equals `playfairDecrypt` on the same square; odd lengths are refused by the job (`searchJob.ts:137`).
- Checked by hand and found correct: Enigma rotor wirings and notches (I to V, reflector B), double stepping (`enigma.ts:276-291`), ring offset, signal path order, the 60 orders and 17,576 starts, `scoreStarts` stepping against `enigmaOrderTable`, `stageOneTop` tie order, crib clash rule (a letter never encrypts to itself), Hill adjugate (both sizes), determinant expansion, `hillChangedOutputs`, Playfair square and rules, rail fence and columnar order and inverses, autokey key stream and decrypt. The Hill 3 by 3 trace and key match the example (ACT to POH, determinant 25). Reliability rate fields match successes over texts for all 11 rows. The `facts.json` values match the engine (BDZGO, repeat of B at presses 1 and 13).
- No render-time `window`, `document` or storage use found in the in-scope pages; all uses are in effects or handlers.

## Files read

Read in full:
- app/engine/enigma.ts, enigma-search.ts, hill.ts, autokey.ts, columnar.ts, playfair.ts, playfair-search.ts, railfence.ts, rng.ts, limits.ts
- app/algorithms/enigma: page.tsx, practice.ts, checks.ts, keyForm.ts, share.ts, settings.ts, trace.ts, examples.ts, manifest.ts, attack-map.ts, attack-rows.ts, listing.ts (first 60 lines, the whole file), reliability.ts, facts.json, timing.json, attacks/stageSearch.ts, attacks/cribDrag.ts, attacks/index.ts, attacks/quadgramTable.ts, ui/EnigmaKeyArea.tsx, ui/EnigmaSettings.tsx, ui/EnigmaLetters.tsx, ui/RotorWindows.tsx, ui/DoubleStepExample.tsx, ui/SignalPath.tsx (the TSX; CSS not read), ui/breaks/StagedSearchPanel.tsx, ui/breaks/stagedView.ts, ui/breaks/stageSnapshot.ts, ui/breaks/CribPanel.tsx, ui/breaks/CribStrip.tsx, ui/breaks/CribMarks.tsx, ui/breaks/StageTables.tsx, leak/FivePresses.tsx, attacks/reliability.json (all 11 rows, through a script)
- app/algorithms/hill: page.tsx, share.ts, trace.ts, step-picture.ts, examples.ts, manifest.ts, attack-rows.ts, attack-map.ts, listing.ts, attacks/bruteForce2x2.ts, attacks/knownPlaintext.ts, attacks/index.ts, ui/hillMath.ts, ui/DeterminantPanel.tsx, ui/HillKeyArea.tsx, ui/MatrixSteps.tsx, ui/ChangeOneLetter.tsx (first 130 lines, the whole file), ui/breaks/KnownPlaintextPanel.tsx, ui/breaks/BruteForceNote.tsx
- Shared, for the paths above: app/workers/useAttack.ts, app/attacks/reliabilityLookup.ts, app/share/readLink.ts, app/share/cipherPages.ts (first 40 lines), app/share/codec.ts (lines 1-100 and the decode outline)
- Tests read in part: tests/engine/enigma-foundation.test.ts (lines 120-185), tests/engine/hill.test.ts (lines 140-200), tests/engine/enigma-published.test.ts, tests/ui/enigma-search-ui.test.tsx (lines 195-262), tests/ui/hill-breaks.test.tsx (lines 1-95), tests/engine/enigma-search.test.ts (test names)

Skimmed only (grep or partial read):
- app/share/useAddressLink.ts, app/share/CopyLink.tsx, app/share/useFragmentState.ts, app/ui/attacks/AttackRunner.tsx (live-region lines), app/ui/attacks/ReplayPanel.tsx, app/catalogue/catalogue.ts, app/catalogue/catalogue.json (the hill entry line)
- app/algorithms/caesar/examples.ts (the working passage: 300 letters, counted by script)
- Stylesheets: enigma/page.css, enigma/ui/*.css, enigma/ui/breaks/*.css, hill/page.css, hill/ui/*.css, hill/ui/breaks/*.css (not read)
- Test files not opened: tests/ui/enigma-crib-ui.test.tsx, tests/ui/enigma-page.test.tsx, tests/ui/enigma-visuals.test.tsx, tests/ui/hill-page.test.tsx, tests/ui/hill-visuals.test.tsx, tests/ui/hill-review.test.tsx, tests/trials/enigma.test.ts (first 60 lines only), and the remaining tests/engine/enigma*.test.ts and hill*.test.ts (names checked, bodies not read)
- Playfair and rail fence pages, Autokey and columnar pages, and their tests: outside part A, not reviewed here.

# Part B: Autokey, Playfair, rail fence and columnar
B-01 W autokey PerChainPanel.tsx previewWarning: for length 1 the copy says a wrong letter spoils "the letter after it". It spoils every letter after it. Fix the copy.
B-02 W autokey ProbableWordPanel.tsx: default word MYDEARLIZZY is the opening of the practice passage.
B-03 W playfair PlayfairKeyArea.tsx refuses spaces in a keyword although manifest.ts says spaces are dropped. Strip spaces first.
B-04 W playfair SquareSearchPanel.tsx launch and changeScorer: switching the scorer while the table loads still starts the old scorer. Check a run counter in the .then and clear `starting`.
B-05 W columnar page.tsx key={breakSource}: editing the input text keeps the old result and any running search, and the replay draws the new text with old orders. Key on the ciphertext too.
B-06 W columnar page.tsx and ColumnSearchPanel.tsx: "analysed: 400" while the job scores the whole text. One limit, one count, true comment.
B-07 W rail page.tsx limit message counts characters while the trace cuts letters.
B-08 W rail page.tsx: decrypt mode shows the encryption picture labelled Encrypt. Show no step player in decrypt mode, only the decrypted text, as Playfair does.
B-09 W rail RailZigzag.tsx: aria-label on a span with no role.
B-10 W playfair budget copy quotes provisional seconds (closed by plan 04-24).
B-11 I columnar LIMIT_NOTE says characters, triggers on letters.
B-12 I columnar changeText has a no-op setExampleId.
B-13 I rail page.tsx types the worked ciphertext. Compute it.
B-14 I playfair limit message shows in decrypt mode with no step player.
B-15 I columnar ColumnSearchPanel run().then can start after unmount.
B-16 I columnar builds its share link by hand. Use writeFragmentParams.
B-17 I rail: "empty" announced on every null cell. The table must stay readable without noise.
B-18 I columnar ColumnBoard: the same with role="img" spans.
B-19 I columnar reliability copy says "next shorter measured length" for texts over the largest one. Reword.
B-20 I engine/playfair-search.ts has no guard for odd length. Throw.
B-21 I weak assertions: tests/trials/columnar.test.ts:36,81; autokey.test.ts:58; railfence.test.ts:33; tests/engine/rail-foundation.test.ts:107. Assert values.

# Part C: lab, shared UI and measuring scripts

Scope: `git diff 8e88f9c HEAD` for app/lab, app/analysis, app/ui (analysis, attacks, input, views), app/attacks, app/share, app/algorithms/substitution (shared-component consumer), scripts/measure-*.mjs and gen-english-digram-reference.mjs, and their tests. Read only. No repo file changed.

Counts: Critical 2, Warning 5, Info 4.

Coverage note: the shared-component changes were checked against every caller found by grep (Caesar, affine, Atbash, substitution, Vigenere, AES, Playfair, rail fence, columnar, Enigma, Hill, autokey). The measurement scripts for autokey, columnar, enigma and playfair were read at header and structure level only (cell counts and stored files were checked; their bodies were not traced line by line). Details are at the end.

---

## Critical

### C-01: Digram heatmap readout keeps the counts of the previous text
**Severity:** Critical (a wrong figure is shown on the page)
**File:** `app/lab/sections/HeatmapSection.tsx:57`, `:98-107`; `app/lab/LabPage.tsx:339-345`
**What happens:** The readout is state set only in `onFocus` (line 99) and `onPointerEnter` (through `Heatmap26`). Nothing clears it when `model` changes, nothing clears it on blur, and `LabPage` renders `<HeatmapSection>` without a `key`, so the component is not remounted when the text changes. `shownReadout` (line 105) returns `readout.text` whenever the grid has pairs, so the old count is shown against the new text. `setReadout(null)` runs only in `chooseView` (line 92).
**Proof:** Text A = "THE QUICK ..." (say 120 pairs). Move the pointer over cell TH (or Tab to it), so the readout reads "TH: 5 times, 4.2 percent of 120 pairs." Move the pointer to the text box and paste text B with 300 pairs. The readout still reads "TH: 5 times, 4.2 percent of 120 pairs." until another cell is focused. `live` is also still true after a keyboard focus, so the stale text is announced by the polite region when it re-renders with the same value.
**Fix:** Clear the readout when the text changes. Smallest change: in `HeatmapSection`, `useEffect(() => setReadout(null), [model]);`, or key the section on the text in `LabPage` (`<HeatmapSection key={text} ...>`). Also clear on the grid's `onBlur`, so a pointer that leaves the grid does not leave a readout behind.

### C-02: Fixed Autokey/Enigma tie is shown with a claim of "no separation" that the measured closeness contradicts, and it reorders the ranking
**Severity:** Critical (false statement on the page and a ranked list that does not match the scores)
**File:** `app/lab/identify/report.ts:117-127` (band branch of `findTie`), `:156-178` (`rankedEntries`); `app/lab/identify/RankingList.tsx:23-25` (copy), `:214-217` (closeness shown only for reason "closeness")
**What happens:** When the text has 200 to 400 letters and the first-ranked family is Autokey or Enigma, `findTie` returns the pair Autokey and Enigma as a tie at rank 1, whatever their scores are. `rankedEntries` then removes both from the rest of the list and numbers the other families from 3, so the family that really came second is shown at rank 3. The tie card says "The measurements do not separate these two families at this length." The distance gap is computed (`closeness`) but is displayed only for closeness ties (`RankingList.tsx:215`), so a band tie never shows it.
**Proof** (run in a scratch script against the shipped `report.ts`, synthetic candidates in valid rank order, text length 300, lengthUsed 200):
- Candidates: Autokey (inside 8, distance 0.2), Vigenere (7, 0.5), Hill2 (6, 1.0), English (5, 1.2), Monoalphabetic (4, 1.5), Transposition (3, 2.0), Playfair (2, 2.5), Hill3 (1, 3.0), Enigma (0, 8.1).
- `findTie` returns reason "band", first Autokey, second Enigma, `closeness` 7.9. The card copy still says the two are not separated.
- `rankedEntries` gives TIE@1, Vigenere@3, Hill2@4, English@5. Vigenere was second on the scores.
- `guessPlace(entries, "Vigenere")` gives rank 3, so the guess result reads "ranked 3 of 9" for the second-best family.
- The Enigma guess reads "in the tie at 1", although Enigma scored last.
**Fix:** Apply the fixed band only when the two families are in the top two (`top.family` and `second.family` are Autokey and Enigma), or use the closeness rule there too. Keep the families' real ranks (do not renumber from 3 when the tie does not cover ranks 1 and 2). Show the closeness figure on band ties too, and change the copy so it does not claim "do not separate" unless the closeness is within TIE_TOL.

---

## Warnings

### C-03: Autocorrelation bars are clamped at 10 percent with no sign of it
**Severity:** Warning
**File:** `app/lab/sections/AutocorrelationSection.tsx:15` (`Y_MAX = 0.1`), `:63` (`yOf` clamps to Y_MAX), `:116-117` (bar drawn with `yOf(value)`)
**What happens:** Any match rate above 0.1 draws the same bar as 0.1. The axis stops at 10 percent and there is no break marker. The summary (`summary`, line 47, used as the SVG aria-label at line 86) and the values table are correct, so the picture and the text disagree.
**Proof:** Text of 50 letters "AAAA...A" (all 50 letters A): every distance has match rate 1.0, the summary reads "The largest match rate is at distance 1, 100.0 percent.", and all 20 bars are drawn at the same 10 percent height. A short English text whose distance-k rate is 0.14 is drawn exactly like one at 0.10.
**Fix:** Derive the scale from the data: `const yMax = Math.max(0.1, Math.ceil(maxValue / 0.02) * 0.02);` and draw the ticks from it. Or draw an explicit "above axis" marker on clamped bars.

### C-04: IoC marker is not clamped and leaves the drawing for any IoC above about 0.081
**Severity:** Warning
**File:** `app/lab/sections/MeasureSection.tsx:21-22` (`SCALE_LOW = 0.03`, `SCALE_HIGH = 0.08`), `:75-76` (scale domain, no clamp), `:121` (`x1={x(value)}`)
**What happens:** The scale maps [0.03, 0.08] onto [16, 704] of a 720 wide viewBox, with no clamp, so the marker for the learner's IoC is placed at `x = 16 + (v - 0.03) / 0.05 * 688`. For v above 0.0812 the marker lies outside the viewBox and is not drawn. For v below 0.03 it lies to the left of the axis. The text above the picture still gives the number, so the sentence and the picture disagree for these texts.
**Proof:** For IoC 0.10 (a 50-letter text with repeated letters, or any text of plain repeated phrases), x = 16 + 1.4 * 688 = 979, which is off a 720 wide box. Checked with the formula from the file.
**Fix:** `const x = scaleLinear().domain([SCALE_LOW, SCALE_HIGH]).range([...]).clamp(true);` (d3 scales accept `.clamp(true)`), and draw an edge marker for clamped values.

### C-05: Playfair attack budget chosen by hand on the reporting corpus after the stated rule failed
**Severity:** Warning (measurement honesty)
**File:** `app/algorithms/playfair/attacks/reliability.json` fields `chosenBudget`, `chosenBy`, `columnRule`; `scripts/measure-playfair.mjs` `--select` and `--assemble --chosen`
**What happens:** The stated rule is "smallest candidate whose quadgram bands match the 15 second column: 100 letters below 0.5, and 200, 300, 400, 600 and 1000 letters at least 0.9". No candidate meets it. The file then records `chosenBy: "override: no candidate matches ...; 2000000000 is the closest candidate, with 5 of 6 lengths matching"`. The override is disclosed in the data, but the budget is then the one the page quotes ("At 100 letters the page uses N iterations ... seconds"), and the success rates behind the choice are measured on the same P&P text that the page cites. The largest candidate budget was picked, and at 300 letters that budget reads 0.85 (17 of 20), below the 0.9 bar the rule names.
**Proof:** Values in `rows` for scorer quadgram: at 2e9, 100 letters 0.35, 200 letters 0.90, 300 letters 0.85, 400 0.95, 600 1.0, 1000 1.0. The 100 letter value is below 0.5 and the 300 letter value is below 0.9, so the rule fails at 300 letters for 2e9, and every other candidate fails at 100 or 200 letters.
**Fix:** Either change `columnRule` to the rule that the data supports and say so in the page budget note, or measure the chosen budget on a second text (a different book or window) and report that rate. The page copy should say the budget was an override.

### C-06: Identification profiles and the test scoring cannot be reproduced from the repository, and the "scored once" rule is not enforced
**Severity:** Warning (provenance and process)
**File:** `scripts/measure-identify.mjs` `main()` (the `--assemble` branch for `--set test`, which rewrites `ACCURACY_PATH`, `CONFUSION_PATH` and `TEST_SAMPLES_PATH` without a guard); `app/lab/identify/profiles.json` (built from tuning cells that are not committed; cells live under `.git/phase4-measure/measure-identify`); `app/lab/identify/tieRule.ts` (chosen on tuning cells)
**What happens:** The committed profiles and the tie rule depend on 4,500 tuning samples (Alice in Wonderland) that are not committed. The script refuses a corpus with a different SHA-256, so nobody can regenerate them without the same book. `--assemble --set test` overwrites the test artefacts each time it runs, and nothing records that the test text was already scored, so "scored once, after the tie rule is written" is a procedure, not a check. Also, the `.git/phase4-measure` cell directory is absent in this checkout, so the tuning choice (R2, tol 0.5) cannot be re-derived here.
**Proof:** `ls "$(git rev-parse --git-dir)/phase4-measure"` shows nothing; neither CORPUS_TUNE_FILE nor CORPUS_FILE is set; `git log` shows `profiles.json`, `tieRule.ts`, `accuracy.json` and `test-samples.json` were all added in one commit (bae103c), so there is no history of changes between tuning and test scoring. The stored numbers themselves are internally consistent (see coverage).
**Fix:** Commit the tuning cell summaries (per family, length and statistic: the 100 values, or their per-cell quantiles), so that `buildProfiles` and `selectTie` can be re-run. Make `--assemble --set test` refuse to overwrite an existing `accuracy.json` unless `--rescore` is given, and record the rescore count in the file.

### C-07: the "English reference" in the digram readout is measured on the same book that built the scoring table
**Severity:** Warning
**File:** `app/lab/identify/statistics.ts:42` (`PAIR_LOG10`, built from `app/analysis/data/english-bigrams.json`, Moby-Dick); `scripts/gen-english-digram-reference.mjs` (reference from Moby-Dick via the same function); `app/lab/sections/HeatmapSection.tsx:252` (copy "English reference: X. Closer to the reference is closer to English.")
**What happens:** The reference mean pair score (-2.341) is the in-sample score of the book whose pair counts are the scoring table. Any text made of Moby-Dick-like pairs is pulled toward this reference by construction, so "closer to the reference is closer to English" is optimistic for the same reason.
**Proof:** `english-digram-reference.json` `source.sha256` equals the Moby-Dick hash, and `english-bigrams.json` is the Moby-Dick pair table (per `statistics.ts` comment). The reference is therefore not a held-out English measurement.
**Fix:** Say "measured on the book the pair table comes from" in the copy, or measure the reference on a second English book that was not used to build the table (P&P is already in `english-reference.json` and could serve).

---

## Info

### C-08: Accuracy figures do not measure the tie the page displays; two copy constants are duplicated
- `accuracy.json` reports the R2 tie (`tieRule.ts`). The page shows the fixed Autokey/Enigma band (D-11) at 200 to 400 letters, which no committed figure measures. The line "A tie counts only the family ranked first" (`IdentifyPanel.tsx` `accuracyLine`) is true for top-1 but not for the displayed tie.
- Copy constants repeat code constants: "200 to 400 letters" (`RankingList.tsx:24`, should use `TIE_BAND_MIN` and `TIE_BAND_MAX`), and "ties scores within 0.5" (`RankingList.tsx:217`, should use `TIE_TOL`). A future change to either constant leaves the copy wrong.
**Fix:** Build those strings from the constants; state in the accuracy line which tie rule the figures were scored with.

### C-09: Comment says a single letter shows "its own bar and row only"; the code draws 26 bars
- `app/lab/sections/LetterSection.tsx:34`. The code (`letters={sequence...}`, all 26 letters) and the test (`tests/ui/lab-sections.test.tsx:49-60`, expects 26 bars, one with height) agree with each other, so only the comment is wrong.
**Fix:** Change the comment to "one bar with height, and one table row".

### C-10: Score curve "Restart" label moved on the substitution page; unverified visually
- `app/ui/analysis/ScoreCurve.tsx:221` now places the head label ("Restart", shown when the markers have no room for full labels) at `y = MARGIN.top - 22` (6 px from the top of the SVG). The old code had `MARGIN.top - 8` (20 px) for that label. Line 253 still uses `MARGIN.top - 8` for the per-marker numbers, so the two label rows no longer match. The SVG is `overflow: visible`, so the head label can sit above the box and overlap the HTML y-label paragraph (`.score-curve__y-label`), which the figure stacks 8 px above it. No test or screenshot covers the substitution page.
**Fix:** Check the substitution results at 320 px and 1280 px, or restore the earlier offset when there are no full labels.

### C-11: Playfair budget line quotes seconds from a timing file marked provisional
- `app/algorithms/playfair/timing.json` has `"provisional": true` and a note "written before plan 04-24 ran". `SquareSearchPanel.tsx:104-106` prints "which took N seconds in the measured browser" with no provisional flag.
**Fix:** Either re-measure under plan 04-24 or show "provisional" in the line.

---

## Shared components: checked against the older pages (no regression found)
- `LetterBars` (Caesar, affine, Atbash, substitution, Rail, Playfair, columnar): `yTicksFor` returns exactly `Y_TICKS` filtered by `<= yMax` for yMax up to 15, which is every older caller (Y_MAX 15, LEAK_Y_MAX, and the `Math.max(15, ...)` callers). Callers above 15 (columnar and Playfair, values up to 100) now get step ticks, which is a visible change but not a fault. `letters` defaults to A to Z.
- `StateGrid` (AES, Hill): the 4 by 4 path is unchanged. `cellName` defaults (`noun` "byte", `valueFormat` hex, shape 4 by 4) reproduce the old strings. `--state-cols` is set inline only for cols other than 4.
- `AttackRunner` (Vigenere, affine, AES, autokey, Enigma, Playfair): every new prop has a default equal to the old text (`emptyHeading`, `runLabel`, `partialNote`, `modeLabel`, `title`), and `percent` returns 0 for total 0.
- `RankedTable` (Caesar, affine, Vigenere, substitution): all callers that had an action pass `onUseKey`; the Playfair caller intentionally has none.
- `InputPanel`: `showDecrypt` defaults true.
- `candidates.meanIocByLength`: callers (Vigenere, ciphertextOnly, autokey leakPanels) pass `lettersOf(...)` output, which is already A to Z, so stripping changes nothing for them.
- `AttackMap`: `exploitsParts` is optional and the Hill row's parts read as the text.
- Substitution: `ScoreCurve` CSS moved to `ui/analysis/scoreCurve.css`, and `replay.css` carries the shared replay rules with the same values. `results.ts` re-exports the curve types, so the imports still resolve.
- `codec.ts`: v1 unchanged, new algorithms are additive. A deflate bomb (1 MB of zeros, 1315-character fragment) returns `too-large`, not a crash.
- No `window`, storage or worker access at render in the changed lab or shared files (`LabPage.tsx` reads `window.location` only in an effect).

## Measurement checks that passed
- Row and text counts: autokey 132 rows x 20 texts = 2,640 (cells 48+4+48+32 = 132, as the header says); columnar 44 x 20 = 880; enigma 11 rows, 230 texts (one row has 30 texts by design, the header says 230 in all); playfair 30 x 20 = 600; rail fence 36 x 20 = 720 (9 counts x 4 lengths).
- Rates equal successes / texts for every row in the five reliability files.
- Identification: `test-samples.json` has 4,500 samples, 100 per family per length, with no duplicate (family, length, t). `confusion.json` rows sum to 100 and the diagonal equals `accuracy.json` `top1` at each length (439, 536, 678, 733, 774). The trial test re-ranks these samples with the shipped `rankFamilies` and `applyTieRule`.
- Test book: the test scoring uses Pride and Prejudice (eBook 1342), and the tuning uses Alice (eBook 11). Profiles, tie rule and test samples come from different books and different seeds (`seedBase` 5000011 and 7000013).
- Enigma `facts.json`: re-run against `app/engine/enigma.ts` with rotors I, II, III, window AAA, rings AAA, no plugboard. "AAAAA" gives BDZGO, B appears at positions 1 and 13 in 30 A's, and no letter maps to itself across the 26 single letters. All match.
- `english-digram-reference.json` is the output of the same `measureStatistics` the page uses (no separate arithmetic).
- Lab numbers quoted in copy (accuracy percentages, letter counts) are read from the committed files, not typed. The only typed figures are the 0.0667 and 0.0385 IoC constants, which match `app/analysis/english.ts`.

## Files read
Read in full: `.git/gsd-handoff/phase4-helpers/review-common.md`; `app/lab/LabPage.tsx`; `app/lab/viewLinks.ts`; `app/lab/model.ts`; `app/lab/reference.ts`; `app/lab/navSections.ts`; `app/lab/LabSectionNav.tsx`; `app/lab/sections/LetterSection.tsx`; `app/lab/sections/DigramSection.tsx`; `app/lab/sections/digramBlocks.ts`; `app/lab/sections/viewStats.ts`; `app/lab/sections/HeatmapSection.tsx`; `app/lab/identify/rank.ts`; `app/lab/identify/report.ts`; `app/lab/identify/statistics.ts`; `app/lab/identify/analyse.ts`; `app/lab/identify/IdentifyPanel.tsx`; `app/lab/identify/GuessSelect.tsx`; `app/lab/identify/RankingList.tsx`; `app/lab/identify/tieRule.ts`; `app/lab/identify/accuracy.json`; `app/lab/identify/timing.json`; `app/lab/data/english-digram-reference.json`; `app/ui/analysis/curve.ts`; `app/ui/analysis/scoreCurve.css`; `app/ui/attacks/ReplayPanel.tsx`; `app/ui/attacks/replay.css`; `app/algorithms/substitution/ui/SubstitutionReplay.tsx`; `app/share/codec.ts`; `scripts/measure-identify.mjs`; `scripts/measure-common.mjs`; `scripts/gen-english-digram-reference.mjs`; `tests/trials/identify.test.ts`; `app/algorithms/enigma/facts.json`; `app/algorithms/playfair/attacks/reliability.json` (fields and rows); `scripts/measure-rail-fence.mjs`.

Read in part: `app/analysis/candidates.ts` (top 60 lines); `app/lab/sections/AutocorrelationSection.tsx` (1-135); `app/lab/sections/MeasureSection.tsx` (1-130); `app/lab/identify/measureInfo.ts` (1-60); `app/algorithms/aes/ui/aes.css` (178-250); `app/ui/views/StateGrid.tsx` (diff and 225-330); `app/ui/attacks/AttackRunner.tsx` (diff); `app/ui/attacks/RankedTable.tsx` (diff); `app/ui/input/InputPanel.tsx` (diff); `app/ui/attacks/AttackMap.tsx` (diff); `app/ui/analysis/LetterBars.tsx` (diff); `app/ui/analysis/ScoreCurve.tsx` (diff); `app/algorithms/substitution/{results.ts,page.tsx,page.css,ui/ResultsPanel.tsx}` (diff); `scripts/measure-autokey.mjs` (header, cell list); `scripts/measure-playfair.mjs` (header, usage); `tests/ui/lab-sections.test.tsx` (40-80); `app/algorithms/playfair/timing.json` (fields); `app/algorithms/enigma/timing.json`.

Skimmed or grep-only: `app/ui/analysis/Heatmap26.tsx` (focus and blur handlers only); `scripts/measure-columnar.mjs`, `scripts/measure-enigma.mjs` (grep for corpus, cells and outputs; bodies not traced); `scripts/measure-autokey.mjs` and `measure-playfair.mjs` bodies; `tests/engine/identify*.ts`, `tests/engine/lab-*.ts`, `tests/engine/share/*.ts`, `tests/ui/lab*.tsx` (grep for weak assertions: no `expect(true)`, no assertion-free tests found in these; the only `toBeDefined` is a parse check in `lab-reference.test.ts`); `e2e/lab*.ts`, `e2e/share.spec.ts` (not read); `app/ui/views/StateGrid.tsx` nameCell path (not traced further); `app/lab/identify/RankingList` Collapsible behaviour (not run).

Not run: no tests were executed in this review (the runs were throwaway scripts that imported the shipped modules through Vite's runnerImport, with output in the agent scratch folder). The C-01 and C-03/C-04 findings are from reading the code and formulas, not from a rendered page.
