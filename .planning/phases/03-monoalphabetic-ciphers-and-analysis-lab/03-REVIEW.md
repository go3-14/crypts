---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
reviewed: 2026-12-25T00:00:00Z
depth: standard
files_reviewed: 111
files_reviewed_list:
  - app/engine/affine.ts
  - app/engine/monoalphabetic.ts
  - app/engine/substitution.ts
  - app/engine/substitution-search.ts
  - app/analysis/ngram.ts
  - app/analysis/frequency.ts
  - app/analysis/shiftRanking.ts
  - app/analysis/ioc.ts
  - app/analysis/candidates.ts
  - app/analysis/kasiski.ts
  - app/algorithms/affine/attacks/bruteForce.ts
  - app/algorithms/affine/attacks/index.ts
  - app/algorithms/affine/share.ts
  - app/algorithms/affine/ui/SolvePanel.tsx
  - app/algorithms/affine/page.tsx
  - app/algorithms/affine/trace.ts
  - app/algorithms/atbash/trace.ts
  - app/algorithms/caesar/keyRows.ts
  - app/algorithms/caesar/share.ts
  - app/algorithms/caesar/trace.ts
  - app/algorithms/substitution/quadgrams.ts
  - app/algorithms/substitution/attacks/search.worker.ts
  - app/algorithms/substitution/attacks/searchJob.ts
  - app/algorithms/substitution/searchRun.ts
  - app/algorithms/substitution/ui/useSearchRun.ts
  - app/algorithms/substitution/ui/SearchRunner.tsx
  - app/algorithms/substitution/ui/KeyComparison.tsx
  - app/algorithms/substitution/ui/ReplayPanel.tsx
  - app/algorithms/substitution/ui/HandBoard.tsx
  - app/algorithms/substitution/ui/ResultsPanel.tsx
  - app/algorithms/substitution/hand/board.ts
  - app/algorithms/substitution/hand/hints.ts
  - app/algorithms/substitution/hand/check.ts
  - app/algorithms/substitution/results.ts
  - app/algorithms/substitution/comparison.ts
  - app/algorithms/substitution/short-example.ts
  - app/algorithms/substitution/replay.ts
  - app/algorithms/substitution/share.ts
  - app/algorithms/substitution/page.tsx
  - app/algorithms/substitution/trace.ts
  - app/share/codec.ts
  - app/share/routerState.ts
  - app/share/cipherPages.ts
  - app/share/OpenInLab.tsx
  - app/lab/model.ts
  - app/lab/LabPage.tsx
  - app/lab/reference.ts
  - app/lab/sections/MeasureSection.tsx
  - app/lab/sections/AutocorrelationSection.tsx
  - app/routes/lab.tsx
  - app/ui/attacks/AttackMap.tsx
  - app/ui/attacks/AttackIndex.tsx
  - app/algorithms/caesar/ui/ShiftWheel.tsx
  - app/algorithms/caesar/leak/CaesarLeak.tsx
  - app/algorithms/caesar/practice.ts
  - app/algorithms/caesar/reliability.ts
  - app/algorithms/caesar/attack-map.ts
  - app/algorithms/caesar/manifest.ts
  - app/algorithms/caesar/examples.ts
  - app/algorithms/caesar/trace.ts
  - app/algorithms/caesar/ui/CaesarKeyArea.tsx
  - app/attacks/reliabilityLookup.ts
  - app/algorithms/affine/ui/MappingPicture.tsx
  - app/algorithms/affine/ui/AffineKeyArea.tsx
  - app/algorithms/affine/ui/KeySearch.tsx
  - app/algorithms/affine/attack-map.ts
  - app/algorithms/affine/reliability.ts
  - app/algorithms/affine/examples.ts
  - app/algorithms/affine/manifest.ts
  - app/algorithms/affine/practice.ts
  - app/algorithms/affine/trace.ts
  - app/algorithms/affine/listing.ts
  - app/algorithms/affine/leak/AffineLeak.tsx
  - app/algorithms/substitution/ui/HandBoard.tsx
  - app/algorithms/substitution/ui/ReplayPanel.tsx
  - app/algorithms/substitution/ui/ScoreCurve.tsx
  - app/algorithms/substitution/ui/ResultsPanel.tsx
  - app/algorithms/substitution/ui/KeyComparison.tsx
  - app/algorithms/substitution/reliability.ts
  - app/algorithms/substitution/trace.ts
  - app/algorithms/substitution/manifest.ts
  - app/algorithms/substitution/examples.ts
  - app/algorithms/substitution/practice.ts
  - app/algorithms/substitution/attack-map.ts
  - app/algorithms/atbash/attack-map.ts
  - app/algorithms/atbash/manifest.ts
  - app/algorithms/atbash/examples.ts
  - app/algorithms/atbash/listing.ts
  - app/lab/sections/DigramSection.tsx
  - app/lab/sections/RepeatSection.tsx
  - app/lab/sections/LetterSection.tsx
  - app/lab/sections/MeasureSection.tsx
  - app/lab/sections/HeatmapSection.tsx
  - app/lab/sections/TextAlternatives.tsx
  - app/lab/LabSectionNav.tsx
  - app/ui/analysis/IocChart.tsx
  - app/ui/analysis/Heatmap26.tsx
  - app/ui/SiteLinks.tsx
  - app/ui/theme.ts
  - app/root.tsx
  - app/algorithms/aes/attack-map.ts
  - app/algorithms/vigenere/attack-map.ts
  - scripts/postbuild.mjs
  - scripts/measure-common.mjs
  - scripts/measure-caesar.mjs
  - scripts/measure-affine.mjs
  - scripts/measure-substitution.mjs
  - scripts/gen-quadgram-table.mjs
  - scripts/gen-english-reference.mjs
  - react-router.config.ts
  - playwright.config.ts
