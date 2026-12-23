---
phase: 02-aes-and-trace-format-freeze
plan: 12
subsystem: ui
tags: [aes, input-panel, byte-formats, key-size, examples, fips-197, replace-dialog]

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
  - resolveFieldState, changeFormat, changeKeySize and keyForSizeChange, the field rules
  - AesInputPanel with a format per field, the key size control and the Example list
  - AES_EXAMPLES with Appendix B, C.1, C.2 and C.3
affects: [AES page wiring, verify of PAGE-05 at page level, privacy e2e check in plan 21]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 13772
  tasks: 3
  commits: 4

# Commit ledger (#3968): measured from the per-plan ledger file.
commits: 4
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: 29c89b769cbd1c88ca8be33558a4f2c63292ee7a

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "A field's bytes are always parseBytes(text, format), so a format switch re-displays the same bytes"
    - "Pure field rules return reasons and counts, and the panel writes the copy from them"
    - "The last valid key and key size are one value, so results never mix a new size with an old key"

key-files:
  created:
    - app/algorithms/aes/ui/aesInputState.ts
    - app/algorithms/aes/ui/AesInputPanel.tsx
    - tests/ui/aes/input.test.tsx
  modified:
    - app/algorithms/aes/examples.ts

key-decisions:
  - "Appendix C.1, C.2 and C.3 are listed (D-33) because their vector tests pass in tests/engine/aes/vectors.test.ts"
  - "A key size change replaces the key only when the key bytes equal the loaded example key for the old size; a typed key is never replaced"
  - "The example block is replaced on a size change only when the example key was replaced"
  - "The format select names are Plaintext format and Key format; both show the visible label Format"
  - "The Replace input dialog is the shared ReplaceDialog, opened for an example or Reset to example when the input differs in bytes or key size"

patterns-established:
  - "Field state rules live in app/algorithms/aes/ui/aesInputState.ts with no React import, so they can be tested as values"

requirements-completed: [PAGE-05]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Field rules: empty plaintext is 16 filler bytes, too-long and key-length reasons, format switch keeps the bytes"
    requirement: "PAGE-05"
    verification:
      - kind: unit
        ref: "tests/ui/aes/input.test.tsx#pure field rules"
        status: pass
    human_judgment: false
  - id: D2
    description: "Input panel: format per field, errors, banner, key size switch announcement, Replace input dialog"
    requirement: "PAGE-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/input.test.tsx#AES input panel"
        status: pass
    human_judgment: false
  - id: D3
    description: "Example list holds Appendix B, C.1, C.2 and C.3, each checked against FIPS 197"
    requirement: "PAGE-05"
    verification:
      - kind: unit
        ref: "tests/engine/aes/vectors.test.ts#FIPS 197 Appendix C"
        status: pass
    human_judgment: false

# Metrics
duration: about 15min (not timed precisely)
completed: 2026-12-23
status: complete
---

# Phase 02: AES input panel, field rules and the Appendix C examples Summary

**The AES input panel with a format per field, zero filler, exact key length, a key size switch that loads the Appendix C key, and an Example list of Appendix B, C.1, C.2 and C.3, all tested in the browser and by value**

## Performance

- **Duration:** about 15 min (not timed precisely)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3 complete
- **Files changed:** 4 (3 created, 1 modified)

## Accomplishments

- `checkPlaintext` gives 16 zero filler bytes for empty input, rejects input over 16 bytes with the count, and never truncates. Text counts UTF-8 bytes.
- `checkKey` requires exactly the length the key size needs (16, 24 or 32 bytes for AES-128, 192 or 256) and reports `key-length` with the count and the required bytes. A key is never padded.
- `changeFormat` converts the display of a field and never changes its bytes. A switch to Text that cannot show the bytes is refused, the field keeps its format and text, and the copy says so.
- `changeKeySize` loads the Appendix C key for the new size when the key is still the example key, replaces the example block with the Appendix C block when the block is still the example block, and announces the switch with the Copywriting Contract row. A typed key stays, and its validity is checked against the new size.
- The last valid key and key size are one value. A wrong-length key shows the banner with that pair.
- `AesInputPanel` renders the Key size, Example and Reset to example controls, the Plaintext and Key fields with a Format select each, the counts, the error lines, the source line and the banner. Example choice and Reset to example go through the shared `ReplaceDialog` when the input differs.
- `AES_EXAMPLES` lists Appendix B (default), C.1, C.2 and C.3.

## Exported names later plans need

