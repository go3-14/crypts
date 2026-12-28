---
phase: 04-remaining-classical-ciphers
plan: 06
subsystem: engine
tags: [enigma, rotors, double-stepping, plugboard, reflector, engine, tdd]

# Dependency graph
requires: []
provides:
  - Enigma I machine core in pure TypeScript (rotors I to V, reflector B, rings, double stepping, plugboard of up to 10 pairs)
  - validateEnigmaSettings with named refusal reasons and the page's exact messages
  - enigmaPressKey with a nine-stage signal path and per-press stepping flags for the flat signal path picture
affects: [enigma page, enigma crib view, enigma staged search, shared-link codec for the k field]

# Actuals (#2632), same estimateTokens scale (chars/4 over the realized files)
actuals:
  tokens: 6037
  tasks: 3
  commits: 6

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Settings are validated at each entry point and refused with a typed error; they are never changed to pass"
    - "Ring offset is window minus ring, mod 26; the notch is read from the window letter, so rings do not affect stepping"

key-files:
  created:
    - app/engine/enigma.ts
    - tests/engine/enigma.test.ts
  modified: []

key-decisions:
  - "Stepping uses the positions before the press: middle at notch steps left and middle (double step), right at notch steps middle, right always steps"
  - "enigmaStepWindow takes (window, order) and no rings argument, because the ring setting cannot change when the rotors step"
  - "Letters are kept as A to Z only; spaces and punctuation are dropped and do not step the rotors (UI-SPEC input rule)"
  - "The engine supports up to 10 plugboard pairs (D-02). The page's 4-pair search cap is not in this engine (D-05)"

patterns-established:
  - "One machine built from the settings per call (wirings, notch positions, ring offsets, plugboard table), then pressed letter by letter"
  - "Refusal messages are the UI-SPEC copy; the error class carries the reason code for tests and callers"

requirements-completed: []  # POLY-03 is shared with sibling plans; engine part done here, not marked complete (see Notes)

# Metrics
duration: 5min
completed: 2026-12-28
status: complete
---

# Phase 4 Plan 06: Enigma I machine core Summary

**Enigma I engine with rotors I to V, reflector B, rings, the double step and a 10-pair plugboard, proved on the AAAAA, ADU stepping and 500 and 300 seeded settings checks**

## Performance

- **Duration:** about 5 min (start 2026-12-28 11:24 UTC, last code commit 11:28 UTC)
- **Started:** 2026-12-28T11:24:10Z
- **Completed:** 2026-12-28 (SUMMARY written after the last code commit)
- **Tasks:** 3 of 3
- **Files modified:** 2 created, 0 modified

## Accomplishments

- The machine core encrypts AAAAA to BDZGO (rings AAA) and to EWTYX (rings BBB), with the vectors from the research check file.
- The double step is correct: from window ADU, three presses give ADV, AEW and BFX, and the middle rotor steps on the third press.
- No letter ever encrypts to itself: checked over 500 seeded settings with 200 letters each (plugboard included), and over 300 settings with 60,000 presses.
- Decryption inverts encryption from the same start for 500 seeded settings.
- The window first returns to AAA after 16,900 presses (26 times 25 times 26) with rotors I, II and III.
- Settings refused with named reasons and the page's exact messages: repeated rotor, window and ring length, plugboard over 10 pairs, repeated letter, same-letter pair and malformed pair.
- The middle rotor moves exactly once in 26 presses from AAA, on press 22.

## Task Commits

Each task was committed atomically. TDD tasks have a test commit followed by an implementation commit.

1. **Task 1: Rotors, stepping, reflector and the core signal path**
   - `b4f0b46` test(04-06): Enigma rotor, stepping and reflector checks (RED, confirmed failing before the module existed)
   - `93d7575` feat(04-06): Enigma I rotor core with double stepping and reflector B (GREEN, 8 of 8)
2. **Task 2: Plugboard, validation and the no-self-map property**
   - `5e5fec5` test(04-06): Enigma plugboard limits, refusals and the no-self-map property (RED, 10 of 21 failing)
   - `5b91385` feat(04-06): Enigma settings validation and plugboard limits (GREEN, 21 of 21)
3. **Task 3: Verify the engine against the research checks and record the outputs**
   - `200c5eb` test(04-06): Enigma research checks as literal values (23 of 23)
4. **Formatting** (not a plan task): `74a9cee` style(04-06): format the Enigma engine and its tests with Prettier

**Plan metadata:** the SUMMARY commit follows this file. STATE.md and ROADMAP.md were not touched, as the orchestrator asked.

## Files Created/Modified
- `app/engine/enigma.ts` - Enigma I core: rotor wirings, notches, reflector B, double stepping, signal path with nine stages, validation and the error class. Pure TypeScript, no DOM or UI imports.
- `tests/engine/enigma.test.ts` - 23 tests in three groups: rotors and stepping (8), plugboard, validation and the no-self-map property (13), and the research checks as literal values (2). Uses a seeded generator, not Math.random.

