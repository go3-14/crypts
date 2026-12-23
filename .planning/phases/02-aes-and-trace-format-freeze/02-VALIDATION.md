---
phase: "02"
slug: "aes-and-trace-format-freeze"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-23"
---

# Phase 02: Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (engine, ui and trials projects), fast-check, Playwright, axe-core |
| **Config file** | `vitest.config.ts`, `playwright.config.ts`, `tsconfig.engine.json` |
| **Quick run command** | `npx vitest run --project engine` |
| **Full suite command** | `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` |
| **Estimated runtime** | about 2 seconds for the quick run; measure the full suite during execution |

## Sampling Rate

- **After every task commit:** quick run
- **After every plan wave:** typecheck, lint and all Vitest projects
- **Before `/gsd-verify-work`:** full suite green

## Per-Requirement Verification Map

Each row names the plan task (`02-NN-TK`) that creates or runs the check. Wave 0 files are created by that task, so the verify command fails until the task is done. The wave of each plan is in its frontmatter and in ROADMAP.md.

| Req ID | Behavior | Test Type | Automated Command | File Exists? | Task ID |
|--------|----------|-----------|-------------------|-------------|---------|
| BLCK-05 | Round states match FIPS 197 App B and NIST round values for AES-128/192/256 | unit | `npx vitest run --project engine tests/engine/aes/vectors.test.ts` | Wave 0 | 02-06-T2 |
| BLCK-05 | Encrypt and decrypt agree with `node:crypto` on random blocks | property | `npx vitest run --project engine tests/engine/aes/oracle.test.ts` | Wave 0 | 02-06-T2 |
| BLCK-05 | Key schedule words match the NIST expansion (44/52/60 total words) | unit | `npx vitest run --project engine tests/engine/aes/vectors.test.ts` | Wave 0 | 02-06-T2 |
| BLCK-05 | Key schedule trace has 41, 47 or 53 positions, arithmetic words panes and round key segments, and step 1 shows RotWord cf4f3c09 and w4 a0fafe17 | unit | `npx vitest run --project engine tests/engine/aes/keyTrace.test.ts` | Wave 0 | 02-24-T1 |
| BLCK-05 | Key schedule player shows its counter, arithmetic, words, round key strip and jump request | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/keySchedule.test.tsx` | Wave 0 | 02-24-T2 |
| BLCK-05 | Operation names, explanation sentences and formulas come from one copy file, with no em dash or en dash | unit | `npx vitest run --project engine tests/engine/aes/copy.test.ts` | Wave 0 | 02-17-T1 |
| BLCK-05 | Round operation list shows the dashed Not in round box in round 10 of encrypt and round 0 of decrypt | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/operations.test.tsx` | Wave 0 | 02-17-T1 |
| BLCK-05 | Operation picture, S-box table in a closed collapsible, finite field note closed by default | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/operations.test.tsx` | Wave 0 | 02-17-T2 |
| BLCK-05 | Mounted visuals of the How it works section are visible on the page | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/mount.test.tsx` | Wave 0 | 02-25-T2 |
| BLCK-05 | Before and after pair, AddRoundKey three grids, bit picture and round key link, with arrangements at 1280, 900 and 375 pixels | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/addRoundKey.test.tsx` | Wave 0 | 02-26-T2 |
| PAGE-05 | text, hex, binary, Base64 round trip without changing bytes | property (fast-check) | `npx vitest run --project engine tests/engine/format/roundtrip.test.ts` | Wave 0 | 02-04-T2 |
| PAGE-05 | Field rules: filler count, too-long reason, key length reason, last valid pair | unit | `npx vitest run --project engine tests/engine/aes/inputState.test.ts` | Wave 0 | 02-12-T1 |
| PAGE-05 | Input panel: format select, filler and error copy, source line, pair banner, Replace input dialog | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/input.test.tsx` | Wave 0 | 02-12-T2 |
| PAGE-01 | Part 1 page: four nav sections, Overview formulas and facts, header, counter, round strip, mode and key size | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/page.test.tsx` | Wave 0 | 02-20-T3 |
| PAGE-01 | Part 2 sections: What it leaks and How it breaks mounted with their content, runner empty state, disabled Run for AES-192 | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/sections.test.tsx` | Wave 0 | 02-27-T1 |
| PAGE-02 | Overview shows the formulas, key size, block size and Secure as of 2026-12-23 | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/page.test.tsx` | Wave 0 | 02-20-T3 |
| PLAY-04 | Structural sets are 4 bytes after one round, 16 after two | unit | `npx vitest run --project engine tests/engine/aes/deps.test.ts` | Wave 0 | 02-11-T3 |
| PLAY-04 | Dependency walk and could-affect count from the trace links, with no constant table | unit | `npx vitest run --project engine tests/engine/aes/dependencies.test.ts` | Wave 0 | 02-18-T1 |
| PLAY-04 | Dependency card four states, pinned tag, Enter pins inside the grid without moving the player | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/dependency.test.tsx` | Wave 0 | 02-18-T3 |
| PLAY-04 | Grid cues have a non-colour form (changed, byte outline, could affect, pinned, filler, pending) and the roving keys still work | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/grid.test.tsx` | Wave 0 | 02-26-T1 |
| PLAY-05 | Jump by round lands on the segment start; granularity switch keeps the operation id | unit + ui | `npx vitest run --project engine tests/engine/player/segments.test.ts` | Wave 0 | 02-05-T2 |
| PLAY-05 | Round strip: 11, 13 or 15 chips, decrypt order, current name, jumps and clamping, one tab stop | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/roundStrip.test.tsx` | Wave 0 | 02-16-T2 |
| PLAY-05 | Words view shows padded hex and the in-use marker; player selector hook | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/wordsView.test.tsx` | Wave 0 | 02-16-T1 |
| PLAY-05 | Header, counter and explanation helpers (Encrypt, start; Step 2 of 40; byte counter 1-based) | unit | `npx vitest run --project engine tests/engine/aes/playerText.test.ts` | Wave 0 | 02-20-T1 |
| PLAY-05 | Long trace stays responsive | browser long-task measurement | `npx playwright test e2e/responsive.spec.ts` | Wave 0 (new) | 02-23-T2 |
| PLAY-06 | Bit flip gives 1 bit at round 0; per-round means in the measured ranges | unit | `npx vitest run --project engine tests/engine/aes/avalanche.test.ts` | Wave 0 | 02-13-T1 |
| PLAY-06 | Flip one bit panel: Flip toggle, Bit number field, round grids, table alternative, not-proof copy | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/avalanche.test.tsx` | Wave 0 | 02-13-T3 |
| ATTK-03 | Demo panel shows 4 rounds beside 10 rounds, and the simulated label | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/attacks.test.tsx` | Wave 0 | 02-19-T3 |
| ATTK-03 | Square attack runner: 513 chosen plaintexts, candidate counts, Recovered or Not matched line | e2e | `npx playwright test e2e/aes.spec.ts` | Wave 0 (new) | 02-23-T1 |
| ATTK-03 | What it leaks: chart titles, reading with 255 degrees of freedom, statement of limits, Computing the sample line | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/leak.test.tsx` | Wave 0 | 02-14-T2 |
| SITE-04 | Share payload round trip; bomb, bad version, bad charset, unknown key, `__proto__` all rejected | unit | `npx vitest run --project engine tests/engine/share/decode.test.ts` | Wave 0 | 02-02-T3 |
| SITE-04 | Payload never sent in a request | e2e | `npx playwright test e2e/privacy-csp.spec.ts` | exists; extend | 02-21-T3 |
| Criterion 5 | SHA-256 and RC4 trials pass their oracles | unit | `npx vitest run --project trials tests/trials/sha256.test.ts tests/trials/rc4.test.ts` | Wave 0 | 02-07-T1 |
| Criterion 5 | Toy-curve and P-256 ECC trial passes its oracle; its result decides whether the curve pane joins the frozen format | unit | `npx vitest run --project trials tests/trials/ecc.test.ts` | Wave 0 | 02-07-T2 |
| Criterion 5 | Streaming attack trial keeps the worker progress gap within the threshold | unit | `npx vitest run --project trials tests/trials/streaming.test.ts` | Wave 0 | 02-07-T3 |
| Criterion 5 | Freeze gate, version 1, pane kinds equal the Pane union, curve kind only on an ECC pass | unit | `npx vitest run --project engine tests/engine/trace-freeze.test.ts` | Wave 0 | 02-22-T3 |
| Criterion 5 | Curve pane contract cases, only when the ECC trial passed | unit | `npx vitest run --project engine tests/engine/trace-contract.test.ts` | exists; extend | 02-22-T2 |
| Criterion 4 | Vigenère still works after trace, grid, input and type changes | unit + ui + e2e | `npx vitest run --project engine` and `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` and `npx playwright test` | exists | 02-05-T1, 02-08-T3, 02-09-T3, 02-16-T1, 02-17-T3, 02-22-T1, 02-26-T1, 02-27-T2 |
| Mount audit | Every AES row of 02-MOUNT-AUDIT.md with load and visible text is on the built AES page, every row names its proving test, and the audit has no empty cell | e2e + grep | `npx playwright test e2e/aes.spec.ts` and `grep -cE "\|[[:space:]]+\|" .planning/phases/02-aes-and-trace-format-freeze/02-MOUNT-AUDIT.md` (expect 0) | Wave 0 (new) | 02-23-T1 |
| SITE-04 | Fragment read and write keeps the section keys and the state keys apart | unit | `npx vitest run --project engine tests/engine/share/fragment-state.test.ts` | Wave 0 | 02-10-T1 |
| SITE-04 | Copy link control: length line, warning, Link copied, refused fallback, too-long state | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/share/copy-link.test.tsx` | Wave 0 | 02-10-T2 |
| SITE-04 | AES share payload round trip; wrong algorithm and bad key length refused | unit | `npx vitest run --project engine tests/engine/aes/share-state.test.ts` | Wave 0 | 02-21-T1 |
| SITE-04 | Links restore on both pages; wrong-cipher, unknown-version, cannot-read and step-not-found banners; Copy link beneath the input on both pages | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/share/share-pages.test.tsx` | Wave 0 | 02-21-T2 |
| ATTK-03 | Runner copy: four progress labels, partial and failed lines, runner note, invalid key reason | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/attacks.test.tsx` | Wave 0 | 02-19-T3 |
| PAGE-01 | Vigenère guards: View toggle and shift panel, What happens, Keyboard keys map, Overview summary and formulas, notes, SectionNav labels, input labels | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/vigenere-regression.test.tsx` | Wave 0 | 02-08-T3 |
| PLAY-05 | Player keys stay on the Vigenère page; a step key pressed in the AES round strip does not move the step | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/player-keys.test.tsx` | Wave 0 | 02-16-T2 |
| D-22, D-24 | Attack worker preloaded; section navigation test waits for the settled state; reliability sentence names the next longer measured length | unit + ui | `npx vitest run --project engine` and `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/section-nav.test.tsx tests/ui/reliability-ranked.test.tsx` | exists; extend | 02-03-T1, 02-03-T2, 02-03-T3 |
| D-23 | Shared input shell, RankedTable and ReliabilityHint; Replace input dialog moved to the shared folder | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/input-panel.test.tsx tests/ui/reliability-ranked.test.tsx` | exists; extend | 02-09-T1, 02-09-T2 |
| Type scale | Only the four font sizes of the UI spec scale in app | unit | `npx vitest run --project engine tests/engine/typeSizes.test.ts` | Wave 0 | 02-27-T2 |