- `app/algorithms/aes/ui/aesInputState.ts`: `AesFieldState`, `FieldIssue`, `FieldName`, `LastValidKey`, `PlaintextCheck`, `KeyCheck`, `FieldChange`, `FormatChange`, `KeyForSizeChange`, `KeySizeChange`, `AES_KEY_SIZES`, `AES_SIZE_LABEL`, `AES_APPENDIX_LABEL`, `AES_APPENDIX_C_KEYS`, `checkPlaintext(text, format)`, `checkKey(text, format, keySize)`, `resolveFieldState(state, field, nextText, nextFormat)`, `changeFormat(state, field, nextFormat)`, `keyForSizeChange(current, newSize)`, `changeKeySize(state, newSize)`, `displayBytes(bytes, format)`, `exampleById(id)`, `stateForExample(example, formats)`, `differsFromExample(state, example)`, `resetState(state)`
- `app/algorithms/aes/ui/AesInputPanel.tsx`: `AesInputPanel` with props `state: AesFieldState`, `onChange(next)`, `onExampleChange(example)`, `sourceLine: { text: string; matches: boolean } | null`, and the type `AesSourceLine`
- `app/algorithms/aes/examples.ts`: `AES_EXAMPLES` (readonly array), `APPENDIX_C_PLAINTEXT_HEX`, and the existing `AES_DEFAULT_EXAMPLE`. Example ids are `appendix-b`, `appendix-c1`, `appendix-c2` and `appendix-c3`.

The page does not mount the panel yet. `app/algorithms/aes/page.tsx` is outside this plan's `files_modified`, so it still uses only `AES_DEFAULT_EXAMPLE`.

## Task Commits

1. **Examples: Appendix C.1, C.2 and C.3 in the example list** - `0b1749bd` (feat). Committed first because the field rules import `AES_EXAMPLES`.
2. **Task 1: pure field rules and their tests** - `27a65d13` (feat)
3. **Task 2: the AES input panel and its browser tests** - `5d6f8997` (feat)
4. **Signature cleanup: one signature for `resolveFieldState`** - `29c89b76` (refactor)

## Files Created/Modified

- `app/algorithms/aes/examples.ts` - Appendix C.1, C.2 and C.3 entries, `AES_EXAMPLES`, `APPENDIX_C_PLAINTEXT_HEX`, and the Appendix B label taken from the Copywriting Contract
- `app/algorithms/aes/ui/aesInputState.ts` - pure field state rules, no React import
- `app/algorithms/aes/ui/AesInputPanel.tsx` - the panel, using `ReplaceDialog` and `input.css` from the shared input folder
- `tests/ui/aes/input.test.tsx` - 26 pure rule tests and 13 panel browser tests

## Examples added and their passing tests

- Appendix B (existing, default): covered by the existing vector tests.
- C.1 (AES-128): `C.1 (AES-128): ciphertext 69c4e0d86a7b0430d8cdb78070b4c55a`, and the C.1 inverse listing round states in `tests/engine/aes/vectors.test.ts`.
- C.2 (AES-192): `C.2 (AES-192, 12 rounds): ciphertext dda97ca4864cdfe06eaf70a0ec0d7191`, `C.2 (AES-192): the state at the start of round 2 matches the standard`, and the C.2 inverse listing round 2 test.
- C.3 (AES-256): `C.3 (AES-256, 14 rounds): ciphertext 8ea2b7ca516745bfeafc49904b496089`, `C.3 (AES-256): the state at the start of round 2 matches the standard`, and the C.3 inverse listing round 2 test.

The vector file was run before any example was added: 23 tests passed.

## Deviations from Plan

### Plan conflict, resolved without a lint change

**1. Field rules test moved from tests/engine to tests/ui**
- **Found during:** Task 1, `npm run lint`
- **Issue:** The plan puts the pure rules in `app/algorithms/aes/ui/aesInputState.ts` (a named artifact) and the test in `tests/engine/aes/inputState.test.ts`. `.oxlintrc.json` forbids `tests/engine/**` from importing any `**/ui/**` path, so the engine test failed lint with `no-restricted-imports`.
- **Resolution:** The module stayed at the planned path. The tests went to `tests/ui/aes/input.test.tsx`, which is in the plan's `files_modified` and runs in the ui project. No lint rule was changed and no lint line was disabled.
- **Consequence:** The plan's Task 1 verify command (`npx vitest run --project engine tests/engine/aes/inputState.test.ts`) reports no test files. The planner must choose between this location and moving the module out of `ui/`, which would change the artifact path and two acceptance greps.

**2. Commit order**
- The example list (Task 3) was committed before the field rules (Task 1), because the field rules import `AES_EXAMPLES`. Content is the same as the plan.

