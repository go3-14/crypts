---
phase: 04-remaining-classical-ciphers
plan: 50
subsystem: testing
tags: [practice, copy, attack-keys, csp, privacy, pre-render, uat]
requires:
  - 04-46 to 04-49 (the six pages and the lab, built and tested)
provides:
  - tests/engine/practice-overlap.test.ts: no practice passage shares a 30-letter run with another text (OI30)
  - tests/engine/copy-dashes.test.ts: no U+2013 or U+2014 in the six page folders or app/lab (OI15)
  - e2e/phase4-build.spec.ts: pre-rendered titles, .html aliases, 404.html and no hydration error on the built site (OI16)
  - e2e/privacy-csp.spec.ts extended: policy directives in each built page, one attack on each of the six pages (OI20)
  - .planning/phases/04-remaining-classical-ciphers/04-UAT.md: four human checks, all pending
requirements-completed: []
status: complete
---

# Phase 4 Plan 50: Cross-cutting checks and UAT template Summary

**Phase-wide checks are in place: practice passages overlap nothing, the copy has no dashes, the built pages carry the policy, the six pages make no off-origin request, and the UAT template leaves four human checks pending.**

## Built

- `practice-overlap.test.ts` (38 cases): the five new practice passages and the three Phase 3 practice passages are compared with each other and with the working example, which the lab's default example repeats (checked).
- `copy-dashes.test.ts` (8 cases): every file under the six page folders and `app/lab` is scanned.
- `search-job.test.ts`: the existing attack-registry test now also asserts that each key names its folder.
- `phase4-build.spec.ts` (20 cases): each page's built HTML has its title and h1; each `.html` alias exists; each page and the lab load with no hydration or page error; `404.html` exists with the policy.
- `privacy-csp.spec.ts` (7 + 6 cases added): each built page carries the policy with each directive; one attack on each of the six pages makes only same-origin requests, and no request carries the typed text.
- `04-UAT.md`: Firefox and Safari; screen reader on Playfair square, Enigma signal path and columnar board; columnar hand board by touch on a phone; lab "Which cipher is this?" on a phone. Results are `[pending]`.

## Covered by existing tests (no duplicate files)

- Traces (OI5): `traceViolations` passes on each working example in `autokey-foundation`, `autokey-trace`, `enigma-foundation`, `playfair-foundation`, `hill-foundation`, `rail-foundation` and `columnar-foundation`. The Enigma wiring grid is accepted, so no stop was needed.
- Phone width (OI17): `responsive.spec.ts` checks the six pages and the lab at 320 px (QUAL-03).
- Attack-key uniqueness: `search-job.test.ts`. Dash checks on examples and the trace contract: `examples.test.ts`, `trace-freeze.test.ts`, `aes/copy.test.ts`.

## Deviations

- No `_headers` file, as the correction says. The policy assertions read the meta tag that `scripts/postbuild.mjs` writes.
- Attack keys: the plan says folder-prefixed. The code has two exceptions. `aes-square-4` uses a hyphen, so the test accepts `<folder>/` or `<folder>-`. The Phase 3 key `language-score-search` has no folder and its page and tests use it by that name, so the test lists it as the one exception. It was not renamed (Phase 3 code).
- `404.html` is the app shell with an empty body, because the not-found route renders in the browser. The test checks that it exists, carries the policy and loads the module script. It does not check text.
- Working examples shared between pages (the Caesar opening, used by Hill, Atbash, Affine and the others) are not compared against each other, only practice passages are. Too-short examples are prefixes of the working example by design.
- No `app/` edits were needed.
- Commit and token bookkeeping is left out of this summary, per the track rules.

## Gaps and not verified

- The four human checks are in `04-UAT.md` and were not run.
- The full e2e suite was not run here (the orchestrator runs it). Run here: `phase4-build` and `privacy-csp` (47 passed), and `responsive.spec.ts -g "at 320 px"` (16 passed).
