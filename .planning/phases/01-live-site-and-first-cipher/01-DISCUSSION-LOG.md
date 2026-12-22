# Phase 1: Live Site and First Cipher - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log preserves the alternatives considered.

**Date:** 2026-12-22
**Phase:** 1-Live Site and First Cipher
**Areas discussed:** Hosting, Foundations, Visual identity

---

## Hosting

| Option | Description | Selected |
|--------|-------------|----------|
| GitHub Pages | No new account, deploys on merge, no custom headers | ✓ |
| Cloudflare | Full header control, needs an account and token | |
| Don't deploy yet | Local only, phase could not fully pass | |

**User's choice:** GitHub Pages

---

## Foundations

| Option | Description | Selected |
|--------|-------------|----------|
| Accept all | Flat /ciphers/<slug> addresses and the researched dependencies | ✓ |
| Change addresses | Family in the path | |
| Change dependencies | Swap named libraries | |

**User's choice:** Accept all

---

## Visual identity

| Question | Options | Selected |
|----------|---------|----------|
| Site name | Crypts, Cipherscope, Crypto Visualiser | Crypts |
| Accent | Deep violet, teal, near-black / white | Near-black / white |

---

## Decided autonomously

[auto] [Code layout] Q: "How is the source organised?" → Selected: "Separate engine, trace, analysis, attack and UI folders with import rules" (reversible technical, decided autonomously: moving files is cheap this early)
[auto] [Input] Q: "How are characters outside A-Z treated?" → Selected: "Pass through unchanged, key does not advance" (reversible technical, decided autonomously: one function to change)
[auto] [Attack] Q: "How is the key length chosen?" → Selected: "Show all scores and flag multiples" (reversible technical, decided autonomously: display logic only)
[auto] [Attack] Q: "How is randomness handled?" → Selected: "Seeded generator" (reversible technical, decided autonomously: internal)
[auto] [Player] Q: "Default state and step size?" → Selected: "Paused, one letter per step" (reversible technical, decided autonomously: a default value)
[auto] [Tests] Q: "How is correctness checked?" → Selected: "Known examples plus property tests" (reversible technical, decided autonomously: tests can be extended freely)

## Deferred Ideas

None
