---
phase: "03"
slug: "monoalphabetic-ciphers-and-analysis-lab"
status: draft
nyquist_compliant: false
wave_0_complete: false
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
| **Estimated runtime** | Not measured |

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
| MONO-01 | Caesar encrypt and decrypt round trip; chi-squared ranking returns the true shift at 40 letters in at least 98 percent of seeded trials | unit, property | `npm run test:engine -- tests/engine/caesar` | No, Wave 0 |
| MONO-01 | Shift wheel sets the key and highlights the letter pair | UI | `npm run test:ui -- tests/ui/caesar` | No, Wave 0 |
| MONO-02 | Atbash equals affine a=25, b=25 for all 26 letters; decrypt is the same map | unit | `npm run test:engine -- tests/engine/atbash` | No, Wave 0 |
| MONO-03 | `solveTwoPairs` returns exactly the outcomes in Q6, including the worked examples and the 12-key case | unit | `npm run test:engine -- tests/engine/affine-solve` | No, Wave 0 |
| MONO-03 | Invalid multiplier is never encrypted and never listed as a valid key | unit, UI | `npm run test:engine -- tests/engine/affine` | No, Wave 0 |
| MONO-03 | 312 keys ranked by the letter-pair score (UI-SPEC C33); reliability is measured in the build and stored in a committed file | engine, trials | `npx vitest run --project trials` (new file) | No, Wave 0 |
| MONO-04 | Hill climb never moves a locked letter; same seed gives same swap log; replay re-computes the final score | unit, property | `npm run test:engine -- tests/engine/substitution` | No, Wave 0 |
| MONO-04 | Too-short example: best key score above the true key score, over many seeds | unit | `npm run test:engine -- tests/engine/short-example` | No, Wave 0 |
| MONO-04 | Expected success table shown before the run matches the stored measured table | unit | `npm run test:engine -- tests/engine/reliability-table` | No, Wave 0 |
| MONO-04 | Hand board fills the text and keeps locks | UI | `npm run test:ui -- tests/ui/hand-board` | No, Wave 0 |
| ANLZ-01 | Letter frequency bars and English reference | UI, unit | existing `tests/engine/analysis-basic.test.ts` plus new lab test | Partial |
| ANLZ-02 | Digram heatmap has 676 cells; hover and focus show exact counts; keyboard moves focus | UI | `npm run test:ui -- tests/ui/lab-heatmap` | No, Wave 0 |
| ANLZ-03 | Top digrams and trigrams match a hand-counted sample | unit | `npm run test:engine -- tests/engine/ngram` | No, Wave 0 |
| ANLZ-04 | IoC null under two letters; entropy 4.70 for uniform letters in the test sample; reference constants labelled | unit | `npm run test:engine -- tests/engine/entropy` | No, Wave 0 |
| ANLZ-05 | Kasiski table on the moved component | UI | existing `tests/ui/leak-ioc.test.tsx` (updated import path) | Partial |
| ANLZ-06 | Displacement coincidence per lag; Vigenère key LEMON shows spikes at lags 5 and 10 | unit | `npm run test:engine -- tests/engine/displacement` | No, Wave 0 |
| SITE-03 | Index lists techniques from built pages only; every technique has one name; each live anchor exists in the rendered page | unit, UI, e2e | `npm run test:engine -- tests/engine/techniques`, `npm run test:e2e -- e2e/attacks.spec.ts` | No, Wave 0 |
| SITE-03 | `/lab`, `/attacks`, `lab.html`, `attacks.html` load with no console error | e2e | `npm run test:e2e -- e2e/alias.spec.ts e2e/routes.spec.ts` | Partial (add cases) |
| SITE-03 | Deep link `#s1=...&attack-<id>` keeps both the share state and the anchor | e2e | `npm run test:e2e -- e2e/share.spec.ts` | Partial (add case) |
| Privacy | "Open in the lab" puts no text in the query string; the CSP still holds | e2e | `npm run test:e2e -- e2e/privacy-csp.spec.ts` | Partial (add case) |

---

## Wave 0 Requirements

- [ ] `tests/engine/caesar.test.ts`, `atbash.test.ts`, `affine.test.ts`, `affine-solve.test.ts` (Q6 outcomes)
- [ ] `tests/engine/substitution.test.ts` (locks, determinism, replay, bounded log)
- [ ] `tests/engine/short-example.test.ts` (the C44 sentence, many seeds, 20 restarts)
- [ ] `tests/engine/ngram.test.ts`, `entropy.test.ts`, `displacement.test.ts` (Q7 references)
- [ ] `tests/engine/techniques.test.ts` (grouping, one name per technique id, built-page rule)
- [ ] `tests/engine/ngram-table.test.ts` (regenerate the quadgram and trigram tables from a small fixture and compare with the committed files, as `gen-bigram-table.test.ts` does)
- [ ] `tests/trials/monoalphabetic.test.ts` (reliability within the measured bands for Caesar, affine and substitution, with fixed seeds and fewer trials)
- [ ] `tests/ui/lab-heatmap.test.tsx`, `tests/ui/hand-board.test.tsx`, `tests/ui/attack-index.test.tsx`
- [ ] `e2e/lab.spec.ts`, `e2e/attacks.spec.ts`; extend `e2e/alias.spec.ts`, `e2e/share.spec.ts`, `e2e/privacy-csp.spec.ts`
- [ ] Update import paths in `tests/ui/histograms.test.tsx` and `tests/ui/leak-ioc.test.tsx`

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Firefox and Safari | All | The automated tests run in Chromium | Open the four cipher pages, `/lab` and `/attacks`. Run one attack on each cipher page |
| Screen reader pass | MONO-01, MONO-04, ANLZ-02 | Automated checks do not judge how announcements read | Use the wheel, the hand board with its locks, and the heatmap |
| Hand board on a real phone | MONO-04 | Emulation does not cover the phone's own keyboard | Enter three guesses and lock one by touch |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
