---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 13
subsystem: ui
tags: [affine, monoalphabetic, mapping-picture, brute-force, worker, two-pair-solve, react]
status: complete
plan_head_before: 94742641ead68bba005b95eeff8ade88103e7313
plan_head_after: 8e17d17117af0937c2419e712246e2b0d5b79b4c
commits: 5
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: affine engine, listing, trace and manifest (03-07); solveFromPairs and listAffineKeys (03-12)
provides:
  - Affine page frame with the a and b key area, the mapping picture, the step player and the break controls
  - MappingPicture, a general mapping picture (targets, current letter, colliding set, summary) for Atbash and substitution
  - Try all 312 keys in the attack worker (affine/brute-force), with the shared runner
  - Two-pair solve panel with zero, one and several outcomes, and the identical-pair and conflict copy
  - Check this key and the give-up control (UI-SPEC wording)
affects: [03-14 affine leak, attack rows and practice text, 03-15 reliability note, Copy link and catalogue flip, 03-16 Atbash, 03-25 substitution]

# Actuals (#2632), chars/4 over the realized diff, same scale as the plan estimate
actuals:
  tokens: 60000
  tasks: 3
  commits: 5

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "MappingPicture takes data only (26 targets, optional current index, optional colliding indexes, summary). No affine wording inside it"
    - "Two key tapes in the trace (a and b), so each key cell holds one number"
    - "The search page keys KeySearch by the break text, so a change in the text ends the worker and clears the ranking"

key-files:
  created:
    - app/algorithms/affine/page.tsx
    - app/algorithms/affine/page.css
    - app/algorithms/affine/ui/AffineKeyArea.tsx
    - app/algorithms/affine/ui/affine-key.css
    - app/algorithms/affine/ui/MappingPicture.tsx
    - app/algorithms/affine/ui/mapping-picture.css
    - app/algorithms/affine/ui/SolvePanel.tsx
    - app/algorithms/affine/ui/KeySearch.tsx
    - app/algorithms/affine/attacks/index.ts
    - app/algorithms/affine/attacks/bruteForce.ts
    - tests/ui/affine-picture.test.tsx
    - tests/ui/affine-page.test.tsx
    - tests/engine/affine-brute-force.test.ts
  modified:
    - app/algorithms/affine/trace.ts
    - tests/engine/affine.test.ts

key-decisions:
  - "The affine key is two key tapes, Key a and Key b, not one 'a = 5, b = 8' cell (wave 3 note). The engine test asserts both rows"
  - "An out-of-range or invalid a or b makes no output and draws no collisions for an out-of-range value, as UI-SPEC C30 and C31 say. The page never clamps and never switches to the last valid key"
  - "The break text in Encrypt mode is the output made with the key in the key area (the learner's own ciphertext). The break source toggle and the practice text arrive in 03-14"
  - "Solved keys and search candidates are labelled as candidates. Only the check and the confirmed give-up show the stored key"
  - "The shared AttackRunner's Cancel button is used for Stop. Its label is Cancel attack"

requirements-completed: []
# MONO-03 is not finished by this plan. Still missing: the affine leak section, the attack map rows, the practice text, the reliability note, Copy link and the catalogue flip (03-14, 03-15).

# Metrics
duration: 11min
completed: 2026-12-24
---

# Phase 3 Plan 13: Affine page core (key area, mapping picture, 312-key search, two-pair solve)

**Affine page with a and b key fields, a general mapping picture that draws collisions, a worker search over the 312 keys that ranks candidates, and a two-pair solve with zero, one and several outcomes**

## Performance

- **Duration:** about 11 min (11:30:10Z to 11:41:44Z, wall clock)
- **Tasks:** 3 of 3 complete, plus one CSS fix found in the browser check
- **Commits:** 5 (plus this summary)

## Accomplishments

