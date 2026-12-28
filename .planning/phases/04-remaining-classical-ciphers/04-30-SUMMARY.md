---
phase: 04-remaining-classical-ciphers
plan: 30
subsystem: ui
tags: [rail-fence, react, letter-bars, accessibility, vitest-browser]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: rail fence engine (plan 04-04) and rail fence data, trace and ranking (plan 04-13)
provides:
  - RailZigzag: zigzag table, read-off with measured link lines, screen reader names
  - RailLeak: two identical letter-count charts, computed summary, caption and limits
affects: [rail-fence page (04-43)]

tech-stack:
  added: []
  patterns:
    - "Link lines measured in a layout effect into a clipped SVG layer, fading in over 200ms"

key-files:
  created:
    - app/algorithms/rail-fence/ui/RailZigzag.tsx
    - app/algorithms/rail-fence/ui/RailZigzag.css
    - app/algorithms/rail-fence/leak/RailLeak.tsx
    - app/algorithms/rail-fence/leak/RailLeak.css
    - tests/ui/rail-visuals.test.tsx
  modified: []

key-decisions:
  - "Zigzag is a table with aria-label 'Zigzag, {n} rails, {len} letters. Rows are rails.' and no tab stops. Null cells hold a visually hidden 'empty'."
  - "Read-off names: 'Ciphertext letter {i} is on rail {r}, position {c}.' with i, r and c counted from 1. c is the zigzag column of the letter."
  - "RailLeak passes percentages to the shared LetterBars on one yMax: the largest share rounded up to a step of 5, at least 5."
  - "Both components draw nothing for a rail count outside 2 to 10 or for empty text; the page owns the key error copy."

patterns-established:
  - "The zigzag block clips its link layer and sets position relative on each cell, so visually hidden spans cannot widen the page"

requirements-completed: []

status: complete
---

# Phase 4 Plan 30: Rail fence zigzag, read-off and letter-count picture

**Rail fence visuals: a zigzag table with a read-off that links each ciphertext letter to its cell, and two identical letter-count charts on one scale with the limit stated.**

## Built

- `RailZigzag({ rails, text })`: one row per rail (`Rail 1` to `Rail n`), letters in plaintext tint, empty cells as outlined null cells. Read-off spans carry `data-out` and their names. A `rail-zigzag__layer` SVG holds one line per letter, measured before paint and on resize or scroll.
- `RailLeak({ text, rails })`: two `LetterBars` (`role` plain and cipher, labels from UI-SPEC), the visually hidden summary computed from the counts, the caption and the limits.
- CSS: the zigzag box scrolls inside its border with sticky rail labels; the charts stack below 640px; the link layer fades in over 200ms, and `prefers-reduced-motion` sets it to none.

## Checks

- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/rail-visuals.test.tsx`: 10 of 10 pass.
- At 320px the page does not scroll sideways (`documentElement.scrollWidth <= 320`), and the zigzag box has `overflow-x: auto`.
- Screenshots looked at, not committed: light and dark at 1024px, and light and dark at 320px (border-box harness). The zigzag scrolls in its box, the rail labels stay visible, the read-off wraps, the charts stack, and the dark theme keeps the cell tints readable.

## Deviations

- The zigzag is a plain table, not `StateGrid`. `StateGrid` cells hold byte values and byte names, so they cannot carry letters. The plan allowed a table.
- The 200ms fade plays once when the zigzag is measured, not on each step, because this component has no stepping.
- The shared `LetterBars` writes its own visually hidden percentage summary next to the computed count sentence. Its y-axis ticks are fixed at 0, 5, 10 and 15, so a larger shared scale shows bars above 15 without labels. Both are in the shared component and were not changed here.
- The `role` prop of `LetterBars` triggers an `aria-role` lint warning in `RailLeak.tsx`. Lint exits 0.

## Gaps

- Page copy owned by 04-43 is not in this plan: the "Rails" label and helper, the key error, the "What it leaks" heading and summary sentence, and the worked and practice texts as page content.
- Reduced motion is set in CSS and not tested in a browser.
- The link lines cross the read-off text on a phone. Their layout was accepted, not redesigned.
