---
phase: 04-remaining-classical-ciphers
plan: 09
subsystem: engine
tags: [autokey, attacks, quadgram, hill-climb, probable-word, per-chain, worker-registry]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Autokey engine (autokeyEncrypt, autokeyDecrypt, lettersOf, primer check) from plan 01
provides:
  - probableWordAttack, a main-thread direct computation that recovers the primer from a known word at the start
  - primerHillClimb, a generator over primer lengths 1 to 12 that yields progress after every restart
  - perChainChi and perChainRun, the toy-only per-chain chi-squared test
  - AUTOKEY_ATTACKS registry with the two prefixed worker keys
affects: [autokey page (04-27 breaks, 04-39 page), measurement of Autokey rates, repository-wide attack key test in 04-50]

key-files:
  created:
    - app/algorithms/autokey/attacks/probableWord.ts
    - app/algorithms/autokey/attacks/primerHillClimb.ts
    - app/algorithms/autokey/attacks/perChain.ts
    - app/algorithms/autokey/attacks/index.ts
    - tests/engine/autokey-attack.test.ts
  modified: []

key-decisions:
  - "The hill climb takes binary and meta as parameters, as language-score-search does, so the worker passes the quadgram table in and the module does no fetch."
  - "Each primer length has its own seeded generator (seedForLength), so one length's run does not depend on the lengths before it."
  - "The search budget is fixed at the top of primerHillClimb.ts: 20 restarts and 20 sweeps per restart, the research values."
  - "The per-chain result carries toyOnly: true on every result and on the run, so no page can present it as a full break."

patterns-established:
  - "Restart progress: one AttackProgress per restart with snapshot.restart, a global count that only increases, and the best score so far."
  - "Registry keys carry the folder prefix (autokey/...); the probable-word attack has no key."

requirements-completed: []
---

# Phase 4: Remaining Classical Ciphers, Plan 09 Summary

**Autokey attacks as code: the probable-word check recovers SISTER from a self-built ciphertext, the primer hill climb yields one progress event per restart, and the per-chain test is flagged toy-only.**

## Built

- **probableWordAttack(ciphertext, word, primerLength)** returns `{status: "found", primer, plaintext}` or `{status: "refused", reason}`. Reasons: `inconsistent`, `too-long`, `bad-length`, and `short-word`.
- **primerHillClimb({ciphertext, seed, lengths?, binary, meta})** is a generator. Each restart yields `{done, total, label, snapshot: {restart, restarts, length, bestScore, bestLength, bestPrimer}}`. It returns `{bestPrimer, bestLength, bestScore, ranked, restartsPerLength, complete}`. `ranked` holds the best climb per length, with `rank`, `length`, `primer`, `score` and a 32-letter `preview`.
- **perChainChi(ciphertext, k)** returns `{primerLength, primer, candidates, toyOnly: true}`, where `candidates` holds the best three letters per position with their chi-squared values. **perChainRun({ciphertext, lengths?})** is a generator that yields once per length and returns `{results, toyOnly: true, complete: true}`.
- **AUTOKEY_ATTACKS** has exactly `autokey/primer-hill-climb` and `autokey/per-chain-chi`. The same object is also exported as `attacks`, which is the name the worker reads.
- Constants: `PRIMER_RESTARTS = 20`, `PRIMER_SWEEPS = 20`, `PRIMER_PREVIEW_LETTERS = 32`, `seedForLength(seed, length)`.

## Checks

- `npx vitest run --project engine tests/engine/autokey-attack.test.ts`: 15 of 15 passed. The self-built run over lengths 1 to 12 returns LEMON at length 5, and the 240 restart events have increasing restart numbers. The whole file ran in under a second.
- `npm run typecheck`: exit 0.
- Prettier and Oxlint on the new files: exit 0.

## Deviations from Plan

- **Registry export name.** The plan named the export `AUTOKEY_ATTACKS`. The worker reads `mod.attacks` from every module, so `attacks` is also exported as an alias.
- **Extra parameters.** The hill climb takes `binary` and `meta` as parameters. The plan did not list them, but the quadgram table is needed for scoring and cannot be fetched inside a generator.
- **Extra refusal reason.** `short-word` is returned when the word is shorter than the primer, because the word then does not fix every primer letter. The plan listed three reasons.
- **RNG.** The climb uses `seededRandom` from `app/engine/rng.ts`, not the research's mulberry32. The measured research rates apply to the research RNG, so plan 18 must measure the product rates.
- **Per-chain empty chains.** A primer position with no text letters in its chain gets `chi: null` and the letter A. This only happens when the primer is longer than the text.

## Gaps

- The practice-text check (SISTER ranked first) belongs to plan 04-27, as the plan says. Nothing here runs on the practice passage.
- The time for a 4000-letter text (the ANALYSIS_CHAR_LIMIT) was not measured. One restart is one progress event, so the gap between events grows with text length. Plan 04-27 or 04-39 should measure it before the page relies on it.

## Self-Check: PASSED
