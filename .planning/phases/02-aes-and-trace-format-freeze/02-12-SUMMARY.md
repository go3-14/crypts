---
phase: 02-aes-and-trace-format-freeze
plan: 12
subsystem: ui
tags: [aes, input-panel, byte-formats, key-size, decrypt, examples, fips-197, replace-dialog, responsive]

# Dependency graph
requires:
  - phase: 02-04
    provides: parseBytes, formatBytes and fitBlock for text, hex, binary and Base64
  - phase: 02-06
    provides: keySizeForLength, and the FIPS 197 vector tests for Appendix B, C.1, C.2 and C.3
  - phase: 02-09
    provides: ReplaceDialog and input.css in app/ui/input, reused unchanged
provides:
  - AesFieldState, the pure state of the AES input fields
  - Field rules for encrypt and decrypt: checkPlaintext, checkKey, resolveFieldState, changeFormat, keyForSizeChange, changeKeySize
  - AesInputPanel with a mode prop (encrypt or decrypt), a format per field, the key size control and the Example list
  - aesInput.css, the panel stylesheet, with no sideways scroll at 320, 375, 768, 1024 and 1280 px
  - AES_EXAMPLES with Appendix B, C.1, C.2 and C.3
affects: [plan 20 (Encrypt and Decrypt switch that passes mode), AES page wiring, verify of PAGE-05 at page level, privacy e2e check in plan 21]

# Actuals (#2632): chars/4 over the realized files of this plan.
actuals:
  tokens: 21026
  tasks: 3
  commits: 6

# Commit ledger (#3968): measured from the per-plan ledger file.
commits: 6
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: a6188fea6ea746ec62045bf4d3fea865bbed55c7

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A field's bytes are always parseBytes(text, format), so a format switch re-displays the same bytes"
    - "Pure field rules return reasons and counts, and the panel writes the copy from them"
    - "The last valid key and key size are one value, so results never mix a new size with an old key"
    - "The mode decides which example value fills the field: plaintext in Encrypt, ciphertext in Decrypt"

key-files:
  created:
    - app/algorithms/aes/ui/aesInputState.ts
    - app/algorithms/aes/ui/AesInputPanel.tsx
    - app/algorithms/aes/ui/aesInput.css
    - tests/ui/aes/input.test.tsx
  modified:
    - app/algorithms/aes/examples.ts

key-decisions:
  - "Appendix C.1, C.2 and C.3 are listed (D-33) because their vector tests pass in tests/engine/aes/vectors.test.ts"
  - "A key size change replaces the key only when the key bytes equal the loaded example key for the old size; a typed key is never replaced"
  - "The example block is replaced on a size change only when the example key was replaced"
  - "In Decrypt the field holds the ciphertext. A block that is not exactly 16 bytes is refused and is never filled with zeros"
  - "A key size change with a typed key announces the new size, and the key length only when the typed key does not fit"
  - "The format select names are Plaintext format and Key format (Ciphertext format in Decrypt); both show the visible label Format"
  - "The Replace input dialog is the shared ReplaceDialog, opened for an example or Reset to example when the input differs"

patterns-established:
  - "Field state rules live in app/algorithms/aes/ui/aesInputState.ts with no React import, and are tested in the ui project because tests/engine may not import ui paths"

requirements-completed: [PAGE-05]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Field rules: empty Encrypt plaintext is 16 filler bytes, too-long, key-length and block-length reasons, format switch keeps the bytes"
    requirement: "PAGE-05"
    verification:
      - kind: unit
        ref: "tests/ui/aes/input.test.tsx#Decrypt and announcements (pure rules)"
        status: pass
      - kind: unit
        ref: "tests/ui/aes/input.test.tsx#plaintext field"
        status: pass
    human_judgment: false
  - id: D2
    description: "Input panel: format per field, Encrypt and Decrypt labels, errors, banner, key size announcement, Replace input dialog"
    requirement: "PAGE-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/input.test.tsx#AES input panel"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/aes/input.test.tsx#AES input panel, Decrypt and layout"
        status: pass
    human_judgment: false
  - id: D3
    description: "Layout: nothing scrolls sideways at 320, 375, 768, 1024 and 1280 px, with a banner and an error showing"
    requirement: "PAGE-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/input.test.tsx#nothing scrolls sideways at 320, 375, 768, 1024 and 1280 px"
        status: pass
    human_judgment: false
  - id: D4
    description: "Example list holds Appendix B, C.1, C.2 and C.3, each checked against FIPS 197"
    requirement: "PAGE-05"
    verification:
      - kind: unit
        ref: "tests/engine/aes/vectors.test.ts#FIPS 197 Appendix C"
        status: pass
    human_judgment: false

