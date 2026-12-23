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
  - AES copy sentences, operation names and explanations per direction (copy.ts)
  - Worked formula per operation as TeX, built from step values, and per-row MixColumns terms (formula.ts)
  - RoundOperationList with the dashed "No MixColumns in round N" box
  - OperationPicture for start, SubBytes, ShiftRows and MixColumns, and their inverses, each reading Before, what happens, After
  - SboxTable (16 by 16, computed, with marked row, column and cell), FiniteFieldNote and RoundStructureNote (closed Collapsibles)
  - State colour role in Tex, three icons, optional pseudocode names
affects: [plan 20 (overview and page), plan 25 (mounts the pictures), plan 26 (AddRoundKey grids and bit picture), plan 23 (mount audit)]

# Actuals (#2632): chars/4 over the realized files, same scale as the estimate.
actuals:
  tokens: 26476
  tasks: 3
  commits: 5

# Commit ledger (#3968): measured with git rev-list from the base.
commits: 5
plan_head_before: 34e202f08c0697b67c25b46518c81728376230a3
plan_head_after: 512ac99cbabed4ef9f4df4cfb7cf1dc3cbb85a3a

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One copy file holds every sentence the player shows, with no dash characters, checked by a test that reads the file"
    - "Worked lines are returned only when the engine agrees with the step's output; otherwise the general formula alone is shown"
    - "Matrices, products and MixColumns terms come from the engine's own helpers on unit columns, so no value is typed in"
    - "Every picture is Before, then what happens, then After. Values are read from the step arrays, and each state cell carries its index, its value and a text tag, so no cue is colour alone"
    - "Each wide element (S-box table, S-box row, state grids, matrices, KaTeX display, pseudocode) scrolls in its own box, and a browser test checks that nothing widens the page at 320, 375, 768, 1024 and 1280 px"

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
  - "Orchestrator decision (overrides UI-SPEC and plan): every picture reads Before, then what happens, then After, with visible Before and After labels and real values from the engine"
  - "Orchestrator decision: Start shows the 16 input bytes in order with their index, and the 4 by 4 state they fill, each cell holding its value and its small index. Column 0 is marked as the example column, and a note says so in words"
  - "Orchestrator decision: SubBytes and InvSubBytes show a chain. The input byte (for example 19) is split into its row digit (1) and column digit (9), the S-box row is shown with headers 0 to f and the cell marked, then the result (d4). The opened full table marks the current row header, column header and cell"
  - "Orchestrator decision: ShiftRows and InvShiftRows show Before and After as two 4 by 4 grids with row labels, side by side and stacked on phone. Bytes that wrap round are marked in both grids by a dashed outline and the tag wraps, with a legend. Byte mode marks the source in Before and the target in After. The encrypt sentence says left"
  - "Orchestrator decision: MixColumns and InvMixColumns keep the matrix picture with Before and After column labels, and add how each output byte is made: for each row, the four products of the engine (for example 02·d4 ⊕ 03·bf ⊕ 01·5d ⊕ 01·30 = 04 and b3 ⊕ da ⊕ 5d ⊕ 30 = 04). Row 0 is open, rows 1 to 3 are in a closed Collapsible. On phone the matrix stacks above Before to After"
  - "Orchestrator decision: the dashed box in a round without MixColumns names the operation: No MixColumns in round 10 (encrypt, Nr) or No InvMixColumns in round 0 (decrypt)"
  - "Orchestrator decision: the copy fixes are final. INV_SUB purpose: This undoes SubBytes: the inverse table maps each S-box output back to its input. Last encrypt round purpose: MixColumns is left out because it would add no security here: anyone could undo it without the key. Leaving it out also makes decryption line up with encryption. Decrypt round 0 purpose: This mirrors the last encryption round, which has no MixColumns, and it ends with round key 0. Encrypt round 0 happens: Each state byte is XORed with the matching byte of round key 0"
  - "Orchestrator decision: the S-box scroll section stays focusable (tabIndex 0). The Oxlint no-noninteractive-tabindex warning on it is accepted"
  - "Decrypt's first AddRoundKey (ark0, round key Nr) and last AddRoundKey (ark-last, round key 0) use the decrypt AddRoundKey sentences. Only round key 0 is the cipher key, so the encrypt round 0 sentence (which says cipher key) is not used for decrypt ark0"
  - "The last round pair (encrypt) and the decrypt round 0 pair are carried on the final AddRoundKey step as explanation.round, not on every -last step. The -last steps show their own operation sentences"
  - "Round key 0 note (D-34) is carried as explanation.roundKeyZero on encrypt ark0 and decrypt ark-last"
  - "OperationPicture renders no picture for AddRoundKey (ark, ark0, ark-last). Plan 25 names AddRoundKeyGrids (plan 26) as the owner of the AddRoundKey picture, so this plan does not draw one"
  - "S-box row and column are named by hex digit (row e, column 9 for 0xe9), to match the table headers, which are hex digits"
  - "The S-box row is two lines of eight cells at every width, each line with its own headers. Each cell then fits a phone box, and the full 16 by 16 table is in the Collapsible"

