---
phase: 01-live-site-and-first-cipher
reviewed: 2026-12-22T22:08:41Z
depth: standard
files_reviewed: 99
files_reviewed_list:
  - app/engine/vigenere.ts
  - app/engine/limits.ts
  - app/engine/rng.ts
  - app/trace/types.ts
  - app/trace/index.ts
  - app/trace/adapters.ts
  - app/trace/invariants.ts
  - app/player/reducer.ts
  - app/player/keymap.ts
  - app/ui/player/usePlayback.ts
  - app/ui/player/PlayerProvider.tsx
  - app/ui/player/Transport.tsx
  - app/ui/player/Player.tsx
  - app/ui/player/PseudocodePanel.tsx
  - app/ui/player/WorkedStep.tsx
  - app/ui/views/TapeWindow.tsx
  - app/ui/views/TapeRow.tsx
  - app/ui/views/TapeView.tsx
  - app/ui/views/scroll.ts
  - app/algorithms/vigenere/trace.ts
  - app/algorithms/vigenere/listing.ts
  - app/algorithms/vigenere/inputRules.ts
  - app/algorithms/vigenere/manifest.ts
  - app/algorithms/vigenere/examples.ts
  - app/algorithms/vigenere/bruteTime.ts
  - app/algorithms/vigenere/attack-map.ts
  - app/algorithms/vigenere/page.tsx
  - app/algorithms/vigenere/attacks/ciphertextOnly.ts
  - app/algorithms/vigenere/attacks/bruteForce.ts
  - app/algorithms/vigenere/attacks/knownPlaintext.ts
  - app/algorithms/vigenere/attacks/reliability.ts
  - app/algorithms/vigenere/attacks/reliability.json
  - app/algorithms/vigenere/attacks/index.ts
  - app/algorithms/vigenere/views/TabulaRecta.tsx
  - app/algorithms/vigenere/views/ShiftView.tsx
  - app/algorithms/vigenere/leak/LeakSection.tsx
  - app/algorithms/vigenere/leak/ColumnHistograms.tsx
  - app/algorithms/vigenere/leak/IocChart.tsx
  - app/algorithms/vigenere/leak/KasiskiTable.tsx
  - app/algorithms/registry.ts
  - app/algorithms/types.ts
  - app/analysis/candidates.ts
  - app/analysis/columns.ts
  - app/analysis/ioc.ts
  - app/analysis/kasiski.ts
  - app/analysis/bigram.ts
  - app/analysis/frequency.ts
  - app/analysis/english.ts
  - app/attacks/types.ts
  - app/workers/protocol.ts
  - app/workers/attack.worker.ts
  - app/workers/harness.ts
  - app/workers/useAttack.ts
  - app/ui/input/InputPanel.tsx
  - app/ui/attacks/AttackRunner.tsx
  - app/ui/attacks/RankedTable.tsx
  - app/ui/attacks/KnownPlaintextView.tsx
  - app/ui/attacks/ReliabilityHint.tsx
  - app/ui/attacks/AttackMap.tsx
  - app/ui/attacks/Markers.tsx
  - app/ui/algorithm/AlgorithmPage.tsx
  - app/ui/algorithm/SectionNav.tsx
  - app/ui/Tex.tsx
  - app/ui/Icon.tsx
  - app/ui/StatusBadge.tsx
  - app/ui/TeachingNotice.tsx
  - app/ui/ThemeSwitch.tsx
  - app/ui/theme.ts
  - app/ui/planned/PlannedPage.tsx
  - app/root.tsx
  - app/routes.ts
  - app/routes/cipher.tsx
  - app/routes/home.tsx
  - app/catalogue/catalogue.ts
  - app/catalogue/types.ts
  - scripts/postbuild.mjs
  - scripts/serve-built.mjs
  - scripts/smoke-live.mjs
  - scripts/build-tokens.mjs
  - scripts/gen-bigram-table.mjs
  - .github/workflows/pages.yml
  - vite.config.ts
  - react-router.config.ts
  - vitest.config.ts
  - playwright.config.ts
  - tests/engine/vigenere.test.ts
  - tests/engine/vigenere-known-brute.test.ts
  - tests/engine/vigenere.property.test.ts
  - tests/engine/examples.test.ts
  - tests/engine/player-reducer.test.ts
  - tests/ui/page.test.tsx
  - tests/ui/attack-runner.test.tsx
  - tests/ui/input-panel.test.tsx
  - tests/ui/player-sync.test.tsx
  - e2e/privacy-csp.spec.ts
  - e2e/attack.spec.ts
  - e2e/a11y.spec.ts
  - e2e/smoke.spec.ts
  - e2e/routes.spec.ts