# Metrics
duration: about 35min (not timed precisely)
completed: 2026-12-23
status: complete
---

# Phase 02: AES input panel, Decrypt mode, and the Appendix C examples Summary

**The AES input panel with an Encrypt or Decrypt mode, a format per field, zero filler in Encrypt, refusal of a short Decrypt block, a key size switch that loads the Appendix C key and ciphertext, and a stylesheet with no sideways scroll at five widths, tested in the browser and by value**

## Performance

- **Duration:** about 35 min across both passes (not timed precisely)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3 complete, plus the follow-up changes from the coordinator
- **Files changed:** 5 (4 created, 1 modified)

## Accomplishments

- `checkPlaintext` in Encrypt gives 16 zero filler bytes for empty input, and rejects input over 16 bytes with the count. In Decrypt it accepts exactly 16 bytes and refuses any other length with the `block-length` reason, never filling a ciphertext.
- `checkKey` requires exactly the length the key size needs, and reports `key-length` with the count and the required bytes. A key is never padded.
- `changeFormat` converts the display of a field and never changes its bytes. A switch to Text that cannot show the bytes is refused, and the field keeps its format and text.
- `changeKeySize` loads the Appendix C key for the new size when the key is still the example key. It replaces the block with the Appendix C block (the Appendix C ciphertext in Decrypt) when the block is still the example block. With a typed key it announces the new size, and the key length only when the key does not fit.
- The last valid key and key size are one value, shown in a banner when the typed key is wrong.
- `AesInputPanel` takes a `mode` prop. In Decrypt the field reads Ciphertext, with the triangle marker and the cipher role class, and its format select is named Ciphertext format.
- The inline banner style moved to `aesInput.css`, which also holds the layout rules. The page does not scroll sideways at 320, 375, 768, 1024 or 1280 px, and the browser test asserts it with a banner and an error showing.

## Final exported names and props

`app/algorithms/aes/ui/aesInputState.ts` (no React import):

- Types: `AesMode` (`"encrypt" | "decrypt"`), `AesFieldState` (`plaintextFormat`, `plaintextText`, `keyFormat`, `keyText`, `keySize`, `exampleId`, `lastValid`), `LastValidKey`, `FieldName`, `FieldReason` (format reasons, plus `key-length` and `block-length`), `FieldIssue` (`reason`, `field`, `format`, optional `count`, `position`, `char`, `required`), `PlaintextCheck`, `KeyCheck`, `FieldChange`, `FormatChange`, `KeyForSizeChange`, `KeySizeChange`
- Constants: `AES_KEY_SIZES`, `AES_SIZE_LABEL`, `AES_APPENDIX_LABEL`, `AES_APPENDIX_C_KEYS`
- Functions:
  - `checkPlaintext(text, format, mode = "encrypt")`
  - `checkKey(text, format, keySize)`
  - `resolveFieldState(state, field, nextText, nextFormat, mode = "encrypt")`, returning `{ state, result }`
  - `changeFormat(state, field, nextFormat)`, returning `{ state, refusal }`
  - `keyForSizeChange(current, newSize)`, returning `{ keyText, keyFormat, exampleId, replaced }`
  - `changeKeySize(state, newSize, mode = "encrypt")`, returning `{ state, announcement }`, where `announcement` is always a string
  - `displayBytes(bytes, format)`, `exampleById(id)`
  - `stateForExample(example, formats, mode = "encrypt")`
  - `differsFromExample(state, example, mode = "encrypt")`
  - `resetState(state, mode = "encrypt")`

`app/algorithms/aes/ui/AesInputPanel.tsx`:

- `AesInputPanel` props: `state: AesFieldState`, `mode?: AesMode` (default `"encrypt"`), `onChange(next: AesFieldState)`, `onExampleChange(example: AesExample)`, `sourceLine: AesSourceLine | null`
- `AesSourceLine`: `{ text: string; matches: boolean }`
- `issueCopy(issue, state)`: the error copy for one issue, exported so the copy is tested by value

