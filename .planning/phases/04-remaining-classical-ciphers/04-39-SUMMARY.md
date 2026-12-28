---
phase: 04-remaining-classical-ciphers
plan: 39
subsystem: ui
status: complete
tags: [autokey, page, input-panel, share, break-source, give-up, decrypt]
requires:
  - 04-08 (Autokey foundation: trace, share builder, manifest, examples)
  - 04-09 (Autokey engine and practice module)
  - 04-18 (reliability table and examples)
  - 04-26 (key stream picture and leak charts)
  - 04-27 (break panels: primer climb, probable word, per-chain)
provides:
  - app/algorithms/autokey/page.tsx (default export AutokeyPage)
  - Autokey Decrypt trace (app/algorithms/autokey/decrypt-trace.ts)
  - Autokey share restore (applyAutokeyPayload in app/algorithms/autokey/share.ts)
  - Autokey attack map export (AUTOKEY_ATTACK_MAP)
affects:
  - Plan 04-46 (publish): flips the Autokey catalogue entry to available and runs the pre-render build
key-files:
  created:
    - app/algorithms/autokey/page.tsx
    - app/algorithms/autokey/page.css
    - app/algorithms/autokey/attack-map.ts
    - app/algorithms/autokey/decrypt-trace.ts
    - app/algorithms/autokey/ui/AutokeyKeyArea.tsx
    - tests/ui/autokey-page.test.tsx
    - tests/engine/autokey-decrypt-trace.test.ts
    - tests/engine/autokey-share-restore.test.ts
  modified:
    - app/algorithms/autokey/share.ts
    - app/algorithms/autokey/ui/breaks/PrimerClimbPanel.tsx
decisions:
  - The Decrypt trace is a separate module, so the Encrypt trace and its tests stay unchanged.
  - Copy link keeps field i as the ciphertext in Encrypt mode, as the 04-08 foundation test pins. A restore recovers the typed plaintext by decrypting i with the primer.
  - The practice primer reaches the primer climb panel only while the break reads the practice ciphertext. The panel renders it only after a matching check or a confirmed give-up.
  - The primer check in the climb panel is hidden when the break reads the learner's own ciphertext, because there is no hidden primer to check against.
metrics:
  tasks: 3
  files_changed: 10
  tests_added: 14
completed: 2026-12-28
actuals:
  tokens: 15679
  tasks: 3
  commits: 1
---

# Phase 4 Plan 39: Autokey page Summary

The Autokey page (/ciphers/autokey) now composes the four sections with the affine frame: the primer key area, the step player with the key stream picture, the leak charts, and the three breaks with the practice ciphertext, a give-up control and the attack map.

## What was built

- **Frame and sections.** Overview (summary, facts, two collapsed notes), How it works, What it leaks and How it breaks, in that order, with the section navigation. The header and the route body come from the cipher route, as on the other pages.
- **Primer field.** One field labelled "Primer", default LEMON. An invalid primer shows its error or empty copy, and the output stays on the last valid primer.
- **Input panel.** Mode toggle, example select (working example and the 50-letter too-short example), reset with confirmation, Open in the lab, Copy link. Each example shows its source line.
- **Decrypt mode.** A decrypt trace recovers each letter, and each recovered letter joins the key k places later. The output matches the encrypt trace in tests, including the practice passage with its hidden primer.
- **Share.** The link carries the autokey value, the ciphertext in i and the primer in k. Opening a link restores the mode, the text (recovered from the ciphertext in Encrypt mode), the primer and the step.
- **How it breaks.** Intro, attack map with anchors, BreakSource (practice by default), the practice source line "Pride and Prejudice, chapter 59, Project Gutenberg eBook 1342. The primer is not shown.", the three panels from 04-27, and a give-up control with the "Show the practice key?" dialog. The primer is shown only after a confirmed give-up.
- **Clearing rule.** A change to the text, primer, mode or break source clears any reveal and remounts the break panels, so checks and results clear.

## Verification

| Check | Command | Exit |
| --- | --- | --- |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 (warnings only, listed under Known gaps) |
| Format | `npm run format:check` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (89 files, 1363 tests) |
| Decrypt trace, share restore, foundation, trace | `npx vitest run --project engine tests/engine/autokey-*` | 0 (36 tests) |
| Autokey page UI | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/autokey-page.test.tsx` | 0 (10 tests) |
| Autokey break UI (regression after the panel change) | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/autokey-breaks.test.tsx` | 0 (17 tests) |

Screenshots: the page was rendered in a temporary browser test at 1280 and 320 pixels, in light and dark, at step 0, a middle step (after 150 steps) and the last step. The shots were looked at. Two findings:

- At 320 pixels the key stream rows scroll inside their own box, and the page itself has no horizontal scroll.
- The first dark pass rendered on white because the test had not loaded the app's base and token styles. It was re-run with those styles, and the dark desktop shot then rendered correctly.

The temporary test file and its output were deleted from the worktree. The screenshots were copied out of the worktree and are not part of this commit.

## Deviations from Plan

**1. [Rule 2 - Missing critical functionality] Decrypt trace added**
- **Found during:** Task 1
- **Issue:** The Autokey trace only encrypts, but the plan's Mode toggle and the 04-26 decrypt line need Decrypt mode.
- **Fix:** Added `app/algorithms/autokey/decrypt-trace.ts`, which uses the same envelope and step ids (`dec/start`, `dec/c<n>`), with a test that the output equals the plaintext.
- **Files:** decrypt-trace.ts, tests/engine/autokey-decrypt-trace.test.ts
- **Commit:** this plan's feat commit

