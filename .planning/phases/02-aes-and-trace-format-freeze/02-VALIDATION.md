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
| **Framework** | Vitest 5.1.2 (engine and ui projects), fast-check, Playwright, axe-core |
| **Config file** | `vitest.config.ts`, `playwright.config.ts`, `tsconfig.engine.json` |
| **Quick run command** | `npx vitest run --project engine` |
| **Full suite command** | `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` |
| **Estimated runtime** | about 2 seconds for the quick run; measure the full suite during execution |

## Sampling Rate

- **After every task commit:** quick run
- **After every plan wave:** typecheck, lint and all Vitest projects
- **Before `/gsd-verify-work`:** full suite green

## Per-Requirement Verification Map

Task ids are filled in once plans exist.

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BLCK-05 | Round states match FIPS 197 App B and NIST round values for AES-128/192/256 | unit | `npx vitest run --project engine tests/engine/aes/vectors.test.ts` | Wave 0 |
| BLCK-05 | Encrypt and decrypt agree with `node:crypto` on random blocks | property | `npx vitest run --project engine tests/engine/aes/oracle.test.ts` | Wave 0 |
| BLCK-05 | Key schedule words match the NIST expansion (44/52/60 total words) | unit | same file | Wave 0 |
| PAGE-05 | text, hex, binary, Base64 round trip without changing bytes | property (fast-check) | `npx vitest run --project engine tests/engine/format/roundtrip.test.ts` | Wave 0 |
| PLAY-04 | Structural sets are 4 bytes after one round, 16 after two | unit | `npx vitest run --project engine tests/engine/aes/deps.test.ts` | Wave 0 |
| PLAY-05 | Jump by round lands on the segment start; granularity switch keeps the operation id | unit + ui | `npx vitest run --project engine tests/engine/player/segments.test.ts` | Wave 0 |
| PLAY-05 | Long trace stays responsive | browser long-task measurement | `npm run test:e2e -- e2e/responsive.spec.ts` | Wave 0 (new) |
| PLAY-06 | Bit flip gives 1 bit at round 0; per-round means in the measured ranges | unit | `npx vitest run --project engine tests/engine/aes/avalanche.test.ts` | Wave 0 |
| ATTK-03 | Demo panel shows 4 rounds beside 10 rounds, and the simulated label | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/demo.test.tsx` | Wave 0 |
| SITE-04 | Share payload round trip; bomb, bad version, bad charset, unknown key, `__proto__` all rejected | unit | `npx vitest run --project engine tests/engine/share/decode.test.ts` | Wave 0 |
| SITE-04 | Payload never sent in a request | e2e | `npm run test:e2e -- e2e/privacy-csp.spec.ts` | exists; extend |
| Criterion 5 | SHA-256, ECC, RC4 and streaming trials pass their oracles | unit | `npx vitest run --project engine tests/trials` | Wave 0 |
| Criterion 4 | Vigenère still works after trace changes | unit + e2e | `npx vitest run --project engine` and `npm run test:e2e` | exists |

## Wave 0 Requirements

- [ ] `tests/engine/aes/vectors.test.ts`: FIPS 197 App B round states, NIST SP 800-38A round values, FIPS 197 (2001) App C ciphertexts
- [ ] `tests/engine/aes/oracle.test.ts`: `node:crypto` agreement (200 blocks per key size)
- [ ] `tests/engine/aes/deps.test.ts`, `avalanche.test.ts`
- [ ] `tests/engine/format/roundtrip.test.ts`
- [ ] `tests/engine/share/decode.test.ts`
- [ ] `tests/engine/player/segments.test.ts`
- [ ] `tests/trials/*.test.ts`: four trials; add `tests/trials/**/*.test.ts` to `vitest.config.ts` and `tsconfig.engine.json`
- [ ] `tests/ui/aes/demo.test.tsx`, `tests/ui/aes/grid.test.tsx` (keyboard and roving focus)
- [ ] `e2e/responsive.spec.ts` (long-task measurement)
- [ ] Extend `e2e/privacy-csp.spec.ts` for the fragment payload
- [ ] Add `fflate` and `valibot` as direct dependencies after the checkpoint

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The steps read clearly to a person | BLCK-05 | Clarity is a judgement | Step through round 1 in the operation view and check that each picture and sentence match |
| Screen reader output on the state grid | PLAY-04 | Needs a real screen reader | Move through the grid and listen to the cell and dependency announcements |

## Validation Sign-Off

- [ ] All tasks have an automated check or a Wave 0 dependency
- [ ] No 3 consecutive tasks without an automated check
- [ ] Wave 0 covers all missing references
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
