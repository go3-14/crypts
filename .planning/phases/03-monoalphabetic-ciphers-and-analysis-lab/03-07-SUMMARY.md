---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 07
subsystem: engine
tags: [affine, monoalphabetic, trace, listing, mapping, engine]
status: complete
plan_head_before: 1a8c7b9844dd17e467d45774a4e8fe1720a2d53e
plan_head_after: 23ee662ce03f02b44e41214e2ef06fdc639a93a0
commits: 4

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: plan 03-05 (Caesar engine, trace, listing and working example, used as the pattern)
provides:
  - Affine engine: encryptAffine, decryptAffine, isValidMultiplier, validMultipliers, inverseMultiplier, gcd, assertAffineKey and a typed AffineKeyError
  - mappingLines(a, b): the 26 plaintext to cipher pairs and the collisions, for the mapping picture (D-03) and the invalid key explanation (D-04)
  - Affine trace on the frozen trace envelope, with the key shown on each letter
  - Affine listing in encrypt and decrypt, with the UI-SPEC ids
  - Affine manifest (summary, facts, note) and the working example (a = 5, b = 8)
affects: [03-12 affine key search and two-pair solve, 03-13 affine page, 03-16 Atbash page]

# Actuals (#2632): chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 7335
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Affine key checks: a must be a whole number from 0 to 25 with no common factor with 26, b a whole number from 0 to 25. Values are refused, never rounded or replaced"
    - "The mapping picture takes an invalid a, so the collisions can be drawn and explained. The cipher functions never take one"

key-files:
  created:
    - app/engine/affine.ts
    - app/algorithms/affine/listing.ts
    - app/algorithms/affine/examples.ts
    - app/algorithms/affine/manifest.ts
    - app/algorithms/affine/trace.ts
    - tests/engine/affine.test.ts
  modified: []

key-decisions:
  - "The affine engine lives in its own file. monoalphabetic.ts is unchanged, so the Caesar functions from plan 03-05 are not edited (D-03, D-04)."
  - "An invalid multiplier throws AffineKeyError in encrypt, decrypt and the trace. The error has a reason: not-whole, out-of-range or shares-factor. The value is never adjusted."
  - "mappingLines accepts any whole a from 0 to 25, including an invalid one, so the picture can show the collisions (D-04). It still refuses a fraction, NaN and values outside 0 to 25."
  - "The trace keeps the case of each letter in the output cells, as the Caesar trace does. The note text uses capital letters for the positions, as the Caesar note does."
  - "The working example reuses the Caesar page's Pride and Prejudice passage (CAESAR_EXAMPLE.plaintext) and its source record, so the two pages share one text."

patterns-established:
  - "Trace key row: one key tape whose cells read 'a = 5, b = 8' for each letter and stay empty for other characters, the same way the Caesar key row works"

requirements-completed: []
# MONO-03 is not finished by this plan. It delivers the engine, trace, listing, manifest, example and mapping data only.
# Still missing for MONO-03: the affine page frame and key area (03-13), the mapping picture and text list (03-13),
# the 312-key search (03-13 with 03-12 engine), the two-pair solve (03-12 engine, 03-13 page), the catalogue flip and the affine share codec.

# Metrics
duration: 5 min
completed: 2026-12-24
---

# Phase 3 Plan 07: Affine Engine, Trace, Listing, Manifest, Example and Mapping Data Summary

**Affine cipher engine with typed key errors, mapping lines with collisions for the picture, a frozen-envelope trace and UI-SPEC listing, and the Pride and Prejudice working example with a = 5, b = 8**

## Performance

- **Tasks:** 3 of 3 complete
- **Commits:** 4 (one per task, plus the TDD test commit for task 3)
- **Files:** 6 created, 0 modified outside this plan

## Accomplishments

- `encryptAffine` and `decryptAffine` work for the twelve valid multipliers (1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23, 25), which gives 312 keys. A round trip over the alphabet passes for every valid key.
- An invalid multiplier (2, 13 and the other shared-factor values), a fraction such as 1.5 and NaN throw `AffineKeyError`. The engine never rounds, truncates or swaps the value (T-03-11 mitigated, tested).
- `mappingLines(a, b)` returns the 26 pairs and the collisions. For a = 2 and b = 0 it reports A and N both reaching cipher A, and 13 collisions in total. For a = 5 and b = 8 there are none.
- Atbash is the affine case a = 25, b = 25. A test checks that A goes to Z and B to Y across the alphabet.
- The affine trace follows `app/trace/FORMAT.md` and passes `traceViolations` in encrypt and decrypt, for the example, for empty text and for the decrypt round trip. Every listing id used by a step is in the listing.
- The listing has seven lines in encrypt and eight in decrypt, with the UI-SPEC ids.
- The working example is the Pride and Prejudice opening (Project Gutenberg eBook 1342, public domain in the United States) with a = 5 and b = 8. It starts "It is a truth" and encrypts to "Wz wu ...".

## Task Commits

1. **Task 1: Tracer, affine engine with typed key errors** - `57e103e` (feat)
2. **Task 2: Affine manifest, trace, listing and working example** - `2d323d8` (feat)
3. **Task 3, red: mapping line tests** - `6e9a56b` (test)
4. **Task 3, green: mapping lines with collisions** - `23ee662` (feat)

## Files Created/Modified

