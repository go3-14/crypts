---
phase: 02-aes-and-trace-format-freeze
plan: 02
subsystem: share-links
tags: [share-link, fragment, fflate, valibot, base64url, codec, decode-bounds]

# Dependency graph
requires: []
provides:
  - "Version 1 fragment encode (encodeShare) and bounded decode (decodeShare) in app/share/codec.ts"
  - "Hand-written base64url helpers in app/share/base64url.ts (no btoa or atob)"
  - "Decode reasons for the bad or old link banners: too-long, unknown-version, bad-prefix, bad-charset, bad-deflate, too-large, bad-utf8, bad-json, bad-schema"
  - "Encoded length reported when a link is too long (too-long with length), for the link length line"
affects: [02-10 (Copy link control), 02-21 (share restore and bad link banners)]

# Actuals (#2632) - same estimateTokens scale (chars/4 over the realized diff)
actuals:
  tokens: 4127
  tasks: 3
  commits: 2

# Tech tracking
tech-stack:
  added: ["fflate 0.8.4 (direct runtime, exact pin)", "valibot 1.6.0 (direct runtime, exact pin)"]
  patterns: ["Output-buffer inflate with a cap of MAX_INFLATED_BYTES + 1 bytes", "valibot strictObject as the trust boundary for decoded JSON", "Reason codes only in errors, never the fragment or decoded text"]

key-files:
  created:
    - app/share/codec.ts
    - app/share/base64url.ts
    - tests/engine/share/decode.test.ts
  modified:
    - package.json
    - package-lock.json
    - tsconfig.engine.json

key-decisions:
  - "Human approval recorded before the install: the user answered 'yes go ahead' on 2026-12-23 to adding fflate 0.8.4 and valibot 1.6.0 for share links; this is D-30 in 02-CONTEXT.md. Exact pins, no caret or tilde"
  - "A prefix that is not v followed by digits and a dot returns bad-prefix (the action's name), not bad-payload (the must_haves name). See Deviations"
  - "encodeShare takes the schema input type, so the compiler rejects an incomplete payload, and it still validates at runtime"
  - "The encoded link is checked against the 2000 character cap and is never truncated; the caller receives the length"

patterns-established:
  - "Decode order: length, version, prefix, base64url charset, bounded inflate, UTF-8 (fatal), JSON, schema. The first failure is returned"
  - "Decode results carry a reason code only, so a failed link never echoes its payload to the page"

requirements-completed: []  # SITE-04 is only partly covered here: the codec and its validation are done. The Copy link control (plan 10) and the restore and banner flow (plan 21) complete it, so it is not marked complete in this plan.

# Coverage metadata omitted: prose-only SUMMARY, verified by the unit tests below.
---

# Phase 2 Plan 02: Share link codec (fflate, valibot, version 1 payload) Summary

**Version 1 share-link fragment: deflate and base64url encode, with decode capped at 2000 characters and 16384 inflated bytes, and every payload checked by a valibot strictObject before use.**

## Performance

