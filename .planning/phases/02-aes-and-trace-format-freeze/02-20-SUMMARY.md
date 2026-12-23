---
phase: 02-aes-and-trace-format-freeze
plan: 20
subsystem: algorithms
tags: [aes, page, overview, input-panel, player, round-strip, decrypt, keyboard, share]
status: complete

requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: encrypt and decrypt traces with segments r0 to rNr, byte and operation granularity
  - phase: 02-aes-and-trace-format-freeze
    plan: 12
    provides: AesInputPanel, aesInputState rules, the example list
  - phase: 02-aes-and-trace-format-freeze
    plan: 16
    provides: RoundStrip, roundOrder, usePlayerSelector, WordsView
  - phase: 02-aes-and-trace-format-freeze
    plan: 17
    provides: copy.ts sentences, formula.ts worked formulas, FiniteFieldNote, RoundStructureNote
  - phase: 02-aes-and-trace-format-freeze
    plan: 26
    provides: StateGrid cue props used by the state grids

provides:
  - AES page default export (part 1): Overview, How it works with the input panel and cipher player, and empty What it leaks and How it breaks headings
  - AES_DECRYPT_LISTING with every decrypt line id, and traceViolations is empty for decrypt in both granularities
  - AES_KEY_ROWS, the 17 rows of the Keyboard Map
  - headerFor, counterFor, explainStep (with the round-level pair), outputOf, namesFor, roundOfId in playerText.ts
  - AES_MANIFEST with the Overview facts, the Standard and Rounds rows, the revised quantum row and the attack map
  - Player accepts an optional names prop, forwarded to PseudocodePanel

affects: [plan 25 (mounts OperationPicture, AddRoundKeyGrids and the byte toggle), plan 24 (key schedule), plan 27 (What it leaks and How it breaks content), catalogue flip of the AES entry]

# Actuals (#2632): chars/4 over the git diff of app and tests from the base, the same scale as the estimate.
actuals:
  tokens: 17351
  tasks: 3
  commits: 5

# Commit ledger (#3968): measured with git rev-list from the base.
commits: 5
plan_head_before: ab2ea1cc886c80068c7247964595a775bcab6523
plan_head_after: b18903060a9d8e2463b53aad7756932012396b10

# Metrics
completed: 2026-12-23
---

# Phase 2 Plan 20: AES page, part 1 Summary

**The AES page now has its Overview with formulas and the dated Secure status, an input panel for encrypt and decrypt with a wrapping key field, and a cipher player with names beside each pseudocode line, a round-level explanation on the last round, and a theme switch that stays on one row at 320 px.**

## Task commits

1. `3e98796` feat(02-20): decrypt listing, keyboard rows, player text helpers and AES manifest
2. `234bae9` fix(02-20): input panel shows Custom input, marks invalid fields, hides the source line when the input differs
3. `9d0df47` feat(02-20): AES page part 1, with the Overview, input panel and cipher player
4. `b189030` feat(02-20): wire pseudocode names, wrap the key and pseudocode, one-row theme switch (follow-up fixes from the coordinator review)
5. This summary commit (docs(02-20)), made after this file was written

## Exported names later plans need

`app/algorithms/aes/page.tsx`
- `default` AesPage. Takes no props. Owns the session (mode, input, last valid block and key, granularity) and derives the trace with useMemo.

`app/algorithms/aes/listing.ts`
- `AES_ENCRYPT_LISTING` (unchanged), `AES_DECRYPT_LISTING` (11 lines: load, ark0, loop, inv-shift, inv-sub, ark, inv-mix, inv-shift-last, inv-sub-last, ark-last, out)

`app/algorithms/aes/keyRows.ts`
- `AES_KEY_ROWS: readonly (readonly [string, string])[]` (17 rows)

`app/algorithms/aes/playerText.ts`
- `headerFor(direction, step: {id}, nr)`, `counterFor(index, last, id)`, `explainStep(direction, step, nr): {happens, purpose, round}` where `round` is the round-level pair on the last AddRoundKey and null elsewhere, `outputOf(trace): number[] | null`, `namesFor(direction, listing)`, `roundOfId(id)`

`app/ui/player/Player.tsx`
- Optional `names?: Readonly<Record<string, string>>`, forwarded to `PseudocodePanel`. Without it the Player output is unchanged.

`app/algorithms/aes/manifest.ts`
- `AES_MANIFEST: AlgorithmManifest` (slug aes, summary, facts, notes Standard and Rounds, quantum row, attacks = AES_ATTACK_MAP)

