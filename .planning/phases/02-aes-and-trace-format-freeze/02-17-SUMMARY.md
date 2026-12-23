---
phase: 02-aes-and-trace-format-freeze
plan: 17
subsystem: ui
tags: [aes, fips-197, operation-pictures, copy, sbox, katex, collapsible, accessibility]
status: complete

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: encrypt and decrypt traces, byte helpers (subByte, invSubByte, mixColumn, invMixColumn, shiftSourceIndex, roundKeyBytes), listing ids
provides:
  - AES_COPY sentences, operation names and explanations per direction (copy.ts)
  - Worked formula per operation as TeX, built from step values (formula.ts)
  - RoundOperationList with the dashed Not in round N box
  - OperationPicture for start, SubBytes, ShiftRows and MixColumns, and their inverses
  - SboxTable (16 by 16, computed), FiniteFieldNote and RoundStructureNote (closed Collapsibles)
  - State colour role in Tex, three icons, optional pseudocode names
affects: [plan 20 (overview and page), plan 25 (mounts the pictures), plan 26 (AddRoundKey grids and bit picture), plan 23 (mount audit)]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 19103
  tasks: 3
  commits: 3

# Commit ledger (#3968): measured with git rev-list from the base.
commits: 3
plan_head_before: 34e202f08c0697b67c25b46518c81728376230a3
plan_head_after: 8c6b348

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One copy file holds every sentence the player shows, with no dash characters, checked by a test that reads the file"
    - "Worked lines are returned only when the engine agrees with the step's output; otherwise the general formula alone is shown"
    - "Matrices and products come from the engine's own MixColumns helpers on unit columns, so no matrix is typed in"
    - "Each wide element (S-box table, S-box row, matrices, KaTeX display, pseudocode) scrolls in its own box, and a browser test checks that nothing widens the page at 320, 375, 768, 1024 and 1280 px"

key-files:
  created:
    - app/algorithms/aes/copy.ts
    - app/algorithms/aes/formula.ts
    - app/algorithms/aes/ui/OperationPicture.tsx
    - app/algorithms/aes/ui/RoundOperationList.tsx
    - app/algorithms/aes/ui/SboxTable.tsx
    - app/algorithms/aes/ui/FiniteFieldNote.tsx
    - app/algorithms/aes/ui/RoundStructureNote.tsx
    - app/algorithms/aes/ui/aes.css
    - tests/engine/aes/copy.test.ts
    - tests/ui/aes/operations.test.tsx
  modified:
    - app/ui/Tex.tsx
    - app/ui/Icon.tsx
    - app/ui/player/PseudocodePanel.tsx

key-decisions:
  - "Decrypt's first AddRoundKey (ark0, round key Nr) and last AddRoundKey (ark-last, round key 0) use the decrypt AddRoundKey sentences. Only round key 0 is the cipher key, so the encrypt round 0 sentence (which says cipher key) is not used for decrypt ark0"
  - "The last round pair (encrypt) and the decrypt round 0 pair are carried on the final AddRoundKey step as explanation.round, not on every -last step. The -last steps show their own operation sentences"
  - "Round key 0 note (D-34) is carried as explanation.roundKeyZero on encrypt ark0 and decrypt ark-last"
  - "OperationPicture renders no picture for AddRoundKey (ark, ark0, ark-last). Plan 25 names AddRoundKeyGrids (plan 26) as the owner of the AddRoundKey picture, so this plan does not draw one"
  - "S-box row and column are named by hex digit (row e, column 9 for 0xe9), to match the table headers, which are hex digits"
  - "Tasks 2 and 3 share one commit, because tests/ui/aes/operations.test.tsx covers the Tex role, the icons and the pseudocode names as well as the pictures. Splitting them would leave a commit with failing tests"

patterns-established:
  - "Pictures take before and after as plain number arrays from the step. They never read the engine's trace, the page or the DOM"
  - "explanationFor(direction, id, round, nr) returns { happens, purpose, round, roundKeyZero } or null for an id with no explanation"

requirements-completed: []  # BLCK-05 needs the mounted page (plan 25) and the AddRoundKey picture (plan 26). Only the components and copy are built here, so the requirement is not marked complete.

# Metrics
completed: 2026-12-23
---

# Phase 2 Plan 17: AES operation pictures, copy, formulas, S-box table and notes Summary

The visual vocabulary of the AES player is built as standalone components: operation names and explanation sentences in one copy file, a worked formula per operation from the step values, the operation list of a round with the dashed Not in round box, pictures for start, SubBytes, ShiftRows and MixColumns (and their inverses), the computed S-box table, two closed notes, the state colour role, three icons, and optional pseudocode names. Nothing is mounted on a page in this plan.

## Performance

