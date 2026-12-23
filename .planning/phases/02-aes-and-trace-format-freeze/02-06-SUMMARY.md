---
phase: 02-aes-and-trace-format-freeze
plan: 06
subsystem: engine
tags: [aes, fips-197, decryption, inverse-cipher, key-schedule, node-crypto-oracle, test-vectors]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 01
    provides: encryptStates, expandKey and the AES types in app/engine/aes.ts; buildAesEncryptTrace
provides:
  - decryptStates (straightforward inverse cipher) in app/engine/aes.ts
  - keySizeForLength, which maps 16, 24 and 32 bytes to 128, 192 and 256 and returns null otherwise
  - AesRun, the renamed result interface (AesEncryptRun kept as an alias)
  - The five inverse operation ids on AesOpId, and trace notes for them in app/algorithms/aes/trace.ts
  - FIPS 197 vector tests, round-state tests and a node:crypto oracle for all three key sizes
affects: [02-07 onward, the AES trace builder for decryption (plan 11), the trace-format freeze]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 6088
  tasks: 2
  commits: 2

# Commit ledger (#3968): measured from the per-plan ledger file, never narrated.
commits: 2
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: 75f6f106c60dccb0dfdbb62ac44bb632f2d031b1

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Decryption is the straightforward inverse cipher: the same rounds in reverse, InvMixColumns absent in round 0"
    - "Round states in tests are looked up by operation id and round, never by step index"
    - "Expected values come from FIPS 197 and node:crypto only; no test takes its expected value from the engine"

key-files:
  created:
    - tests/engine/aes/vectors.test.ts
    - tests/engine/aes/oracle.test.ts
  modified:
    - app/engine/aes.ts
    - app/algorithms/aes/trace.ts

key-decisions:
  - "decryptStates returns the same AesRun shape as encryptStates, so one record type serves both directions"
  - "The inverse S-box is derived from the forward S-box, not pasted as a second table"
  - "keyWords now takes its word count from keySizeForLength, so the key-length mapping lives in one place"
  - "The decrypt ids ark0 and ark-last reuse the encrypt ids; the round field tells them apart (round Nr and round 0)"

patterns-established:
  - "Vector tests name the FIPS 197 appendix and listing line they copy each value from"

requirements-completed: [BLCK-05]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "decryptStates inverts the cipher for AES-128, AES-192 and AES-256"
    requirement: "BLCK-05"
    verification:
      - "tests/engine/aes/vectors.test.ts: Appendix B and C.1, C.2, C.3 decryption and round trips"
      - "tests/engine/aes/oracle.test.ts: decryptStates agrees with createDecipheriv on 200 random blocks per key size"
  - id: D2
    description: "Round states of encryption and decryption match FIPS 197 byte by byte, not only the output"
    requirement: "BLCK-05"
    verification:
      - "tests/engine/aes/vectors.test.ts: Appendix B round 1 states and round 2 start; C.1 inverse listing; C.2 and C.3 round 2 states"
  - id: D3
    description: "Key schedule word counts 44, 52, 60 and the published round keys for each key size"
    requirement: "BLCK-05"
    verification:
      - "tests/engine/aes/vectors.test.ts: word counts; Appendix A.1 words 4 to 7 and 40 to 43; A.2 w[51]; A.3 w[59]"

# Metrics
duration: not recorded
completed: 2026-12-23
---

# Phase 2 Plan 6: AES decryption, all key sizes, and the FIPS and node:crypto tests Summary

**AES decryption by the straightforward inverse cipher, a key-length helper, and vector, round-state and node:crypto tests for AES-128, AES-192 and AES-256, with every expected value copied from FIPS 197 or taken from node:crypto.**

## Performance

- **Tasks:** 2 of 2 complete
- **Commits:** 2 (`b17852f`, `75f6f10`), plus this summary
- **Files changed:** 4 (2 created, 2 modified)

## Accomplishments

- `decryptStates(key, block): AesRun` runs the inverse cipher in the order FIPS 197 section 5.3 gives: load, ark0 (round Nr), then for r from Nr-1 down to 1 inv-shift, inv-sub, ark, inv-mix, then inv-shift-last, inv-sub-last, ark-last. Round 0 has no InvMixColumns. The output is the plaintext.
- `keySizeForLength(length)` returns 128, 192 or 256 for 16, 24 or 32 bytes and null for any other length. The engine never pads or trims a key. `expandKey` takes its word count from the same mapping.
- `AesOpId` gains `inv-shift`, `inv-sub`, `inv-mix`, `inv-shift-last` and `inv-sub-last`. `AesRun` replaces `AesEncryptRun` as the interface name, and `AesEncryptRun` remains as a type alias, so plan 01 imports still compile.
- `app/algorithms/aes/trace.ts` gains five plain trace notes for the inverse operations, written from the 02-UI-SPEC decrypt sentences. The encrypt notes and the encrypt trace output are unchanged.
- The vector tests assert encryption and decryption round states by byte, using the FIPS 197 listing values, and the key schedule words of Appendix A.1, A.2 and A.3.
- The node:crypto oracle compares `encryptStates` and `decryptStates` with `aes-128-ecb`, `aes-192-ecb` and `aes-256-ecb` on 200 random keys and blocks per key size, one assertion per key size.