- **Duration:** about 4 minutes of wall-clock time (first task commit 16:43 IST, last 16:45 IST). The plan start time was not recorded in this run.
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 (Task 1 is a checkpoint, resolved by the user's approval; Tasks 2 and 3 are auto)
- **Files modified:** 6 (3 created, 3 modified)

## Accomplishments

- Added fflate 0.8.4 and valibot 1.6.0 as direct runtime dependencies at exact pins. The lock file changes only these two entries, and their `dev` flag is removed. No other package version changed.
- Built a hand-written base64url encoder and decoder. Decoding returns null for any character outside the alphabet and for a length of 1 modulo 4.
- Built `encodeShare`, which validates the payload, deflates the JSON, and returns the fragment. It returns `too-long` with the length when the fragment is over 2000 characters, and it never truncates.
- Built `decodeShare`, which runs the checks in the planned order and returns the first failure as a reason code. Failures never include the fragment or the decoded text.
- Tests in `tests/engine/share/decode.test.ts` cover the round trips, every rejection reason by value, the 20000 byte bomb, the `__proto__` key with an unchanged Object prototype, the truncated deflate body, and the over-length encode.

## Task Commits

1. **Task 1: Approve fflate 0.8.4 and valibot 1.6.0** - checkpoint, no commit. Approval is recorded here and in D-30 (see Approval Record below).
2. **Task 2: Install the two packages with exact pins** - `07cc64f` (feat)
3. **Task 3: Version 1 share codec and bounded decode, with tests** - `ab3af50` (feat)

Task commits are measured with `git rev-list --count c2633b0..HEAD` at the time this file was written: 2. This SUMMARY is committed after that count.

## Approval Record (Task 1)

The plan's Task 1 is a `blocking-human` checkpoint, and it was not auto-approved. The user was asked in the session whether fflate 0.8.4 and valibot 1.6.0 could be added to the project. The user answered "yes go ahead" on 2026-12-23. D-30 in `02-CONTEXT.md` records the same approval: "The user approved adding fflate 0.8.4 and valibot 1.6.0 as direct dependencies on 2026-12-23, for share links. Pin these exact versions. Any other new package or version needs its own approval." Both packages were already in the lock file as dev-only transitive dependencies, and the install took them to runtime dependencies at the approved versions.

## Files Created/Modified

- `app/share/codec.ts` - `SHARE_PREFIX`, `MAX_LINK_FRAGMENT_CHARS`, `MAX_INFLATED_BYTES`, `SharePayloadSchema`, `SharePayloadV1`, `ShareDecodeReason`, `ShareDecodeResult`, `ShareEncodeResult`, `encodeShare`, `decodeShare`.
- `app/share/base64url.ts` - `base64urlEncode`, `base64urlDecode`.
- `tests/engine/share/decode.test.ts` - 18 tests.
- `package.json` - `fflate: "0.8.4"` and `valibot: "1.6.0"` under dependencies.
- `package-lock.json` - the two entries, with `dev` removed.
- `tsconfig.engine.json` - `app/share/**/*.ts` added to the include list.

## Exact Exports for Later Plans

From `app/share/codec.ts`:

- `SHARE_PREFIX` = `"v1."`
- `MAX_LINK_FRAGMENT_CHARS` = `2000`
- `MAX_INFLATED_BYTES` = `16384`
- `SharePayloadSchema` (valibot `strictObject`): `v` literal 1; `a` `"aes" | "vig"`; `m` `"e" | "d"`; `s` string up to 40; `i` string up to 2000; `k` string up to 2000; `f` `"text" | "hex" | "binary" | "base64"`; `n` optional `128 | 192 | 256`; `sec` optional string up to 40.
- `type SharePayloadV1` = the schema output type.
- `encodeShare(payload: v.InferInput<typeof SharePayloadSchema>): ShareEncodeResult`, where `ShareEncodeResult` is `{ ok: true; fragment } | { ok: false; reason: "too-long"; length } | { ok: false; reason: "invalid-payload" }`.
- `decodeShare(fragment: string): ShareDecodeResult`, where `ShareDecodeResult` is `{ ok: true; payload: SharePayloadV1 } | { ok: false; reason: ShareDecodeReason }`.
- `ShareDecodeReason` = `"too-long" | "unknown-version" | "bad-prefix" | "bad-charset" | "bad-deflate" | "too-large" | "bad-utf8" | "bad-json" | "bad-schema"`.

From `app/share/base64url.ts`:

- `base64urlEncode(bytes: Uint8Array): string`
- `base64urlDecode(text: string): Uint8Array | null`

Callers pass the value of the `s1` parameter to `decodeShare`, without the `#` and without the parameter name. The fragment must start with `v1.` to decode.

Mapping for the UI (plan 21): `unknown-version` shows the unknown-version banner. Every other reason shows the cannot-be-read banner, and the page keeps its example.

## Decisions Made

- The approval is recorded before the install, and the install touched only the two approved packages.
- `bad-prefix` is used for a prefix that is not `v` followed by digits and a dot (see Deviations).
- The encode input type is the schema input type. The runtime validation is kept, so untyped callers still get `invalid-payload`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Reason name for a non-version prefix**
- **Found during:** Task 3, while writing the decode order.
- **Issue:** The plan's `must_haves` truth says a prefix that is not `v` followed by digits and a dot returns the `bad-payload` reason. The Task 3 action, for the same case, says a prefix that is not `SHARE_PREFIX` returns `bad-prefix`. No other planning document uses either name, and the UI rule maps every reason other than `unknown-version` to the cannot-be-read banner, so the two names behave the same in the page.
- **Fix:** Used `bad-prefix`, which is the name in the action. The test asserts `bad-prefix` for `x1.` and `v1x`.
- **Files modified:** `app/share/codec.ts`, `tests/engine/share/decode.test.ts`
- **Commit:** `ab3af50`
- **Follow-up for the orchestrator:** Decide whether the `must_haves` truth should say `bad-prefix`. If `bad-payload` is wanted, rename the constant and the test. No code depends on it yet.

**2. [Formatting] Prettier applied to the new files**
- **Found during:** Task 3 verification. `npx prettier --check` failed on the three new files.
- **Fix:** Ran `npx prettier --write` on those three files only. The tests and the engine typecheck were run again afterwards and pass.
- **Commit:** `ab3af50` (the formatted versions are committed)

No other deviations. The plan executed as written otherwise.

## Issues Encountered

None that blocked the plan. The bomb test, the truncated deflate test, and the `__proto__` test all produced the reason the plan named on the first run.

## Known Stubs

None.

## Threat Flags

None beyond the plan's threat model. The codec is the decode boundary the plan describes (T-02-03, T-02-04, T-02-05). T-02-SC is covered by the approval and the exact pins.

## Deferred Issues

- `app/share/` is not in the pure-code lint zones in `.oxlintrc.json`, so the rule against importing UI from engine code is not enforced here. `codec.ts` and `base64url.ts` import no UI code. The lint config was not in this plan's `files_modified`, so it was not changed.
- The broken-windows ledger (`.planning/WINDOWS.md`) was not written. Its entries would be a file outside `files_modified`. The `bad-payload` or `bad-prefix` discrepancy above is the entry to record if the orchestrator wants it there.

## Verification Results

| Check | Command | Result |
|-------|---------|--------|
| Plan test | `npx vitest run --project engine tests/engine/share/decode.test.ts` | 18 of 18 passed |
| Engine suite | `npx vitest run --project engine` | 15 files, 202 tests, all passed (184 before this plan) |
| Engine typecheck | `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| Full typecheck | `npm run typecheck` | exit 0 |
| Lint | `npm run lint` | exit 0. Warnings only, in files this plan does not touch. Oxlint on `app/share` and `tests/engine/share` exit 0 |
| Prettier | `npx prettier --check app/share tests/engine/share tsconfig.engine.json` | all files pass |
| Package versions | `npm ls fflate valibot --depth=0` | fflate@0.8.4, valibot@1.6.0 |
| Pin check | `grep` on package.json | `"fflate": "0.8.4"` and `"valibot": "1.6.0"`, no caret or tilde |

Not run: the ui project, e2e tests and the production build. This plan does not touch UI or routing code.

## Self-Check

- [x] `app/share/codec.ts` exists and exports the names listed above.
- [x] `app/share/base64url.ts` exists and exports the two helpers.
- [x] `tests/engine/share/decode.test.ts` exists and asserts reasons by name.
- [x] Commit `07cc64f` exists (dependency pins).
- [x] Commit `ab3af50` exists (codec and tests).
- [x] No co-author line in either commit.

## Self-Check: PASSED
