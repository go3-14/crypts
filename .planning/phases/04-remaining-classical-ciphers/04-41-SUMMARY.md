---
phase: 04-remaining-classical-ciphers
plan: 41
subsystem: ui
tags: [playfair, page, player, share, keyword, route]

requires:
  - phase: 04-34
    provides: PlayfairSquare with the pair rule line and conventions
  - phase: 04-35
    provides: SquareSearchPanel for the How it breaks section
provides:
  - Playfair cipher page with overview, how it works, what it leaks and how it breaks sections
  - PlayfairKeyArea keyword field with the UI-SPEC messages
  - Too-short example of 100 letters in the example list
  - Share link that carries the keyword and the plaintext, never the practice key
affects: [catalogue, 04-42]

status: complete
---

# Phase 4 Plan 41: Playfair page Summary

**Playfair page assembled from the square, the player, the leak and the search panel, with a keyword field and shareable state in the fragment**

## Performance

- **Tasks:** see plan
- **Files modified:** page, page.css, PlayfairKeyArea, examples, practice, foundation and page tests

## Accomplishments

- The page renders four sections in the order of the UI-SPEC, with the status Broken and the quantum marker set to Not applicable.
- The encrypt player draws the keyword square, the digram tape and the output, and marks the pair rule for each step.
- The decrypt mode shows the square and the decrypted text, or the reason when the ciphertext has an odd length.
- The keyword field reports "Use letters only." for invalid input and keeps the last valid output.
- The practice keyword is shown only after a matching check or a confirmed give-up in the dialog "Show the practice key?".
- The too-short example (100 letters) moved from the practice file to the examples list.
- Share state is read from and written to the URL fragment; the practice break is never restored from a link.

## Decisions Made

- The practice keyword text is shown after a confirmed give-up as "The practice key is {keyword}." in a status line.
- Keyword spaces are stripped when a link is restored; a link never carries the break.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Practice key line was missing after a confirmed give-up**
- **Found during:** page tests
- **Issue:** The panel revealed the key only on a match, so a confirmed give-up showed nothing.
- **Fix:** The page shows the status line after a confirmed give-up; the panel reveals only on a match, and its unused `givenUp` prop was removed.

## Deferred Issues

- The catalogue entry for Playfair stays `available: false`; it is opened by the track after the visual review and is not part of this commit.
- At 320px only the top of the page (header, status, encrypt panel and keyword field) was reviewed in a crop; the lower sections were not reviewed at 320px.

## Self-Check: PASSED