`app/algorithms/aes/examples.ts`: `AES_EXAMPLES` (readonly array, ids `appendix-b`, `appendix-c1`, `appendix-c2`, `appendix-c3`), `APPENDIX_C_PLAINTEXT_HEX`, and the existing `AES_DEFAULT_EXAMPLE`.

The page does not mount the panel yet. `app/algorithms/aes/page.tsx` is outside this plan's `files_modified`. Plan 20 supplies the Encrypt and Decrypt switch and passes `mode`.

## Task Commits

1. **Examples: Appendix C.1, C.2 and C.3 in the example list** - `0b1749bd` (feat). Committed first because the field rules import `AES_EXAMPLES`.
2. **Task 1: pure field rules and their tests** - `27a65d13` (feat)
3. **Task 2: the AES input panel and its browser tests** - `5d6f8997` (feat)
4. **Signature cleanup: one signature for `resolveFieldState`** - `29c89b76` (refactor)
5. **Decrypt mode, typed key size announcement, stylesheet and layout checks** - `a6188fea` (feat)

## Files Created/Modified

- `app/algorithms/aes/examples.ts` - Appendix C.1, C.2 and C.3 entries, `AES_EXAMPLES`, `APPENDIX_C_PLAINTEXT_HEX`, and the Appendix B label from the Copywriting Contract
- `app/algorithms/aes/ui/aesInputState.ts` - pure field state rules, no React import
- `app/algorithms/aes/ui/AesInputPanel.tsx` - the panel, using `ReplaceDialog` and `input.css` from the shared input folder
- `app/algorithms/aes/ui/aesInput.css` - the panel stylesheet, with tokens only
- `tests/ui/aes/input.test.tsx` - 31 pure rule tests and 19 panel tests, including the layout check at five widths. It loads the app's `tokens.css`, `base.css` and the two fontsource packages, as `root.tsx` does.

## Examples added and their passing tests

- Appendix B (existing, default): covered by the existing vector tests.
- C.1 (AES-128): `C.1 (AES-128): ciphertext 69c4e0d86a7b0430d8cdb78070b4c55a`, and the C.1 inverse listing round states in `tests/engine/aes/vectors.test.ts`.
- C.2 (AES-192): `C.2 (AES-192, 12 rounds): ciphertext dda97ca4864cdfe06eaf70a0ec0d7191`, `C.2 (AES-192): the state at the start of round 2 matches the standard`, and the C.2 inverse listing round 2 test.
- C.3 (AES-256): `C.3 (AES-256, 14 rounds): ciphertext 8ea2b7ca516745bfeafc49904b496089`, `C.3 (AES-256): the state at the start of round 2 matches the standard`, and the C.3 inverse listing round 2 test.

## Deviations from Plan

### Plan conflict, resolved without a lint change

**1. Field rules test moved from tests/engine to tests/ui**
- `.oxlintrc.json` forbids `tests/engine/**` from importing any `**/ui/**` path, and the module is a named artifact under `ui/`. The tests live in `tests/ui/aes/input.test.tsx`, which is in `files_modified` and runs in the ui project. No lint rule was changed and no lint line was disabled.
- The plan's Task 1 verify command (`npx vitest run --project engine tests/engine/aes/inputState.test.ts`) reports no test files. The planner must accept the ui location or move the module out of `ui/`.

**2. Commit order**
- The examples commit came before the field rules, because the rules import `AES_EXAMPLES`.

**3. Shared input shell not reused**
- `app/ui/input/InputPanel.tsx` takes Vigenère-specific props and has one format. The AES panel reuses `ReplaceDialog` and `input.css` unchanged.

### Accepted by the coordinator, then changed as requested

**4. Format select names**: `Plaintext format` and `Key format` in Encrypt, `Ciphertext format` in Decrypt. Accepted.

**5. Binary length copy**: "Add 3 digits or remove 5 digits." Accepted.

**6. Unpaired surrogate message**: now plain, as the coordinator asked: "The character at position {N} is incomplete and cannot be stored as text. Delete it and type it again." It is shown for a key in Text as well. No suffix is added.

**7. Typed key size announcement**: now announced, as the coordinator asked. "Key size is now AES-{size}." is announced on its own when the typed key fits. When it does not fit, the second sentence follows: "The key needs {n} bytes, and yours has {m}."

**8. Banner styling**: moved from an inline style to `aesInput.css`, using the `--state-tint` and `--state-text` tokens. No inline style is left in the panel.