patterns-established:
  - "Pictures take before and after as plain number arrays from the step. They never read the engine's trace, the page or the DOM"
  - "explanationFor(direction, id, round, nr) returns { happens, purpose, round, roundKeyZero } or null for an id with no explanation"
  - "The shift wrap sets are derived from the shift rule: before, the bytes that leave the wrapped end; after, the bytes that land at it"

requirements-completed: []  # BLCK-05 needs the mounted page (plan 25) and the AddRoundKey picture (plan 26). Only the components and copy are built here, so the requirement is not marked complete.

# Metrics
completed: 2026-12-23
---

# Phase 2 Plan 17: AES operation pictures, copy, formulas, S-box table and notes Summary

The visual vocabulary of the AES player is built as standalone components. Every operation picture now reads Before, then what happens, then After, with real values from the engine, so a reader who has not seen AES can say what happened to the bytes from the picture alone. The pieces are: operation names and explanation sentences in one copy file, a worked formula per operation, the operation list of a round with the dashed missing-MixColumns box, pictures for start, SubBytes, ShiftRows and MixColumns (and their inverses), the computed S-box table, two closed notes, the state colour role, three icons, and optional pseudocode names. Nothing is mounted on a page in this plan.

## Performance

- **Tasks:** 3 of 3 complete (tasks 2 and 3 share one commit, see the first round of commits below)
- **Commits:** 5 from base (`8cb1088`, `714ef23`, `8c6b348`, `01c1c0a`, `512ac99`), measured before the commit of this summary
- **Files:** 14 changed in total, 3287 insertions (10 created, 3 modified, this summary)

## Accomplishments

- `copy.ts` holds every sentence the player shows, with operation names per direction. A test reads the file and fails on any em dash or en dash. The copy fixes from the coordinator are in (see decisions).
- `formula.ts` builds the general formula and the worked line in TeX. Matrices and MixColumns products come from the engine's helpers applied to unit columns. A worked line is returned only when the engine's result equals the step's output.
- `OperationPicture` draws, for each operation, Before, the happens sentence, and After:
  - Start: the 16 input bytes in order with their index, and the 4 by 4 state, column 0 marked as the example column.
  - SubBytes and InvSubBytes: the example byte as a chain (input, row digit, column digit, S-box row with headers 0 to f and the cell marked, result), and a closed full-table Collapsible.
  - ShiftRows and InvShiftRows: two 4 by 4 grids with row labels. Wrapping bytes are outlined and tagged "wraps" in both grids, with a legend. Byte mode marks the source in Before and the target in After.
  - MixColumns and InvMixColumns: the matrix, the Before and After columns, and the four output lines per row, with row 0 open and rows 1 to 3 closed.
- `SboxTable` is 16 by 16, computed with `subByte` (or `invSubByte` in decrypt), in its own focusable scroll box. The marked row header, column header and cell are bold and outlined.
- `RoundOperationList` shows three items and a dashed "No MixColumns in round N" (or "No InvMixColumns in round 0") box in encrypt round Nr and decrypt round 0, and four items elsewhere.
- `FiniteFieldNote` and `RoundStructureNote` are Base UI Collapsibles, closed by default. The field note shows `02 · 87 = 15`, computed by the engine.
- Shared additions: `Tex` role `state` (`#000004`, class `role-state-text`), `Icon` entries `arrow_downward`, `arrow_forward` and `check`, and an optional `names` prop on `PseudocodePanel`. The panel renders as before when `names` is absent.

## Exported names later plans need

