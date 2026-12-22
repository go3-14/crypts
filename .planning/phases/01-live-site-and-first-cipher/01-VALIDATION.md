---
phase: "01"
slug: "live-site-and-first-cipher"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-23"
revised: "2026-12-23 (revision 2: 12 plans, task IDs added)"
---

# Phase 1: Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Every row maps a requirement to plan and task IDs (format NN-NN-TN, for example 01-07-T3 is plan 07, task 3) and to a command.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (projects `engine` on Node, `ui` in browser mode), fast-check 4.11.0, Playwright 1.66.0 with axe |
| **Config file** | created by plan 01-01 task 2 (`vitest.config.ts`, `playwright.config.ts`, `.oxlintrc.json`) |
| **Quick run command** | `npx vitest run --project engine` |
| **Full suite command** | `npm run typegen && npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` |
| **Browser for ui and e2e tests** | set `CHROME_EXE` to the system Chromium, or install the Playwright browser |

---

## Sampling Rate

- **After every task commit:** the task's verify command (see the map)
- **After every plan wave:** `npm run typecheck && npm run lint && npm test`
- **Before `/gsd-verify-work`:** full suite green, with end-to-end against the built, flattened site under `/crypts/`

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Behaviour checked | Test type | Automated command |
|---------|------|------|-------------|-------------------|-----------|-------------------|
| 01-01-T1 | 01 | 1 | SITE-07, POLY-01 | Packages pinned; the worked example ciphertext is in the pre-rendered page | build | `npm run typegen && npm run build && grep -c LXFOPVEFRNHR build/client/crypts/ciphers/vigenere/index.html` |
| 01-01-T2 | 01 | 1 | (infrastructure) | Lint rule rejects React in the engine; engine tsconfig passes | lint, typecheck | `npx oxlint --type-aware --config .oxlintrc.json app && npx tsc -p tsconfig.engine.json --noEmit` |
| 01-01-T3 | 01 | 1 | POLY-01, PAGE-04 | Published vector, punctuation, lower case, key codes, 64 and 65 letter keys, round trip | unit, property | `npx vitest run --project engine` |
| 01-02-T1 | 02 | 2 | PLAY-02 | Trace envelope types compile; no React in the trace | typecheck | `npx tsc -p tsconfig.engine.json --noEmit` |
| 01-02-T2 | 02 | 2 | PLAY-02, PLAY-03 | Listing ids unique in both modes; one step per character; engine agreement | typecheck, lint | `npx tsc -p tsconfig.engine.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/algorithms/vigenere/trace.ts` |
| 01-02-T3 | 02 | 2 | PLAY-02, PLAY-03 | Invariants; stable ids; 123 !? gives length 7; AB with LONGKEY gives LP; ran lists; decrypt reads back | unit, property | `npx vitest run --project engine tests/engine/trace-contract.test.ts` |
| 01-03-T1 | 03 | 2 | SITE-01 | 42 entries, family counts, unique slugs, one available entry, quantum and topic lists | unit | `npx vitest run --project engine tests/engine/catalogue.test.ts` |
| 01-03-T2 | 03 | 2 | PAGE-07, SITE-05 | Every contrast pair passes in both themes; generated CSS covers every token | unit | `npx vitest run --project engine tests/engine/contrast.test.ts` |
| 01-03-T3 | 03 | 2 | SITE-01, SITE-05 | Home heading pre-rendered; theme script constant; icons only in allowed files | build | `npm run typecheck && npm run build && grep -c "Cryptography, step by step" build/client/crypts/index.html` |
| 01-04-T1 | 04 | 2 | POLY-01 | Letter counts, index of coincidence known values, English constants | unit | `npx vitest run --project engine tests/engine/analysis-basic.test.ts` |
| 01-04-T2 | 04 | 2 | POLY-01, ATTK-06 | Kasiski CIPHERCIPHER, column split, shift recovery, key reduction, length flags | unit | `npx vitest run --project engine tests/engine/analysis-kasiski-columns.test.ts` |
| 01-04-T3 | 04 | 2 | POLY-01 | Analysis passage 300 letters, at most 400 characters, source recorded; worked and short examples | unit | `npx vitest run --project engine tests/engine/examples.test.ts` |
| 01-05-T1 | 05 | 2 | ATTK-04 | Attack types compile; seeded generator takes no Math.random | typecheck | `npx tsc -p tsconfig.engine.json --noEmit` |
| 01-05-T2 | 05 | 2 | ATTK-04 | Slices, throttled progress, cancel stops posting, error reported once, deterministic seed | unit | `npx vitest run --project engine tests/engine/harness.test.ts` |
| 01-05-T3 | 05 | 2 | ATTK-04 | Worker registry by glob; hook uses module worker and jobId; no React in the worker | typecheck, lint | `npx tsc -p tsconfig.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/workers` |
| 01-06-T1 | 06 | 3 | ATTK-05 | Bigram total 955169 from the recorded source; scoring direction | unit | `npx vitest run --project engine tests/engine/bigram.test.ts` |
| 01-06-T2 | 06 | 3 | ATTK-05, ATTK-06 | CIPHER rank 1 on the 300 letter example; 31 letter example not CIPHER; conservative reliability (300,6) 198 of 200, (300,13) not measured | unit | `npx vitest run --project engine tests/engine/vigenere-ciphertext.test.ts` |
| 01-06-T3 | 06 | 3 | POLY-01, ATTK-05 | Known plaintext LEMON and LEM??; brute force CIPH at four letters; six letters throws | unit | `npx vitest run --project engine tests/engine/vigenere-known-brute.test.ts` |
| 01-07-T1 | 07 | 3 | PLAY-01 | Reducer clamps and stops at the end; key mapping | unit | `npx vitest run --project engine tests/engine/player-reducer.test.ts` |
| 01-07-T2 | 07 | 3 | PLAY-01 | Store per instance; playback timer; transport labels | typecheck, lint | `npx tsc -p tsconfig.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/ui/player` |
| 01-07-T3 | 07 | 3 | PLAY-02, PLAY-03, PAGE-07 | Stepping changes the cipher cell, the main and ran lines, and the worked formula together; passed-through steps | browser | `npx vitest run --project ui tests/ui/player-sync.test.tsx` |
| 01-08-T1 | 08 | 3 | POLY-01 | Kasiski positions from 1 (CIPHERCIPHER shows 1, 7); IoC Top flag; empty states | browser | `npx vitest run --project ui tests/ui/leak-ioc.test.tsx` |
| 01-08-T2 | 08 | 3 | POLY-01 | Best fit on column 1 gives C for the analysis example; key length 1 note; key length 20 grid | browser | `npx vitest run --project ui tests/ui/histograms.test.tsx` |
| 01-09-T1 | 09 | 4 | ATTK-01, ATTK-02 | Six attack rows; separate cause and feasibility; brute force copy uses the research figure | browser | `npx vitest run --project ui tests/ui/attack-map.test.tsx` |
| 01-09-T2 | 09 | 4 | ATTK-05, ATTK-06 | Reliability hint quotes 198 of 200 for (300,6); not measured above 12; gap 0.041; Use this key | browser | `npx vitest run --project ui tests/ui/reliability-ranked.test.tsx` |
| 01-09-T3 | 09 | 4 | ATTK-04 | Runner states: idle, cancelled partial, error, progress; Escape cancels | browser | `npx vitest run --project ui tests/ui/attack-runner.test.tsx` |
| 01-10-T1 | 10 | 3 | PAGE-01, PAGE-08 | Header and teaching notice; sticky navigation markup | typecheck, lint | `npx tsc -p tsconfig.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/ui/algorithm` |
| 01-10-T2 | 10 | 3 | PAGE-01, PAGE-03, PAGE-04 | Key messages and last valid key; reset dialog only when input differs; active section and margins | browser | `npx vitest run --project ui tests/ui/input-panel.test.tsx tests/ui/section-nav.test.tsx` |
| 01-11-T1 | 11 | 5 | PLAY-01, PLAY-02, PLAY-03 | Player header, line count and keyboard map; views follow the latest letter | typecheck, lint | `npx tsc -p tsconfig.json --noEmit && npx oxlint --type-aware --config .oxlintrc.json app/ui/player app/algorithms/vigenere/views` |
| 01-11-T2 | 11 | 5 | PAGE-02, PAGE-06 | Manifest facts and notes; registry keyed by folder | typecheck | `npx tsc -p tsconfig.json --noEmit` |
| 01-11-T3 | 11 | 5 | PAGE-02, PAGE-03, PAGE-06, SITE-01 | Key edit changes the output cell, the IoC values and the attack result; decrypt reads back; reset; planned and unknown slugs | browser, build | `npm run build && npx vitest run --project ui tests/ui/page.test.tsx` |
| 01-12-T1 | 12 | 6 | SITE-07 | Flattened artifact, 404, dual HTML, nojekyll, no nested crypts | build | `npm run build && test -f build/client/ciphers/vigenere.html && test ! -d build/client/crypts` |
| 01-12-T2 | 12 | 6 | SITE-01, SITE-05, SITE-07 | 42 rows; both URL forms; unknown address; theme persistence; no third-party request; no CSP violation | end-to-end | `npx playwright test e2e/routes.spec.ts e2e/theme.spec.ts e2e/privacy-csp.spec.ts` |
| 01-12-T3 | 12 | 6 | PAGE-07, ATTK-04 | Axe in both themes; ciphertext only finishes with CIPHER first; brute force 5 letters progress, responsiveness, cancel, input change; worker backstop; 320px layout; smoke | end-to-end | `npm run build && npm run test:e2e` |

