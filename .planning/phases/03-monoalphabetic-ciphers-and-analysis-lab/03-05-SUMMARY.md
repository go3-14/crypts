---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 05
subsystem: ui
tags: [caesar, monoalphabetic, trace, shift-wheel, slider, page-frame, engine]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-01 (InputPanel key area slot and shared input shell)
provides:
  - Caesar engine: caesarEncrypt, caesarDecrypt, isValidShift and a typed ShiftError
  - Caesar trace on the frozen trace envelope, with a shared key tape and one step per letter
  - Caesar listing (seven lines, ids init-k, loop, test, shift, emit, pass-output, pass-continue)
  - Shift wheel SVG and the Shift Slider with its step buttons, as the Caesar key area
  - Caesar page frame with the four sections in order, the working example and the Overview facts
affects: [03-08 Caesar break, 03-06 attack map, later monoalphabetic pages (Atbash, affine, substitution)]

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 12510
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Monoalphabetic page frame: AlgorithmHeader, InputPanel with keyArea slot, SectionNav, four page-section blocks, Player in How it works"
    - "Shift key area: Base UI Slider with largeStep 5, step buttons 40px high, value text built from one reference pair"
    - "Wheel turns 200 ms on a one-step change and jumps on larger changes, tracked with state compared during render"

key-files:
  created:
    - app/engine/monoalphabetic.ts
    - app/algorithms/caesar/examples.ts
    - app/algorithms/caesar/listing.ts
    - app/algorithms/caesar/manifest.ts
    - app/algorithms/caesar/trace.ts
    - app/algorithms/caesar/keyRows.ts
    - app/algorithms/caesar/page.tsx
    - app/algorithms/caesar/page.css
    - app/algorithms/caesar/ui/ShiftWheel.tsx
    - app/algorithms/caesar/ui/CaesarKeyArea.tsx
    - app/algorithms/caesar/ui/shift.css
    - tests/engine/caesar.test.ts
    - tests/ui/caesar-wheel.test.tsx
    - tests/ui/caesar-page.test.tsx
  modified: []

key-decisions:
  - "The listing keeps the seven lines of the UI-SPEC pseudocode, so pass-through characters have their own ids pass-output and pass-continue. The plan's five ids are all present."
  - "The FORMAT.md envelope has no pane kind named constant. The key row is a shared tape whose cells never change, which is how FORMAT.md describes a constant. No envelope change was needed."
  - "The key row repeats the shift letter at each letter position, as UI-SPEC says. Other characters have an empty key cell, as the Vigenere key tape does."
  - "The wheel and the Slider sit in the input panel's key area (plan task 2). The readout that names the current pair sits under the tape, inside the How it works column."
  - "The Slider value text reads the reference pair H to K for every shift, as UI-SPEC allows. The readout under the tape names the pair the player is on."
  - "In Decrypt the readout reads input becomes output (K becomes H), because UI-SPEC gives no decrypt wording."
  - "The working example is the only entry in the example selector. The too-short example belongs to the break and arrives with plan 03-08."
  - "The keyboard map rows for Caesar are a new list in keyRows.ts. The Phase 1 rows are copied from the player, because the player does not export them, and Player.tsx is unchanged."
  - "The catalogue entry for caesar stays available: false. The page is mounted directly in tests, so the flag is not needed to test it."

patterns-established:
  - "Trace builder checks its output against the engine before returning, so a divergence fails loudly (as the Vigenere trace does)"
  - "Page tests mount the page inside a MemoryRouter instead of going through the cipher route"

requirements-completed: []
# MONO-01 is not complete. This plan delivers the Caesar engine, trace, wheel and frame, with the working example
# and the Overview. The frequency view, the break, the ranking and the What it leaks and How it breaks content
# remain for plan 03-08. The catalogue flag is also still off.

# Metrics
duration: 9min
completed: 2026-12-24
status: complete
plan_head_before: bf5fc7cec86b312893a8ce26c6ae0204a4393f4a
plan_head_after: 30b2f1371968195af5f6af79717cd6d8c25bb314
commits: 4
---

# Phase 03 Plan 05: Caesar engine, trace, shift wheel and page frame Summary