`app/algorithms/aes/ui/page.css`
- Classes `aes-page`, `aes-section`, `aes-section__summary`, `aes-facts`, `aes-facts__formula`, `aes-notes`, `aes-mode`, `aes-state`, `aes-state__caption`, `aes-round-pair`

`app/algorithms/aes/ui/AesInputPanel.tsx` (props unchanged: `state`, `mode`, `onChange`, `onExampleChange`, `sourceLine`)
- The Example select shows "Custom input" when the input differs from an example (value `custom`).
- An invalid plaintext or ciphertext field has `text-field--invalid` with a 2px danger border.
- The key is a textarea (`id="aes-key"`, still named "Key") that wraps onto as many lines as it needs, for every key size and format.
- The source line is hidden while a field is invalid or the input differs from the example. The panel adds " Matches the published result." only when `sourceLine.matches` is true, so the page passes source text without that claim.

## Orchestrator decisions applied

- `AES_DECRYPT_LISTING` holds all 11 ids, including loop and out. `traceViolations` returns `[]` for decrypt with it, in operation and byte granularity (tested).
- Byte mode "changed" comes from the write marks of the step. The After grid marks changed bytes; the Before grid marks none (plan 26 rule). Pending bytes hold their input value.
- In decrypt the ciphertext is never padded (`checkPlaintext` refuses any length but 16).
- RoundStrip gets `segmentIdOf` (r => "r" + r), `currentOperation` ("Start" at the start step) and `direction`.
- The page holds the last valid block separately, so a rejected plaintext or ciphertext never builds a trace.
- Follow-up review (coordinator): the state grids stay in the player; the catalogue change stays for a later plan; names are wired through Player (item 1 below); the hydration item is removed from the open list (see Hydration below).

## Follow-up fixes (commit `b189030`)

1. Names: `Player` takes an optional `names` prop and forwards it to `PseudocodePanel`. The AES page passes `namesFor(direction, listing)`. Output without `names` is unchanged, and the Vigenere tests pass unchanged.
2. Pseudocode clipping: lines wrap with a hanging indent. The leading spaces of each listing line stay in the rendered text (`white-space: pre-wrap`), and a `data-indent` attribute sets a matching hanging indent. On phone the operation name sits on its own line under the code, so the code keeps its width.
3. Key field: a textarea that wraps for every key size and format (AES-128, 192, 256 and every input format). Asserted at 320 and 1280 px: the whole key is visible, with `scrollHeight <= clientHeight`.
4. Finite field note: shown in the explanation only on MixColumns and InvMixColumns steps. The Overview keeps its copy.
5. Quantum row: "No known quantum attack breaks AES. Grover's search (1996) would cut the work to find a 128-bit key to about 2^64 steps, so a 256-bit key is the safer choice for long-term use."
6. State grids: captioned "Before {operation}" and "After {operation}" in visible text, each grid inside a `figure`.
7. Theme switch: one row at 320 px. On phone it shows its icons only, with accessible names kept in visually hidden labels, and each option is at least 44 px. Asserted in the page test: one row, three options, each 44 px or more, and the header 56 px or less.
8. Round-level pair: `explainStep` now returns `round` from `explanationFor`. The last round's AddRoundKey shows the pair "Round N has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns." with its purpose sentence.

## Deviations from Plan

### 1. Player `names` (resolved)

The plan wanted the Player to receive the names map. The follow-up review allowed the additive `names?` prop, and it is now wired and tested (see fix 1). Earlier in this plan the names were not passed, and that is no longer true.

### 2. The state grids stay in the player

Plan 20 forbids mounting "the grids" in this plan, but without them the cipher player shows only the header, the round strip and the transport, which looks broken. The coordinator confirmed keeping them. The page keeps the before and after `StateGrid` pair that plan 01 and plan 26 already built, now with visible captions. Plan 25 replaces them with the operation pictures.

### 3. Header and catalogue (open, for a later plan)

The algorithm header (breadcrumb, title, status, teaching notice) is rendered by `app/routes/cipher.tsx` from the catalogue entry, not by the page, so the page renders no h1. This matches the Vigenere page. Two things sit outside this plan and are not done, as the coordinator decided:
- The AES subtitle is not shown, because `catalogue.json` has no `subtitle` for AES.
- The AES catalogue entry is `available: false`, so the live route still shows the planned page. Flipping it is for a later plan.

For verification only, `available` was set to `true` temporarily, the site was built and screenshotted, and the file was reverted with `git checkout`. It is not in any commit.

### 4. Test check moved

`tests/ui/aes/tracer.test.tsx` checked the page's own h1. The page no longer renders one, so the test renders `AlgorithmHeader` with the catalogue entry and checks the h1 there. The header wording is "Encrypt, start" and "Step 0 of 40", as the UI spec gives.