**2. [Rule 2 - Missing critical functionality] Share restore added**
- **Found during:** Task 2
- **Issue:** The 04-08 share builder had no reader, so a copied link could not be opened.
- **Fix:** Added `applyAutokeyPayload` in share.ts. It refuses another cipher with its own reason and refuses an unreadable primer. The builder's field contract (ciphertext in i) is unchanged.
- **Files:** share.ts, tests/engine/autokey-share-restore.test.ts

**3. [Rule 2 - Missing critical functionality] Primer check hidden for own ciphertext**
- **Found during:** Task 2
- **Issue:** The climb panel's check needs a practice primer. For the learner's own ciphertext there is none, and the check copy would wrongly say "not the practice primer".
- **Fix:** `practicePrimer` is now `string | null`. The check is rendered only when it is not null.
- **Files:** PrimerClimbPanel.tsx

**4. Copy and layout decisions**
- The header's second line is "Letter {n} of {total} in the listing", following the UI-SPEC pattern.
- The give-up reveal line is "The practice primer is SISTER." and is shown only after the dialog is confirmed.
- The practice ciphertext is chosen through BreakSource, as the plan's How it breaks item describes. It is not an Example Select option, so the Example Select lists the two text examples only.

## Known gaps

- **The route is not yet live.** The Autokey catalogue entry is `available: false`, so /ciphers/autokey still shows the planned page. The page was checked through a component test, not a built site. Plan 04-46 flips the flag and runs the pre-render build. I did not run `npm run build` in this plan.
- **Open in the lab carries the ciphertext only.** The lab cannot decrypt without the primer. This needs a decision in the lab plan, and I did not change the lab.
- **Lint warnings in other files.** `AutokeyLeak.tsx` has an unused `lettersOf` import from 04-26. The `KeyStreamPicture.tsx` role and the 04-27 break test file have warnings. These are outside this plan's files. The page's scroll effect uses the same set-state-in-effect pattern as the affine page, and the linter flags it as a warning.
- **Copy under review.** The helper "Letter n of total in the listing", the reveal line, the own-ciphertext note and the input-break note are new copy and need a copy review.

## Self-Check: PASSED

- Files created and modified exist, as listed under key-files.
- Commit: the feat(04-39) commit made after this file was written.

## After review

Review findings on the Autokey page, fixed in one commit. Each finding has a test or a checked screenshot.

1. **Leak chart counted spaces.** `meanIocByLength` now keeps only the letters A to Z (test: same scores with and without spaces and punctuation). The leak panels pass letters only, for the scores and the repeats (`leak/leakPanels.ts`). The Vigenère panel peaks at 5, 10, 15 and 20, with suggested length 5 (test in `tests/engine/autokey-leak-panels.test.ts`). The leak sentences match the new numbers.
2. **Three tapes replaced by one picture.** The key stream picture shows Plaintext, Key and Ciphertext in the same columns, with a window of 15 letters (8 at phone width) that follows the step. The current column is outlined, and one link line runs from plaintext i-k to key i, in the gap between rows, for the current step only. Primer cells are dashed and copied cells are solid and shaded. The player gets no tape window. Tests in `tests/ui/autokey-visuals.test.tsx`.
3. **Cards.** Probable word and per-chain now use the same `attack-runner` card as the primer climb, each with one `h2` title. The per-chain panel no longer shows its name twice (test in `tests/ui/autokey-breaks.test.tsx`).
4. **Word check button.** It keeps its own width (`align-self: flex-start`, because the card is a flex column).
5. **Band words.** "Usually works.", "Marginal." and "Often fails." are their own sentences.
6. **Default length 5.** In the primer climb, the probable word and the per-chain test. The word check now says "so the word does not fit a primer of 5 letters."
7. **Unmeasured lengths.** `nearestMeasuredCopy` in `reliability.ts` names the nearest measured lengths from the committed file, e.g. "Not measured for a primer of 6 letters. At 200 letters, 5 letters worked in 19 of 20 runs and 7 letters in 15 of 20."
8. **Text sizes.** Explanations and limits are Body (16px), helpers stay Label (13px), and the preview is mono 16px.
9. **Per-chain preview.** The 32-letter preview is shown after the result, followed by "Check the preview. A wrong letter spoils every fifth letter after it." The ordinal comes from the real primer length.

UI-SPEC section 1 is updated to match (row order, default length, copy, band sentences, preview sentence). `meanIocByLength` now uppercases its input before counting, so lowercase letters count as well; every caller passes letters.

## After review (part B)

Review part B findings on the Autokey page, and the earlier wip work on it, closed in one commit.

1. **Length-1 spoil copy (B-01).** With a primer of 1 letter, the preview sentence reads "A wrong letter spoils every letter after it." (it spoils every later letter, not only the next). Test in `tests/ui/autokey-breaks.test.tsx`; UI-SPEC section 1 updated.
2. **Probable word helper (B-02).** The default word stays. The helper now says the default word is chosen to work on this passage, and it no longer calls the word a reasonable first guess. Test in `tests/ui/autokey-breaks.test.tsx`; UI-SPEC section 1 updated.
3. **Key stream colours (review fix 7).** Plaintext cells use the plaintext role, key cells the key role, ciphertext cells the ciphertext role, with the same row markers as the other tapes. Primer and copied cells still differ by more than colour. Checked in the 1280 dark screenshot of the built page and in `tests/ui/autokey-visuals.test.tsx`.
4. **Reliability notes inside their cards (review fix 8).** "Per-chain chi-squared" and "Primer hill climb" carry their reliability note inside the card, above the button, as "Probable word" does. Checked in the built page.
5. **Word check at length 5 (review fix 9).** The check for a wrong length says "the word does not fit a primer of 5 letters", tested in `tests/ui/autokey-breaks.test.tsx`.
