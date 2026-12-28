---
phase: 04-remaining-classical-ciphers
plan: 43
subsystem: algorithms
tags: [rail-fence, ui, page, zigzag, letter-bars, share, vitest-browser]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: rail engine, data and ranking (04-04, 04-13), zigzag and leak visuals (04-30), hand count and ranking (04-31)
provides:
  - app/algorithms/rail-fence/page.tsx: the rail fence page (default export), four sections in affine order
  - RailKeyArea (the Rails NumberField), RAIL_FENCE_ATTACK_MAP, the too-short example, the manifest notes
  - LetterBars y ticks above 15 (yTicksFor), shared by every letter chart
affects: [rail fence catalogue flip and publish (04-48)]

tech-stack:
  added: []
  patterns:
    - "The page draws no header: the route draws it, as the affine page does"

key-files:
  created:
    - app/algorithms/rail-fence/page.tsx
    - app/algorithms/rail-fence/page.css
    - app/algorithms/rail-fence/attack-map.ts
    - app/algorithms/rail-fence/ui/RailKeyArea.tsx
    - app/algorithms/rail-fence/ui/RailKeyArea.css
    - tests/ui/rail-fence-page.test.tsx
  modified:
    - app/algorithms/rail-fence/examples.ts
    - app/algorithms/rail-fence/manifest.ts
    - app/algorithms/rail-fence/practice.ts
    - app/algorithms/rail-fence/ui/RailZigzag.css
    - app/algorithms/rail-fence/ui/breaks/RailBreaks.css
    - app/ui/analysis/LetterBars.tsx
    - tests/ui/letter-bars.test.tsx

key-decisions:
  - "The too-short example is the first 30 letters of P&P chapter 1 (the Caesar opening), not the working example: the working example has 25 letters, so it cannot give 30."
  - "The reliability note sits under the ranking after it is pressed (the C56 rule), not above the button as UI-SPEC section 5 item 3 says."
  - "The helper under Rails is the UI-SPEC section 5 line, not the shorter 04-43 wording."
  - "No break source toggle: the rail break has only the practice ciphertext, so the shared BreakSource (which offers an input source) is not used."
  - "LetterBars: a scale above 15 gets multiples of 5, 10, 20, 25, 50 or 100 (at most four intervals); a scale of 15 or lower keeps 0, 5, 10, 15."

patterns-established:
  - "Decrypt mode shows the read-back text; the zigzag trace is encrypt only."

requirements-completed: [TRAN-03]

status: complete
---

# Phase 4 Plan 43: Rail fence page

**The rail fence page: the zigzag and its step player, the Rails field, the letter-count leak, and the break (attack map, practice ciphertext, hand tries, ranking, one give-up path), with share and restore.**

## Built

- `page.tsx`: input panel (mode, example select, reset, Open in the lab, Copy link), section nav, and the four sections (Overview with facts and two closed notes, How it works with the zigzag player, What it leaks with RailLeak, How it breaks with the attack map, the hand field and ranking from 04-31, and the give-up dialog).
- `RailKeyArea`: NumberField "Rails", 2 to 10, default 3. Errors show; the last valid count is kept for the output.
- `examples.ts`: the too-short example (30 letters, label "Too-short example, 30 letters").
- `manifest.ts`: `formulaDecrypt` and the two notes' bodies (left empty by 04-30).
- `practice.ts`: `RAIL_PRACTICE_SOURCE_LINE`, the source line under the break.
- `LetterBars.tsx`: `yTicksFor(yMax)`, so a scale above 15 has labelled ticks; tests cover 15, 20, 30 and 40.

