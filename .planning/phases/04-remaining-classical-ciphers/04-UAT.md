---
status: testing
phase: 04-remaining-classical-ciphers
source: [04-50-SUMMARY.md]
started: 2026-12-28T21:49:31Z
updated: 2026-12-28T21:49:31Z
---

## Current Test

number: 1
name: Firefox and Safari
expected: |
  The six new pages (Autokey, Enigma machine, Playfair, Rail fence, Columnar transposition, Hill) and the lab draw and
  respond as in Chromium, and one attack runs on each of the six pages.
awaiting: user response

## Tests

### 1. Firefox and Safari
expected: The six new pages and the lab draw and respond as in Chromium, and one attack runs on each of the six pages.
steps: Open each page in Firefox, then in Safari, at a desktop width. Run one attack on each page and open the lab.
result: [pending]

### 2. Screen reader
expected: The Playfair square, the Enigma signal path and the columnar board are announced clearly, with their labels and values, as the step player moves.
steps: With a screen reader on, open the Playfair page, the Enigma page and the Columnar transposition page. Step through the square, the signal path and the board with the keyboard.
result: [pending]
screen reader: [pending]

### 3. Columnar hand board by touch on a phone
expected: Columns move by touch, with the buttons and by dragging, and the reading and both scores update. The board scrolls inside its own box, not the page.
steps: On a real phone, open the Columnar transposition page, set a width on the hand board, move one column with its buttons and drag another.
result: [pending]
device: [pending]

### 4. Lab "Which cipher is this?" on a phone
expected: On a phone, the section shows its measurements, a guess can be chosen, and the ranking appears after the request. The page does not scroll sideways.
steps: On a real phone, open the lab, paste a text into its input, scroll to "Which cipher is this?", choose a guess and ask for the ranking.
result: [pending]
device: [pending]

## Summary

total: 4
passed: 0
issues: 0
pending: 4
skipped: 0
blocked: 0

## Gaps
