---
phase: 04-remaining-classical-ciphers
plan: 03
subsystem: engine
tags: [hill, matrix, modular-arithmetic, known-plaintext, classical-ciphers]

# Dependency graph
requires: []
provides:
  - Hill engine with key checks that refuse, never change, bad keys
  - Block encryption and decryption for 2 by 2 and 3 by 3 keys in column-vector form
  - Known-plaintext key solve for 2 by 2 and 3 by 3 keys, with refusal for non-invertible plaintext blocks
  - Changed-outputs helper that lists the output letters linked to one input letter
affects: [hill-page, hill-known-plaintext-attack]

# Actuals (#2632), same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 4458
  tasks: 2
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Invalid keys are refused as values with a reason; encrypt and decrypt throw HillKeyError and never change the key"
    - "Engine reuses gcd and inverseMultiplier from app/engine/affine.ts"

key-files:
  created:
    - app/engine/hill.ts
    - tests/engine/hill.test.ts
  modified: []

key-decisions:
  - "A key whose determinant shares a factor with 26 is refused with the determinant and the factor; the key is never adjusted (D-16)"
  - "Solve needs exactly size blocks of size letters in both texts; anything else is refused with reason block-count"
  - "Changed-outputs positions index the padded letters, which are also the output indexes"

patterns-established:
  - "Pure engine functions return a discriminated union with ok, reason and message for refusals"

requirements-completed: [TRAN-02]

# Metrics
duration: 4min
completed: 2026-12-28
status: complete
---

# Phase 04: Remaining classical ciphers, plan 03 Summary

**Hill engine with refusal of non-invertible keys (determinant and factor named) and an exact known-plaintext key solve for 2 by 2 and 3 by 3 matrices mod 26**

## Performance

- **Duration:** 4 min
- **Started:** 2026-12-28T11:29:07Z
- **Completed:** 2026-12-28T11:32:38Z
- **Tasks:** 2
- **Files modified:** 2

## Accomplishments
- `hillCheckKey` refuses keys with the wrong shape, entries that are not whole numbers from 0 to 25 (reason `bad-entry`), and determinants that share a factor with 26 (reason `no-inverse`, with the determinant and factor). The key object is never changed.
- Encryption and decryption use column vectors, normalise to uppercase A to Z, drop other characters and pad an odd final block with X. Encrypt and decrypt throw a typed `HillKeyError` for a refused key.
- The published vector GYB/NQK/URP maps ACT to POH, and decryption inverts it.
- `hillSolveKey` recovers K = C P^-1 mod 26 exactly for 2 by 2 and 3 by 3 keys, returns entries reduced to 0 to 25, and refuses non-invertible plaintext blocks with reason `cannot-solve`, the determinant and the factor.
- `hillChangedOutputs` lists the output positions that change when one input letter changes by one step.

## Task Commits

Each task was committed atomically. Both tasks are TDD, so each has a test commit before its implementation commit:

1. **Task 1: Key checks and block encryption** - `d7f3fd9` (test, failing cases first), `a16dc8d` (feat)
2. **Task 2: Known-plaintext solve** - `0560db7` (test, failing cases first), `c15af4b` (feat)

Plan metadata: committed as `docs(04-03): complete Hill engine plan` (see git log for the hash).

## Files Created/Modified
- `app/engine/hill.ts` - Pure Hill maths: key check, determinant, adjugate and inverse, block encryption and decryption, known-plaintext solve, changed-outputs helper. No DOM, React or routing imports.
- `tests/engine/hill.test.ts` - 18 engine cases: 12 for key checks and block encryption, 6 for the known-plaintext solve.