findings:
  critical: 2
  warning: 8
  info: 10
  total: 20
  necessity: 1
status: issues_found
---

# Phase 3: Code Review Report

**Reviewed:** 2026-12-25T00:00:00Z
**Depth:** standard
**Files Reviewed:** 52 read in depth (of 131 changed source files in scope; the other 79 were pattern-scanned only, see Summary)
**Status:** issues_found

## Summary

The engine layer is sound. The affine and Caesar maths, the substitution hill climb (swap, undo, lock handling and key/map convention), the restart seeding, the quadgram scorer, the index of coincidence, autocorrelation, the Kasiski seeding, the hand board, the share codec and the router-state hand-off were all traced through their edge cases and hold up. Probes were run against the real engine and the committed quadgram table (see Verification below). The D-11 short example behaves as the context requires, and the replay and all four cipher trace builders pass the trace invariant checker and agree with the engines on the displayed text.

The main defect is a teaching claim, not a computation: the two-pair solve panel tells learners something the solver itself contradicts. Two further copy and contract issues sit in the search comparison. None of the findings is a security issue. No text or key is written to a URL query, a request, or a console call in the reviewed code. The share links and the lab hand-off validate their input before use.

Scope note: the scratchpad list was absent when the review started and then appeared (131 paths). The review read 52 of those files in depth. The UI components not listed above (for example the ShiftWheel, MappingPicture, KeySearch and HandBoard keyboard path beyond the guess handler, and the attack runner and worker hook) were only pattern-scanned, so the accessibility items in the brief were not fully covered.

Second pass (added after the first report). Fifty-nine more in-scope files were read in depth: the Caesar, affine and substitution components named in the second brief, the manifests, examples, practice texts and attack maps, the lab sections, the attack index, the site links, the theme and root layout, the postbuild step, the measurement and generator scripts, and the two Playwright and React Router configs. Every learner-facing number and claim on those pages was checked against the engine, the committed data or the trace checker. The new findings are CR-02, WR-04 to WR-08 and IN-04 to IN-10. Probes for this pass: the Caesar practice seed draws shift 11 and ranks it first, the affine practice key (11, 5) ranks first and is not a pure shift, the working examples have 300 letters, the substitution practice has 400 letters with J, X and Z absent, and the too-short example has 40 letters. A key that differs from the learner's only on letters that do not occur gets "The search found your key" in one block and "24 of 26 letters matching" in the table of the same panel (WR-06).