## Exported names later plans need

- `app/engine/aes.ts`: `keySizeForLength(length: number): AesKeySize | null`, `decryptStates(key: Uint8Array, block: Uint8Array): AesRun`, `AesRun` (`nr`, `words`, `steps`, `output`), `AesEncryptRun` (alias of `AesRun`), and the extended `AesOpId` union.
- No existing export was removed or renamed.

## Deviations from Plan

### Auto-fixed or approved changes

**1. [Blocker resolved by coordinator approval, option (a)] Edit to `app/algorithms/aes/trace.ts`**
- **Found during:** Task 1, `npm run typecheck`
- **Issue:** Adding the five inverse ids to `AesOpId` made the exhaustive `NOTES: Record<AesOpId, ...>` map in `app/algorithms/aes/trace.ts` incomplete (TS2739). That file is plan 01's and is not in this plan's `files_modified`.
- **Resolution:** The coordinator approved option (a): five additive `NOTES` entries for `inv-shift`, `inv-sub`, `inv-mix`, `inv-shift-last` and `inv-sub-last`. No other line of `trace.ts` changed. The encrypt trace output and the plan 01 tracer tests are unchanged and pass.
- **Files modified:** `app/algorithms/aes/trace.ts`
- **Commit:** `b17852f`

**2. Earlier report was a blocker, not a completion**
- The first run stopped at the blocker described in item 1 and reported it without committing. This summary replaces that report. Both task commits now exist.

## NIST text check (D-31)

The AES-192 and AES-256 values were checked against the NIST FIPS 197 document, not only against node:crypto.

- Source: https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197.pdf
- sha256 of the PDF as downloaded: 251dfe0b5dc283abaf364adf586f7ec6dc4e495335d48dd5ee0fee6c5961da8a
- The text was read with a PDF text extractor and the listings below were matched against the extracted text.

| Value | Standard location | Used in |
|-------|-------------------|---------|
| AES-192 ciphertext dda97ca4864cdfe06eaf70a0ec0d7191 | Appendix C.2, CIPHER (ENCRYPT), round[12].output | vectors.test.ts |
| AES-192 round 2 start 4f63760643e0aa85aff8c9d041fa0de4 | Appendix C.2, CIPHER (ENCRYPT), round[ 2].start | vectors.test.ts |
| AES-192 inverse round 2 start c494bffae62322ab4bb5dc4e6fce69dd | Appendix C.2, INVERSE CIPHER (DECRYPT), round[ 2].istart | vectors.test.ts |
| AES-192 key expansion w[0..5], w[50], w[51] | Appendix A.2 | vectors.test.ts |
| AES-256 ciphertext 8ea2b7ca516745bfeafc49904b496089 | Appendix C.3, CIPHER (ENCRYPT), round[14].output | vectors.test.ts |
| AES-256 round 2 start 4f63760643e0aa85efa7213201a4e705 | Appendix C.3, CIPHER (ENCRYPT), round[ 2].start | vectors.test.ts |
| AES-256 inverse round 2 start d1ed44fd1a0f3f2afa4ff27b7c332a69 | Appendix C.3, INVERSE CIPHER (DECRYPT), round[ 2].istart | vectors.test.ts |
| AES-256 key expansion w[0..7], w[58], w[59] | Appendix A.3 | vectors.test.ts |

The AES-128 values (Appendix B and C.1) were checked the same way. Appendix B round 2 start `a49c7ff2689f352b6b5bea43026a5049` is also confirmed by the standard, which closes plan 01 open issue 3.

## Test results

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. The remaining warnings are in files this plan did not touch, plus the two `StateGrid` warnings from plan 01.
- `npx prettier --check` on the four changed files: clean.
- `npx vitest run --project engine`: 20 files, 302 tests passed. This includes the 14 plan 01 tracer tests, unchanged.
- Not run: the ui project and Playwright. No UI file changed.

## Open issues

1. **Encrypt notes on shared ids.** The `ark0` and `ark-last` notes in `trace.ts` describe encryption ("round key 0", "the result is the ciphertext"). Decrypt steps use the same ids. Those notes would be wrong if a decrypt trace reused them. No decrypt trace is built in this plan. Plan 11 must give decrypt its own notes for `ark0` and `ark-last`.
2. **Decrypt trace not built.** `buildAesEncryptTrace` covers encryption only. A decrypt trace builder is for a later plan.
3. **Round states are checked, the engine is not the source.** The vector tests take every expected value from FIPS 197 or node:crypto, as the plan requires. The stale round-2 pin in `tests/engine/aes/tracer.test.ts` is now confirmed by the standard, but the file is outside this plan and was not edited.

## Self-Check

- [x] `app/engine/aes.ts`, `app/algorithms/aes/trace.ts`, `tests/engine/aes/vectors.test.ts`, `tests/engine/aes/oracle.test.ts` committed in `b17852f` and `75f6f10`
- [x] Both commits are ancestors of HEAD (2 commits since the base, measured from the ledger)
- [x] No co-author or other attribution line in any commit
- [x] STATE.md, ROADMAP.md and REQUIREMENTS.md were not touched
- [x] No home path, username or email in any committed file

## Self-Check: PASSED
