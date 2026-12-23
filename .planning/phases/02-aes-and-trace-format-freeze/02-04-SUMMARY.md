---
phase: 02-aes-and-trace-format-freeze
plan: 04
subsystem: engine
tags: [byte-codec, utf-8, hex, binary, base64, block-fit, fast-check, typescript]

# Dependency graph
requires: []
provides:
  - parseBytes and formatBytes for text (UTF-8), hex, binary and Base64, with typed reasons
  - fitBlock for the one 16-byte block with zero filler and too-long rejection
affects: [02-aes-page-input, aes-trace, PAGE-05 field copy]

# Actuals (#2632)
actuals:
  tokens: 5417
  tasks: 2
  commits: 3
plan_head_before: c2633b0d981a70442d5efdd3e367c8d71580213d
plan_head_after: d5e80d8d97a236441b92fc30c2d73793990c7434

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Pure codec with result objects, not thrown errors (same style as vigenere.ts checkKey)"
    - "Hand-written strict UTF-8 and Base64 so the engine needs no platform encoder globals"

key-files:
  created:
    - app/engine/format.ts
    - tests/engine/format/roundtrip.test.ts
  modified: []

key-decisions:
  - "Error positions are 0-based indexes into the raw input string, in UTF-16 code units, so the page can point at the character the learner typed"
  - "A lone surrogate in text input is rejected as not-utf8 with its position. It is never replaced with U+FFFD"
  - "Base64 must be padded to a whole quartet, and unused low bits must be zero, so each byte string has one spelling"
  - "Base64 '=' followed by data is invalid-base64-char at the first '=' position, matching the UI copy 'with = only at the end'"
  - "count is present only for the reasons that need it (odd-hex-digits, binary-length, too-long)"

patterns-established:
  - "Each error carries reason, and where relevant count, position and char, so the page writes copy from the UI spec table"

requirements-completed: [PAGE-05]

duration: not measured
completed: 2026-12-23
status: complete
---

# Phase 02: AES input byte codec Summary

**Pure UTF-8, hex, binary and Base64 byte codec with typed error reasons, a zero-filled 16-byte block fit, and round trips tested against the platform strict decoder**

## Performance

- **Duration:** not measured
- **Tasks:** 2 of 2 complete
- **Files created:** 2

## Accomplishments

- `parseBytes(raw, format)` converts text (UTF-8 byte count), hex, binary and Base64 into bytes, or returns a typed reason, position and offending character.
- `formatBytes(bytes, format)` returns lowercase grouped hex, byte-grouped binary, padded standard Base64, or UTF-8 text. It returns `not-utf8` instead of changing the bytes.
- `fitBlock(bytes)` returns a new 16-byte block with zero filler and the filler count (16 for empty input), or `too-long` with the count for 17 or more bytes, without copying or truncating the input.
- The round-trip property tests and unit error table pass, and the engine project passes.

## Task Commits

1. **Task 1: Pure format codec with typed reasons** - `72d1e74` (feat)
2. **Task 2: Round-trip property tests and the error table** - `c28829d` (test)

## Files Created/Modified

- `app/engine/format.ts` - ByteFormat, BLOCK_BYTES, FormatReason, ParseResult, FormatResult, FitResult, parseBytes, formatBytes, fitBlock
- `tests/engine/format/roundtrip.test.ts` - fast-check round trips for each format, strict UTF-8 agreement with the platform fatal decoder, and 35 unit cases asserting reasons by value

## Exported API (for later plans)

- `type ByteFormat = "text" | "hex" | "binary" | "base64"`
- `const BLOCK_BYTES = 16`
- `type FormatReason = "odd-hex-digits" | "invalid-hex-char" | "invalid-binary-char" | "binary-length" | "invalid-base64-char" | "base64-undecodable" | "too-long" | "not-utf8"`
- `type ParseResult = { ok: true; bytes: Uint8Array } | { ok: false; reason: FormatReason; count?: number; position?: number; char?: string }`
- `type FormatResult = { ok: true; text: string } | { ok: false; reason: "not-utf8" }`
- `type FitResult = { ok: true; block: Uint8Array; filler: number } | { ok: false; reason: "too-long"; count: number }`
- `parseBytes(raw: string, format: ByteFormat): ParseResult`
- `formatBytes(bytes: Uint8Array, format: ByteFormat): FormatResult`
- `fitBlock(bytes: Uint8Array): FitResult`

## Decisions Made