## Decisions Made
- Refusals are returned as values with `ok: false`, a `reason` and a plain English `message`. The only throw is `HillKeyError` from encrypt, decrypt and the changed-outputs helper, so a caller that never passes an invalid key never sees it.
- Shape errors (not 2 by 2 or 3 by 3) are reported with reason `bad-entry`, since the plan names only `no-inverse` and `bad-entry`.
- The solve requires exactly `size` blocks of `size` letters in both texts. The plan said only "different number of blocks"; the stricter rule is refused with reason `block-count`.
- `hillChangedOutputs` is defined as: output `r` depends on input `c` exactly when K[r][c] is not 0 mod 26, so the function returns the rows of the block that holds the position where the column entry is non-zero.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] No letter normalisation helper in app/engine/format.ts**
- **Found during:** Task 1
- **Issue:** The plan says to reuse a letter normalisation helper from `app/engine/format.ts`. That file is a byte codec (UTF-8, hex, binary, Base64) with no letter normalisation. The affine letter helper is not exported.
- **Fix:** `hill.ts` has its own non-exported `letterIndexes` that keeps ASCII letters only and folds case. It reuses the exported `gcd` and `inverseMultiplier` from `app/engine/affine.ts`.
- **Files modified:** `app/engine/hill.ts`
- **Verification:** Test "drops characters that are not letters and upper-cases the rest before blocking" passes.
- **Committed in:** `a16dc8d`

**2. [Rule 2 - Missing critical] Decrypt shares the matrix inverse with the solve**
- **Found during:** Task 2
- **Issue:** The solve needs the inverse of the plaintext matrix. Writing it a second time would duplicate the adjugate and inverse logic.
- **Fix:** One non-exported `matrixInverse` helper is used by both decrypt and the solve. Decrypt behaviour is unchanged, and the decrypt round-trip tests pass.
- **Files modified:** `app/engine/hill.ts`
- **Verification:** All 18 Hill tests pass, and the whole engine project passes.
- **Committed in:** `c15af4b`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 missing critical)
**Impact on plan:** Both are internal. The exports, refusal rules and test vectors match the plan.

## Issues Encountered
- The worktree had no `node_modules`. `npm ci --prefer-offline` and `npm run typegen` ran cleanly. No package was added, removed or upgraded, and `package.json` and the lockfile are unchanged.
- The plan-head ledger was written after the first commit, not before it. It records the worktree base `6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3` from the worktree check, so the measured count of 4 is exact.
- Prettier reformatted both files on write. This changed layout only, not content.

## Threat Model Verification
- T-04-06 (tampering with an untrusted key): entries are checked as whole numbers from 0 to 25 and the determinant is checked before any block is processed. Test "refuses an entry of 26 or -1" and test "throws a typed HillKeyError ... never changes the key" cover this.
- T-04-07 (long text): the engine does not apply `PLAYER_CHAR_LIMIT`. As the plan says, callers apply the limit before calling the engine.
- T-04-SC (installs): no package was installed, and `package.json` and the lockfile are not edited.

## Known Stubs
None.

## Threat Flags
None.

## Next Phase Readiness
- The Hill page and its known-plaintext attack can import `hillCheckKey`, `hillEncryptBlocks`, `hillDecryptBlocks`, `hillSolveKey` and `hillChangedOutputs` from `app/engine/hill.ts`.
- No UI is part of this plan. The UI-SPEC items for the Hill page belong to later plans.
- `TRAN-02` is marked in `requirements-completed` for the engine half only. The orchestrator should run the ready-ids check before it marks the requirement complete in REQUIREMENTS.md, since sibling plans may share it.

## Self-Check: PASSED

**Checks run (exit codes):**
- worktree branch check against base `6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3` : 0
- `npm ci --prefer-offline` : 0
- `npm run typegen` : 0
- `npx vitest run --project engine tests/engine/hill.test.ts -t "key checks and block encryption"` : 0 (12 passed)
- `npx vitest run --project engine tests/engine/hill.test.ts` : 0 (18 passed)
- `npx vitest run --project engine` : 0 (73 files, 1134 tests passed)
- `npm run typecheck` : 0
- `npm run lint` : 0 (warnings only, in files this plan does not touch)
- `npm run format:check` : 0
- `npx oxlint --type-aware --config .oxlintrc.json app/engine/hill.ts tests/engine/hill.test.ts` : 0
- `npx prettier --check app/engine/hill.ts tests/engine/hill.test.ts` : 0
- `npx tsc -p tsconfig.engine.json --noEmit` : 0

**Files:** `app/engine/hill.ts` and `tests/engine/hill.test.ts` exist.
**Commits:** `d7f3fd9`, `a16dc8d`, `0560db7`, `c15af4b` are ancestors of HEAD.