---

## Wave 0 Requirements

- [ ] `vitest.config.ts`, `playwright.config.ts`, `.oxlintrc.json` and `scripts/serve-built.mjs` (plan 01-01 task 2)
- [ ] `scripts/postbuild.mjs` (plan 01-12 task 1) and the CSP hash check run on every build

---

## Manual-Only Verifications

| Behaviour | Requirement | Why manual | Test instructions |
|-----------|-------------|------------|-------------------|
| Page looks right against the UI contract and teaches clearly | POLY-01 | Judgement | Open the Vigenère page, follow all four sections, slide columns until they fit |
| Deployed site works | SITE-07 | Needs the live host | After the merge, run `node scripts/smoke-live.mjs https://go3-14.github.io/crypts/`, then open the home page, the Vigenère page with and without a trailing slash, and an unknown address |
| Screen reader pass | QUAL-01 (ongoing) | Needs assistive technology | Step through the tape and run an attack with a screen reader |
| Security status and copy content review | PAGE-02, SITE-01 | Content | Check the planner-assigned statuses in catalogue.json, the toy LWE topic status, and the planner-authored home lead and Overview summary |

---

## Validation Sign-Off

- [ ] All tasks have an automated check (see the map)
- [ ] No task is without a behaviour check for PLAY-01 to PLAY-03, PAGE-03, PAGE-04, ATTK-04 to ATTK-06 and POLY-01
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