- **Tasks:** 3 of 3 complete (tasks 2 and 3 share one commit, see decisions)
- **Commits:** 3 (`8cb1088`, `714ef23`, `8c6b348`), plus this summary
- **Files:** 13 changed (10 created, 3 modified), 2199 insertions

## Accomplishments

- `copy.ts` holds every sentence from the UI spec Copywriting Contract that this plan uses, with operation names per direction. A test reads the file and fails on any em dash or en dash.
- `formula.ts` builds the general formula and the worked line in TeX. Matrices and products come from the engine's MixColumns helpers applied to unit columns. A worked line is returned only when the engine's result equals the step's output.
- `OperationPicture` draws the start frame (bytes 0 to 15 by column), the SubBytes S-box row with the example column selected and the result, the ShiftRows rows with arrows and byte labels, and the MixColumns matrix with the column before and after. In byte mode, ShiftRows outlines the moving byte at its source and destination.
- `SboxTable` is 16 by 16, computed with `subByte` (or `invSubByte` in decrypt), in its own scroll box. It is closed by default inside the SubBytes picture.
- `RoundOperationList` shows three items and a dashed `Not in round N` box in encrypt round Nr and decrypt round 0, and four items elsewhere.
- `FiniteFieldNote` and `RoundStructureNote` are Base UI Collapsibles, closed by default. The field note shows `02 · 87 = 15`, computed by the engine.
- Shared additions: `Tex` role `state` (`#000004`, class `role-state-text`), `Icon` entries `arrow_downward`, `arrow_forward` and `check`, and an optional `names` prop on `PseudocodePanel`. The panel renders as before when `names` is absent.

## Exported names later plans need

`app/algorithms/aes/copy.ts`
- `AesDirection`, `Sentences`, `OperationExplanation` (`happens`, `purpose`, `round: Sentences | null`, `roundKeyZero: string | null`)
- `hexByte(value)`, `hexBytes(values)`, `baseOperationId(id)`
- `operationNameFor(direction, id): string`
- `explanationFor(direction, id, round, nr): OperationExplanation | null`
- `notInRoundLabel(round)`, `PICTURE`, `sboxExample(byteIndex, input, output, inverse)`, `shiftSourceLine(target, source)`, `mixColumnLine(column, before, after)`
- `FINITE_FIELD_NOTE`, `ROUND_STRUCTURE_NOTE` (`body(nr)`), `OVERVIEW` (`summary`, `facts`)

`app/algorithms/aes/formula.ts`
- `workedFormulaFor(op, { input, key, output, column? }, direction): { general, worked: string | null } | null`
- `mixMatrix(inverse): number[][]`, `workedFieldProduct(): { left, right, product }`

`app/algorithms/aes/ui/`
- `OperationPicture({ op, direction, before, after, byteIndex?, column?, mode?, round?, nr? })`. `mode` is `"operation"` or `"byte"`. `round` and `nr` are accepted for the mount and not used. Returns null for ids with no picture (`ark`, `ark0`, `ark-last`, `out`, unknown).
- `RoundOperationList({ direction, round, nr, current? })`. `current` is a base id such as `"sub"`, marked with `aria-current`.
- `SboxTable({ inverse? })`
- `FiniteFieldNote()`, `RoundStructureNote({ nr })`

Shared
- `ROLE_TEX_COLOURS.state` (`#000004`), `Icon` names `arrow_downward`, `arrow_forward`, `check`
- `PseudocodePanel` optional prop `names?: Record<lineId, string>`

## Decisions

See the key-decisions list in the frontmatter. The first is the one that changes the plan text: the plan mapped decrypt `ark0` to the encrypt round 0 sentences, which say "the matching byte of the cipher key". That is wrong for decrypt, whose first AddRoundKey XORs round key Nr.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Decrypt's first AddRoundKey explanation**
- **Found during:** Task 1, when mapping ids to sentences
- **Issue:** The plan said to use the round 0 AddRoundKey sentences for `ark0` in both directions. Those sentences say the state is XORed with the cipher key. Decrypt's `ark0` XORs round key Nr.
- **Fix:** `explanationFor("decrypt", "ark0", ...)` uses the decrypt AddRoundKey sentences with round key Nr. The regression test checks that the sentence does not say "cipher key".
- **Commit:** `8cb1088`

**2. [Rule 2 - Missing] Decrypt round 0 and encrypt last round explanations**
- **Found during:** Task 1
- **Issue:** The plan asks for the last-round and decrypt round 0 pairs but does not say where they appear. Putting them on every `-last` step would show a round sentence where an operation sentence belongs.
- **Fix:** The round pair is attached to the final AddRoundKey step only, as `explanation.round`. The `-last` steps show their operation sentences.
- **Commit:** `8cb1088`