findings:
  critical: 3
  warning: 24
  info: 0
  total: 27
  necessity: 2
status: issues_found
---

# Phase 1: Code Review Report

**Reviewed:** 2026-12-22T22:08:41Z
**Depth:** standard
**Files Reviewed:** 99
**Status:** issues_found

## Summary

Scope: everything under `app/`, `scripts/`, `.github/workflows/`, the four config files, and `tests/` and `e2e/` for test quality. `package-lock.json` and `app/analysis/data` were skipped as instructed. The Phase 1 branch was reviewed as committed at 3bcb399.

Method: a full read of the shared template (engine, trace, player, worker and harness, attack hook, the Vigenere page and its attacks and analysis), plus the Pages workflow, the post-build CSP script and the test suite. Numeric and logic claims were checked by running the repository's own modules through Vite's SSR loader in a scratch directory outside the repository. UI claims were checked in Chromium against a fresh build of the current source (`build/client`), driven with Playwright. No source file was changed and nothing was committed.

Headline assessment: the Vigenere maths is right. The cipher engine, the trace, the bigram and IoC formulas, the shift sign convention in both modes, the CSP hash generation and the worker job lifecycle all check out. The problems are in state handling and in the learner-facing text, and three of them are blocking:

1. Shortening the text while the player sits at a later step replaces the whole site with an "Application Error" (CR-01). This is a one-keystroke crash that every later page inherits.
2. A finished attack keeps showing results for the old text after an input, key or mode change (CR-02).
3. The reliability sentence states a measured success rate under a condition the page does not meet (CR-03).