Not read in depth in either pass: the Vigenere and AES page bodies, KasiskiTable, LetterBars, ColumnHistograms, RankedTable, AttackRunner, the AttackMap table body, BreakSource, KeyboardMap, Player and Transport, ReplaceDialog, the affine and substitution page bodies, and ThemeSwitch (outside the scope list). Nothing was run in a browser or with a screen reader, so WR-07 and WR-08 rest on code reading and are marked as such.

## Verification

Probes were bundled with rolldown from `/tmp/claude-1000/s/499901115786/scratchpad/review/` and run under Node 26 against the real modules. Results:

- Affine solve: `solveFromPairs("C","B","A","Z")` returns `one`, key `a = 1, b = 25`, `rejectedCount` 1. Across all ordered letter pairs whose plaintext difference shares a factor with 26, 97,344 of 228,488 give exactly one key.
- D-11 short example: over 60 seeds with 20 restarts each, the search's best key beat the true key's score in 60 of 60 runs and found the true key in 0. The comparison copy for this case is correct.
- Replay: `buildReplay` on a practice restart produces 66 steps with no `traceViolations`. `scoredPrefix` keeps exactly 400 letters and agrees with `prepareText`.
- Traces: Caesar, affine, Atbash and substitution traces, in both modes, for empty, ASCII, accented, `ß`, ligature and astral-plane input, report no invariant violations, and their final output equals the engine on the displayed prefix.
- Locks: a lock of E to T held in 5 of 5 restarts. A set of 25 locks gives `noClimb` with one free letter and no swaps. A duplicate plain-letter lock is refused with `SubstitutionKeyError`.
- Codec: a 1 MB zero-filled payload is refused with `too-large` and a 1,379 character fragment, so the inflate cap holds.

---

## Critical Issues

### CR-01: The affine solve explains the factor rule with a false claim

**File:** `app/algorithms/affine/ui/SolvePanel.tsx:31-32` and `app/algorithms/affine/ui/SolvePanel.tsx:84-87`
**Issue:** Two sentences shown on every affine solve panel state the rule incorrectly. `FACTOR_NOTE` says "A difference that shares a factor with 26 has zero or several solutions." The body says "The difference of the two plaintext letters must have no common factor with 26 for a single answer." The engine contradicts both. For `p1 = C, c1 = B, p2 = A, c2 = Z` the difference is 2 and the cipher difference is 2. `solveFromPairs` returns `outcome: "one"` with the key `a = 1, b = 25`, and it rejects `a = 14` because that value shares a factor with 26. Of all letter-pair combinations with a non-invertible plaintext difference, 97,344 of 228,488 give exactly one key. So a single answer does not require an invertible difference, and "zero or several" is not the only outcome. The solver output on the same panel ("One key fits both pairs") contradicts the note the learner reads just above it. The project constraint is that a claim shown to a learner must be supported by the code.
**Fix:** Replace both sentences with copy the engine supports. For example:
```tsx
const FACTOR_NOTE =
  "If the plaintext difference shares a factor with 26, some values of a are refused, and the pairs may have no key, one key or several keys. Values of a that share a factor with 26 are never keys.";
// and in the body:
// "A difference with no common factor with 26 gives at most one key. Otherwise the pairs can fit zero, one or several keys."
```
Add a unit test that pins `solveFromPairs("C","B","A","Z")` to `one` so the copy and the engine cannot drift apart again.

---

### CR-02: The same false factor rule appears in the affine attack map, which the attack index also shows

