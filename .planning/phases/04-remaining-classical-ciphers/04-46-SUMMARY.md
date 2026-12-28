---
phase: 04-remaining-classical-ciphers
plan: 46
subsystem: catalogue
tags: [publish, catalogue, autokey, hill, e2e]
requires:
  - 04-39 (Autokey page, attack map, share builder)
  - 04-40 (Hill page, attack map, share builder)
provides:
  - autokey and hill entries available true in app/catalogue/catalogue.json (8 open pages)
  - AUTOKEY_ATTACK_MAP and HILL_ATTACK_MAP rows in the technique, index and share lists
  - e2e/autokey.spec.ts and e2e/hill.spec.ts
affects: [04-47, 04-48 (their publish steps extend the same lists)]
requirements-completed: []
status: complete
---

# Phase 4 Plan 46: Publish Autokey and Hill Summary

**Autokey and Hill are published: the catalogue shows 8 open pages, and every page list includes both pages, with e2e checks for each.**

## Built

- `app/catalogue/catalogue.json`: the `autokey` and `hill` flags are `true`. No other entry changed.
- `tests/engine/catalogue.test.ts`: summary string `42 pages in 10 families. 8 open.`, open count 8, and the list of available slugs.
- `tests/engine/attack-map-technique.test.ts`: `ALL_ROWS` takes the five new rows (14 in all). Each new row has its technique, cause and feasibility locked from the map. `pageOf` names the two new pages.
- `tests/engine/share/monoalphabetic-share.test.ts`: round trips for an autokey payload (`buildAutokeyPayload`, primer in `k`) and a hill payload (`buildHillPayload`, key `DDCF` in `k`).
- `tests/ui/attack-index.test.tsx`: eight pages in the list, the header says "on 8 pages".
- `e2e/alias.spec.ts`, `e2e/attacks.spec.ts`, `e2e/open-in-lab.spec.ts`, `e2e/responsive.spec.ts`, `e2e/smoke.spec.ts`, `e2e/share.spec.ts`: one entry each for autokey and hill.
- `e2e/autokey.spec.ts`: load and console check, 320 px overflow, axe in light and dark, the three attack anchors, the share link decodes to the ciphertext the page shows, and the practice primer search finds `SISTER`.
- `e2e/hill.spec.ts`: the same checks, the 3 by 3 example gives `POH` for `ACT` (checked in the Result grid after Go to end), and the known-plaintext solve shows `Key found: 3 3; 2 5.`.

## Real names and shapes for later plans

- Autokey link: `i` holds the ciphertext in Encrypt, `k` the primer as typed. The Encrypt link restores plaintext letters only (spaces are not in the ciphertext).
- Hill link: `i` holds the text as typed (plaintext in Encrypt), `k` the key as 4 or 9 letters in row order.
- Hill has no step player in Decrypt mode (it shows "Decrypted text"), so the share round trip runs in Encrypt only.
- Autokey anchors: `demo-primer-hill-climb`, `demo-probable-word`, `demo-per-chain`. Hill anchors: `demo-known-plaintext`, `attack-brute-force-2x2`.
- Autokey and Hill do not preload an attack worker, so the worker backstop in `smoke.spec.ts` does not apply to them. Their smoke check only asserts the run control is visible.

## Deviations

- `tests/engine/techniques.test.ts` (not in the plan's file list): its real-map fixture lists the open pages, so it took autokey and hill too, and expects 8 pages. Without this the fixture would describe six pages while the catalogue shows eight.
- `e2e/share.spec.ts` round trip for autokey compares the restored text with letters only in Encrypt mode. The page restores the plaintext from the ciphertext, which has no spaces. Recorded as a finding, not a test change: the link has no spaces to restore.
- `e2e/smoke.spec.ts`: the two new run-control checks are a separate loop, not the worker backstop loop (see above).

## Gaps

- Visuals: this plan adds no new visual, so no screenshot was taken for it.
- The full e2e suite and the whole engine project run once at the end of the track, not here.
