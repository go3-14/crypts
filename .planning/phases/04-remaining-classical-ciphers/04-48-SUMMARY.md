---
phase: 04-remaining-classical-ciphers
plan: 48
subsystem: catalogue
tags: [publish, catalogue, rail-fence, columnar, e2e]
requires:
  - 04-43 (rail fence page, attack map, share builder, practice)
  - 04-44 (columnar page, attack map, share builder, practice)
provides:
  - rail-fence and columnar-transposition entries available true (12 open pages, the last publish step)
  - e2e/rail-fence.spec.ts and e2e/columnar.spec.ts
affects: [phase verification (all twelve planned pages are now open)]
requirements-completed: []
status: partial
---

# Phase 4 Plan 48: Publish Rail fence and Columnar transposition Summary

**Rail fence and columnar transposition are published: the catalogue shows 12 open pages, and every page list includes them. Columnar passes all its end-to-end checks. Rail fence has one open failure: the attack anchor `demo-brute-force-rails` does not land below the sticky header on a fresh load.**

## Built

- `app/catalogue/catalogue.json`: `rail-fence` and `columnar-transposition` set to `true`. No other entry changed.
- Engine tests: summary `42 pages in 10 families. 12 open.`, the twelve available slugs, the technique rows (20 in all, `brute-force-keys` and `column-anagramming` locked), the rail and columnar share round trips, and the techniques index (12 pages).
- UI tests: attack index lists 12 pages, header says "on 12 pages".
- e2e lists: alias, attacks, open-in-lab, responsive, smoke (columnar in the worker backstop with "Run the width and order search"), share (rail fence round trip in Encrypt, with the step and section not compared).
- `e2e/rail-fence.spec.ts`: load and console, 320 px, axe in both themes, anchor, working example ciphertext and share link (text and rail count), and the practice ranking. The top ranked count is the practice count, and no ranked row is shown before "Rank the rail counts" is pressed. 6 of 7 pass; the anchor check fails (see below).
- `e2e/columnar.spec.ts`: load and console, 320 px, axe in both themes, anchor, the share link (keyword in k, only known payload fields, no column order), and the practice search finds `ONSATURDAYMORNINGELIZABETH` within seconds. All 7 pass.

## Real names and shapes for later plans

- Rail link: `i` the text, `k` the rail count, no section (the page writes `sectionId: null`). The link restores the text, mode and count, never the step (plan 04-43), so the round trip checks the text and key only.
- Columnar link: `i` the text, `k` the keyword. The page has no mode control, so the link is checked in its own spec, not in the generic round trip.
- Anchors: `demo-brute-force-rails` (the only rail row, live below), `demo-anagram-columns` (live below, limited). The plan's `attack-` names are wrong for these live rows: the index uses `indexAnchor`.
- Rail has no run control, so it has no smoke entry. Its practice ranking is started by "Rank the rail counts".

## Open failure (page, not fixed here)

- `e2e/rail-fence.spec.ts` "each attack anchor" fails for `ciphers/rail-fence#demo-brute-force-rails`. Measured on fresh loads: on one load the demo lands at y=402 with the header bottom at 56 (correct); on the next fresh load it does not scroll at all (scrollY 0). This is the same behaviour as Enigma's `demo-crib-dragging`: the hash scroll on a fresh load does not reliably land the demo below the sticky header. Cause is in the page's hash handling and layout settling after hydration, not in the test. Smallest fix: re-apply the hash scroll once after hydration and layout settle, and give the demo wrapper a `scroll-margin-top` as `.page-section` has. Not edited, because `app/` is off limits to this track.
- `e2e/attacks.spec.ts` "every link on the index" still fails for `ciphers/enigma#demo-crib-dragging` (plan 04-47's open failure, unchanged).

## Deviations

- `e2e/share.spec.ts`: rail fence was added to the generic round trip with `restoresStep: false` and `carriesSection: false`, because the page restores neither the step nor a section.
- Columnar is not in the generic round trip (no mode control).
- `e2e/smoke.spec.ts`: no rail entry (no run control on the page).

## Gaps

- Rail fence anchor landing is open (above).
- Visuals: no new visual code in this plan, so no screenshot was taken for it.
