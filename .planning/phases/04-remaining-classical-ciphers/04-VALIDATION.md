---
phase: "04"
slug: "remaining-classical-ciphers"
status: audited
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-28"
audited: "2026-12-29"
---

# Phase 4: Validation Strategy

> Per-phase validation contract, audited on commit 3f1805a. Each row names the test that fails if the behaviour breaks. Rows marked "04-50" are covered by the tests of plan 04-50.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (projects `engine`, `ui`, `trials`) and Playwright 1.66 |
| **Config file** | `vitest.config.ts`, `playwright.config.ts` |
| **Quick run command** | `npx vitest run --project engine <file>` or `npx vitest run --project ui <file>` |
| **Full suite command** | `npm run test`, then `npm run build` and `npm run test:e2e` |

---

## Sampling Rate

- **After every task commit:** the engine or UI test file for that task
- **After every plan wave:** `npm run test`, `npm run lint`, `npm run typecheck`
- **Before `/gsd-verify-work`:** the full suite, the build and the e2e tests are green
- **Max feedback latency:** one task

---

## Requirement to Test Map

| Req ID | Behavior | Test Type | Test (file, test name) | Status |
|--------|----------|-----------|------------------------|--------|
| POLY-02 | Autokey round trip and PITFALLS vector | unit, property | `tests/engine/autokey.test.ts` "autokey encrypt and decrypt"; `tests/engine/autokey-trace.test.ts` "autokey encrypt trace" | green |
| POLY-02 | Every trace step agrees with the fast path | unit | `tests/engine/autokey-decrypt-trace.test.ts`, `tests/engine/autokey-trace.test.ts` | green |
| POLY-02 | Same key and text: Kasiski points to the key length on Vigenere, not on Autokey | unit, UI | `tests/engine/autokey-leak.test.ts` "working passage" (KASISKI_AUTOKEY_WORKING = no point); `tests/engine/autokey-leak-panels.test.ts` "Vigenere panel" and "Autokey panel" | green |
| POLY-02 | Default attack run recovers the practice primer | unit | `tests/engine/autokey-practice-search.test.ts` "the default climb at seed 7 ranks the hidden primer first" (added by audit); `tests/engine/autokey-attack.test.ts` "primer hill climb" | green |
| POLY-03 | Enigma stepping ADU, ADV, AEW, BFX; period 16,900; no self-map | unit, property | `tests/engine/enigma.test.ts` "steps ADU to ADV, then AEW, then BFX"; "never encrypts a letter to itself"; press loop to 16900 | green |
| POLY-03 | Ring tests and reciprocity (decrypt of encrypt is the input) | unit, property | `tests/engine/enigma.test.ts` plugboard and no-self-map block (random rings, window, plugboard); `tests/engine/enigma-foundation.test.ts` decrypt of working ciphertext | green |
| POLY-03 | No published full-machine vector claimed | unit | `tests/engine/enigma-published.test.ts` "with no committed source, the About the checks text is the no-claim sentence exactly"; e2e `e2e/enigma.spec.ts` "says it claims no published full-machine test vector" | green |
| POLY-03 | Crib positions: the true position is never ruled out | unit, property, UI | `tests/engine/enigma-crib.test.ts` "the true position of a crib is listed as possible"; "the practice text keeps every true position"; `tests/ui/enigma-crib-ui.test.tsx` | green |
| POLY-03 | Staged search recovers the practice message; cap and rates from committed file | unit, trials | `tests/engine/enigma-stage-replay.test.ts` "the staged search job"; `tests/engine/enigma-search.test.ts`; `tests/trials/enigma.test.ts` "every rate equals its successes over its texts" | green |
| TRAN-01 | Playfair vector, conventions, no equal-letter pair, pair and reverse | unit, property | `tests/engine/playfair.test.ts` "encrypts the published plaintext to the published ciphertext", "never writes a digram with two equal letters", "reverses every ordered pair"; `tests/engine/playfair-foundation.test.ts` | green |
| TRAN-01 | Default search recovers the practice text within the fixed budget | unit, trials, e2e | `tests/trials/playfair.test.ts` "commits the chosen budget"; e2e `e2e/playfair.spec.ts` "the practice break finds the known opening ELIZABETHASTHEYDROVE". Engine-level recovery not asserted | WARNING (e2e only) |
| TRAN-02 | Hill 2x2 and 3x3 vectors | unit, property | `tests/engine/hill-rail-properties.test.ts` "encrypts HI with [[3,3],[2,5]] to TC" (added by audit); `tests/engine/hill.test.ts` "encrypts the block ACT to POH" | green |
| TRAN-02 | Key with no inverse is refused | unit | `tests/engine/hill.test.ts` "refuses a 2 by 2 key with determinant 2"; "throws a typed HillKeyError when encrypting with a non-invertible key" | green |
| TRAN-02 | Known-plaintext solve handles both outcomes | unit | `tests/engine/hill.test.ts` "returns the 2 by 2 key exactly from known plaintext"; "refuses when the plaintext blocks have no inverse" | green |
| TRAN-02 | Random invertible keys: decrypt of encrypt is the padded text | property | `tests/engine/hill-rail-properties.test.ts` "decrypts to the padded plaintext for random invertible 2 by 2 keys" (added by audit) | green |
| TRAN-03 | Rail fence vector, round trip, equal letter counts | unit, property | `tests/engine/railfence.test.ts` "encrypts the plaintext with 3 rails to the published ciphertext"; `tests/engine/hill-rail-properties.test.ts` "round-trips random text for every rail count from 2 to 10" (added by audit) | green |
| TRAN-03 | Ranking of rails 2 to 10 | unit, trials | `tests/engine/rail-foundation.test.ts` brute-force ranking; `tests/trials/railfence.test.ts` "holds the research counts at 0.9 or better" | green |
| TRAN-04 | Columnar ZEBRAS vector, incomplete last row, equal letter counts | unit, property | `tests/engine/columnar.test.ts` "orders ZEBRAS as [4, 2, 1, 3, 5, 0]"; "encrypts the plaintext with ZEBRAS"; "leaves the missing cells of the last row empty"; "keeps the letter counts of the output equal to the input" | green |
| TRAN-04 | Search of widths 2 to 12 | unit, trials | `tests/engine/columnar-attack.test.ts` "returns eleven entries for widths 2 to 12"; `tests/trials/columnar.test.ts` "holds 44 cells" | green |
| TRAN-04 | Columns moved by pointer, keyboard and buttons, same result | UI, e2e | `tests/ui/column-board.test.tsx` "keyboard pick-up: Space, Right, Right, Space"; "a pointer drag ... gives the same order and readout as the keyboard"; "the Move right button gives the same order" | green |
| LERN-04 | No ranking below 200 letters | unit | `tests/engine/identify-analyse.test.ts` "under 200 letters the ranking is too short"; `tests/engine/identify.test.ts` "returns too-short ... for a 199 letter text" | green |
| LERN-04 | Autokey and Enigma tie from 200 to 400, ties by measured rule | unit, UI | `tests/engine/identify-report.test.ts` "applies from 200 to 400 letters, inclusive"; "does not apply at 401 letters" | green |
| LERN-04 | Accuracy shown equals the committed file, from shipped ranking code | unit, trials | `tests/trials/identify.test.ts` "reproduces the committed confusion counts at every length"; "names the tie rule that the accuracy file was scored with" | green |
| All | Each new trace passes the trace checker | unit | `tests/engine/hill-foundation.test.ts` "the working example trace passes traceViolations"; `tests/engine/playfair-foundation.test.ts`, `tests/engine/rail-foundation.test.ts`, `tests/engine/columnar-foundation.test.ts`, `tests/engine/enigma-foundation.test.ts`, `tests/engine/autokey-foundation.test.ts` (all call traceViolations) | green |
| All | Practice passages do not overlap the working example, lab example or other practice texts | unit | `tests/engine/practice-overlap.test.ts` | 04-50 |
| All | Every page and lab section loads, links, anchors and shares; no console error; no horizontal scroll at 320 px; axe both themes | e2e | `e2e/playfair.spec.ts`, `e2e/enigma.spec.ts`, `e2e/columnar.spec.ts`, `e2e/rail-fence.spec.ts`, `e2e/hill.spec.ts`, `e2e/autokey.spec.ts` (load, 320 px, axe, anchors, share). 320 px and final sweep owned by 04-50 | 04-50 (320 px) |
| Privacy | Texts and keys never reach the query string or the network; CSP holds | e2e | `e2e/privacy-csp.spec.ts` (extended) | 04-50 |

