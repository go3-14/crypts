---
phase: 03
slug: monoalphabetic-ciphers-and-analysis-lab
status: secured
threats_total: 86
threats_closed: 86
threats_open: 0
asvs_level: 1
created: 2026-12-25
---

# Phase 3: Security

Audited at commit 9e2c751 by reading the code and the tests. The register is the STRIDE table in each of the 32 plans: 54 numbered threats and 32 rows for package installs. Six are high severity, and all six are mitigated.

## High severity

| Threat | Mitigation in the code |
|--------|------------------------|
| T-03-05, T-03-27, T-03-32: lab text in an address or storage | `app/share/OpenInLab.tsx` passes the text in navigation state only. Checked by `e2e/open-in-lab.spec.ts` and `tests/ui/lab-handoff.test.tsx` |
| T-03-39: text sent to a server | The search worker loads one same-origin file and gets the text by message. The policy allows connections to the site only |
| T-03-53: text or key in a request on a new page | `e2e/privacy-csp.spec.ts` checks every request on the lab and the four new pages |
| T-03-54: weaker Content Security Policy | `policy()` in `scripts/postbuild.mjs` is identical to the version before the phase, and its tests are unchanged |

## Accepted, by design

These five rows were built differently from the plan text. None is high severity.

| Threat | What differs | Why it is accepted |
|--------|--------------|--------------------|
| T-03-06, T-03-28, T-03-33 | The lab checks the type of handed-over text, not its length | The lab keeps a long text whole and analyses the first 4,000 characters (UI-SPEC C46). The state is same-origin only |
| T-03-23 | An affine link with a = 2, for example, is shown and explained instead of replaced by the example | Showing why a multiplier fails is part of the lesson (D-04). No ciphertext is made with it |
| T-03-08 | The working example shows its own key | The practice key is the hidden one, and it stays hidden until the reveal (UI-SPEC C62) |

## Other checks

- `package.json` and `package-lock.json` are unchanged in this phase, so all 32 package install rows are closed.
- The script that drops `.html` from an address is a constant. It can only rewrite an address on this site, never navigate.
- No page writes text or keys to storage, the console or a query string. Share links go through a length cap, an inflate cap and a strict schema.
