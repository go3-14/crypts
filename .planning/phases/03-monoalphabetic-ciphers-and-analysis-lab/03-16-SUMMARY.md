---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 16
subsystem: ciphers
tags: [atbash, affine, monoalphabetic, mapping-picture, share-link, catalogue]

requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: affine maths (encryptAffine, mappingLines), mapping picture, affine share codec, Player, AttackMap, LetterBars
provides:
  - atbash(text) in app/engine/affine.ts as the affine case a = 25, b = 25
  - the Atbash page (app/algorithms/atbash) with trace, listing, manifest, examples, attack rows and Copy link
  - mapping picture options lineRole ("state") and cipherOrder ("reversed"), defaults unchanged
  - atbash catalogue entry available with the UI-SPEC subtitle; open count 5
affects: [03-26, lab, attacks index, substitution page]

tech-stack:
  added: []
  patterns:
    - "Atbash reuses the affine maths: one mirror implementation, checked against encryptAffine for all letters"
    - "Atbash share payload carries the reversed alphabet as k; a link with any other k is refused with the cannot-read banner"

key-files:
  created:
    - app/algorithms/atbash/trace.ts
    - app/algorithms/atbash/listing.ts
    - app/algorithms/atbash/manifest.ts
    - app/algorithms/atbash/examples.ts
    - app/algorithms/atbash/attack-map.ts
    - app/algorithms/atbash/page.tsx
    - app/algorithms/atbash/page.css
    - app/algorithms/atbash/share.ts
    - tests/engine/atbash.test.ts
    - tests/ui/atbash-page.test.tsx
    - tests/ui/atbash-share.test.tsx
    - tests/ui/mapping-picture-options.test.tsx
  modified:
    - app/engine/affine.ts
    - app/algorithms/affine/ui/MappingPicture.tsx
    - app/algorithms/affine/ui/mapping-picture.css
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - e2e/routes.spec.ts

key-decisions:
  - "atbash(text) is encryptAffine(text, 25, 25): one implementation of the mirror (MONO-02, C35)"
  - "Atbash share payload sets k to ZYXWVUTSRQPONMLKJIHGFEDCBA; the codec needed no change"
  - "The link to the affine page is static: it carries the working example, mode e and step enc/start, so it names no learner input"
  - "Shared picture gets two optional props (lineRole, cipherOrder); defaults keep the affine and substitution output unchanged"
  - "The key row is one tape labelled Fixed rule with empty cells, following the wave-3 note, not a text in each cell"

patterns-established:
  - "Trace step 0 lists the loop line as run, because the trace checker requires the main line in ran"

requirements-completed: []
# MONO-02 is left open: the Atbash page is built and tested, but the "Open in the lab" hand-off is not built on
# this page (no page has it yet) and two layout points differ from UI-SPEC (see Deviations). The orchestrator
# decides whether MONO-02 closes.

duration: 15min
completed: 2026-12-24
status: complete

actuals:
  tokens: 20174
  tasks: 3
  commits: 4
plan_head_before: 1542cd306e29cdebae265d6b116a5e7aac2ebb0b
plan_head_after: 64cc5b98ad9317d6e7bb518676a2ecaa4b51bafc
---

# Phase 3 Plan 16: Atbash page Summary

**Atbash page with a Z to A mirror picture, step player, attack rows and a share link that opens the affine page at a = 25, b = 25**

## Performance

- **Duration:** about 15 min wall clock
- **Started:** 2026-12-24T12:35:31Z
- **Completed:** 2026-12-24
- **Tasks:** 3 plan tasks, delivered as 4 commits (the picture options and the page were split into their own commits)
- **Files modified:** 18 (1902 insertions, 35 deletions)

## Accomplishments