- The affine page has the Caesar frame: header, input panel with the key area in its slot, section navigation, and the four sections in order.
- The key area holds two NumberFields, "a (multiplier)" and "b (shift)", range 0 to 25. A typed value is shown as entered and never clamped.
- `MappingPicture` draws 26 lines from `mappingLines`. A colliding cipher letter gets a dashed outline and a tag ("A: 2 letters map here"). The current letter's line and cells get a heavy outline. The wide layout starts at 640px, and the phone layout puts the two alphabets in columns.
- An a that shares a factor with 26 (for example 2) shows the UI-SPEC error with the common-factor copy. The picture draws the collisions. The page makes no output, and the player is not rendered.
- "Try all 312 keys" runs `affine/brute-force` in the shared attack worker through `AttackRunner`. It yields every 26 keys. Results are the top ten candidates by bigram average, shown with the UI-SPEC score note.
- "Check this key" and "Give up and show the practice key" follow the UI-SPEC wording. The stored key is rendered only after a match or the confirmed give-up, through the shared `ReplaceDialog`.
- The two-pair solve calls `solveFromPairs`. It shows the one-key, several-key (listed in ascending a then b), no-key and rejected-a copy. Identical pairs and conflicting pairs show their own copy and no key list. Use this key copies a candidate into the key area.

## Task Commits

1. **Affine key shown as two rows, a and b** (trace fix, wave 3 note): `855a87b`
2. **Affine page frame, key area and mapping picture** (Task 1, tracer): `012f3ff`
3. **Invalid multiplier behaviour and the two-pair solve** (Task 2): `43ece27`
4. **312-key search in the worker, and the key check** (Task 3): `19855ff`
5. **Phone column labels wrap** (fix found by the 360px browser check): `8e17d17`

## Exported names (for later plans)

`MappingPicture` (`app/algorithms/affine/ui/MappingPicture.tsx`):

```ts
interface MappingPictureProps {
  targets: readonly number[];      // 26 entries: targets[p] is the cipher index for plaintext index p
  current?: number | null;         // plaintext index to outline (line and both cells)
  colliding?: readonly number[];   // cipher indexes reached by two or more plaintext letters
  summary: string;                 // visually hidden text for screen readers
  plaintextLabel?: string;         // default "Plaintext alphabet"
  ciphertextLabel?: string;        // default "Ciphertext alphabet"
  caption?: ReactNode;             // placed under the picture, before the collision tags
}
```

Other new exports: `AffineKeyArea`, `multiplierState`, `shiftState`, `isInRange`, `SolvePanel`, `KeySearch`, `affineBruteForce`, `letterValues`, `keyLabel`, `AFFINE_KEY_COUNT`.

## Deviations from Plan

### Auto-fixed or decided during execution

**1. [Rule 3 - Blocking] Key row in the trace**
- **Found during:** Task 1 (the wave 3 note said so; the 36px tape cell cannot hold "a = 5, b = 8")
- **Fix:** `trace.ts` has two key tapes, `key-a` ("Key a") and `key-b` ("Key b"), each holding the number for every letter. The engine test asserts both rows.
- **Commit:** `855a87b`

**2. [Conflict with the plan, UI-SPEC followed] Out-of-range or invalid a**
- **Plan said:** "leaves the last valid key in place for the output" (must-have, UI row 16).
- **UI-SPEC says:** C30 (no switch to a valid key, no banner) and C31 (out-of-range values are not clamped; no output). D-04 says the value is never silently changed.
- **Resolution:** No output, no switch, no clamp. The picture is not drawn for an out-of-range a or b (UI-SPEC "no collisions are drawn"). The plan's Task 2 test 1 said the picture stays drawn; the test asserts the UI-SPEC behaviour instead.
- **Needs a decision from the user:** only if the plan's "last valid key" wording was meant. Changing it is small.

**3. [Simplification] Player replaced by a line for an invalid key**
- UI-SPEC says the transport is disabled with the reason beside it. Here the player is not rendered, and the "No output" line stands in its place. The static picture and the "Mapping as text" list still show.

**4. [Layout] Picture labels**
- UI-SPEC puts each label above its row. Here "Plaintext alphabet" sits above the top row and "Ciphertext alphabet" sits below the bottom row, so no line crosses a label. On phones the labels sit above each column.

**5. [Scope] The check and give-up use the working example key**
- Plan 03-14 adds the practice text and its hidden key. Until then, "Check this key" and the give-up compare with the working example's key (5, 8), which the key area already shows in the default state. So a check on the default key matches at once. The give-up text appears only after the confirmation, as the plan's test 6 asks.
- Test 5 in the plan said "decrypts to readable letters". This follows the UI-SPEC's comparison wording instead, which the must-have names.

