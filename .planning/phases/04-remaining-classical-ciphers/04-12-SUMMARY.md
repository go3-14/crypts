---
phase: 04-remaining-classical-ciphers
plan: 12
subsystem: algorithms
tags: [hill, trace, known-plaintext, brute-force, share, classical-ciphers]

# Dependency graph
requires:
  - phase: 04-remaining-classical-ciphers
    provides: Hill engine (hillCheckKey, hillSolveKey, hillEncryptBlocks, hillDecryptBlocks, hillChangedOutputs) from 04-03
provides:
  - Hill manifest, listing, working example, share builder and encrypt trace
  - Known-plaintext solve wrapper and 2 by 2 brute force generator
  - HILL_ATTACKS registry with the single key hill/brute-force-keys
  - HILL_ATTACK_ROWS for the attack map (known-plaintext, brute-force-2x2)
affects: [hill-visuals, hill-breaks, hill-page]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Hill trace: one step per block, shared key grid, output tape limited by filled, links from each block input with a non-zero key entry"
    - "Brute force takes the quadgram table bytes and meta as params, as the substitution search does"

key-files:
  created:
    - app/algorithms/hill/manifest.ts
    - app/algorithms/hill/listing.ts
    - app/algorithms/hill/examples.ts
    - app/algorithms/hill/share.ts
    - app/algorithms/hill/trace.ts
    - app/algorithms/hill/attack-rows.ts
    - app/algorithms/hill/attacks/knownPlaintext.ts
    - app/algorithms/hill/attacks/bruteForce2x2.ts
    - app/algorithms/hill/attacks/index.ts
    - tests/engine/hill-foundation.test.ts
  modified: []

key-decisions:
  - "The key is shared in the share link as letters in k (4 or 9 letters, A equal 0). Key entries never appear in i"
  - "The trace links each output letter only to the input letters with a non-zero key entry for it (the same rule as hillChangedOutputs)"
  - "The brute force scores with loadQuadgrams, so its params are ciphertext, binary and meta"

patterns-established:
  - "Hill share state is { mode, stepId, text, key, sectionId }; applyHillPayload refuses other ciphers and keys that are not 4 or 9 letters"

requirements-completed: [TRAN-02]

# Metrics
duration: 25min
completed: 2026-12-28
status: complete
---

# Phase 04: Remaining classical ciphers, plan 12 Summary

**Hill page data: manifest, working example (IT becomes DH under [[3, 3], [2, 5]]), a traced encrypt with block links, share letters, a known-plaintext solve and a quadgram-scored 2 by 2 brute force that skips non-invertible keys**

## Performance

- **Duration:** 25 min
- **Tasks:** 3
- **Files created:** 10

## Accomplishments
- The encrypt trace passes `traceViolations` and its last output equals `hillEncryptBlocks` for the working text.
- `knownPlaintextAttack("ITRU", "DHHE", 2)` returns the working key [[3, 3], [2, 5]].
- The 2 by 2 brute force tries 157,248 invertible keys and skips 299,728 keys whose determinant shares a factor with 26. The counts match an independent count from ad - bc mod 26.
- `HILL_ATTACK_ROWS` has two rows with ids `known-plaintext` (live below, demo anchor `demo-known-plaintext`) and `brute-force-2x2` (text only). Technique ids and names match the affine and rail fence rows.
- `tests/engine/hill-foundation.test.ts`: 14 cases, all pass.

## Deviations from Plan

**1. [Rule 3 - Blocking] Working text has 300 letters, not 302**
- **Found during:** Task 2
- **Issue:** The plan and UI-SPEC say the shared opening is 302 letters. The passage every working example shares (the Caesar example) holds 300 letters, so 150 blocks.
- **Fix:** The Hill example uses the shared passage unchanged. The trace has 150 block steps. Plan 04-29 expects 151 blocks, so its check becomes 150 of 150.

**2. [Rule 1 - Bug in plan] Working block is IT, not HI**
- **Found during:** Task 1
- **Issue:** The plan's must_haves say the working block is HI. UI-SPEC and plan 04-28 use IT (IT becomes DH), and IT is the first block of the passage.
- **Fix:** `HILL_WORKING_BLOCK` is IT and `HILL_WORKING_OUTPUT` is DH.

**3. [Rule 2 - Yield contract] Brute force yields after every key, not every 1 percent**
- **Found during:** Task 3
- **Issue:** A 1 percent step is about 4,570 keys, each decrypting up to 4,000 letters. That breaks the attack yield contract in `app/attacks/types.ts`.
- **Fix:** The generator yields progress after each key. The harness throttles the posted messages.

**4. The solve reports the plaintext matrix determinant (19), not the key determinant (9).** The test asserts 19. This matches plan 04-29.

## Notes for later plans
- The share `i` field holds the text as typed (the ciphertext in Decrypt mode). `k` holds the key letters.
- `HILL_ATTACKS` is exported as `HILL_ATTACKS` and `attacks`. The worker glob reads `attacks`.
- The catalogue entry is unchanged (`available: false` already).
- Not measured: a full 4,000-letter brute force run in a browser. The test runs the full keyspace on a 10-letter text only.

## Self-Check: PASSED
- `npx vitest run --project engine tests/engine/hill-foundation.test.ts` : 0 (14 passed)
- `npx tsc -p tsconfig.engine.json --noEmit` : 0
- `npm run typecheck` : 0
- `npx prettier --check app/algorithms/hill tests/engine/hill-foundation.test.ts` : 0