- `app/engine/affine.ts` - Affine maths, key checks (`assertAffineKey`, `AffineKeyError`), `gcd`, `inverseMultiplier`, `mappingLines`
- `app/algorithms/affine/listing.ts` - `affineLines(mode)` with the UI-SPEC ids, and `AFFINE_LISTING_ID`
- `app/algorithms/affine/trace.ts` - `buildAffineTrace({ mode, text, a, b })` on the frozen envelope
- `app/algorithms/affine/examples.ts` - `AFFINE_EXAMPLE` (a = 5, b = 8) and the example list
- `app/algorithms/affine/manifest.ts` - `AFFINE_MANIFEST`: summary, facts and the "Why a must have no common factor with 26" note, with no attack rows yet
- `tests/engine/affine.test.ts` - 29 tests: multipliers, encrypt and decrypt, the example, the manifest, the listing, the trace, and the mapping lines

## Decisions Made

- The affine engine has its own file, so `app/engine/monoalphabetic.ts` is not edited. The letter helpers are small copies, since the Caesar file does not export them.
- The trace shows the key on each letter. Non-letters have an empty key cell, as in the Caesar trace.
- `AffineKeyError` has `field`, `value` and `reason` fields, so the page can choose the UI copy for each case later.

## Deviations from Plan

### Listing ids follow the approved UI-SPEC, not the plan's five ids

**1. [Rule 4 - Conflict resolved by following the approved design] Listing ids**
- **Found during:** Task 2
- **Conflict:** The plan's must-have and task 2 name the listing ids `init-keys`, `check-gcd`, `map`, `inverse` and `emit`. The approved `03-UI-SPEC.md` affine pseudocode has the ids `check-a`, `loop`, `test`, `pass-output`, `pass-continue`, `shift`, `emit` (encrypt), and adds `inv-a` and `unshift` (decrypt). `03-PATTERNS.md` requires the UI-SPEC ids in the listing and in each step's `ran` list. Two of the plan's five ids (`map`, `inverse`) have no line in the approved listing.
- **Resolution:** The listing and trace use the UI-SPEC ids and wording. The step ids still follow the `enc/` and `dec/` scheme. Every step's `line.id` and `ran` list is checked against the listing in the tests.
- **Needs a decision from the user:** whether to keep the UI-SPEC ids (done here) or switch to the plan's five ids. Changing them later is a small edit in `listing.ts` and `trace.ts`.
- **Commit:** `2d323d8`

### "Constant pane" is a key tape

**2. [Rule 3 - Blocking] No constant pane kind in the frozen envelope**
- **Found during:** Task 2
- **Issue:** The plan asks for "a constant pane for a and b". `app/trace/FORMAT.md` defines five pane kinds (tape, grid, words, bits, curve) and no constant kind. Adding one needs a new trace format version, which this plan does not own.
- **Fix:** The key is one tape pane with id `key`, whose cells read `a = 5, b = 8` for each letter, the same way the Caesar key tape works. This matches the UI-SPEC key row text.
- **Commit:** `2d323d8`

### Manifest fields

**3. [Rule 3 - Blocking] Manifest shape**
- **Found during:** Task 2
- **Issue:** The plan lists `name`, `family`, `status` and `asOf` on the manifest. `AlgorithmManifest` in `app/algorithms/types.ts` has no such fields. The name and status come from the catalogue entry.
- **Fix:** The manifest uses the existing type, with `securityStatus: "broken"`. The catalogue flag is not flipped (the plan says not to).
- **Commit:** `2d323d8`

### Engine additions beyond the plan's list

**4. [Rule 2 - Missing functionality] Extra exports for the trace and the picture**
- `assertAffineKey` is exported, so the trace refuses an invalid key with the same typed error as the engine. `gcd`, `inverseMultiplier` and `AffineMapping`, `AffinePair` and `AffineCollision` are exported for the solver (03-12) and the picture (03-13). No plan task removes or renames these.
- **Commits:** `57e103e`, `2d323d8`, `23ee662`

## Authentication Gates

None.

## Known Stubs

None. The manifest's `attacks` list is empty on purpose, and the rows arrive with the affine page (03-13). This is planned work, not a stub.

## Threat Flags

None. The engine takes numbers from the page and checks them. It adds no network, file or auth surface.

## Checks Run

| Check | Command | Exit |
|---|---|---|
| Dependencies | `npm ci --prefer-offline` | 0 |
| Route types | `npm run typegen` | 0 |
| Affine tests (red, before task 1 code) | `npx vitest run --project engine tests/engine/affine.test.ts` | 1 (module missing, expected) |
| Affine tests (final) | `npx vitest run --project engine tests/engine/affine.test.ts` | 0 (29 passed) |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 (warnings only, none in the affine files) |
| Format | `npm run format:check` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (50 files, 837 tests passed) |

Nothing in the UI project or e2e was changed, so those suites were not run.

## Issues Encountered

- One assertion in the new test was my own mistake: the lowercase `t` of the passage becomes lowercase `z`, because the case is kept. I corrected the test to expect "Wz " and did not change the engine.

## Next Phase Readiness

- Plan 03-12 can use `inverseMultiplier`, `isValidMultiplier`, `validMultipliers` and `gcd` for the key search and the two-pair solve.
- Plan 03-13 can use `mappingLines` for the picture and the "Mapping as text" list, and `buildAffineTrace` and `AFFINE_EXAMPLE` for the player and the example.
- Pending for MONO-03: the affine page and its catalogue flip, the 312-key search, the two-pair solve and the mapping picture. This plan does not mark MONO-03 complete.

## Self-Check

Checked after writing this file:
- Created files exist: `app/engine/affine.ts`, `app/algorithms/affine/{listing,examples,manifest,trace}.ts`, `tests/engine/affine.test.ts`.
- Commits exist: `57e103e`, `2d323d8`, `6e9a56b`, `23ee662`.

## Self-Check: PASSED
