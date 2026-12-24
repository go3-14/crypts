---
phase: "03"
slug: "monoalphabetic-ciphers-and-analysis-lab"
status: complete
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-24"
---

# Phase 3: Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Built from the Validation Architecture section of 03-RESEARCH.md.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (projects `engine`, `ui`, `trials`) and Playwright 1.66.0 |
| **Config file** | `vitest.config.ts`, `playwright.config.ts` |
| **Quick run command** | `npm run test:engine -- <file>` or `npm run test:ui -- <file>` |
| **Full suite command** | `npm run test`, then `npm run build` and `npm run test:e2e` |
| **Estimated runtime** | About 2 minutes 20 seconds with the suites side by side |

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
| MONO-01 | Caesar encrypt and decrypt round trip; chi-squared ranking returns the true shift at 40 letters in at least 98 percent of texts (988 of 1,000 in the committed measurement) | unit, property | `npm run test:engine -- tests/engine/caesar` | Yes |
| MONO-01 | Shift wheel sets the key and highlights the letter pair | UI | `npm run test:ui -- tests/ui/caesar` | Yes |
| MONO-02 | Atbash equals affine a=25, b=25 for all 26 letters; decrypt is the same map | unit | `npm run test:engine -- tests/engine/atbash` | Yes |
| MONO-03 | `solveTwoPairs` returns exactly the outcomes in Q6, including the worked examples and the 12-key case | unit | `npm run test:engine -- tests/engine/affine-solve` | Yes |
| MONO-03 | Invalid multiplier is never encrypted and never listed as a valid key | unit, UI | `npm run test:engine -- tests/engine/affine` | Yes |
| MONO-03 | 312 keys ranked by the letter-pair score (UI-SPEC C33); reliability is measured in the build and stored in a committed file | engine, trials | `npx vitest run --project trials` (new file) | Yes |
| MONO-04 | Hill climb never moves a locked letter; same seed gives same swap log; replay re-computes the final score | unit, property | `npm run test:engine -- tests/engine/substitution` | Yes |
| MONO-04 | Too-short example: best key score above the true key score, over many seeds | unit | `npm run test:engine -- tests/engine/substitution-short` | Yes |
| MONO-04 | Expected success table shown before the run matches the stored measured table | unit | `npm run test:engine -- tests/engine/substitution`, `npm run test:ui -- tests/ui/substitution-reliability` | Yes |
| MONO-04 | Hand board fills the text and keeps locks | UI | `npm run test:ui -- tests/ui/hand-board` | Yes |
| ANLZ-01 | Letter frequency bars and English reference | UI, unit | existing `tests/engine/analysis-basic.test.ts` plus new lab test | Yes |
| ANLZ-02 | Digram heatmap has 676 cells; hover and focus show exact counts; keyboard moves focus | UI | `npm run test:ui -- tests/ui/heatmap26` | Yes |
| ANLZ-03 | Top digrams and trigrams match a hand-counted sample | unit | `npm run test:engine -- tests/engine/ngram` | Yes |
| ANLZ-04 | IoC null under two letters; entropy 4.70 for uniform letters in the test sample; reference constants labelled | unit | `npm run test:engine -- tests/engine/lab-model` | Yes |
| ANLZ-05 | Kasiski table on the moved component | UI | existing `tests/ui/leak-ioc.test.tsx` (updated import path) | Yes |
| ANLZ-06 | Displacement coincidence per lag; the Vigenère example, key CIPHER, is highest at multiples of 6 | unit | `npm run test:engine -- tests/engine/lab-model` | Yes |
| SITE-03 | Index lists techniques from built pages only; every technique has one name; each live anchor exists in the rendered page | unit, UI, e2e | `npm run test:engine -- tests/engine/techniques`, `npm run test:e2e -- e2e/attacks.spec.ts` | Yes |
| SITE-03 | `/lab`, `/attacks`, `lab.html`, `attacks.html` load with no console error | e2e | `npm run test:e2e -- e2e/alias.spec.ts e2e/routes.spec.ts` | Yes |
| SITE-03 | Deep link `#s1=...&attack-<id>` keeps both the share state and the anchor | e2e | `npm run test:e2e -- e2e/share.spec.ts` | Yes |
| Privacy | "Open in the lab" puts no text in the query string; the CSP still holds | e2e | `npm run test:e2e -- e2e/privacy-csp.spec.ts` | Yes |

---

## Wave 0 Requirements

- [x] `tests/engine/caesar.test.ts`, `atbash.test.ts`, `affine.test.ts`, `affine-solve.test.ts` (Q6 outcomes)
- [x] `tests/engine/substitution.test.ts` (locks, determinism, replay, bounded log)
- [x] `tests/engine/substitution-short.test.ts` (the C44 sentence, many seeds, 20 restarts)
- [x] `tests/engine/ngram.test.ts`, `lab-model.test.ts`, `lab-reference.test.ts` (Q7 references)
- [x] `tests/engine/techniques.test.ts` (grouping, one name per technique id, built-page rule)
- [x] `tests/engine/gen-quadgram-table.test.ts` (regenerate the quadgram and trigram tables from a small fixture and compare with the committed files, as `gen-bigram-table.test.ts` does)
- [x] `tests/trials/monoalphabetic.test.ts` (reliability within the measured bands for Caesar, affine and substitution, with fixed seeds and fewer trials)
- [x] `tests/ui/heatmap26.test.tsx`, `tests/ui/hand-board.test.tsx`, `tests/ui/attack-index.test.tsx`
- [x] `e2e/lab.spec.ts`, `e2e/attacks.spec.ts`; extend `e2e/alias.spec.ts`, `e2e/share.spec.ts`, `e2e/privacy-csp.spec.ts`
- [x] Update import paths in `tests/ui/histograms.test.tsx` and `tests/ui/leak-ioc.test.tsx`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Firefox and Safari | All | The automated tests run in Chromium | Open the four cipher pages, `/lab` and `/attacks`. Run one attack on each cipher page |
| Screen reader pass | MONO-01, MONO-04, ANLZ-02 | Automated checks do not judge how announcements read | Use the wheel, the hand board with its locks, and the heatmap |
| Hand board on a real phone | MONO-04 | Emulation does not cover the phone's own keyboard | Enter three guesses and lock one by touch |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** complete on 2026-12-25. Every row has a passing test. The manual checks above are still open.