`app/algorithms/aes/copy.ts`
- `AesDirection`, `Sentences`, `OperationExplanation` (`happens`, `purpose`, `round: Sentences | null`, `roundKeyZero: string | null`)
- `hexByte(value)`, `hexBytes(values)`, `baseOperationId(id)`
- `operationNameFor(direction, id): string`
- `explanationFor(direction, id, round, nr): OperationExplanation | null`
- `missingOperationLabel(direction, round)` (replaces `notInRoundLabel`), `PICTURE` (now includes `startExample`), `sboxExample(byteIndex, input, output, inverse)`, `shiftSourceLine(target, source)`, `mixColumnLine(column, before, after)`
- `FINITE_FIELD_NOTE`, `ROUND_STRUCTURE_NOTE` (`body(nr)`), `OVERVIEW` (`summary`, `facts`)

`app/algorithms/aes/formula.ts`
- `workedFormulaFor(op, { input, key, output, column? }, direction): { general, worked: string | null } | null`
- `mixMatrix(inverse): number[][]`, `workedFieldProduct(): { left, right, product }`
- `mixRowTerms(inverse, column, row): { terms: { coefficient, byte, product }[], result }`

`app/algorithms/aes/ui/`
- `OperationPicture({ op, direction, before, after, byteIndex?, column?, mode?, round?, nr? })`. `mode` is `"operation"` or `"byte"`. `round` and `nr` are accepted for the mount and not used. Returns null for ids with no picture (`ark`, `ark0`, `ark-last`, `out`, unknown).
- `RoundOperationList({ direction, round, nr, current? })`. `current` is a base id such as `"sub"`, marked with `aria-current`.
- `SboxTable({ inverse?, markRow?, markColumn? })`
- `FiniteFieldNote()`, `RoundStructureNote({ nr })`

Shared
- `ROLE_TEX_COLOURS.state` (`#000004`), `Icon` names `arrow_downward`, `arrow_forward`, `check`
- `PseudocodePanel` optional prop `names?: Record<lineId, string>`

## Decisions

The orchestrator decisions in the frontmatter override the UI spec and this plan where they differ. They came from the coordinator's review of the first pictures, which were not yet teaching the operation. The most important one for later plans is the reading order: every picture shows Before, what happens, and After, in that order, with those labels.

The earlier decision that changes the plan text: the plan mapped decrypt `ark0` to the encrypt round 0 sentences, which say "the matching byte of the cipher key". That is wrong for decrypt, whose first AddRoundKey XORs round key Nr.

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
- **Fix:** `minmax(0, 1fr)` on phone. The row is then two lines of eight, each with its own headers, and each cell fits.
- **Commit:** `512ac99` (second-round fix; the first fix was in `714ef23`)

**5. [Rule 1 - Bug] S-box table caption clipped**
- **Found during:** screenshot review
- **Issue:** The table caption ran past the scroll box and was cut off.
- **Fix:** The caption is a paragraph above the scroll box, so it wraps.
- **Commit:** `714ef23`

**6. [Rule 1 - Bug] Marked headers in the full S-box table were not bold**
- **Found during:** screenshot review of the opened S-box
- **Issue:** The `.sbox-table th` rule (specificity 0,1,1) overrode `.sbox-table__mark`, so the current row and column headers were not bold.
- **Fix:** The marks use `.sbox-table .sbox-table__mark` and an outline on the marked header and cell.
- **Commit:** `512ac99`

**7. [Rule 2 - Missing] Start picture did not say which column was the example**
- **Found during:** screenshot review
- **Issue:** Column 0 was outlined, but nothing said so.
- **Fix:** A note under the state says "Bold outline: column 0 is the example column. Its bytes are 0, 1, 2 and 3 of the input."
- **Commit:** `512ac99`

### Other differences from the plan text