## Decisions Made
- The double step follows the plan's rule with positions read before the press. Verified against ADU, and the AAAAA vectors confirm the whole machine.
- `enigmaStepWindow(window, order)` has no rings argument. The notch is read from the window letter, so rings cannot change the stepping. The plan's signature listed an optional rings argument, which would have been unused.
- `enigmaPressKey(settings, letter)` takes the settings with the window before the press. It returns `output`, `windowAfter`, `stepped` (left, middle, right) and `steps` (nine stages, each with its letter). `stepped` is an addition the signal-path picture needs.
- Plugboard application landed in the Task 1 implementation commit, because it is a two-line table. Its refusals and the tests for them are in Task 2. The plan asked for the pairs to be ignored in Task 1, which I did not do.
- Validation is case-sensitive: window, rings and pairs must be capital A to Z. Lower-case input is for the parser in a later plan to normalise.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] format.ts has no letter normalisation helper**
- **Found during:** Task 1 (reading format.ts, as the plan asked)
- **Issue:** The plan says to reuse a letter normalisation helper in `app/engine/format.ts`, and lists that file as a key link. `format.ts` is the AES byte codec only, with no letter helper. The only letter filter in the repo is private to `app/analysis/kasiski.ts`.
- **Fix:** Added an exported `enigmaLetters` in `enigma.ts`: uppercase each code point, keep A to Z, drop the rest. `format.ts` was not changed.
- **Files modified:** app/engine/enigma.ts
- **Verification:** Engine tests pass; typecheck and lint pass.
- **Committed in:** 93d7575 (Task 1) and 5b91385 (Task 2)

**2. [Rule 2 - Missing critical] Refusal reasons for untrusted link input**
- **Found during:** Task 2
- **Issue:** The plan lists five refusal reasons. Settings from a shared link are untrusted (threat T-04-SC and the `k` field trust boundary), so the engine also needs refusals for an unknown rotor, a ring setting that is not three letters, and a malformed plugboard pair.
- **Fix:** Added `rotor-unknown`, `ring-length` and `plug-malformed`. Each is refused, never changed.
- **Files modified:** app/engine/enigma.ts, tests/engine/enigma.test.ts
- **Committed in:** 5e5fec5 (tests) and 5b91385 (implementation)

**3. [Rule 2 - Copy not in UI-SPEC] Three messages are not in the UI spec**
- **Found during:** Task 2
- **Issue:** UI-SPEC gives copy for window, rotor, plugboard and the too-many and repeated-letter cases. It has no copy for a ring setting that is not three letters or an unknown rotor, because the page's Selects cannot produce them.
- **Fix:** Used "Enter one letter for each ring." and "Choose rotors from I to V." for those two. The malformed pair reuses the UI-SPEC pair message.
- **Files modified:** app/engine/enigma.ts
- **Follow-up:** The UI-SPEC owner should confirm the two new sentences, or replace them.

### Noted, not changed

- Task 3 referred to `check-vectors.json` in the research folder. The product test reads nothing from it and copies only the literal values. The entries are: AAAAA with rings AAA (BDZGO), rings BBB (EWTYX), ADU stepping (ADV, AEW, BFX), and the 300-setting no-self-map check. The research's machine-table and stage-1-table entries test research code, not product code, so they were not copied.
- The research tagged the AAAAA test values "[citation needed]" on the cited page, and no published full-machine message was found (the 1930 message did not reproduce). The tests describe these as check vectors and make no published-vector claim, and the page keeps its no-claim wording.

**Total deviations:** 3 auto-fixed (1 blocking, 2 missing-critical), plus 1 copy point for the UI owner.
**Impact on plan:** No change to the engine's behaviour or to the plan's must-haves. The extra refusals only cover settings the plan's own threat model says must be checked.

## Issues Encountered
- None blocking. The first Task 1 test run failed as expected before the module existed. After the implementation, two index accesses needed tuple-safe helpers under `noUncheckedIndexedAccess`; they were fixed before the first run.
- Prettier flagged the two new files after the feature commits. A formatting-only commit (`74a9cee`) fixed it.

## Checks Run (exit codes)

| Check | Result |
|-------|--------|
| `npx vitest run --project engine tests/engine/enigma.test.ts -t "rotors"` | exit 0, 8 passed, 15 skipped |
| `npx vitest run --project engine tests/engine/enigma.test.ts` | exit 0, 23 passed |
| `npx vitest run --project engine` (whole engine project) | exit 0, 73 files, 1139 tests passed |
| `npm run typecheck` (both tsconfig files) | exit 0 |
| `npm run lint` | exit 0. Warnings only in files this plan did not touch (`app/algorithms/affine/page.tsx`, `tests/engine/affine-solve.test.ts`, `tests/ui/hand-board.test.tsx`, `e2e/lab-timing.spec.ts`). None in the Enigma files |
| `npm run format:check` | exit 0 |
| `npm ci --prefer-offline` and `npm run typegen` | exit 0 both (setup only; no package added, removed or upgraded) |

## Requirements Notes
- POLY-03 is shared with sibling plans (the page, the crib view and the staged search). This plan delivers the engine part: the double step, the no-self-map rule and reciprocity. It is not marked complete here. The orchestrator should run the ready-ids gate and decide.
- Prohibition on POLY-03 (accuracy): the engine has no claim against a published full-machine message, and none is made in the code or tests.

## User Setup Required
None - no external service configuration required.

## Known Stubs
None. The engine has no placeholder values and no unconnected data. Nothing in this plan renders UI.

## Threat Flags
None. The engine adds no network endpoint, auth path, file access or schema at a trust boundary. The shared-link decode that feeds it is in a later plan.

## Self-Check: PASSED

- FOUND: app/engine/enigma.ts
- FOUND: tests/engine/enigma.test.ts
- FOUND commits: b4f0b46, 93d7575, 5e5fec5, 5b91385, 200c5eb, 74a9cee (all ancestors of HEAD)
- Commits from this plan (ledger base 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3): 6

## Next Phase Readiness
- The engine exports every name the page plan needs: `enigmaPressKey`, `enigmaEncrypt`, `enigmaDecrypt`, `enigmaStepWindow`, `validateEnigmaSettings`, `ROTOR_NAMES`, `ROTOR_WIRINGS`, `ROTOR_NOTCHES`, `REFLECTOR_B`, `MAX_PLUG_PAIRS`.
- The crib view and staged search (later plans) can rely on the no-self-map rule and the stepping tables.