**File:** `app/algorithms/affine/attack-map.ts:44-46`
**Issue:** The known-plaintext row's `exploits` text says "A difference that shares a factor with 26 gives no solution or several, and only a valid a makes a key." That is the rule CR-01 corrects in the panel. It is shown on the affine page and in the index at `/attacks`, under "Known plaintext". The engine gives exactly one key for such differences in 97,344 of the 228,488 letter-pair cases where the difference shares a factor with 26 (for example C to B and A to Z gives a = 1, b = 25). The CR-01 fix changes only the panel copy, so this sentence stays false after that fix.
**Fix:**
```ts
exploits:
  "Two equations in a and b, solved mod 26. The pairs can fit no key, one key or several keys. A multiplier that shares a factor with 26 is never a key, even when it fits the pairs.",
```
Pin the same example in a test as CR-01 asks, and include the attack-map row in that test, so the map and the engine stay in step.

---

## Warnings

### WR-01: The "wrong key scores higher" copy says "a text this short" whatever the length

**File:** `app/algorithms/substitution/comparison.ts:59-62`
**Issue:** The `wrong-key-higher` branch always returns "The score prefers the wrong key for a text this short, so more restarts cannot fix this. Try a longer text." The function takes no length argument, so the claim is not conditioned on the text. I confirmed the copy is unconditional: `keyComparison` on a 1,200-letter text, with a search score above the key score, returns the "this short" sentence and "Try a longer text", although the search scores only the first 400 letters and a longer text does not change that. I did not confirm that a text over 400 letters can actually reach this branch, so the reachability is unconfirmed. The copy is still unconditional, and it would mislead a learner who has already pasted a long text.
**Fix:** Pass the scored and total letter counts from the caller (`prepared.totalLetters`, `prepared.scoredLetters`, both already on the search result) and choose copy from them:
```ts
export function keyComparison(
  cipher: string,
  searchKey: string,
  searchScore: number,
  keyUsed: string,
  keyScore: number,
  totalLetters: number,
  scoredLetters: number,
): KeyComparison {
  // ...
  const short = totalLetters <= scoredLetters; // every letter was scored
  lines: [
    `The search found a key that scores ${s1}. Your key scores ${s2}.`,
    short
      ? "The score prefers the wrong key for a text this short, so more restarts cannot fix this. Try a longer text."
      : "The score prefers the wrong key for the first letters of this text, so more restarts cannot fix this.",
  ]
```
Update the call site in `ResultsPanel.tsx` (around line 131) to pass the two counts from `run.finished`.

### WR-02: `compareKey` is echoed unnormalised, so a lowercase key silently hides the comparison

**File:** `app/algorithms/substitution/attacks/searchJob.ts:142-145` (gate at `app/algorithms/substitution/ui/ResultsPanel.tsx:129`)
**Issue:** `validateKey` accepts lowercase letters and returns the folded key in `check.key`. `runSearchJob` tests `validateKey(params.compareKey).valid` but then sends the raw `params.compareKey` back as `done.compareKey`. I ran `runSearchJob` with `compareKey` set to the lowercase practice key. The `done` message carried `compareKey = "jhnlkarbdtvowxyfsegcumipqz"`, and `compareScore` was computed correctly. `ResultsPanel` gates the comparison on `run.finished.compareKey === keyUsed`, where `keyUsed` is uppercase, so the comparison block is dropped with no message. The page currently always sends the uppercase `validKey`, so this is latent and not reachable from the UI today. It is still a contract break in the worker message.
**Fix:**
```ts
const compareKey =
  params.compareKey !== undefined && validateKey(params.compareKey).valid
    ? validateKey(params.compareKey).key   // canonical capitals, as the engine uses
    : null;
```
Add a test that a lowercase `compareKey` produces a `done` message whose `compareKey` equals the uppercase key.

### WR-03: Necessity: the distinct-letter guard in `buildReplay` cannot fire

**File:** `app/algorithms/substitution/replay.ts:225-229`
**Category:** necessity
**Issue:** `buildReplay` throws a `RangeError` when a logged swap has `a < 0`, `b < 0` or `a === b`. The guarded state cannot occur for swaps the engine logs. `hillClimb` picks two distinct indices into the `free` array (`ia` is drawn uniformly, then `ib` is drawn from the other `free.length - 1` indices with `if (ib >= ia) ib++`, `substitution-search.ts:328-332`). `free` holds distinct cipher letters, so `a !== b` by construction. The engine only writes `AcceptedSwap` values that come from those two letters, and the swap letters are always A to Z strings produced by `letterAt`. The check defends against nothing the stack can produce. It is removable, or it can be an `assert` that documents the invariant. The divergence checks further down (`replay key diverges`, `replay text diverges`) are deliberate self-checks and are not part of this finding.
**Fix:** Remove the guard, or reduce it to a comment that records the invariant, for example "Swaps come from hillClimb, which always picks two distinct free letters."

