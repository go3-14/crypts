---
phase: "04"
slug: "remaining-classical-ciphers"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-28"
---

# Phase 4: Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Built from the Validation Architecture section of 04-RESEARCH.md.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (projects `engine`, `ui`, `trials`) and Playwright 1.66.0 |
| **Config file** | `vitest.config.ts`, `playwright.config.ts` |
| **Quick run command** | `npx vitest run --project engine <file>` or `npx vitest run --project ui <file>` |
| **Full suite command** | `npm run test`, then `npm run build` and `npm run test:e2e` |

---

## Sampling Rate

- **After every task commit:** the engine or UI test file for that task
- **After every plan wave:** `npm run test`, `npm run lint`, `npm run typecheck`
- **Before `/gsd-verify-work`:** the full suite, the build and the e2e tests are green. Run e2e with Playwright's own headless shell, which is what CI uses
- **Max feedback latency:** one task

---

## Requirement to Test Map

The planner assigns task ids. File names may change in the plans, but every row needs a test.

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|--------------|
| POLY-02 | Autokey round trip and the PITFALLS vector; every trace step agrees with the fast path | unit, property | `npx vitest run --project engine tests/engine/autokey` | Wave 0 |
| POLY-02 | With the same key and text, Kasiski points to the key length on Vigenere and not on Autokey | unit, UI | `npx vitest run --project engine tests/engine/autokey-leak` | Wave 0 |
| POLY-02 | The default attack run recovers the practice primer | unit | `npx vitest run --project engine tests/engine/autokey-attack` | Wave 0 |
| POLY-03 | Enigma stepping (ADU, ADV, AEW, BFX), period 16,900, ring tests, reciprocity, no self-map | unit, property | `npx vitest run --project engine tests/engine/enigma` | Wave 0 |
| POLY-03 | No published worked message is committed, so the page makes no published-vector claim. tests/engine/enigma-published.test.ts checks that the About the checks text is the no-claim sentence, and that a committed source changes it | unit | `npx vitest run --project engine tests/engine/enigma-published` | Done (plan 04-42, Open Item 21 closed) |
| POLY-03 | Crib positions: the true position is never ruled out | unit, property, UI | `npx vitest run --project engine tests/engine/enigma-crib` | Wave 0 |
| POLY-03 | The staged search recovers the practice message, and its cap and rates come from the committed file | unit, trials | `npx vitest run --project trials` | Wave 0 |
| TRAN-01 | Playfair vector, conventions, no equal-letter pair, pair and reverse | unit, property | `npx vitest run --project engine tests/engine/playfair` | Wave 0 |
| TRAN-01 | The default search recovers the practice text within the fixed budget | unit, trials | `npx vitest run --project trials` | Wave 0 |
| TRAN-02 | Hill 2x2 and 3x3 vectors, a key with no inverse is refused, the known-plaintext solve handles both outcomes | unit, property | `npx vitest run --project engine tests/engine/hill` | Wave 0 |
| TRAN-03 | Rail fence vector, round trip, equal letter counts, ranking of rails 2 to 10 | unit, property | `npx vitest run --project engine tests/engine/railfence` | Wave 0 |
| TRAN-04 | Columnar ZEBRAS vector, incomplete last row, equal letter counts, search of widths 2 to 12 | unit, property | `npx vitest run --project engine tests/engine/columnar` | Wave 0 |
| TRAN-04 | Columns can be moved with pointer, keyboard and buttons, with the same result | UI, e2e | `npx vitest run --project ui tests/ui/column-board` | Wave 0 |
| LERN-04 | No ranking below 200 letters, the Autokey and Enigma tie from 200 to 400, ties by the measured rule | unit, UI | `npx vitest run --project engine tests/engine/identify` | Wave 0 |
| LERN-04 | Accuracy shown equals the committed file, produced by the shipped ranking code | unit | `npx vitest run --project engine tests/engine/identify` | Wave 0 |
| All | Each new trace passes the trace checker | unit | `npx vitest run --project engine` | Wave 0 |
| All | Practice passages do not overlap the working example, the lab example or any other practice text | unit | `npx vitest run --project engine tests/engine/practice-overlap` | Wave 0 |
| All | Every page and lab section loads, links, anchors and shares; no console error; no horizontal scroll at 320px; axe in both themes | e2e | `npm run test:e2e` | Wave 0 |
| Privacy | Texts and keys never reach the query string or the network, and the CSP still holds | e2e | `npm run test:e2e -- e2e/privacy-csp.spec.ts` | Extend |

---

## Wave 0 Requirements

- [ ] Engine test files for the six ciphers and identification, written with or before the code they test
- [ ] UI tests for the signal path, crib strip, Playfair square, matrix, zigzag, column board and identification section
- [ ] e2e coverage for the six pages, extending the existing specs
- [ ] Committed measuring scripts and reliability files, run on the product engine

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Pages work in Firefox and Safari | All | Not in CI | Open each new page and run one attack on each |
| Screen reader pass | All | Needs a person | Signal path, crib strip, square, column board and identification ranking |
| Touch use on a real phone | TRAN-04, POLY-03 | Emulation is not the same as touch | Move columns, drag the crib, open More settings |

---

## Validation Sign-Off

- [ ] All tasks have an automated check
- [ ] No three tasks in a row without an automated check
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
