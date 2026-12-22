---
phase: "01"
slug: "live-site-and-first-cipher"
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-23"
---

# Phase 1: Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: 01-RESEARCH.md, Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | Vitest 5.1.2 (projects `engine` on Node, `ui` in browser mode), fast-check 4.11.0, Playwright 1.66.0 with axe |
| **Config file** | none yet, Wave 0 creates `vitest.config.ts` and `playwright.config.ts` |
| **Quick run command** | `npx vitest run --project engine` |
| **Full suite command** | `npm run typegen && npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` |
| **Estimated runtime** | quick: about 1 second. Full: to be measured |

---

## Sampling Rate

- **After every task commit:** quick run command
- **After every plan wave:** `npm run typecheck && npm run lint && npm test`
- **Before `/gsd-verify-work`:** full suite must be green, with E2E against the built, flattened site under `/crypts/`
- **Max feedback latency:** 60 seconds for the per-wave checks

---

## Per-Task Verification Map

The planner assigns task IDs. Each row must map to at least one task.

| Requirement | Behaviour | Test type | Automated command | Status |
|-------------|-----------|-----------|-------------------|--------|
| POLY-01 | Encrypt and decrypt match published vectors and round-trip | unit, property | `npx vitest run --project engine` | pending |
| POLY-01 | Kasiski, index of coincidence and column statistics are correct on known text | unit | `npx vitest run --project engine` | pending |
| PAGE-03, PAGE-04 | Live updates, reset, and invalid keys rejected with a reason | unit, browser | `npx vitest run` | pending |
| PLAY-01, PLAY-02, PLAY-03 | Transport, keyboard, pseudocode and formula in sync, both directions | browser | `npx vitest run --project ui` | pending |
| ATTK-05, ATTK-06 | Seeded attack recovers CIPHER at 300 letters; the 31-letter example fails; candidates are ranked | unit | `npx vitest run --project engine` | pending |
| ATTK-04 | Attack runs in a worker, reports progress, cancels, page stays responsive | E2E | `npm run test:e2e` | pending |
| ATTK-01, ATTK-02 | Attack map columns present, cause separate from feasibility | browser | `npx vitest run --project ui` | pending |
| SITE-01, SITE-07 | 42 entries listed; every route loads directly under `/crypts/`, with and without a trailing slash | E2E | `npm run test:e2e` | pending |
| SITE-05 | Theme follows the system, choice persists | E2E | `npm run test:e2e` | pending |
| PAGE-01, PAGE-02, PAGE-06, PAGE-08 | Section navigation, facts, notes and teaching notice present | E2E | `npm run test:e2e` | pending |
| PAGE-07 | Role tokens pass contrast in both themes; each role has a non-colour cue | unit, axe | `npm test`, `npm run test:e2e` | pending |
| QUAL-04 (ongoing) | No third-party requests, no CSP violations, hashes match inline scripts | E2E | `npm run test:e2e` | pending |

---

## Wave 0 Requirements

- [ ] `vitest.config.ts` with engine and ui projects
- [ ] `playwright.config.ts` serving the built site under `/crypts/` with GitHub Pages style 404s
- [ ] Oxlint config with the engine import rule
- [ ] `scripts/postbuild.mjs` and a test that every inline script has a matching hash

---

## Manual-Only Verifications

| Behaviour | Requirement | Why manual | Test instructions |
|-----------|-------------|------------|-------------------|
| Page looks right against the UI-SPEC and teaches clearly | POLY-01 | Judgement | Open the Vigenere page, follow all four sections, slide columns until they fit |
| Deployed site works | SITE-07 | Needs the live host | After the merge, open the home page, the Vigenere page with and without a trailing slash, and an unknown address |
| Screen reader pass | QUAL-01 (ongoing) | Needs assistive technology | Step through the tape and run an attack with a screen reader |

---

## Validation Sign-Off

- [ ] All tasks have an automated check or a Wave 0 dependency
- [ ] No 3 consecutive tasks without an automated check
- [ ] No watch-mode flags
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