**Caesar cipher slice end to end: pure shift maths, a trace on the frozen envelope, a Shift Slider with a wheel as the key, and the four-section page frame showing the Pride and Prejudice example encrypted with shift 3 (H becomes K)**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-24T10:05:01Z
- **Completed:** 2026-12-24T10:13:54Z
- **Tasks:** 3 of 3
- **Files modified:** 14 created, 0 modified

## Accomplishments
- `app/engine/monoalphabetic.ts` holds the Caesar maths. Shifts outside 0 to 25 throw a `ShiftError` with the code `invalid-shift`. Case is kept and other characters pass through.
- The Caesar trace emits one tape step per letter on the frozen envelope. It passes `traceViolations` with the listing ids, and its output equals the engine output.
- The shift Slider is named Shift, and its value text reads "Shift 3 (D). H becomes K.". Arrow keys move by 1, Home and End set 0 and 25, and the Page keys move by 5. The player step keys do not fire while the Slider has focus.
- The page opens in Encrypt mode with the working example. It has the four sections in order, the Overview facts with the Broken badge as of 2026-12-23, and the teaching notice from the shared header.

## Task Commits

Each task was committed atomically:

1. **Task 1: Tracer, Caesar encrypt runs through the engine, the trace and the page for the working example** - `0c4a209` (feat)
2. **Task 2: Shift wheel and Shift Slider with keyboard rules and the key area slot** - `0ccb632` (test, red step), then `206a6c5` (feat)
3. **Task 3: Page frame with the four sections, the working example and the disclosure-safe default** - `30b2f13` (feat)

**Plan metadata:** committed with this SUMMARY in the docs commit that follows.

## Files Created/Modified
- `app/engine/monoalphabetic.ts` - Caesar shift maths, `isValidShift`, `ShiftError`
- `app/algorithms/caesar/trace.ts` - Caesar trace builder with a shared key tape and the engine cross-check
- `app/algorithms/caesar/listing.ts` - Seven-line pseudocode for encrypt and decrypt, with the same ids
- `app/algorithms/caesar/examples.ts` - Working example: the Pride and Prejudice opening, 300 letters, shift 3, with its source line
- `app/algorithms/caesar/manifest.ts` - Summary, facts and the two notes; the attack map is empty for now
- `app/algorithms/caesar/keyRows.ts` - Keyboard map rows: the Phase 1 rows plus four wheel rows
- `app/algorithms/caesar/ui/ShiftWheel.tsx` - SVG ring, aria-hidden, turned by the shift
- `app/algorithms/caesar/ui/CaesarKeyArea.tsx` - Wheel, Shift Slider, step buttons and the helper line
- `app/algorithms/caesar/ui/shift.css` - Key area styles, with font sizes 13 and 16 px only
- `app/algorithms/caesar/page.tsx` - The page frame, the player wiring and the four sections
- `app/algorithms/caesar/page.css` - The frame classes, written for this page
- `tests/engine/caesar.test.ts` - Vectors, the shift range, case, empty text, the working example and the trace checker
- `tests/ui/caesar-wheel.test.tsx` - Slider value text, keys, buttons, aria-hidden ring, player key isolation and keyboard rows
- `tests/ui/caesar-page.test.tsx` - Title, status, section order, working example in the tape and wheel, and no practice shift shown

## Decisions Made
See `key-decisions` in the frontmatter. The main ones are the seven-line listing, the shared key tape in place of a "constant" pane, and the wheel placed in the key area as plan task 2 states.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Trace test passed a Set but the checker expects one, and the first run used an array**
- **Found during:** Task 1
- **Issue:** `traceViolations` takes a `Set` of line ids. The first test run called it with an array and failed with `lineIds.has is not a function`.
- **Fix:** The tests pass `new Set(lineIds)`.
- **Files modified:** `tests/engine/caesar.test.ts`
- **Verification:** `npx vitest run --project engine tests/engine/caesar.test.ts` exits 0 with 15 passing tests.
- **Committed in:** `0c4a209`

**2. [Rule 1 - Bug] Ref read during render in the wheel**
- **Found during:** Task 2 lint (`react(refs)` warning)
- **Issue:** The wheel read a ref while rendering to decide whether to animate.
- **Fix:** The previous shift is kept in state and compared during render, using the state-based pattern.
- **Files modified:** `app/algorithms/caesar/ui/ShiftWheel.tsx`
- **Verification:** Wheel tests still pass, and the Caesar files lint with no warnings.
- **Committed in:** `206a6c5`