- `atbash(text)` in the engine as the affine case a = 25, b = 25. Tests check Wikipedia's worked examples (ATBASH to ZGYZHS, Hello to Svool), self-inverse, the mirror for every letter in both cases, and agreement with `encryptAffine` for all 26 letters.
- Atbash page on the affine frame: overview with facts and the "Why it has no key" note, the reversed picture with grey dotted lines, the step player with a "Fixed rule" key label, the link to the affine page, the leak charts and the two attack rows (mirror as text, frequency live above).
- Copy link writes an `atbash` payload with k set to the reversed alphabet. Restoring a link checks k: a different k shows the cannot-read banner and keeps the example. An affine link opened here names the affine page.
- The link to the affine page is built with the affine share codec. A test reads it back through `readLink` and `applyAffinePayload` (a = 25, b = 25) and renders the affine page from it, which shows 25 and 25.
- Catalogue: atbash is available with the UI-SPEC subtitle. The catalogue test now expects five open pages and "5 open."
- Mapping picture: `lineRole` (key or state) and `cipherOrder` (alphabetical or reversed) props, defaults tested to keep the existing output.

## Verification

Checks run, with exit codes:

| Check | Command | Result |
|---|---|---|
| Atbash engine | `npx vitest run --project engine tests/engine/atbash.test.ts` | exit 0, 19 tests |
| Picture options | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/mapping-picture-options.test.tsx tests/ui/affine-picture.test.tsx` | exit 0, 13 tests |
| Atbash page | `... --project ui tests/ui/atbash-page.test.tsx` | exit 0, 10 tests |
| Atbash share | `... --project ui tests/ui/atbash-share.test.tsx` | exit 0, 8 tests |
| Catalogue | `npx vitest run --project engine tests/engine/catalogue.test.ts` | exit 0, 15 tests |
| Whole engine project | `npx vitest run --project engine` | exit 0, 69 files, 1025 tests |
| Whole UI project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | exit 0, 71 files, 913 tests |
| Typecheck, app | `npx tsc -p tsconfig.json --noEmit` | exit 0 |
| Typecheck, engine | `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| Lint | `npx oxlint --type-aware --config .oxlintrc.json app tests scripts e2e` | exit 0, warnings only (61 in the whole project) |
| Format | `npx prettier --check app tests scripts e2e` | exit 0 |
| Build | `npm run build` | exit 0, `build/client/ciphers/atbash.html` pre-rendered with h1, affine link and demo anchors |
| E2E on built site | `CHROME_EXE=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npx playwright test e2e/routes.spec.ts e2e/privacy-csp.spec.ts` | every routes and CSP test passed (atbash one h1; CSP over every catalogue slug). The run as a whole exited 1 only because of the temporary affine axe check below |
| Temporary axe and width check | same, temporary spec, deleted afterwards | Atbash axe light and dark pass; no sideways scroll at 320, 360, 768, 1280 for Atbash or affine; affine axe fails (see below) |

Screenshots were taken with `shot.mjs` on the built site at 1280 light, 1280 dark and 360 dark, and each was viewed.

## Task Commits

1. **Task 1: atbash engine** - `c1243c0` (feat): atbash as the affine case a = 25, b = 25
2. **Picture options** - `f985963` (feat): mapping picture grey line role and Z to A cipher row (split out so the affine and substitution defaults stay visibly unchanged)
3. **Task 2: Atbash page** - `4f24c09` (feat): trace, listing, manifest, examples, attack rows, page, tests
4. **Task 3: Copy link, restore, catalogue flip** - `64cc5b9` (feat): share module, Copy link, restore, catalogue, e2e

## Deviations from Plan

### Auto-fixed issues

**1. [Rule 1 - Bug] Start step must list its main line as run**
- **Found during:** Task 2 trace tests
- **Issue:** `traceViolations` requires the main line of a step to be in `ran`. Atbash has no check line, so step 0 failed.
- **Fix:** Step 0 uses the `loop` line and lists it in `ran`.
- **Files:** app/algorithms/atbash/trace.ts
- **Commit:** 4f24c09