**3. [Rule 1 - Bug] S-box row and column named in decimal**
- **Found during:** screenshot review
- **Issue:** The example sentence said `row 14` for input 0xe9, while the table headers are hex digits (`e`).
- **Fix:** The sentence and the row label use the hex digit (`row e, column 9`).
- **Commit:** `714ef23`

**4. [Rule 1 - Bug] S-box row overflowed on phone**
- **Found during:** screenshot review at 320 px
- **Issue:** The 8-column grid used `minmax(32px, 1fr)`, so the eighth cell was clipped inside its scroll box.
- **Fix:** `minmax(0, 1fr)` on phone, and a 16-column row from 640 px up.
- **Commit:** `714ef23`

**5. [Rule 1 - Bug] S-box table caption clipped**
- **Found during:** screenshot review
- **Issue:** The table caption ran past the scroll box and was cut off.
- **Fix:** The caption is a paragraph above the scroll box, so it wraps.
- **Commit:** `714ef23`

### Other differences from the plan text

- **AddRoundKey picture not built.** The plan's must-have and plan 25 both give the AddRoundKey picture to plan 26 (AddRoundKeyGrids). `OperationPicture` returns null for `ark` steps, so no AddRoundKey picture screenshot exists from this plan. The round list chip shows AddRoundKey.
- **No SVG title elements.** The pictures are HTML with a labelled `section`, and the picture title is a text paragraph. The only SVGs are the `Icon` arrows, which are `aria-hidden`.
- **Copy the UI spec does not give.** These sentences are my wording, for copy review: the ShiftRows right-moving label in decrypt, `Stays` for row 0, `Byte N takes the value of byte M.`, the S-box caption sentences, the picture row labels (`Row N`, `S-box row e`), the Overview fact labels (`Block size`, `Key size`, `Rounds`, `Round`), and `In decrypt: inverse S-box.` Each one is short and matches the values on screen.
- **Overview security and quantum rows not in OVERVIEW.** Plan 20 mounts them. This plan exports only the summary and four facts the plan names.
- **Tasks 2 and 3 in one commit.** Explained above.
- **Lint warning kept.** `SboxTable` puts `tabIndex={0}` on its scroll section so a keyboard user can scroll the table. Oxlint reports `no-noninteractive-tabindex` on it. It is a warning, not an error, and `npm run lint` exits 0.

## Test results

- `npm run typecheck`: exit 0 (final run, after the last commit).
- `npx vitest run --project engine`: 26 files, 440 tests passed (final run). AES copy and stylesheet tests: `tests/engine/aes/copy.test.ts`, 30 tests. Covers names, explanations per direction (including the decrypt regression), worked lines and their refusals, engine matrices, the field example 02 times 87 equals 15, the no-dash rule for `copy.ts` and `formula.ts`, and the stylesheet having no raw hex colour and no root or body selector.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: 20 files, 250 tests passed (final run). This includes the Vigenère page, Vigenère regression, page, tape window and histogram tests, so the shared `Tex`, `Icon` and `PseudocodePanel` changes were tested against the Vigenère page.
- `tests/ui/aes/operations.test.tsx`: 23 tests, including the 320, 375, 768, 1024 and 1280 px check that no page, S-box, matrix, formula or pseudocode box widens the page.
- `npx prettier --check` on the files this plan touched: clean.
- `npm run lint` (whole repo): exit 0, 20 warnings in total, one in a file this plan touched (the `SboxTable` tab stop above). The other warnings are in files this plan did not touch.
- **Screenshots.** 56 PNG files kept outside the repository (not committed), named `<picture>-<width>-<theme>.png`, covering start, SubBytes (S-box open), ShiftRows, ShiftRows byte mode, MixColumns, InvSubBytes (S-box open), InvShiftRows, InvMixColumns, the finite field note (open), the round structure note (open), both round lists, the pseudocode names, and the AddRoundKey worked line, each at 320 and 1280 px in light and dark. They were not committed. I looked at the set and fixed the issues listed under deviations 3 to 5. The temporary screenshot test and the `.vitest` output were deleted.
- **Not run:** Playwright e2e and the trials project. Neither covers the files this plan changed.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/copy.ts`, `formula.ts`, `ui/OperationPicture.tsx`, `ui/RoundOperationList.tsx`, `ui/SboxTable.tsx`, `ui/FiniteFieldNote.tsx`, `ui/RoundStructureNote.tsx`, `ui/aes.css`, `tests/engine/aes/copy.test.ts`, `tests/ui/aes/operations.test.tsx`.
- Commits exist on branch `worktree-agent-abb03ca61d639910e`: `8cb1088` (task 1), `714ef23` (tasks 2 and 3), `8c6b348` (test renames), base `34e202f`.
