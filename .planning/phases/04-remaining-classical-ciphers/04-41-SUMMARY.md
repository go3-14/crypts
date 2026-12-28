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

## After review (part B)

Review part B findings and the earlier wip work on the Playfair page, closed in one commit.

1. **Curve thinning (fix 1).** `PlayfairCurveSampler` keeps the score curve spread over the whole run: the stride doubles when the kept points fill up, so early points stay. Test: a long run keeps points from every tenth of the run, and a real run with more than 500 chunks does too (`tests/engine/playfair-search.test.ts`). Substitution and Enigma draw their curves through the shared `thinCurve` in `app/ui/analysis/curve.ts`, which spaces points evenly over the whole list and keeps the first and last point, so they do not drop every other point. No change was needed there.
2. **Worked step words (fix 2).** The worked text goes in `\text{...}`, so "IT is rectangle: DN" keeps its spaces. Test in `tests/engine/playfair.test.ts`.
3. **Reliability copy (fix 3).** "Shorter text is less reliable, and the note below gives the measured rate." replaces "Shorter text often fails" in the panel and in UI-SPEC section 3.
4. **Rotated practice square (fix 4).** When the best square is the practice square with rows or columns rotated, the check adds "This square is the practice square with its rows or columns rotated. It decrypts every pair the same way." Decided by `isRotatedPracticeSquare` in `rotation.ts`. Tests in `tests/engine/playfair-rotation.test.ts` and `tests/ui/playfair-breaks.test.tsx`.
5. **Attack map cells (fix 5).** Both rows are "Live, below", since the break panel runs both scorers. The result sentence for letter-pair scoring is plain ("The squares ranked by how English their letter pairs look").
6. **Frames (fix 6).** The heatmap draws its own single frame with 12px corners, and the "HI becomes EB" box uses the same border and radius as the other panels (`PlayfairLeak.css`, `PairReverse.css`).
7. **Keyword spaces (B-03).** Spaces are dropped before the keyword is checked, as the engine drops them. The helper says so. Tests in `tests/ui/playfair-page.test.tsx`; UI-SPEC section 3 updated.
8. **Scorer change during a table load (B-04).** A launch token drops a table load that ends after a later Run or scorer change, so an old scorer never starts and Run is enabled again. Test: `tests/ui/playfair-scorer-race.test.tsx`, which fails without the fix.
9. **Decrypt and the limit note (B-14).** Decrypt has no step player, so it shows no limit note and decrypts the whole text. The limit note applies to Encrypt only. Test in `tests/ui/playfair-page.test.tsx`.
10. **Odd-length guard (B-20).** `PlayfairAnneal` throws a `RangeError` for an odd-length ciphertext. Test in `tests/engine/playfair-search.test.ts`.