### WR-04: The affine score note says log10, but the bigram score is a natural logarithm

**File:** `app/algorithms/affine/ui/KeySearch.tsx:26-27` (note); `app/analysis/bigram.ts:22` (`Math.log`)
**Issue:** `SCORE_NOTE` says "Average log10 probability of each letter pair in the decrypted text." The affine table is built from `scoreKey`, which sums `logProbability`, and `logProbability` is `Math.log((count + 1) / (rowTotal + 26))`, the natural logarithm. The values a learner sees are natural-log means. The practice text's top key (a = 11, b = 5) shows -2.451, which is the ln value, so a learner who checks it with log10 gets a different number. The substitution page uses log10 for quadgrams, which is correct there, so the same word now names two bases. The ranking order is unchanged, because a change of base is monotone.
**Fix:** Change the note to the truth:
```tsx
const SCORE_NOTE =
  "Average natural log (ln) probability of each letter pair in the decrypted text. Higher (closer to 0) reads more like English. Scores compare keys for the same text only.";
```
Check any other page copy that calls the bigram score log10 (none was found in the Vigenere, affine or lab copy).

### WR-05: The give-up confirmation says the break ends, and the code does not end it

**File:** `app/algorithms/affine/ui/KeySearch.tsx:257` (and `260-263`); `app/algorithms/substitution/ui/ResultsPanel.tsx:334` (and the confirm handler beneath it)
**Issue:** Both dialogs say "This ends the break for this text." Confirming only sets `givenUp`, which shows the key. The search, the ranking, the hand board and the Run and Replay controls all stay usable afterwards, so the break does not end. A learner who reads the sentence is told something the page does not do.
**Fix:** Say what the confirmation does, on both pages, for example: "The practice key will be shown. You can keep trying the break afterwards."

### WR-06: The results panel gives two different answers for the same run

**File:** `app/algorithms/substitution/ui/ResultsPanel.tsx:103-106` (exact match) and `:107-118` (closest candidate); `app/algorithms/substitution/comparison.ts:41-52` (same-text test)
**Issue:** `matchedRank` marks a row only when `row.key === keyUsed`, which is exact key equality. `keyComparison` decides "the same result" by comparing the decrypted text. A key that differs from the learner's only for letters that do not occur in the text is therefore reported as "The search found your key." in the comparison block, while the table marks no row as the match and the closest-candidate line reads "rank 1, with 24 of 26 letters matching your key". I confirmed the comparison half with a probe: the practice ciphertext, with the practice key where the plain letters J and X are swapped (neither occurs in the text), returns `found-key-used` with the note that the keys differ only for absent letters, and `matchingLetters` returns 24. Absent letters are placed by the random start key and a climb never moves them, so exact equality holds only by chance (in the practice run, 2 of the 10 restarts with the same text matched exactly).
**Fix:** Use one definition of "same result" in both places. Mark the row whose decrypted text equals the learner's decrypted text, and build the closest-candidate line only from rows that do not give that text:
```ts
const usedText = keyUsed === null ? null : decryptSubstitution(breakText, keyUsed);
const matchedRank =
  usedText === null
    ? null
    : (ranked.find((row) => row.preview === usedText)?.rank ?? null);
```
Add a test with a key that differs only on absent letters, and check that the table, the closest line and the comparison agree.

### WR-07: Hand-board refusals are not announced to screen readers