## Wave 0 Requirements

- [ ] Engine: `tests/engine/aes/vectors.test.ts`, `oracle.test.ts`, `trace.test.ts`, `tracer.test.ts`, `deps.test.ts`, `dependencies.test.ts`, `avalanche.test.ts`, `leak.test.ts`, `square.test.ts`, `sums.test.ts`, `keyTrace.test.ts`, `copy.test.ts`, `playerText.test.ts`, `inputState.test.ts`, `share-state.test.ts`
- [ ] Engine: `tests/engine/format/roundtrip.test.ts`, `tests/engine/share/decode.test.ts`, `tests/engine/share/fragment-state.test.ts`, `tests/engine/player/segments.test.ts`, `tests/engine/trace-contract.test.ts` (extended), `tests/engine/trace-freeze.test.ts`, `tests/engine/typeSizes.test.ts`
- [ ] Trials: `tests/trials/sha256.test.ts`, `rc4.test.ts`, `ecc.test.ts`, `streaming.test.ts` and their trace fixtures under `tests/trials/traces/`; add `tests/trials/**/*.test.ts` to `vitest.config.ts` and `tsconfig.engine.json`
- [ ] UI: `tests/ui/aes/page.test.tsx`, `input.test.tsx`, `roundStrip.test.tsx`, `wordsView.test.tsx`, `keySchedule.test.tsx`, `operations.test.tsx`, `dependency.test.tsx`, `grid.test.tsx`, `addRoundKey.test.tsx`, `avalanche.test.tsx`, `leak.test.tsx`, `attacks.test.tsx`, `mount.test.tsx`, `sections.test.tsx`, `tracer.test.tsx`
- [ ] UI: `tests/ui/player-keys.test.tsx`, `tests/ui/vigenere-regression.test.tsx`, `tests/ui/share/copy-link.test.tsx`, `tests/ui/share/share-pages.test.tsx`
- [ ] E2E: `e2e/aes.spec.ts` (route, last step, square attack, bad fragment, mount audit Test five), `e2e/responsive.spec.ts` (320 pixel scroll check and long-task measurement)
- [ ] Extend `e2e/privacy-csp.spec.ts` for the fragment payload (Phase 1 file, plan 21 Task 3)
- [ ] Add `fflate` and `valibot` as direct dependencies after the checkpoint in plan 02 Task 1