### 5. Smaller wording choices

- Byte-mode counter is "Step i of last, byte k, k+1 of 16" (D-35 and the plan). The Copywriting Contract row reads "byte {b} of 16", which D-35 overrides.
- The Escape keyboard-map row drops the trailing "order is in the rule below the table" sentence, because that rule is not rendered in the dialog.
- The "What it leaks" and "How it breaks" headings are empty, as the brief asks.

### 6. Hydration error #418: not a site-wide fault

The earlier note said React error #418 appears on the whole built site. That was wrong about the canonical address. The error appears only when the page is opened at the `.html` alias:
- `/crypts/ciphers/aes` (canonical): no hydration error, in light and dark, on the built site. Checked with a headless browser that waits for hydration (the `#aes-plaintext` element carries React state) and records page errors. Zero errors in both themes.
- `/crypts/ciphers/aes.html` (alias): React #418 in both themes. The pre-rendered HTML for the alias does not match the client render, so hydration fails on that URL only.

The item is therefore removed from the open list. The cause was not traced to a line of code. What is known is that the error follows the `.html` URL and not the page: the Vigenere `.html` URL shows the same #418 in the earlier check. Whether the alias URLs need a fix is a separate question for the post-build step, and it is not part of this plan.

## Test results

- `npm run typecheck`: exit 0.
- `npm run lint` (whole repo): exit 0. The warnings are in files this plan does not touch (for example AddRoundKeyGrids.tsx and OperationPicture.tsx, `jsx-a11y(aria-role)`).
- `npx prettier --check app tests`: clean.
- `npx vitest run --project engine`: 30 files, 535 tests passed (includes `tests/engine/aes/playerText.test.ts`, 18 tests, including the round-level pair).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: 27 files, 392 of 393 tests passed. The one failure is `tests/ui/aes/avalanche.test.tsx` "the fill does not transition while the bit field is stepped quickly", a wall-clock wait of about 2.5 s that failed under full-suite load. The file passes 23 of 23 when run on its own, on two runs. The avalanche file is not in this plan's files, so I left it. The test is a timing flake to watch.
- `npm run build` with the catalogue unchanged: exit 0, 86 HTML files, 42 cipher alias pages.
- `npm run test:e2e` (Playwright, against the built site, Chromium from `CHROME_EXE`): 25 passed, 0 failed.
- Width check: `page.test.tsx` asserts no sideways scroll at 320, 375, 768, 1024 and 1280 px. The screenshot run measured `scrollWidth == clientWidth` for all 24 captures, with no page errors.
- Key field: at 320 and 1280 px, the key textarea shows every character for the hex, spaced hex, bit and Base64 samples (`scrollHeight <= clientHeight`).
- Pseudocode: at 320 px, no pseudocode line is cut (`scrollWidth <= clientWidth` on each code span).
- Vigenere and player tests (`tests/ui/vigenere*`, `tests/ui/player-*`) pass unchanged.

## Screenshots (not committed)

24 full-height screenshots of the page at 320 and 1280 px, light and dark, for start, round 1, last round, decrypt, invalid input and AES-256. They were taken at the canonical address with the window scrolled to the top, so the sticky header sits in its place. I reviewed the start state at 320 px in light mode after the follow-up changes. The one-row theme switch, the names on their own line, and the wrapped pseudocode were as intended. The screenshots were taken before the final leading-space fix (`pre-wrap`, which keeps the hanging indent and the test text); that change does not move any element on the page, and the tests cover the wrap and the key visibility. Screenshots are not part of any commit.

## Open Issues

- Catalogue: the AES subtitle and the `available` flag (deviation 3), for a later plan.
- Avalanche test timing flake under full-suite load (test not in this plan's files).
- The two empty headings are for plan 25 and plan 27 to fill.
- The `.html` alias of cipher pages shows React #418 (deviation 6). A post-build alias fix is a separate task.

## Self-Check

- Created files exist: `app/algorithms/aes/ui/page.css`, `tests/ui/aes/page.test.tsx`, `app/algorithms/aes/keyRows.ts`, `app/algorithms/aes/manifest.ts`, `app/algorithms/aes/playerText.ts`, `tests/engine/aes/playerText.test.ts`.
- Commits on `worktree-agent-a622716c1c2dbf86f` after the base `ab2ea1c`: `3e98796`, `234bae9`, `9d0df47`, `b189030`.
- The worktree was clean before this file was written, apart from this file. Screenshots, the temporary catalogue edit and build output are not in any commit.

## Self-Check: PASSED