## Checks

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` on rail-fence-page, rail-breaks, rail-visuals, letter-bars, affine-leak, caesar-leak and leak-ioc: 82 of 82 pass, exit 0.
- `npm run typecheck`, `npm run lint` (no new warnings), `npm run format:check`, `npm run typegen`: exit 0.
- Engine project: 82 files, 1287 tests, exit 0. Trials: 41 tests, exit 0.
- Temporary build (catalogue flag flipped, then restored): `npm run build` exit 0, no console errors at 1280 or 320. Screenshots in light and dark at 1280 and 320 of each section, the ranking and the error state were looked at; they are not committed.

## Deviations and gaps

- The 30-letter example text is the Caesar opening's first 30 letters, cut inside "acknowledged". This follows the coordinator's correction.
- The catalogue entry and the route header are not changed here (04-48). The page draws no header, as the affine page does.
- On a 1280 wide screen the zigzag link lines still cross the read-off caption. Fixed in the after review below: the caption no longer sits in the link's path.
- Invented copy: "Enter some letters to see the zigzag.", "Decrypted text", "The practice key is 4 rails.", the dialog text reused from the affine page.
- Share restore: a link restores text, mode and count, never a break or a step. Editing drops the link from the address.
- Not verified: keyboard behaviour of the player inside the field, reduced motion, a shared link round trip in a browser.

## After review

- The zigzag follows the trace step. It reads the grid and ciphertext panes and the links up to the step, with no second calculation. Letters appear on their rails as placed, the newest is outlined with the word "Writing". While reading, read-off letters appear one at a time, the letter being read is outlined with the word "Reading", and read letters carry a check mark. Unwritten cells keep the empty outline.
- One link line is drawn per reading step, none while writing. The "Read the rails..." sentence sits above the zigzag. Below 640px no line is drawn.
- The read-off is one row in its own box on desktop, scrolled to the letter being read, so the link never crosses another letter. On a phone it wraps.
- The current cell is brought into view by scrolling its box only, not the page.
- The Plaintext over Ciphertext tape is left out. The shared Player is unchanged: `tapePaneIds` is empty for this page.
- The source line for the working example is "A standard textbook example, not a passage from a book." The book example keeps the normal line.
- The formula is body text. The ranking band words are "Usually works.", "Marginal." and "Often fails.". The zigzag box uses the note panel's border and corners.
- The two note bodies are rewritten to be true and plain. The limits line reads "Equal counts do not show the rail count. Trying every count does." in RailLeak, its test and 04-UI-SPEC.md section 5.
- Screenshots (not committed) in `shots-rail2`: step 0, step 10, step 35 and step 50, at 1280 dark and 320 light. All eight were looked at.
- Checks, exit codes: `npm run typecheck` 0, `npm run lint` 0 (no new warnings in rail files), `npm run format:check` 0, engine project 95 files and 1462 tests 0, UI rail-visuals, rail-fence-page and rail-breaks 3 files and 43 tests 0, temporary `npm run build` 0 with the catalogue flag restored.
- Open items: the read-off and zigzag boxes scroll on desktop with no scroll cue; the leftmost letters are clipped at the box edge. The UI-SPEC shared "Scroll to see all letters" cue is not wired to this page.

## After review

Findings from review, each closed:

1. At 320px the current letter sat against the right edge of the scroll box and its outline was cut. `revealInBox` now keeps half a cell clear at each edge. Measured at 320px: the current letter has at least half a cell clear on the right.
2. At 320px scrolled cells showed in a strip beside the sticky rail labels. The zigzag box had 8px padding, which scrolled cells showed through. The box has no padding now; the space around the grid is the grid's own margin, so the sticky label covers the box's left edge. A test checks that the label is what sits at the box's left edge when scrolled.
3. At 1280px the cells were too big for all 25 columns. Cells are 22px square with 2px spacing, so the working example fits the zigzag column at 1280px (box 702px wide, no scrolling). The first cut of this fix used 24px cells with 4px spacing and was measured against the page column: it did not fit, so the size changed.

Also found while looking at the screenshots:
- The link from the read cell cut through the top of a letter in the row below. The earlier note in this summary claimed the read-off caption was fixed; the caption was not the thing crossed, so that claim was wrong. The link is now one path: down from the cell being read (the cells straight below it are empty, since each column holds one letter), along the gap under the zigzag, then down to its read-off letter. Tests check the drop crosses no letter and the gap lies under the box.

Tests: `tests/ui/rail-visuals.test.tsx`: the 1280 fit (in a 704px column, the page's zigzag column), the 320px half-cell edge, the label covering the box edge, the link as a path with no letter in its drop. The link tests read the path's points instead of a line's attributes.

Screenshots looked at (temporary build, not committed): How it works at steps 10 and 35, 1280 dark and 320 light. Both show the picture following the step, the current letter in view, and the link clear of text.


## After review (part B)

Review part B findings on the rail fence page and the earlier wip work on it, closed in one commit.

1. **Read line not visible (the earlier builder's open item).** The read-off line used `var(--text-1)`, a token that is not defined (the page's tokens are `--text`, `--text-2` and `--text-3`), so the line painted nothing, and the cue text had the same fault. Every `--text-1` in the rail fence styles is now `--text`. Test in `tests/ui/rail-visuals.test.tsx`: the line has a painted colour and the topmost element at its centre is the line itself. The test fails with the undefined token.
2. **Rail heights and link line (review fixes 10 and 11).** Every rail row keeps one height at every step, and a read letter is marked by a 2px line under it, not by a check mark over the letter. Both are tested in `tests/ui/rail-visuals.test.tsx`. Checked at 1280 dark and 320 light, step 35.
3. **Decrypt mode (B-08).** The zigzag and its step player are not shown in Decrypt. The page shows only "Decrypted text: {text}". With no letters it reads "Enter some letters to decrypt.", a new copy line recorded in UI-SPEC section 5. Test in `tests/ui/rail-fence-page.test.tsx`.
4. **Limit note counts letters (B-07).** The note reads "Only the first 400 letters are shown in the step player." and shows only in Encrypt. Test in `tests/ui/rail-fence-page.test.tsx`.
5. **Ciphertext letters are named (B-09).** The read-off spans carry `role="img"`, so their aria-label is a real name, as UI-SPEC section 5 requires. Test in `tests/ui/rail-visuals.test.tsx`.
6. **Worked ciphertext computed (B-13).** The working example's ciphertext comes from `railEncrypt`, not a typed string. Test in `tests/ui/rail-fence-page.test.tsx`.
7. **Empty cells unnamed (B-17).** Null cells have no "empty" name, so the table reads only the letters. The tests count null cells by class. UI-SPEC sections 5 and the contrast note updated.
8. **Weak assertions (B-21).** `tests/trials/railfence.test.ts` checks each row's rails and letters, and `tests/engine/rail-foundation.test.ts` checks the grid's shape and the rail 1 letters (WECRLTE).
9. **Not changed: B-10 and the pick result.** B-10 is closed by plan 04-24, as the review says. The pick result line, which shows the practice count after a miss, stays as UI-SPEC sections 4 and 6 set it.