### New copy for the coordinator's review

**9. Decrypt block refusal**: "Ciphertext must be exactly 16 bytes. This has {n} bytes. The page never adds filler to ciphertext, so it does not decrypt this. Showing results for the last valid input." The coordinator asked for a clear message, so the wording is new. Copy owner to confirm.

**10. Typed key that cannot be read, after a size change**: "Key size is now AES-{size}. The key needs {n} bytes, and yours cannot be read yet." The coordinator's template gives no form for an unreadable key, so this sentence is new.

**11. Binary length, copy kept from the earlier pass**: see item 5.

### Behaviour the UI spec does not state

**12. Example value that Text cannot show**: the field shows Hex and the format select changes to Hex, with the bytes unchanged.

**13. Format switch with no valid bytes in the current text**: the text is kept as typed and read in the new format.

**14. Example block follows the example key**: the block is replaced on a size change only when the example key was replaced. In Decrypt the replacement is the Appendix C ciphertext for the new size.

**15. Appendix B label**: now matches the Copywriting Contract text.

**16. onExampleChange**: the panel applies the example through `onChange` and then calls `onExampleChange(example)`.

## Test Results

- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. Warnings only in files outside this plan (`app/algorithms/vigenere/leak/ColumnHistograms.tsx` and others).
- `npx prettier --check app/algorithms/aes tests/ui/aes/input.test.tsx`: clean.
- `npx vitest run --project engine tests/engine/aes`: 3 files, 40 passed (includes the vector tests).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/input.test.tsx`: 50 passed (31 pure rules, 19 panel, including the five-width layout check).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (full, run once): 17 files, 196 passed.
- Not run: Playwright end-to-end checks and axe accessibility checks. Neither is in this plan's verify commands, and the panel is not mounted on the page yet.

## Screenshots (review only, not committed)

Eight images were rendered with the app's `tokens.css`, `base.css` and fontsource fonts, at 320 px and 1280 px, in light and dark, each with a valid input and with an error showing (an odd hex digit and a 15-byte key). They are in `/tmp/claude-1000/s/459737508419/scratchpad/input-shots/`:

- `aes-input-320-light-valid.png`, `aes-input-320-light-error.png`
- `aes-input-320-dark-valid.png`, `aes-input-320-dark-error.png`
- `aes-input-1280-light-valid.png`, `aes-input-1280-light-error.png`
- `aes-input-1280-dark-valid.png`, `aes-input-1280-dark-error.png`

All eight were viewed in their final form before this report. The first render showed two problems, both fixed: the error icon was oversized because `base.css` was not loaded, and the Key size value was truncated. The fixed pickers are label above control, with a fixed width and an ellipsis for a long example name.

## Known Stubs

None. The panel is not mounted on the AES page; that wiring belongs to plan 20 or a later plan.

## Threat Flags

None new. The panel writes nothing to `localStorage`, `sessionStorage` or the network. Typed input goes through `parseBytes`, `fitBlock` and `checkKey` before any use, so oversized input is rejected before a block is built (T-02-22).

## Open Issues for the Planner

- Resolve deviation 1: the plan's Task 1 engine path cannot pass under the lint rule for `tests/engine/**`.
- Mount `AesInputPanel` on the AES page, with the Encrypt and Decrypt switch, in plan 20.
- Copy owner to confirm items 5, 9 and 10, and the Decrypt refusal wording.
- Broken-windows ledger: `.planning/WINDOWS.md` is outside this plan's `files_modified`, so no entries were appended. The orchestrator should record deviations 1, 9, 10, 12 and 13.

## Self-Check

- [x] `app/algorithms/aes/examples.ts`, `app/algorithms/aes/ui/aesInputState.ts`, `app/algorithms/aes/ui/AesInputPanel.tsx`, `app/algorithms/aes/ui/aesInput.css` and `tests/ui/aes/input.test.tsx` exist and are committed (`0b1749bd`, `27a65d13`, `5d6f8997`, `29c89b76`, `a6188fea`)
- [x] The six plan commits are ancestors of HEAD, measured from the ledger
- [x] No co-author or other attribution line in any commit
- [x] STATE.md, ROADMAP.md, REQUIREMENTS.md and state.json were not touched
- [x] No screenshot is in the repository
- [x] No home path, username or email in this file

## Self-Check: PASSED
