---
phase: 04-remaining-classical-ciphers
plan: 47
subsystem: catalogue
tags: [publish, catalogue, playfair, enigma, e2e]
requires:
  - 04-41 (Playfair page, attack map, share builder)
  - 04-42 (Enigma page, attack map, share builder, practice)
provides:
  - playfair and enigma entries available true (10 open pages)
  - e2e/playfair.spec.ts and e2e/enigma.spec.ts
affects: [04-48 (last publish step, extends the same lists)]
requirements-completed: []
status: partial
---

# Phase 4 Plan 47: Publish Playfair and Enigma Summary

**Playfair and Enigma are published: the catalogue shows 10 open pages and the page lists include both. Playfair passes its end-to-end checks. Enigma has one open failure: the attack anchor `demo-crib-dragging` does not land below the sticky header on a fresh load.**

## Built

- `app/catalogue/catalogue.json`: `playfair` and `enigma` set to `true`. No other entry changed.
- Engine tests: catalogue summary `42 pages in 10 families. 10 open.`, the ten available slugs, the technique rows (18 in all), the playfair and enigma share round trips, and the techniques index (10 pages).
- UI tests: attack index lists 10 pages, and the planned-page test uses `/ciphers/des` (still planned).
- e2e lists: alias, attacks, open-in-lab, responsive (plus the planned page moved to `/ciphers/des`), smoke (Playfair in the worker backstop, Enigma in the run-control loop), share (Playfair round trip in Encrypt), and a11y (planned page moved to `/ciphers/des`).
- `e2e/playfair.spec.ts`: load and console, 320 px, axe in both themes, the two anchors, the share link (no query string, keyword only in k), the too-short example in the Example select, and the practice break finds `ELIZABETHASTHEYDROVE`. All 8 pass.
- `e2e/enigma.spec.ts`: load and console, 320 px, axe in both themes, the no-claim sentence (opened from "About the checks"), the staged search with the practice settings hidden before it, and a fresh-page share link check (ciphertext in `i`, opens with it in the text field).

## Real names and shapes for later plans

- Playfair link: `i` the text as typed, `k` the keyword. No step player in Decrypt mode, so the round trip runs in Encrypt.
- Enigma link: `i` the ciphertext, `k` the settings form. The link opens in Decrypt mode by design, so it is not in the generic round trip.
- Enigma anchors: `demo-crib-dragging`, `demo-staged-search`. Playfair anchors: `demo-quadgram-anneal`, `attack-pair-scoring` (the index uses `indexAnchor`, so the plan's `attack-quadgram-anneal` is wrong).
- The staged-search check reads "Matches the practice settings. The practice key is II IV V / KEY / AAA / EZ KP LM BD." after a run of about 9 seconds; the search found `BD EZ KP LM` with stage 2 from candidate 1.

## Open failure (page, not fixed here)

- `e2e/enigma.spec.ts` "each attack anchor" and `e2e/attacks.spec.ts` "every link on the index" both fail for `ciphers/enigma#demo-crib-dragging`. On a fresh load the demo lands at y=0 under the 56 px sticky header, or does not scroll at all. A same-document hash change lands it at y=120, which is correct. `demo-staged-search` lands correctly. Cause not pinned to one line: the page's own hash effect (`app/algorithms/enigma/page.tsx`, the `scrollIntoView()` on the section id) and the demo wrapper have no scroll margin. Smallest fix: a `scroll-margin-top` on the demo anchor wrapper, as `.page-section` has in `app/ui/algorithm/sections.css`. Not edited, because `app/` is off limits to this track.

## Deviations

- `e2e/a11y.spec.ts` and `e2e/responsive.spec.ts` planned-page entries moved from `/ciphers/enigma` to `/ciphers/des`. Enigma is now published, so the entry would no longer test a planned page.
- `tests/engine/techniques.test.ts` took playfair and enigma as well (see 04-46).
- Enigma is kept out of the generic share round trip, with its own link test instead.

## Gaps

- The Enigma anchor failure above is open.
- Visuals: no new visual code in this plan, so no screenshot was taken for it.
