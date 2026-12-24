---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 11
subsystem: caesar
tags: [share-link, copy-link, catalogue, caesar]
requires:
  - 03-03 (share codec, cipher page map, router state)
  - 03-08 (Caesar page frame, break, leak)
  - 03-10 (Caesar reliability and ranking copy)
provides:
  - Caesar Copy link, link restore and wrong-cipher banner
  - Caesar catalogue entry open (available true)
affects:
  - app/catalogue/catalogue.json
  - app/algorithms/caesar/page.tsx
key-files:
  created:
    - app/algorithms/caesar/share.ts
    - tests/ui/caesar-share.test.tsx
  modified:
    - app/algorithms/caesar/page.tsx
    - app/algorithms/caesar/ui/shift.css
    - app/ui/input/input.css
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - tests/ui/page.test.tsx
    - tests/ui/caesar-page.test.tsx
    - e2e/routes.spec.ts
    - e2e/a11y.spec.ts
    - e2e/responsive.spec.ts
decisions:
  - Shift travels in k as a decimal string from 0 to 25 with no sign or leading zero; anything else is a cannot-read link.
  - The break state (source, practice shift, slider pick, ranking, reveal) is never in the payload and never restored.
  - Opening a link always returns the break to the practice ciphertext.
  - The planned-page checks (unit and e2e) use enigma, which is still planned.
metrics:
  commits: 4
  plan_head_before: 98b3e0a7c9bcd2c7007981e225a1ef62e88734d9
  plan_head_after: 8143634b2f6a9054671e4b361106fb5bc16a4a39
status: complete
actuals:
  tasks: 3
  commits: 4
---

# Phase 03 Plan 11: Caesar Copy link, link restore and catalogue flag Summary

Caesar Copy link builds a version 1 link with input, shift and step, restores it on open, and the catalogue lists Caesar as open.

## Commits

- fa1fa33: Copy link and link restore on the Caesar page (tasks 1 and 2 code and tests)
- d15fd82: catalogue flag flip and the test expectations (task 3)
- eb2b950: header and body drawn once, through the route (orchestrator follow-up)
- 8143634: slider track and label layout (found in screenshot review)

Task 2 has no commit of its own. Its behaviour is the `blockedTooLong` and `blockedReason` props on the same CopyLink element, and its two tests are in the same file as task 1, so both landed in fa1fa33.

## Tests run (exit codes)

- `npx vitest run --project engine`: 0 (60 files, 967 tests)
- `npx vitest run --project engine tests/engine/catalogue.test.ts`: 0 (15 tests)
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/caesar-share.test.tsx`: 0 (17 tests)
- `... tests/ui/caesar-page.test.tsx tests/ui/caesar-share.test.tsx tests/ui/page.test.tsx`: 0 (55 tests)
- `... caesar-page, caesar-practice, caesar-leak, caesar-reliability, caesar-wheel, page, input-panel, anchors, section-nav, share`: 0 (162 tests)
- `... caesar-wheel, caesar-leak, caesar-page, caesar-share`: 0 (44 tests)
- `npm run typecheck`: 0
- `npm run lint`: 0 (warnings only, all in files this plan does not change; one `set-state-in-effect` warning on the Caesar scroll effect, the same pattern as the Vigenère and AES pages)
- `npm run format:check`: 0
- `npm run build`: 0
- e2e on the built site with `CHROME_EXE` set to the chromium headless shell: routes, responsive, layout, privacy-csp, a11y, share, alias, attack, smoke. 57 passed in the first batch, 50 in the second after the CSS fix, 0 failures. Screenshot checks: 0 horizontal overflow at 1280px and 360px, one h1, no console errors.

## Test edits on purpose

- tests/engine/catalogue.test.ts: the available-entries check now expects aes, caesar and vigenere (sorted, so order does not matter). The plan named lines 76 to 80; the real lines are 76 to 78. The open count is 3 and the summary line reads "3 open" (plan named lines 97 to 99; the real lines are 107 to 109).
- tests/ui/page.test.tsx: the planned-page check moved from /ciphers/caesar to /ciphers/enigma (plan named lines 151 to 161; the real line is 151 onwards).
- tests/ui/caesar-page.test.tsx: the title test now checks that the page itself draws no h1, because the route draws the header (orchestrator follow-up).
- e2e/a11y.spec.ts and e2e/responsive.spec.ts: the planned-page address moved from ciphers/caesar to ciphers/enigma. Both checks failed when run with caesar open, which is how the change was found.
- e2e/routes.spec.ts: new check that /ciphers/caesar has exactly one h1 and one .caesar-page, with no nested .algorithm-body.

## Deviations

- [Rule 2 - Missing critical] The Caesar page drew its own header and body inside the route's header and body, so the built page had two h1 titles. Removed from the page; the subtitle now comes from the catalogue entry, using the UI spec wording (fa1fa33 follow-up, eb2b950).
- [Rule 1 - Bug] The Shift slider track collapsed to the thumb because the slider control had no width rule. The Decryption shift label was clipped. Fixed in shift.css with a grid layout (8143634).
- [Scope] A new file, app/algorithms/caesar/share.ts, holds the payload builder and the checks. It is not in the plan's file list, but it follows the Vigenère and AES pattern.
- [Scope] Wrong-cipher banner for Caesar. The UI spec requires it for any algorithm value that names another page. It uses CIPHER_PAGES, so the banner names the right page for every value.
- [Scope] The section in view is written into sec when Copy link is built, as the AES page does. The payload is built on each render, so sectionInView() reads the layout during render, as on the AES page.
- The Copy link row's CSS is in app/ui/input/input.css, as the shared instructions ask.

## Verification of the plan's must-haves

- Copy link sits in the input panel's action row with the warning beside it: yes.
- Too long to share when the encoded link exceeds 2000 characters, and when the text exceeds 2000 characters: yes, tested for both.
- A break state is never in the link: tested with a ranking shown.
- Opening a link restores input, shift and step: tested with a decrypt link and a copied link round trip.
- Invalid link (shift 26, leading zero, sign) falls back to the example with the bad-link banner: tested.
- Shift 26 refused: tested.
- Query string stays empty: tested by comparing with the page's own query, because the test harness adds a sessionId query.
- Hash reader accepts attack anchors: #attack-frequency and #demo-brute-force scroll, tested.

## Compared with UI spec, "Caesar page" (partial)

The full line-by-line comparison was not completed in this run. Checked against the screenshots and the code:

- Present: subtitle, Overview facts and two closed notes, the wheel with its Shift slider and step buttons, the header line "Encrypt, step {i} of {last}, letter {n} of {m}", the tape and the readout, the leak charts, the attack map rows with anchors, the break source ToggleGroup, the Copy link row, the reliability note, the "Rank all 26 shifts" button.
- Wording differs: the key helper line reads "One shift from 0 to 25. Each letter moves this many places." (input panel spec). The copy table says "Turn the wheel or use the arrow keys. Each letter moves this many places." Not changed; the two spec sections disagree.
- Not checked in this run: the pick result sentences after the ranking, the ranking table columns and "Your pick" tag, the "Matches the practice key" row, the Decryption shift value text, the keyboard map on the wheel, the Decrypt-mode plaintext chart note, the attack map demo note text.
- Not on the Caesar page: "Open in the lab". The UI spec puts it in row 3 for Caesar. Plan 03-11 does not list it, and I did not check which plan owns it.

## Known Stubs

None added by this plan.

## Self-Check

Checked after writing: the four code commits exist on this branch (see Commits), and the created files exist in the worktree.