**File:** `app/algorithms/substitution/ui/HandBoard.tsx:196-206`
**Issue:** When a guess is refused (a locked row, or a letter already guessed for another row), the reason is rendered in a plain `<p>` under the field. The field has `aria-invalid` and `aria-describedby`, but those are read when the field gains focus, not when the text appears. The reason paragraph has no `role="status"` or `aria-live`, so a learner who types a duplicate letter and keeps typing may hear nothing. This is the gap the brief's hand-board accessibility check asked about. Not tested with a screen reader.
**Fix:** Make the reason a live region and keep it mounted, for example `<p id={errorId} role="status" className="hand-board__error">`. Alternatively render one shared polite region for the row message.

### WR-08: "Clear the text" does not survive a reload when the text was handed over from another page

**File:** `app/lab/LabPage.tsx:92` and `:106-116` (reads `location.state` on every mount); clear dialog copy at `:44`
**Issue:** The hand-off text is read from `location.state` in an effect on every mount. React Router keeps that state in `window.history.state` for the history entry, and the browser keeps it across a reload. After "Clear the text", a reload mounts LabPage again, reads the same state and restores the cleared text. The dialog says "It is not saved anywhere, so it cannot be recovered." (line 44), and the reload contradicts it. Reasoned from the code and the standard history behaviour; not run in a browser.
**Fix:** Consume the hand-off once. After it is read, replace the entry's state, for example in the effect with `navigate("/lab", { replace: true, state: null })`, and also clear it when the learner confirms the clear. If the state cannot be cleared, change the dialog so it does not say the text cannot be recovered.

---

## Info

### IN-01: Digram and pair counts cross removed spaces, and the hand-board copy does not say so

**File:** `app/algorithms/substitution/hand/hints.ts:64-80` (count from `app/analysis/ngram.ts:51-69`)
**Issue:** `digramCounts` counts pairs over the letters only, so "THE CAT" contributes the pair `EC`. The count is consistent with the reference table, which is built the same way. The hand board, though, reads "Most common pairs in your text: EC (3 times)" and presents it as a pair in the text. A learner comparing that list with the English pairs line may read a cross-word artefact as a real digram. The only statement of the rule is in a code comment.
**Fix:** Either count only pairs inside words, or add the rule to the on-screen line, for example "Pairs are counted across removed spaces and punctuation, as in the English table."

### IN-02: The lab shows the example for one commit before the hand-off text

**File:** `app/lab/LabPage.tsx:95-116`
**Issue:** `text` starts as the Vigenère example, and the router-state hand-off is applied in a `useEffect`. The learner first sees the example text, its source note and the "Letters analysed" count, then the handed-over text replaces them. The label "Ciphertext from the ... page" also appears one commit late. The final state is correct, so this is a flash rather than a wrong result.
**Fix:** Initialise the state from `parseLabHandoff(location.state)` in a lazy `useState` initialiser, if the page can be rendered on the client only for this route, or keep the effect and accept the flash.

### IN-03: The comment on the hand-off overstates privacy

**File:** `app/share/OpenInLab.tsx:6-7` and `app/share/routerState.ts:3-5`
**Issue:** The comments say the text is never placed "in any storage". React Router writes navigation state into `window.history.state`, which the browser keeps with the history entry, including across a reload. The text is not sent over the network and is not in the address, so the user-facing copy ("It stays in this browser and is not in the address") is accurate. Only the code comment is too strong.
**Fix:** Change the comment to "never in the address, the query string, a request or localStorage. It lives in the browser's history state for this entry."

### IN-04: The lab's digram copy does not say that pairs join across word breaks

**File:** `app/lab/sections/DigramSection.tsx:8-10`
**Issue:** "Counts ignore spaces and punctuation" is true, but it hides the consequence: the pair at a word break (for example `EC` in "THE CAT") is counted. The heatmap section says so ("so a pair can span a word break"), and this table does not. A learner can take a cross-word pair for a pair inside a word.
**Fix:** Add to the paragraph: "A pair can span a word break, because only the letters are counted."

### IN-05: The English index of coincidence reference (0.0667) differs from the measured English books in the same data (0.0653)