---

## Wave 0 Requirements

- [x] Engine test files for the six ciphers and identification
- [x] UI tests for the signal path, crib strip, Playfair square, matrix, zigzag, column board and identification section
- [x] e2e coverage for the six pages, extending the existing specs
- [x] Committed measuring scripts and reliability files, run on the product engine

---

## Gaps Found by Audit (3f1805a)

| Gap | Requirement | Result |
|-----|-------------|--------|
| Hill 2x2 hand vector absent | TRAN-02 | FILLED: `tests/engine/hill-rail-properties.test.ts`, green |
| Random round trip and letter counts for rail fence absent | TRAN-03 | FILLED: same file, green |
| Hill random invertible key property absent | TRAN-02 | FILLED: same file, green |
| Autokey default climb not asserted on the engine with the practice ciphertext | POLY-02 | FILLED: `tests/engine/autokey-practice-search.test.ts`, green |
| Playfair default search recovery of practice text asserted only in e2e | TRAN-01 | WARNING: not filled in this audit; e2e covers the opening |

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Pages work in Firefox and Safari | All | Not in CI | Open each new page and run one attack on each |
| Screen reader pass | All | Needs a person | Signal path, crib strip, square, column board and identification ranking |
| Touch use on a real phone | TRAN-04, POLY-03 | Emulation is not the same as touch | Move columns, drag the crib, open More settings |

---

## Validation Sign-Off

- [x] All requirement rows have an automated check or a named owner (04-50)
- [x] No three tasks in a row without an automated check
- [x] No watch-mode flags
- [x] Practice overlap, privacy, build and registry checks landed with plan 04-50, and 320 px is in `e2e/responsive.spec.ts`
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-29. Playfair recovery of the practice text is checked in the browser (`e2e/playfair.spec.ts`), not at engine level