**2. [Rule 1 - Bug] Wrong test expectation for punctuation**
- **Found during:** Task 2
- **Issue:** `characterName` names only spaces and line breaks, so a comma is shown as itself. The test expected the word "comma".
- **Fix:** Test checks the note starts with ", is not a letter from A to Z."
- **Commit:** 4f24c09

### Layout and copy deviations from UI-SPEC (listed for the orchestrator)

1. **Picture order.** UI-SPEC lists picture, then link, then tape. The page places the picture and link inside the player's `renderViews`, after the tape, to follow the affine page and keep the current-letter outline (D-01). Visible in the screenshots.
2. **"Open in the lab" missing.** UI-SPEC asks for an "Open in the lab" control in the action row and in the break. No page has this hand-off yet (router-state hand-off not built), so the Atbash page does not have it either. The break sentence links to the lab with plain text instead: "The lab shows the letter statistics of any text."
3. **Formula line.** The UI-SPEC wording `C_i = 25 - P_i`, which is `(25 P_i + 25) mod 26` is shown on one line. The decrypt line reads `P_i = 25 - C_i` rather than the affine-style formula.
4. **Decrypt check.** The decrypt step note carries the check "Applying the mirror again gives 25 - p = c". The UI-SPEC example is worded differently ("25 - (25 - 0) = 0 for A"); the check is the same idea.
5. **Fixed rule row.** The key tape has empty cells and one label "Fixed rule" beside it, per the wave-3 note. UI-SPEC's single "Fixed rule" cell would not fit a 36px cell.
6. **Link target.** The affine link carries the working example, not the learner's current text, so it is the same link for every visitor and names no input. UI-SPEC does not say which text it carries.

### Files outside the plan's list (needed by the notes)

- `app/algorithms/atbash/share.ts` (new): Atbash payload builder and checks, needed by Copy link.
- `app/algorithms/atbash/page.css` (new): page styles, as the affine page has.
- `tests/ui/atbash-share.test.tsx` and `tests/ui/mapping-picture-options.test.tsx` (new): share and picture-option tests.
- `e2e/routes.spec.ts`: one-h1 check for `/ciphers/atbash`, as the notes asked.
- `app/algorithms/affine/ui/MappingPicture.tsx` and `mapping-picture.css`: the two optional props and the grey style.

### Changed on purpose

- `tests/engine/catalogue.test.ts`: the available set grows from four to five (atbash), and the open count from 4 to 5, as the plan says.

## Known Stubs

None. Atbash has no key, no practice text and no reliability table, so nothing is stubbed.

## Pre-existing issue found, not fixed here

- **Affine key area steppers fail axe** (`aria-valid-attr-value`, critical) on `/ciphers/affine` in both themes. The failing nodes are the Base UI number-field buttons "Decrease a", "Increase a", "Decrease b", "Increase b" in `app/algorithms/affine/ui/AffineKeyArea.tsx`. This plan did not touch that file (its commits only change the picture component and CSS). I did not verify it at the base commit. It is for the affine page's owner, so I left it alone.

## Lint

Lint has no errors. Touched-file warnings are `jsx-a11y(aria-role)` on the `role` prop of `RowLabel` and `LetterBars`, the same pattern as at the base commit. One `react(set-state-in-effect)` warning on the scroll effect in the Atbash page matches the affine page's identical effect.

## Self-Check

- Files exist: `app/algorithms/atbash/page.tsx`, `share.ts`, `trace.ts`, `listing.ts`, `manifest.ts`, `examples.ts`, `attack-map.ts`, `page.css`; the three test files; `app/engine/affine.ts` (atbash). Confirmed by `git diff --name-only` at the plan head.
- Commits exist: `c1243c0`, `f985963`, `4f24c09`, `64cc5b9` (verified with `git log`).
- STATE.md and ROADMAP.md are not changed.

## Self-Check: PASSED
