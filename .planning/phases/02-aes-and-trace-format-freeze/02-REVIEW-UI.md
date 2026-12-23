# Phase 02: UI review, findings and fixes

This file records each finding of the phase 02 UI review, its severity, and what was done or why it was left.
Base for the fixes: `cea72f4`. Fixes are on the worktree branch, one commit per finding. Nothing is pushed or merged.

Severity: C is critical (the page teaches something false), W is a warning (a rule, a control or a claim does not hold), I is an improvement.

## Findings

| ID | Severity | Finding | Status | Commit | Proof |
|----|----------|---------|--------|--------|-------|
| C-1 | C | In Decrypt the flip, the sums and the side-channel views treated the ciphertext in the field as a plaintext and encrypted it or read it. The views taught the wrong thing. | Fixed | `19658c7` | `tests/ui/aes/decryptAnalysis.test.tsx` (3 key sizes; fails on the old page); `tests/ui/aes/avalanche.test.tsx`, `tests/ui/aes/attacks.test.tsx` (copy) |
| W-1 | W | The same analysis of the page block, and the word "Input" for the flip target, which meant the plaintext. | Fixed with C-1 | `19658c7` | as C-1. The flip toggle now reads Plaintext, and the announcement reads "Flipped plaintext bit N" |
| W-2 | W | Shift with the arrows moved 16 steps on the AES player, but the key map says next and previous round. The key schedule player had no segment jump. | Fixed | `7e2ebd8` | `tests/engine/player-reducer.test.ts` (segment jumps, both ends, zero-length round key); `tests/ui/player-keys.test.tsx` (AES trace, round key trace; both fail on the old player); `tests/ui/vigenere-regression.test.tsx` (desktop tape line is 16 characters); e2e `Shift with the Right arrow from a focused transport button moves one round` (fails on the old build) |
| W-2b | W | The Vigenère key map listed "Enter on a tape cell", which was never implemented (tape cells take pointer clicks only). | Removed from the map | `7e2ebd8` | `tests/ui/vigenere-regression.test.tsx`, guard (c) now pins the list without that row |
| W-3 | W | Left, Right, Home, End and Shift with the arrows did nothing while focus was on a transport button. A picture change that removed the focused element (the S-box table, a state grid, a bit grid) left focus on the body. | Fixed | `1bcde51` | `tests/ui/player-keys.test.tsx` (transport keys; focus after a removal; both fail on the old player); `tests/ui/aes/focusStep.test.tsx` (S-box table on the AES page; fails on the old player) |
| W-4 | W | Switching Encrypt and Decrypt replaced an invalid typed field with the last valid output. What the learner typed was lost. | Fixed | `5e77a7a` | `tests/ui/aes/modeSwitch.test.tsx` (fails on the old page: the field showed the output); the valid carry-over is pinned by the second test in the same file. The comment at the switch is corrected |
| W-5 | W | The filler bytes added to a short input looked like typed 00 bytes and did not say filler. | Fixed | `0098318` | `tests/ui/aes/filler.test.tsx` (2 typed bytes; a typed 00 in third place; 16 bytes; no filler after the first operation). The two filler tests fail on the old picture code |
| W-6 | W | At exactly 256 plaintexts set 1 is complete, but a cancelled run said "during set 1 of 2". | Fixed | `cf6fe4a` | `tests/engine/aes/attackCopy.test.ts` (0, 255, 256, 257, 512); `tests/ui/aes/attacks.test.tsx` (a run cancelled at 256; fails on the old copy) |
| W-7 | W | A run that finished with an error said "The key is shown as a candidate only", which is false when no key was recovered. | Fixed | `a3dce64` (copy moved out of `ui/` in `8653cb4`) | `tests/engine/aes/attackCopy.test.ts` (the three engine failure reasons); `tests/ui/aes/attacks.test.tsx` (the error branch; fails on the old copy) |
| W-8 | W | The e2e test "an edit drops s1 and a later hash change does not restore the old link" slept 100 ms and did not change the hash. | Fixed | `66b8d6b`, `43769fc` | `e2e/aes.spec.ts`: the hash is changed to a section, the scroll and the hash settle, the typed text and key are checked, and a new link then replaces the text. The state is checked, with no sleep |
| W-9 | W | New e2e coverage was missing for Decrypt, the last step of each key size, the keyboard jump and the Decrypt line. | Added | `1c7555e` | e2e: Decrypt gives the published plaintext (passes on both builds, a guard); last step is round 12 of 12 (AES-192) and round 14 of 14 (AES-256) in Encrypt, and round 0 in Decrypt (guard); Shift Right from a focused transport button (fails on the old build); the Decrypt line in the three views (fails on the old build) |
| I-4 | I | Dead code: the attack's key-invalid reason and its check, the unused `mode` prop of `ShiftPicture` and the `mode` prop of `OperationPicture` that only fed it. | Removed | `9772db9` | Each removal was confirmed by a search of its call sites. The page always passes a 16-byte key for AES-128 (`checkKey`, the example keys), so the key-invalid reason could not show from the page. The test that gave an 8-byte key straight to the attack component was removed with that branch |
| I-6 | I | The dependency card announced a pointer hover, because its line was a polite region updated on hover. | Fixed | `bd776a5` | `tests/ui/aes/dependency.test.tsx` (hover is silent, keyboard focus and a pin are announced) |
| I-1, I-2, I-3, I-5 | I | Left as decided. | Not changed | none | none |