## Manual-Only Verifications

This is the one end-of-phase list. The owner or a developer does it once, after the automated gates pass. No item stops a plan part way, and none asks for testing with learners.

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The steps read clearly | BLCK-05 | Clarity is a judgement | On the AES page, step through round 1 in the operation view and check that each picture and sentence match |
| Screen reader pass on the AES 4 by 4 grid | PLAY-04 | Needs a real screen reader | With NVDA or VoiceOver, move through a state grid with the arrow keys. Each cell should announce its row, column, byte and value, and the dependency card should announce its could-affect line once |
| Keyboard-only pass through the player, round strip, dependency card and attacks | PLAY-04, PLAY-05 | Focus order and visible focus need a person | Without a mouse, tab through the cipher player, the round strip, a state grid, the dependency card and the attack runner. Focus should follow the page order and never sit behind a sticky bar |
| Firefox pass for the AES page and the attack run | SITE-04, PLAY-05 | Browser-specific rendering | In Firefox, load the AES page in light and dark, step to the last step, and run the attack. The finished line should appear and no layout should break |
| Safari pass for the AES page and the attack run | SITE-04, PLAY-05 | Browser-specific rendering | As the Firefox pass, in Safari |

**Approval of this list:** pending (owner or developer).

## Validation Sign-Off

- [ ] All tasks have an automated check or a Wave 0 dependency
- [ ] No 3 consecutive tasks without an automated check
- [ ] Wave 0 covers all missing references
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