**File:** `app/lab/sections/MeasureSection.tsx:42`; `app/analysis/english.ts:13`; `app/analysis/data/english-reference.json` (`moby-dick` ioc 0.065264, `pride-and-prejudice` ioc 0.065385)
**Issue:** The sentence reads "English 0.0667, a reference value used on every page." The value is a typed, labelled reference, so it is not hidden. But the measured English texts the page uses for entropy and autocorrelation give 0.0653 and 0.0654, and the page never says they differ. The learner sees two English values with no explanation.
**Fix:** Name the source of 0.0667 (a published value) and state the measured values next to it, for example: "English 0.0667, a published reference value. Measured on the two English books: 0.0653 and 0.0654."

### IN-06: The bigram table has a hard-coded retrieval date and no sha256

**File:** `scripts/gen-bigram-table.mjs:58` (`retrieved: "2026-12-23"`); `app/analysis/data/english-bigrams.json` (source record); `scripts/measure-substitution.mjs:56` (`retrieved: "2026-12-24"` in `SOURCE`)
**Issue:** D-19 requires the table to carry its source record. The bigram generator writes a constant date, takes no date argument, and records no sha256, while the quadgram and English reference generators take the date and record a sha256. The bigram date (2026-12-23) differs from the quadgram date (2026-12-24) for the same book, and the measurement script hard-codes its own date rather than using `--date`. The bigram table cannot be checked against its source the way the others can. (`scripts/gen-bigram-table.mjs` is outside the scope list and is cited because it produces an in-scope table.)
**Fix:** Take the retrieval date as an argument, record the sha256 of the source file, regenerate `english-bigrams.json`, and take the date in `measure-substitution.mjs` from `--date`.

### IN-07: The working example ends in the middle of a word

**File:** `app/algorithms/caesar/examples.ts:29`; `app/algorithms/substitution/examples.ts:40`
**Issue:** The passage ends "...some one or other of their daughte". It is cut to 300 letters, as the source note says (I counted 300), but the cut is mid-word, and the learner reads it on the page and in the step player.
**Fix:** Cut at the end of a word, as the practice texts do (`cutAtLetters`), and keep the note's letter count accurate, or drop the final fragment.

### IN-08: The address-cleaning script strips any suffix ending in ".html", not only page names

**File:** `app/ui/theme.ts:44`
**Issue:** The pattern `/(index)?\.html$/` matches any path ending in ".html". "/foo-index.html" becomes "/foo-", and "/ciphers/fooindex.html" becomes "/ciphers/foo". No current route ends this way, so the site is unaffected today, but a future page with such a name would be silently moved.
**Fix:** Anchor the strip to a path boundary, for example `p.replace(/\/index\.html$/, "/").replace(/\.html$/, "")`, so only "/index.html" and a final ".html" are removed.

### IN-09: The score curve measures its width once, at mount, and does not re-measure when the frame appears

**File:** `app/algorithms/substitution/ui/ScoreCurve.tsx:37-55` (`useBoxWidth` with `[]` deps) and `:61-67` (empty return before the frame)
**Issue:** The width effect runs once. If the component mounts with no points, it returns the empty copy before the frame is rendered, so the ref is null when the effect runs and the observer is never attached. The curve would then use the 640 px fallback on a narrow screen. The results panel only mounts the component when a curve exists, so this is latent today.
**Fix:** Re-run the effect when the frame appears (add a dependency on whether there are points), or attach the observer through a callback ref on the frame element.

### IN-10: The hand board counts a row locked with no guess as "locked"

**File:** `app/algorithms/substitution/hand/board.ts:96-101` (`toggleLock` accepts a row with no guess), `:133-141` (`boardCounts`); `app/algorithms/substitution/page.tsx:249-256` (`locksOf` skips rows with no guess)
**Issue:** A row can be locked without a guess. The board then reports it ("1 locked", and a "Locked" tag above the plaintext), but the search drops it, because `locksOf` skips rows with no guess. The search copy "Your locked guesses stay fixed" is true, but the count describes more than the search uses.
**Fix:** Refuse a lock on a row with no guess in `applyHandBoardAction` (the Enter key already requires a guess), or count only guessed locks in `boardCounts`.

---

_Reviewed: 2026-12-25T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