## Other changes made with these fixes

- `02-UI-SPEC.md` and `02-MOUNT-AUDIT.md` are updated for each changed copy and rule: the flip wording, the Decrypt line, the Shift rules and key map, the transport keys and the focus rule, the mode switch line, the filler rule, the cancel and no-key sentences, and the dependency card's announcements. Mount audit rows AES-89a, AES-89b, AES-89c and AES-141b are added. Only load rows are checked by the e2e mount audit, and the one load row whose copy changed (AES-108, the flip caption) is updated.
- `app/algorithms/aes/attackCopy.ts` is a new pure module for the cancel and no-key sentences. It is outside `ui/`, so the engine tests may import it.
- `app/algorithms/aes/ui/analysisNote.ts` holds the one Decrypt line.

## Gates (final code)

- `npx vitest run --project engine --project trials`: 42 files, 713 tests, all pass.
- `npx vitest run --project ui`: 42 files, 608 tests, all pass.
- `npm run typecheck`, `npm run format:check`: pass. `npm run lint`: exit 0, with only warnings that were already in the repository (none added by these fixes).
- `npm run build`: pass.
- Full e2e (`npx playwright test`, `CHROME_EXE=/usr/bin/chromium`), run twice in a row: 108 passed, then 108 passed.

Proofs that new tests fail on the previous code were run for C-1, W-2, W-3, W-4, W-5, W-6, W-7 and for the W-9 e2e tests. The previous build was made from `cea72f4` in a scratch copy. Each failing case is named in the table above.

## Captures

Twenty captures from the built page at 320 and 1280 px, in light and dark, are in the session scratch folder `uifix-shots` (not committed). They show:

- Decrypt, Flip one bit: the flip toggle reads Plaintext and Key. The line "Shown for encrypting the plaintext, not for the decryption above." sits under the title. Round counts are 1, 16, 78, 62, 70, 60, 69, 64, 70, 67, 59. At 320 px the rounds stack in one column and the table is shown.
- Decrypt, Why the sums balance (After round 3): the line sits under the title, with the same body, toggles, 4 by 4 sums and count as Encrypt. "Bytes that sum to 00: 16 of 16."
- Decrypt, side-channel block: the line sits under the Simulated tag. Touched lines are shown as "touched" with dotted outlines, and the names are 0 to 4, 8 to c, e and f. At 320 px the site header covers the top edge of the capture. This is a capture artefact, since an element screenshot scrolls the element under the sticky header.
- Filler, two typed bytes (41 42): the Start picture shows bytes 0 and 1 as solid typed cells. Bytes 2 to 15 show a hatch with a muted 00. The State after Start shows the same cells. At 1 x the bold outline of the example column hides the hatch on bytes 2 and 3. A 3 x crop shows the hatch on those two cells.
- Mode switch with "zz" in the ciphertext field, then Decrypt: the field keeps "zz" with its red error "Hex uses 0 to 9 and a to f ... Showing results for the last valid input." The new line under the input reads "The typed ciphertext does not check. The results show the last valid block, 32 43 f6 a8 88 5a 30 8d 31 31 98 a2 e0 37 07 34, as ciphertext." The key still shows 2b 7e 15 16 .... The line is legible in both themes.

## Doubts

1. W-6, at exactly 512 plaintexts: the brief's rule said "during set 2" above 256. At 512 both sets are sent, so the sentence is "Cancelled after set 2 of 2. No key recovered yet." I followed the fact, not the literal rule. Between 257 and 511 the sentence says "during set 2 of 2".
2. W-2, Shift with Left inside a round: it goes to the start of the previous round, not to the start of the current round (that is the round strip's chip behaviour). At the first round it goes to step 0. At the last round Shift with Right stays put. Please confirm this reading.
3. W-2, Vigenère: the key map row reads "16 characters on desktop". I measured 16 characters per tape line at 1280 px. I did not measure the lower limit of "desktop".
4. C-1: the brief names the Appendix B ciphertext for 128, 192 and 256 bits. Appendix B exists only for AES-128. The test uses the example the page loads for each key size (Appendix C for 192 and 256), and it checks the Decrypt views against Encrypt of the same plaintext.
5. C-1 and W-1: the flip toggle label changed from "Input" to "Plaintext". I read the brief's example "Flip Input" as the same rule. The engine's internal target value is unchanged.
6. W-9: the last step of Decrypt is round 0 of N (the decryption walks down to round 0). The brief's "round 12 of 12" and "round 14 of 14" are the Encrypt results. The Decrypt test checks round 0.
7. I-4: I took "the always-true condition" to be the `keyValid` check in the attack runner (the key is 16 bytes and 32 hex characters whenever the key size is AES-128, so it is always true for a page that can run the attack). If you meant another condition, tell me which line.
8. I-4: the test "a key that is not 16 bytes disables Run with the key reason" gave the attack component an 8-byte key directly. It was removed with the branch. The page cannot produce that input.
9. W-3: the focus fallback is the player root (`tabindex=-1`). It is moved with no announcement of its own, and I did not test it with a screen reader. Focusing a named element still announces its name.
10. W-3: the Space test fails on the old code only because its helper reads the new `data-transport-button` attribute. It is a guard for the new behaviour, not a proof of the old behaviour.
11. W-9: on the previous build the published-plaintext, last-step and Decrypt tests also pass. They guard behaviour that did not change. The two tests that fail on the previous build are the Shift one and the Decrypt-line one.
12. W-4: the line is shown whenever a field does not check, not only after a switch. In Decrypt the player decrypts the last valid block, read as a ciphertext, which is what the line says.
13. W-5: at 1 x the bold example-column outline partly hides the filler hatch on bytes 2 and 3. The hatch, the muted 00 and the word "filler" in the name still distinguish them. The outline is the existing example-column design, which I did not change.
14. A commit message slip: `9772db9` says "the Start picture's shift mode prop". It is the `ShiftPicture` prop. The commit is local and not pushed. I did not rewrite history.
15. Commit `66b8d6b` left a stray blank line at the end of `e2e/aes.spec.ts`, so that one commit fails the format check. `43769fc` removes it. No test depends on it.