**3. Shared input shell not reused**
- `app/ui/input/InputPanel.tsx` takes Vigenère-specific props (letter counts, key message, text limit, source note) and has one format only. The AES panel needs per-field format selects, a key size select, byte counts, the last-valid banner and the AES source line, so the shell cannot render it without new props. The panel reuses `ReplaceDialog` and `input.css` unchanged.

### Copy and naming choices for the copy owner

**4. Format select names**
- The two format selects are named `Plaintext format` and `Key format` (visible label `Format`), instead of two controls both named `Format`.

**5. Binary length copy**
- The row "Add or remove {k} digits" was ambiguous for a count such as 13 digits. The copy now reads "Add 3 digits or remove 5 digits." Copy owner to confirm.

**6. New copy for an unpaired surrogate typed in Text**
- The UI spec has no row for a typed unpaired surrogate. The panel shows "This text has an unpaired surrogate character at position N, which UTF-8 cannot hold." Copy owner to confirm or replace.

**7. Key size switch with a typed key: no announcement**
- The UI spec says every key size change is announced, but the only copy row is for an example load. A typed key switch sets no polite announcement. Copy owner to add a row, for example for the wrong-length key after a size change.

### Behaviour the UI spec does not state

**8. Example bytes that Text cannot show**
- When an example block or key must be shown and Text cannot hold the bytes (the Appendix B block has bytes above 0x7f), the field shows Hex and the format select changes to Hex. The bytes do not change.

**9. Format switch with no valid bytes in the current text**
- The text is kept as typed and read in the new format, because there are no bytes to convert. Nothing is replaced silently.

**10. Example block follows the example key**
- The example block is replaced on a size change only when the example key was replaced, as the UI spec's "still the example" rule reads. A typed key keeps the typed block too.

**11. Banner styling**
- The banner uses an inline style with `var(--state-tint)` and `var(--state-text)`, because no stylesheet is in this plan's `files_modified`. It should move to a stylesheet when the page is wired.

**12. Appendix B label**
- The label now matches the Copywriting Contract, "FIPS 197 Appendix B, AES-128 (default)". Nothing else depended on the old text.

**13. onExampleChange**
- The panel applies the example state itself through `onChange`, then calls `onExampleChange(example)` so the page can track the example.

## Test Results

- `npx vitest run --project engine tests/engine/aes/vectors.test.ts`: 23 passed.
- `npx vitest run --project engine tests/engine/aes/inputState.test.ts` (plan path): "No test files found", see deviation 1.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/input.test.tsx`: 39 passed (26 pure rules, 13 panel tests).
- `npx vitest run --project engine` (full): 21 files, 312 passed.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (full, run once): 17 files, 185 passed. This includes the Vigenère page and regression tests. No shared file was touched.
- `npm run typecheck`: exit 0.
- `npm run lint`: exit 0. Warnings only in files outside this plan (`app/ui/attacks/AttackRunner.tsx`, `app/algorithms/vigenere/leak/ColumnHistograms.tsx`, `tests/ui/aes/grid.test.tsx`).
- `npx prettier --check` on the four changed files: clean.
- Not run: Playwright end-to-end checks and axe accessibility checks. Neither is in this plan's verify commands, and the panel is not mounted on the page yet.

## Known Stubs

None. The panel is not mounted on the AES page; that wiring belongs to a later plan (see the note under Exported names).

## Threat Flags

None new. The panel writes nothing to `localStorage`, `sessionStorage` or the network. Typed input goes through `parseBytes` and `fitBlock` before any use, so oversized input is rejected before a block is built (T-02-22).

## Open Issues for the Planner

- Resolve deviation 1: the plan's Task 1 engine path cannot pass under the lint rule for `tests/engine/**`.
- Mount `AesInputPanel` on the AES page in a later plan, and move the banner style to a stylesheet at that point.
- Copy owner to decide items 5, 6 and 7.
- Broken-windows ledger: `.planning/WINDOWS.md` is outside this plan's `files_modified`, so no entries were appended. The orchestrator should record deviations 1, 5, 6, 7 and 8, and the unrunnable Task 1 verify command.

## Self-Check

- [x] `app/algorithms/aes/examples.ts`, `app/algorithms/aes/ui/aesInputState.ts`, `app/algorithms/aes/ui/AesInputPanel.tsx`, `tests/ui/aes/input.test.tsx` exist and are committed in `0b1749bd`, `27a65d13`, `5d6f8997` and `29c89b76`
- [x] All four commits are ancestors of HEAD (4 commits since the base, measured from the ledger)
- [x] No co-author or other attribution line in any commit
- [x] STATE.md, ROADMAP.md, REQUIREMENTS.md and state.json were not touched
- [x] No home path, username or email in this file

## Self-Check: PASSED