**6. [Scope] Break source**
- Encrypt mode breaks the output made with the key in the key area. Decrypt mode breaks the typed text. The break source toggle arrives in 03-14. The text is capped at the 4,000 character lab limit.

**7. [Not built, plan-sanctioned or not] Stop and restart tests**
- Plan Task 3 tests 3 and 4 (Stop keeps the partial ranking, and a restart starts from zero) have no dedicated browser test. On the working text the run finishes too fast for a click to land reliably. The Stop control is the shared runner's "Cancel attack", and the hook terminates the worker. This is not verified by a test.

**8. [Small] matchedRank is always null**
- The search does not mark any candidate as matching the key used. UI-SPEC allows that only for the same key-verification rule as Vigenère, which is not in this slice.

## Known Stubs

- `What it leaks` (page section): empty heading. The affine leak charts arrive with plan 03-14.
- `How it breaks`: the attack map rows (brute force, frequency, known plaintext) are not on the page yet. They arrive with plan 03-14.
- Reliability note under the search ("Not measured") is not shown. Plan 03-15 adds it.
- The affine catalogue entry is not flipped to open, so the page is not reachable from the site until plan 03-15.
- Attack-index anchors (`demo-brute-force`, `demo-known-plaintext`) do not exist yet, because the attack map is not on the page.

## Threat Flags

None. The page makes no network requests, and the search runs in the worker with typed parameters.

## Checks Run

| Check | Command | Exit |
|---|---|---|
| Dependencies | `npm ci --prefer-offline` | 0 |
| Route types | `npm run typegen` | 0 |
| Affine engine (after trace fix) | `npx vitest run --project engine tests/engine/affine.test.ts` | 0 (29 passed) |
| Picture UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/affine-picture.test.tsx` | 0 (5 passed) |
| Page UI tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/affine-page.test.tsx` | 0 (11 passed) |
| Brute-force engine tests | `npx vitest run --project engine tests/engine/affine-brute-force.test.ts` | 0 (8 passed) |
| Typecheck | `npm run typecheck` | 0 |
| Lint | `npm run lint` | 0 (5 warnings, listed below) |
| Format | `npm run format:check` | 0 |
| Whole engine project | `npx vitest run --project engine` | 0 (58 files, 932 tests passed) |
| Whole UI project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 0 (61 files, 785 tests passed) |

Lint warnings (none are errors): `jsx-a11y(prefer-tag-over-role)` for `role="status"` in `SolvePanel.tsx:115`, `KeySearch.tsx:210,215,229` and `page.tsx:335`. They are informational, the same kind as the existing warnings in other pages.

## Visual Check

- Light theme at 1280px: checked. The wide picture renders with 26 cells per row, the lines run to the cipher row, and the player and key rows are readable.
- Light theme at 360px: checked. Found the column labels overlapping, and fixed it in `8e17d17`. The re-run screenshot was taken, not viewed in full (the image was too tall to inspect closely).
- Dark theme at 1280px and 360px: screenshots were taken but not viewed, so the dark theme is not checked visually.
- The screenshots came from a temporary Vitest browser test that imported the global theme CSS. It was removed afterwards and no screenshot is committed.

## Next Phase Readiness

- Plan 03-14 adds the affine leak section, the attack rows and anchors, the practice text with its hidden key, and the break source toggle. It replaces the working example key used by the check.
- Plan 03-15 adds the reliability note under the search, Copy link, and the catalogue flip.
- Plan 03-16 (Atbash) and plan 03-25 (substitution) can import `MappingPicture`, using `targets`, `current` and `colliding`.
- MONO-03 is not marked complete here. It needs 03-14 and 03-15.

## Self-Check

- Created files exist: `app/algorithms/affine/page.tsx`, `ui/AffineKeyArea.tsx`, `ui/MappingPicture.tsx`, `ui/SolvePanel.tsx`, `ui/KeySearch.tsx`, `attacks/index.ts`, `attacks/bruteForce.ts`, and the three test files.
- Commits exist: `855a87b`, `012f3ff`, `43ece27`, `19855ff`, `8e17d17`.

## Self-Check: PASSED