Several warnings concern wrong or overstated text (copy that contradicts the page's own result, a cancelled run that counts keys as candidates, a Decrypt example that loads plaintext). The shared template also carries Vigenere-only code (WR-19), which matters because 41 more pages copy it.

Not reported: the five-letter brute force at the 4,000-character limit takes roughly a minute of worker time with no estimate shown (measured at about 1 minute for m=4 extrapolated to m=5). That is a performance note and out of v1 scope. The example text was not compared with the Gutenberg source because the sandbox is offline.

Coverage limits: CSS files, `catalogue.json`, `tokens.source.json`, and the remaining tests (trace contract, harness, histograms, tape window, section nav, reliability ranking, contrast, analysis and bigram tests, layout and theme e2e specs) were checked by pattern search only, not read line by line.

## Critical Issues

### CR-01: Shortening the text while the player is past the new end crashes the whole page

**File:** `app/ui/player/Player.tsx:107`, `app/ui/player/PlayerProvider.tsx:75-86`
**Issue:** `PlayerBody` calls `trace.at(index)` during render, and `index` is read from the store. The store is clamped to the new `lastIndex` only in a `useEffect`, which runs after the render that already threw. `trace.at` throws `RangeError` for an out-of-range index, and no error boundary sits on the route, so React unmounts the app.

Reproduced in Chromium on the built site: open `/crypts/ciphers/vigenere`, press "Go to end" (Encrypt, step 374 of 374), then set the text to `HELLO`. The page shows "Application Error" with `RangeError: step index 374 is outside 0 to 5`. The same happens when the "Too-short example" (31 letters) is chosen or loaded from the footer link at a late step, and when the text is cleared. Only a reload recovers.

**Fix:** clamp during render, not in an effect, and keep the effect only for the store:

```tsx
// PlayerBody (Player.tsx): derive the safe index from the current trace.
const storedIndex = usePlayer((state) => state.index);
const lastStep = Math.max(trace.length - 1, 0);
const index = Math.min(storedIndex, lastStep);
const step = trace.at(index);
```

Also add a route-level error boundary so a future render error cannot blank the site. Add a UI test: step to the end, then change the text to a shorter one and expect the counter to read the new last step.

### CR-02: A finished attack keeps showing results for the old text, key, or mode

**File:** `app/algorithms/vigenere/page.tsx:242-258` (`invalidateRun`, `onModeChange`, `onTextChange`, `onKeyChange`), `app/algorithms/vigenere/page.tsx:375-389` (`resultIsCurrent`)
**Issue:** `invalidateRun()` acts only when `attack.state.status === "running"`. A run that has finished or been cancelled keeps its result in `useAttack` state. `resultIsCurrent` checks only that `runMode === attackMode`, never that the result was computed from the current input. So after an edit, the status line, the ranked table, the "Matches the key you used" row and the reliability note all describe a text that is no longer on screen.

Reproduced: run ciphertext-only on the default text (status "Finished", rank 1 is `CIPHER`, marked "Matches the key you used"), then type `HELLO WORLD`. After 800 ms the status still reads "Finished", four candidate rows remain, and the first row still shows the old result. "Use this key" on those rows writes an old candidate into the key field. The same stale display follows a mode toggle and a key edit.

**Fix:** reset the attack whenever the analysed input changes, whatever its status. Add a `reset()` to `useAttack` that terminates the worker and returns `INITIAL_STATE`, and call it from `invalidateRun` unconditionally. A stronger version is to store the input snapshot (analysed text, mode, effective key) with the run and show results only when it equals the current values. Add an e2e test: run, edit the text, expect no "Finished" line and no candidate rows.

### CR-03: The reliability sentence states a success rate measured under a different condition

**File:** `app/algorithms/vigenere/attacks/ciphertextOnly.ts:129`, `app/algorithms/vigenere/attacks/reliability.ts:96-104`, `app/ui/attacks/ReliabilityHint.tsx:32-35`
**Issue:** `reliability.json` holds top-1 full-key recovery rates from 200 simulated texts. The research record (`01-RESEARCH.md`, "Reliability table", command `... vig2.mjs ... grid`) measured these over a grid of text length N and true key length m, so the attack was told the true length. The page instead looks up the cell for the IoC-suggested length (`suggested ?? 1`) and shows the learner: "In our tests with N letters and key length m, the page recovered the full key in P of 200 texts."

That sentence claims an end-to-end rate for the page, but the page never knows the true length. The same research measures exact agreement between the suggested and true length at 0.935 at the chosen tolerance (averaged over N 200 to 1000 and m 3 to 10), so roughly one run in fifteen uses the wrong length. The lookup also quotes a different key length from the one the learner has: a suggested length of 9 is reported as "key length 10". The "Usually works" band is therefore an overstatement of what the page does.

**Fix:** make the sentence describe the measured condition, for example "If the key length is m, the ranking recovered the full key in P of 200 texts. The page's suggested length matches the true length about 9 times in 10, so check rank 1 against rank 2." Quote the cell's m explicitly, or measure and quote the end-to-end rate for the suggested length. Add a unit test that the copy names the condition.

## Warnings

### WR-01: Contradictory known plaintext is accepted silently and reported as "Recovered"

**File:** `app/algorithms/vigenere/attacks/knownPlaintext.ts:62-70`, `app/ui/attacks/KnownPlaintextView.tsx:1-4, 47-52`
**Issue:** When two known letters fall on the same key position and imply different key letters, the first one is kept and the second is dropped (`if (key[index] === null)`). Verified with the module: ciphertext `ABC`, known `AC`, start 1, key length 1 returns key `A`, `complete: true`, label "Covers key positions 1 of 1", preview `ABC`. The known text says the second plaintext letter is C, but the ciphertext decrypts it to B. The view still says "Recovered from the known text you supplied" with the verified star marker, and its comment says the letters were "verified" from the known text. Nothing checks consistency.

**Fix:** track the implied key letter per position and record a conflict when a later value differs. Return `conflicts: [{ position, first, second }]`, set `complete: false` when any conflict exists, and have the view show the conflict instead of the recovered marker.

### WR-02: The known-plaintext attack is given the length of the key the learner typed

**File:** `app/algorithms/vigenere/page.tsx:316` and `app/algorithms/vigenere/page.tsx:354`
**Issue:** `coverage` and `runAttack` pass `keyLength: effectiveKey.length`. In encrypt mode that is the true key length. In decrypt mode it is the learner's guess at the key. A real known-plaintext attacker does not know the length, so the demo hands over a parameter the attack would have to find, and the result is labelled "linear key", which implies a full recovery from the known text alone. This is the decrypt-mode-as-if-the-key-were-known pattern.

**Fix:** make the key length an explicit control in the known-plaintext panel (default 1, with a note that it would normally be estimated), and do not derive attack parameters from the typed key. If the simplification is kept on purpose, say in the copy that the key length is supplied.

### WR-03: The ciphertext-only progress bar drops from 100% to about 2% when phase two starts

**File:** `app/algorithms/vigenere/attacks/ciphertextOnly.ts:61-67, 89-93`, `app/ui/attacks/AttackRunner.tsx:82-84, 156-161`
**Issue:** Phase one reports `progress(length, 20)` for lengths 1 to 20. Phase two reports `progress(done, total)` where `total` is the sum of the kept lengths. Verified on the default example: the last phase-one value is `20/20` and the first phase-two value is `1/48`. The bar and its `aria-valuenow` go backwards.

**Fix:** use one total for the whole run (for example 20 plus the column total) and offset phase two, or report a phase number in the label and drive the bar from each phase's own fraction.

### WR-04: A cancelled brute-force run reports "candidates" that are keys tried, and shows no candidates

**File:** `app/workers/useAttack.ts:146-148`, `app/algorithms/vigenere/page.tsx:382-385`, `app/ui/attacks/AttackRunner.tsx:197-199`
**Issue:** The hook's comment says "the last progress snapshot is kept, so the partial result can still be shown", but `cancel()` keeps only the status, `result` stays null after `start()`, and no component reads `progress.snapshot`. The worker's top-10 snapshot is discarded. In Chromium, cancelling a five-letter brute force at 2,412,544 keys shows "Partial. Cancelled after 2,412,544 of 11,881,376 candidates." and zero table rows. The number is keys tried, not candidates. The test "a cancelled run keeps its partial count" passes a state with `result: null`, so it cannot detect this.

**Fix:** render `progress.snapshot` as the partial table for brute force, and change the copy to "keys tried" for brute force (and "steps" or "lengths" for the other attacks). Add a test that renders a cancelled state with a snapshot and expects the rows.

### WR-05: A text with fewer than two letters is reported as having tried every key, and that feeds a false speed

**File:** `app/algorithms/vigenere/attacks/bruteForce.ts:49-60`, `app/algorithms/vigenere/page.tsx:364-373`, `app/algorithms/vigenere/bruteTime.ts:25-38`
**Issue:** For `n < 2` the search returns `keysTried: total` and `complete: true` without trying a key. Verified: `bruteForce({ ciphertext: "A", keyLength: 5 })` returns `keysTried` 11,881,376. The page then sets `measuredKeysPerSecond = keysTried / seconds`, so a one-letter run records an impossible speed. In Chromium, after a one-letter run the copy for six letters read "At the speed this browser just ran, that would take about 1 seconds" for 308,915,776 keys, which is not a measurement.

**Fix:** return `keysTried: 0` and `complete: false` (or a separate "not run" result) for `n < 2`, skip the speed update when `keysTried` is 0, and add a unit test that a one-letter text tries no keys.

### WR-06: The key-length warning says a longer key "will not be found", but repeating keys are found

**File:** `app/algorithms/vigenere/page.tsx:301, 460-464`
**Issue:** `keyTooLong` compares the typed key with 20, and the copy says "The attack searches lengths up to 20, so it will not find it." The page compares results against `reducedKey` (the shortest repeating unit), and `reduceKey` in `app/analysis/columns.ts` makes a repeating key short. Verified: the key `CIPHER` repeated four times (24 letters) on the default text is ranked first by the ciphertext-only attack, and the page marks it "Matches the key you used". The warning contradicts the page's own result.

**Fix:** warn on the reduced key, not the typed key: `if (reducedKey.length > KEY_SEARCH_LIMIT)`.

### WR-07: The reliability hint for long key lengths says "Often fails" and then says no success rate exists

**File:** `app/algorithms/vigenere/attacks/reliability.ts:80-94`, `app/ui/attacks/ReliabilityHint.tsx:18-23, 44-49`
**Issue:** For key lengths above 12, `reliabilityFor` returns band `often-fails` (or `not-measured`) with `probability: null` and `reason: "long-key"`. Verified: `reliabilityFor(40, 13)` returns `often-fails` with no probability. The hint then renders the lead "Often fails." followed by "Key lengths above 12 were not measured, so there is no success rate to show." The verdict is an inference from the assumption that longer keys are harder, and the lead presents it as a measured band. A 40-letter text whose suggested length is 13 to 20 shows this contradiction.

**Fix:** give the long-key case its own lead ("Not measured") or state the inference: "Longer keys are harder, so this is likely to fail too. The rate was not measured for keys above 12."

### WR-08: Decrypt mode loads plaintext into the ciphertext field for two of the three examples

**File:** `app/algorithms/vigenere/page.tsx:270-281` (`applyExample`), `app/algorithms/vigenere/examples.ts:37-44, 64-73`
**Issue:** `applyExample` uses `item.ciphertext` only when it is defined. `ANALYSIS_EXAMPLE` and `SHORT_EXAMPLE` have no ciphertext, so in Decrypt mode their plaintext goes into the ciphertext field. Reproduced in Chromium: choose Decrypt, then the "Analysis example" from the Example list, and the ciphertext field starts with "It is a truth universally acknowledged". Decrypting that produces gibberish, and every attack then analyses English as if it were ciphertext. "Reset to example" and "Load a too-short example" do the same.

**Fix:** store a ciphertext for every example (encrypt the plaintext with its key when the module loads, or store the value), use it in Decrypt mode, and add a test that every example decrypts to its plaintext in Decrypt mode.

### WR-09: Choosing an example replaces the learner's text and key without the confirmation that Reset uses

**File:** `app/ui/input/InputPanel.tsx:127-138`, `app/algorithms/vigenere/page.tsx:540-545`
**Issue:** The Reset button opens "Replace input ... Your current input will be lost." when the input differs from the example. The Example select calls `onSelectExample`, which calls `applyExample` directly. Reproduced: type `HELLO`, choose "Worked example", and the text becomes `ATTACKATDAWN` with no dialog.

**Fix:** route the select through the same `differsFromExample` check and dialog as Reset, so both paths keep the learner's input the same way.

### WR-10: Pressing Run attack moves keyboard focus to the page body

**File:** `app/ui/attacks/AttackRunner.tsx:121-139` (the Run button is disabled at line 125 while `running`)
**Issue:** The focused Run button becomes disabled when the run starts, and browsers then move focus to the body. The Cancel button appears but is not focused. Reproduced in Chromium: focus Run, press Enter, and `document.activeElement` is `BODY` 300 ms later. A keyboard user has to tab from the top of the page to continue.

**Fix:** keep Run focusable while running (`aria-disabled` with the click ignored), or move focus to Cancel when it appears and return it to Run when the run ends.

### WR-11: Attack status and the histogram readout are not announced to screen readers

**File:** `app/ui/attacks/AttackRunner.tsx:145-164, 172-190`, `app/algorithms/vigenere/leak/ColumnHistograms.tsx:330-331, 416`
**Issue:** Progress, the completion line ("Finished. N candidates shown."), and the cancelled line are not in a live region. Only the notice and the errors are. The histogram readout (the letter under the cursor or the keyboard selection) is `aria-live="off"`, and arrow keys are the only keyboard route to it, so a keyboard user never hears the value.

**Fix:** put the attack status line in `role="status"`, make the histogram readout `aria-live="polite"` and update it on keyboard selection (not on every pointer move), so announcements stay sparse.

### WR-12: The tabula's local focus cell is never reset, so the table stops following the step

**File:** `app/algorithms/vigenere/views/TabulaRecta.tsx:107-113, 115-131`
**Issue:** `shown` uses the local `focus` state whenever it is set, and nothing clears it when the step, text, or key changes. Reproduced: step forward twice, focus the grid, press ArrowDown twice (readout "Key K (10)"), then step forward twice more. The readout still says "Key K (10), plaintext T (19), ciphertext D (3)" at step 4, where the plaintext letter is S. The note "The table shows the last letter processed" is shown for a cell the step never used.

**Fix:** store the step (or letter-step id) with the focus and ignore the focus when it differs from the current letter step, or clear the focus in an effect keyed on `letterStep`.

### WR-13: The shortcut handler ignores modifier keys and consumes arrow keys, so browser chords and page scrolling are blocked

**File:** `app/ui/player/PlayerProvider.tsx:98-119`, `app/player/keymap.ts:12-36`
**Issue:** `actionForKey` reads only `key` and `shiftKey`, and the handler calls `preventDefault` for any mapped key. Reproduced in Chromium: focus the tape and press Alt+ArrowLeft, and the step moves from 2 to 1. Alt+Left is the browser Back chord on Windows and Linux. ArrowUp and ArrowDown are also consumed (speed), so arrow-key page scrolling is blocked while focus is on the tape.

**Fix:** return `null` when `altKey`, `ctrlKey` or `metaKey` is set, and call `preventDefault` only for keys the player actually handles.

### WR-14: Run attack is disabled for text with no letters, and no reason is shown

**File:** `app/algorithms/vigenere/page.tsx:328-329, 525`
**Issue:** `runnable` requires at least one letter, but `disabledReason` is set only when the key is invalid. For text such as `123 !?` the button is disabled and the page says nothing about why. (The empty-text heading covers only the empty string.)

**Fix:** compute the reason for every disabled case, for example "Enter at least one letter from A to Z to run the attack."

### WR-15: The Kasiski "Show all" control can never appear

**File:** `app/algorithms/vigenere/page.tsx:223-226`, `app/algorithms/vigenere/leak/KasiskiTable.tsx:7, 31-32, 76-84`
**Issue:** The page requests `maxRows: 10`, so `repeats` holds at most 10 rows. The expand control requires more than `FIRST_ROWS` (10) rows, so the branch is dead. Any repeat beyond the tenth is dropped without a note.

**Fix:** either request more rows (for example 50) and keep the 10-row first view, or remove the expand code and state the cap in the table note.

### WR-16: The attack map says the key-reuse row is linked to the planned page, but no link is rendered

**File:** `app/algorithms/vigenere/attack-map.ts:95-97`, `app/ui/attacks/AttackMap.tsx:83`
**Issue:** `demoNote` reads "Text only, linked to the planned one-time pad page", but `AttackMap` renders `demoNote` as plain text in the Demo cell. The learner is told about a link that does not exist.

**Fix:** change the note to name the planned page without "linked", or render a real link to the planned page's route.

### WR-17: The brute-force speed constant does not match the measurement it cites

**File:** `app/algorithms/vigenere/bruteTime.ts:5-6, 34`
**Issue:** The comment cites 456,976 keys in 0.33 seconds, which is about 1,384,776 keys per second. The constant is 1,300,000, and the learner-facing copy says "about 1.3 million keys per second, the speed measured on our test machine". The figure is about 6 percent low, so every research-based time estimate is slightly inflated. Impact is low.

**Fix:** derive the constant from the two cited numbers (`456976 / 0.33`) or say "about 1.4 million".

### WR-18: The example source attribution is recorded but never shown, and the test checks only the stored record

**File:** `app/algorithms/vigenere/examples.ts:1-4, 27-35`, `tests/engine/examples.test.ts:36-42`
**Issue:** The file header says each quoted example "records its source", and the licence, URL and retrieval date are stored. Nothing in the app renders them (no UI reads `.source`). The attribution the record exists to provide is not on the page, and the test passes whether or not the text is displayed.

**Fix:** render a source line under the analysis example (title, publisher, licence, link), and add a UI test that the line is present when that example is loaded.

### WR-19: Vigenere-specific code sits in shared folders and shared components

**File:** `app/ui/input/InputPanel.tsx:6-12`, `app/ui/attacks/KnownPlaintextView.tsx:5`, `app/ui/attacks/ReliabilityHint.tsx:4-7`, `app/ui/attacks/AttackRunner.tsx:17`, `app/ui/player/Player.tsx:31, 58`, `app/analysis/candidates.ts`, `app/analysis/columns.ts`, `app/analysis/kasiski.ts`, `app/analysis/bigram.ts`
**Issue:** Shared UI imports from the Vigenere folder: `InputPanel` imports Vigenere's examples and input rules, and `KnownPlaintextView` and `ReliabilityHint` import Vigenere attack types. `AttackRunner` defaults its progress label to "Scoring key lengths: 0 of 20". The shared player hard-codes the pane ids `in`, `key` and `out`, so a page with other pane ids cannot use it. `app/analysis` holds Kasiski examination, column splitting, chi-squared shifts, key-length candidates and the bigram model, all of which are Vigenere techniques. Phase 1 states that 41 more pages copy this template, so each of these would be copied as well.

**Fix:** move the Vigenere-only modules into `app/algorithms/vigenere` (or a per-algorithm analysis folder), pass the copy and types in as props, and identify player panes by role rather than by fixed id.

### WR-20: The deploy job rebuilds the site instead of deploying the artifact the tests ran against

**File:** `.github/workflows/pages.yml:45-72` (rebuild at line 66)
**Issue:** The `test` job builds `build/client` and runs the Playwright suite on it. The `deploy` job runs `npm ci` and `npm run build` again before uploading. The deployed bytes are therefore not the ones that passed. This is a deploy workflow (trigger: push to `master`, environment `github-pages`, `deploy-pages`), so the build-once rule applies.

**Fix:** upload `build/client` from the `test` job with `actions/upload-artifact`, then in `deploy` download it and pass it to `upload-pages-artifact` without building.

### WR-21: The deploy job has no post-deploy health check and no rollback path

**File:** `.github/workflows/pages.yml:45-72`, `scripts/smoke-live.mjs:1-4`
**Issue:** `scripts/smoke-live.mjs` exists to check a live URL, but no workflow runs it. It runs only against the local artifact server in `e2e/smoke.spec.ts`. After `deploy-pages` a broken deploy stays live until someone notices, and the workflow has no way to redeploy the previous artifact.

**Fix:** add a step after `deploy-pages` that runs `node scripts/smoke-live.mjs "${{ steps.deployment.outputs.page_url }}"`, and add a `workflow_dispatch` path that redeploys the last known-good artifact.

### WR-22: Several tests would still pass with the feature broken

**File:** `tests/ui/page.test.tsx`, `tests/ui/attack-runner.test.tsx:109-128`, `tests/engine/examples.test.ts:36-42`, `e2e/smoke.spec.ts:11-26`, `scripts/smoke-live.mjs:36`
**Issue:** (a) No test shortens the text while the player is at a later step, so CR-01 passes the suite. (b) No test checks that an input change clears a finished attack, so CR-02 passes. (c) "a cancelled run keeps its partial count" renders `status: cancelled` with `result: null`, so WR-04 is invisible to it. (d) `examples.test.ts` checks the stored source record, not that it is shown (WR-18). (e) `smoke-live.mjs` hard-codes "42 pages in 10 families", so the live check fails on any catalogue change and does not check the new row.

**Fix:** add UI regression tests for (a) and (b) in the browser project and an e2e spec for the same flows; render a snapshot in the cancelled-run test; derive the expected counts from `app/catalogue/catalogue.json` in the smoke script.

### WR-23: Necessity: four of the shortcut selectors can never match

**File:** `app/ui/player/PlayerProvider.tsx:33-45`
**Category:** necessity
**Issue:** The guard keeps the player's shortcuts out of popup controls, but `[role="listbox"]`, `[role="option"]` and `[role="menu"]` cannot match here. The Select and Dialog popups render through portals outside `.player`, so their keydown events never reach the root listener (checked in Chromium: the speed listbox and its options have no `.player` ancestor). `[role="combobox"]` is redundant, because the Select trigger is a `button`, which the list already contains.
**Fix:** remove the four unreachable entries. Keep `button`, `input`, `select`, `textarea`, `a[href]`, `[role="slider"]` and `[role="grid"]`, since the slider thumb and the tabula grid sit inside the player.

### WR-24: Necessity: the worker's undefined-factory branch cannot run

**File:** `app/workers/attack.worker.ts:61-70`
**Category:** necessity
**Issue:** `Object.hasOwn(registry, message.attack)` already rejects unknown names, and every value in `registry` is a factory copied from an `attacks` object literal (`app/algorithms/vigenere/attacks/index.ts`) through `Object.assign` (lines 19-22). An own key therefore always holds a defined function. The `if (factory === undefined) return;` branch is unreachable, and if it were reached it would drop the job without replying.
**Fix:** replace the lookup with a typed `Map` or a helper that returns `AttackFactory | undefined` and handle the not-found case with the same error message as the `hasOwn` check, so there is one path and no silent return.

---

_Reviewed: 2026-12-22T22:08:41Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