**3. [Rule 1 - Bug] Catalogue lookup did not narrow in the page**
- **Found during:** Task 3 typecheck
- **Issue:** `findEntry` returns `CatalogueEntry | undefined`, and the narrowing from a module-level check did not reach the header.
- **Fix:** A small `caesarEntry()` helper throws when the entry is missing and returns a typed `CatalogueEntry`.
- **Files modified:** `app/algorithms/caesar/page.tsx`
- **Verification:** `npm run typecheck` exits 0.
- **Committed in:** `30b2f13`

**4. [Rule 1 - Bug] Test assertions that do not match the framework**
- **Found during:** Task 2 and Task 3 test runs
- **Issue:** `toHaveTextContent` takes a string here and not a RegExp. Two awaits were placed on synchronous `focus()` calls.
- **Fix:** The header check reads `textContent` and matches a regex. The `focus()` calls are no longer awaited.
- **Files modified:** `tests/ui/caesar-page.test.tsx`, `tests/ui/caesar-wheel.test.tsx`
- **Verification:** Both UI files pass, with no lint warnings.
- **Committed in:** `206a6c5` and `30b2f13`

---

**Total deviations:** 4 auto-fixed (all Rule 1, bugs found by the checks). No architectural change and no scope creep.
**Impact on plan:** None on the plan's outcomes. The fixes were needed to make the planned code and tests correct.

### Other choices recorded under Deviations (spec-level)
- **Listing:** the plan's Test 6 names five ids. The UI-SPEC pseudocode has seven lines, so `pass-output` and `pass-continue` were added. The five plan ids are all present.
- **Wheel placement:** plan task 2 puts the wheel in the key area. UI-SPEC also places it in the How it works visual column. The key area was followed, and the pair readout sits under the tape. Moving the ring is a layout change that can follow the layout review.
- **Pane kind:** the plan asks for a "constant pane". FORMAT.md has no such kind, so the key row is a shared tape. No envelope change was made.
- **Example selector:** only the working example is listed. UI-SPEC lists a too-short example, but it belongs to the break in plan 03-08.

## Issues Encountered
- `npm ci` and `npm run typegen` were needed in the fresh worktree. Both completed without changes to `package.json`.
- The lint run reports 35 warnings in files outside this plan, in the AES, Vigenere, route and share code. They were left alone. The Caesar files have no warnings.

## Verification Run

| Command | Exit | Result |
|---|---|---|
| `npx vitest run --project engine tests/engine/caesar.test.ts` | 0 | 15 passed |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/caesar-wheel.test.tsx` | 0 | 6 passed |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/caesar-page.test.tsx` | 0 | 5 passed |
| `npm run typecheck` | 0 | both tsconfig projects |
| `npm run lint` | 0 | no warnings in Caesar files (35 warnings elsewhere in AES, Vigenere, routes and share code, pre-existing) |
| `npm run format:check` | 0 | all files formatted |
| `npx vitest run --project engine` | 0 | 46 files, 775 tests |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 | 50 files, 670 tests |

End-to-end tests were not run. The plan does not ask for them, and the Caesar page is not routed while its catalogue flag is off.

## User Setup Required

None - no external service configuration required.

## Known Stubs

- `app/algorithms/caesar/page.tsx` at line 241 (`id="what-it-leaks"`): the section has its heading only. The leak charts and the summary text come in plan 03-08.
- `app/algorithms/caesar/page.tsx` at line 251 (`id="how-it-breaks"`): the section has its heading only. The attack map, the frequency break and the ranking come in plan 03-08.
- `app/algorithms/caesar/manifest.ts`: `attacks` is an empty list, so the attack map is empty until the break rows are added.

These are intentional for this slice, and plan 03-08 fills them. They are recorded in the defect ledger as stubs.

## Next Phase Readiness
- The engine, trace, listing, wheel and page frame are in place for plan 03-08 to add the leak charts, the frequency break, the ranking and the attack map rows.
- The page frame is written so the later monoalphabetic pages can copy it (Atbash, affine and substitution).
- The catalogue flag for caesar stays off. A later plan flips it when the page is complete.
- The frame CSS in `app/algorithms/caesar/page.css` repeats some classes from the Vigenere page CSS. A later plan can move the shared ones into `app/ui/algorithm/algorithm.css`.

## Self-Check: PASSED