- Positions are 0-based indexes into the raw input string in UTF-16 code units. Spaces are counted, so a position matches what the learner sees in the field.
- Base64 is strict. Unpadded input whose length is not a multiple of 4 is `base64-undecodable`, as are more than two `=` signs and non-zero unused bits in the last character (RFC 4648 section 3.5).
- Only ASCII space (U+0020) is skipped in hex and binary. Tabs and line breaks are invalid characters.

## Deviations from Plan

### Plan examples that contradict the plan's own position rule

**1. Hex position (plan text says position 0)**
- **Found during:** Task 2 (unit case for `"0x3f"`)
- **Issue:** The plan asks for `invalid-hex-char` at position 0 with char `"x"`. The `x` is at index 1 of `"0x3f"`. Index 0 is the `0`, which is a valid digit. The plan's own rule (Task 1: position "in the original string") gives index 1.
- **Fix:** Implemented index 1, char `"x"`. The test asserts `position: 1`.
- **Files modified:** `tests/engine/format/roundtrip.test.ts`
- **Commit:** `c28829d`

**2. Binary position (plan text says position 7)**
- **Found during:** Task 2 (unit case for `"0101 0102"`)
- **Issue:** The plan asks for position 7. In the raw input `"0101 0102"`, the invalid `2` is at index 8. Index 7 is its index after the space is removed, which contradicts the rule that positions refer to the original string.
- **Fix:** Implemented index 8, char `"2"`. The test asserts `position: 8`.
- **Files modified:** `tests/engine/format/roundtrip.test.ts`
- **Commit:** `c28829d`

These two corrections are a plan inconsistency, not a deviation rule. The plan author should confirm the intended positions before the UI copy is written.

### Behaviour the plan did not specify

**3. Lone surrogate in text input**
- **Found during:** Task 1
- **Issue:** A JavaScript string can hold an unpaired surrogate, which cannot be encoded as UTF-8. The plan's reason list has no reason for it, and a replacement character would change the bytes.
- **Fix:** `parseBytes(..., "text")` returns `not-utf8` with the position and the surrogate as `char`.
- **Files modified:** `app/engine/format.ts`
- **Open question:** The UI copy for `not-utf8` is written for displayed bytes, not for typed text. The copy owner should decide whether a typed lone surrogate needs its own message.

**4. Extra exports and optional `count`**
- `FormatResult` and `FitResult` are exported in addition to the plan's list, so callers can name the return types. `count` is optional on `ParseResult` because only three reasons need it.

**5. fast-check generator**
- fast-check 4.11.0 does not export `fc.fullUnicodeString`, which the plan's test description assumed. The test builds the generator from code points in every UTF-8 width band, with the surrogate range excluded. The property therefore still covers valid Unicode text.

**Total deviations:** 5 (2 plan position corrections, 1 unspecified edge, 2 API and test-tooling adjustments)
**Impact on plan:** No change to the requirement or to the decisions D-08 and D-10. The two position corrections need confirmation from the plan author.

## Issues Encountered

- The first typecheck run reported that the parse-then-format property read `.text` without narrowing. The fix stores the result in a variable first. No behaviour changed.
- Two property tests failed at first with `fc.fullUnicodeString is not a function`. This is the fast-check version point in deviation 5.

## Verification

- `npx vitest run --project engine tests/engine/format/roundtrip.test.ts`: 42 passed, 0 failed.
- `npm run test:engine`: 226 passed across 15 files, exit 0.
- `npm run typecheck` (app and engine configs): exit 0.
- `npm run lint`: exit 0. The warnings it prints are in `app/algorithms/vigenere/leak/ColumnHistograms.tsx` and `app/ui/attacks/AttackRunner.tsx`, which this plan does not touch.
- `npx prettier --check` on both files: pass.
- Not run: the Vigenere suite on its own. No shared file was touched, and it is part of the engine project that passed.
- Dependencies: `npm ci --prefer-offline` was run once. No package was added or upgraded.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The AES input fields can call `parseBytes` and `formatBytes` for each format, and `fitBlock` for the 16-byte rule.
- Before the UI copy is written, the plan author should confirm the two position examples in deviations 1 and 2.

## Self-Check: PASSED

- Created files exist: `app/engine/format.ts`, `tests/engine/format/roundtrip.test.ts`, `.planning/phases/02-aes-and-trace-format-freeze/02-04-SUMMARY.md`.
- Commits `72d1e74` and `c28829d` are ancestors of HEAD, on top of base `c2633b0`.