- **AddRoundKey picture not built.** The plan's must-have and plan 25 both give the AddRoundKey picture to plan 26 (AddRoundKeyGrids). `OperationPicture` returns null for `ark` steps, so the screenshot set has no AddRoundKey picture. The round list chip shows AddRoundKey.
- **ShiftRows sentence starts "Row 0 stays."** The coordinator asked for "Row 1 shifts 1 byte left, ...". The sentence now begins "Row 0 stays." so the reader knows row 0 does not move. The rest of the sentence is as asked, with "left" for encrypt and "right" for decrypt.
- **Test title changed.** `dashed Not in round 10 box and three items` is now `dashed No MixColumns in round 10 box and three items`, because the text it names changed. See the mount audit note below.
- **Mount audit text now differs.** `02-MOUNT-AUDIT.md` (not edited here) lists the old texts for AES-56 ("Row 1 shifts 1 byte, row 2 ..."), AES-57 (the MixColumns label, now the Before and After layout), and AES-71 (the "Not in round 10" text and the old test title). The coordinator should update those rows from this summary.
- **No SVG title elements.** The pictures are HTML with a labelled `section`, and the picture title is a text paragraph. The only SVGs are the `Icon` arrows, which are `aria-hidden`.
- **Copy the UI spec does not give.** These sentences are my wording, for copy review: `Stays` for row 0 in the earlier layout (now row labels only), `Byte N takes the value of byte M.`, the S-box caption sentences, the picture row labels (`Row N`, `Col N`, `S-box row e`), the wrap legend, the MixColumns row lines (`Row N of the output`, `Show rows 1 to 3`, `How each output byte is made`), the Overview fact labels, and `In decrypt: inverse S-box.` Each one is short and matches the values on screen.
- **Overview security and quantum rows not in OVERVIEW.** Plan 20 mounts them. This plan exports only the summary and four facts the plan names.
- **Tasks 2 and 3 in one commit.** `tests/ui/aes/operations.test.tsx` covers the Tex role, the icons and the pseudocode names as well as the pictures. Splitting them would leave a commit with failing tests.
- **Lint warning kept.** `SboxTable` puts `tabIndex={0}` on its scroll section so a keyboard user can scroll the table. Oxlint reports `no-noninteractive-tabindex` on it. The coordinator accepted it. It is a warning, and `npm run lint` exits 0.

## Test results

- `npm run typecheck`: exit 0 (final run, after the last code commit).
- `npx vitest run --project engine`: 26 files, 449 tests passed (final run, was 440). `tests/engine/aes/copy.test.ts` has 39 tests (was 30). The new ones cover the orchestrator copy decisions, the missing-MixColumns label, and `mixRowTerms`. `mixRowTerms` is checked against `mixColumn` and `invMixColumn` on every row, both directions, and the S-box lookup of 19 is checked to give d4.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes tests/ui/vigenere-regression.test.tsx`: 7 files, 132 tests passed (final run). `tests/ui/aes/operations.test.tsx` has 26 tests (was 23). They assert:
  - before and after values against the engine, for start, SubBytes, InvSubBytes, ShiftRows (encrypt and decrypt) and byte mode;
  - the wrap markers, in both grids, in both directions (encrypt Before 1, 2, 3, 6, 7, 11; After 7, 10, 11, 13, 14, 15);
  - the four MixColumns lines for each row, in both directions, computed from the engine, with row 0 open and rows 1 to 3 closed;
  - the [d4] result and every S-box and state cell fitting at 320 px;
  - no sideways page scroll, and no wide box past the viewport, at 320, 375, 768, 1024 and 1280 px.
- **Full ui project not re-run.** The brief allows at most two full ui runs, and both were used earlier in this plan. The AES UI files and the Vigenère UI regression test were run instead. The Vigenère page, pseudocode and shared component tests were covered by the earlier full run, before the final changes. Coordinator: run the full ui project once if a full pass is needed.
- `npx prettier --check` on every file this plan touched: clean.
- `npm run lint` (whole repo): exit 0, 21 warnings in total. None are from this plan except the `SboxTable` tab stop above. The `shiftSourceIndex` unused import in the test was removed.
- **Screenshots.** 44 PNG files kept outside the repository and not committed, in `/tmp/claude-1000/s/459737508419/scratchpad/op-shots/`, named `<picture>-<width>-<theme>.png`. They cover start, SubBytes (S-box open), ShiftRows, ShiftRows byte mode, MixColumns (rows open), InvSubBytes (S-box open), InvShiftRows, InvMixColumns (rows open), the finite field note (open), both round lists, at 320 and 1280 px in light and dark. I reviewed them after the last change and fixed what I found (deviations 3 to 7). The temporary screenshot test and the `.vitest` output were deleted.
- **Not run:** Playwright e2e and the trials project. Neither covers the files this plan changed.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/copy.ts`, `formula.ts`, `ui/OperationPicture.tsx`, `ui/RoundOperationList.tsx`, `ui/SboxTable.tsx`, `ui/FiniteFieldNote.tsx`, `ui/RoundStructureNote.tsx`, `ui/aes.css`, `tests/engine/aes/copy.test.ts`, `tests/ui/aes/operations.test.tsx`.
- Commits exist on branch `worktree-agent-abb03ca61d639910e`: `8cb1088` (task 1), `714ef23` (tasks 2 and 3), `8c6b348` (test renames), `01c1c0a` (first summary), `512ac99` (picture rework and copy fixes), base `34e202f`.
