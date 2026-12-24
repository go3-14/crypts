---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 29
subsystem: ui
tags: [substitution, share-link, open-in-lab, catalogue, wrong-cipher-banner, e2e]

# Dependency graph
requires:
  - phase: 03-20
    provides: the Open in the lab hand-off (OpenInLab) and the lab's parseLabHandoff
  - phase: 03-28
    provides: the finished substitution page (search, results, replay), which this plan completes
provides:
  - Copy link and Open in the lab on the substitution page, in the input panel's actions row
  - a substitution share payload (version 1, algorithm value subst) and its checks
  - one shared map of cipher pages (app/share/cipherPages.ts) read by the wrong-cipher banner on all six pages
  - the substitution page listed as open in the catalogue (six open pages)
affects: [phase 03 verification of MONO-04, phase 03 ship gate, phase 03 attack index]

# Actuals (#2632). Same chars/4 scale as the plan estimate, over the realized diff.
actuals:
  tokens: 8380
  tasks: 3
  commits: 4

plan_head_before: dc59988f993c7c3def7b7b305433b55d39f1b161
plan_head_after: dc7093fe0c4fd0b8aba1a6520d048dfcd0ef13de

# Tech tracking
tech-stack:
  added: []
  patterns:
    - a share module per algorithm (buildXPayload, applyXPayload) with the same checks as the other classical pages
    - the wrong-cipher banner name and route come from CIPHER_PAGES, never typed into a page

key-files:
  created:
    - app/algorithms/substitution/share.ts
    - tests/ui/substitution-share.test.tsx
    - tests/ui/wrong-cipher-banner.test.tsx
  modified:
    - app/algorithms/substitution/page.tsx
    - app/catalogue/catalogue.json
    - tests/engine/catalogue.test.ts
    - app/algorithms/vigenere/page.tsx
    - app/algorithms/aes/page.tsx
    - tests/ui/share/share-pages.test.tsx
    - e2e/substitution-search.spec.ts
    - e2e/share.spec.ts
    - e2e/open-in-lab.spec.ts
    - e2e/responsive.spec.ts

key-decisions:
  - "A substitution link carries the input text, the 26 letter key (k), the mode, a real step id and the section, and nothing else. The break state is never in it. The schema stays version 1."
  - "Loading a link restores the input, the key, the mode and the step. The key shows in the key field. The hand board starts empty, because a filled board would give the answer away. The break source returns to the practice ciphertext."
  - "An invalid key in a link (repeated letter, wrong length, a character that is not a letter) keeps the working example and shows the cannot-read banner, as the affine page does. Nothing is repaired."
  - "With an invalid key in the input panel, Copy link is disabled with the blocked reason, as on the affine page. Open in the lab is disabled with the noKey reason in Encrypt mode and available in Decrypt mode, as on the affine and Vigenere pages."
  - "A text over 2,000 characters disables Copy link with the UI-SPEC over-limit sentence, as on the other new pages."
  - "The AES page now names Vigenere by its catalogue name, Vigenere cipher, in the banner, because the banner reads the shared map. Before this change it read Vigenere. The existing AES share test was updated to match."
  - "The Vigenere page no longer names AES for every wrong-cipher link. A Caesar, Atbash, affine or substitution link opened there now names its own page."

patterns-established:
  - "The wrong-cipher banner test covers all 30 ordered pairs of the six ciphers, one test per pair, so no pair depends on another."

requirements-completed: []  # MONO-04 is not marked here. See Next Phase Readiness.

# Metrics
duration: 24min
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 29: Substitution share link, open in the lab, and the shared wrong-cipher map

**The substitution page now has Copy link and Open in the lab, restores a link with its input and key and no break state, is listed as open, and every page's wrong-cipher banner names the page the link belongs to from one shared map.**

## Performance

- **Duration:** 24 min
- **Started:** 2026-12-24T13:48:01Z
- **Completed:** 2026-12-24T14:12:05Z (last code commit; this summary follows)
- **Tasks:** 3 of 3 (plus one e2e commit)
- **Files modified:** 13 tracked, 3 created

## Accomplishments
- Copy link and Open in the lab sit in the substitution input panel's actions row, using the shared components.
- A copied substitution link opens again with the same input, key, mode and step, with no break state in the payload.
- The substitution page is listed as open: the catalogue has six open pages, and the home page reads "42 pages in 10 families. 6 open."
- The Vigenere and AES pages read the wrong-cipher name and route from app/share/cipherPages.ts. The Vigenere page no longer names AES for every foreign link.
- The substitution search e2e specs no longer skip. They fail if the page closes again.

## Task Commits

Each task was committed atomically:

1. **Task 1: substitution link restores its input and key, with no break state** - `fd929ca` (feat). Tests written first, 9 failing, then the page wiring, 9 passing.
2. **Task 2: list the substitution page as open** - `c3c62ee` (feat). Catalogue flag and the catalogue test.
3. **Task 3: the wrong-cipher banner names the page the link belongs to on every page** - `0cb959e` (fix). Tests written first, 9 failing on the Vigenere and AES paths, then the shared map, 67 passing.
4. **E2E specs for the substitution page** - `dc7093f` (test). Skip conditions removed, share round trip, open-in-lab and responsive coverage.

**Plan metadata:** recorded in the commit that adds this file (docs).

## Files Created/Modified
- `app/algorithms/substitution/share.ts` - the payload builder and the checks for a substitution link (new file, see Deviations)
- `app/algorithms/substitution/page.tsx` - actions row, address-link handling, learner-change handling, banner, step bridge
- `app/catalogue/catalogue.json` - substitution `available` true, the only change in the file
- `tests/engine/catalogue.test.ts` - six open pages, count 6
- `app/algorithms/vigenere/page.tsx` - banner name and route from the shared map
- `app/algorithms/aes/page.tsx` - banner name and route from the shared map
- `tests/ui/substitution-share.test.tsx` - Copy link, restore, refusal of invalid keys, limits, hand-off (9 tests)
- `tests/ui/wrong-cipher-banner.test.tsx` - all 30 ordered pairs (31 tests with the count check)
- `tests/ui/share/share-pages.test.tsx` - AES page expectation for a Vigenere link now reads Vigenere cipher
- `e2e/substitution-search.spec.ts` - skip conditions removed
- `e2e/share.spec.ts` - substitution copy and reopen round trip
- `e2e/open-in-lab.spec.ts` - substitution page added to the carry-to-lab list
- `e2e/responsive.spec.ts` - substitution page added to the no-horizontal-scroll list

## Decisions Made
See the key-decisions list in the frontmatter. The main ones: the link carries only input, key, mode, step and section; a restored link starts the hand board empty; invalid keys fall back to the example with the banner and nothing is repaired; the AES banner now reads Vigenere cipher, as the shared map says.

## Deviations from Plan

### Auto-fixed Issues

None of Rules 1 to 3 applied to code paths. Changes outside the plan's file list are listed below and are all additive or follow from the shared map.

**1. [Scope addition] New module app/algorithms/substitution/share.ts**
- **Found during:** Task 1
- **Issue:** The plan's file list has no share module. Every other classical page keeps its payload builder and checks in a share.ts (affine, caesar, atbash, vigenere, aes).
- **Fix:** Added the same kind of module, with buildSubstitutionPayload and applySubstitutionPayload, and kept the page code to wiring.
- **Verification:** tests/ui/substitution-share.test.tsx, typecheck, lint.
- **Committed in:** fd929ca

**2. [Test changed on purpose] tests/ui/share/share-pages.test.tsx**
- **Found during:** Task 3
- **Issue:** The AES page's existing test expects the bare name "Vigenère" for a Vigenere link. The shared map names the page "Vigenère cipher", the catalogue name, which every other page uses.
- **Fix:** Updated the two expectations (banner text and link name) to "Vigenère cipher". The banner copy itself is unchanged.
- **Verification:** tests/ui/share/share-pages.test.tsx passes with the other 66 tests of the banner run.
- **Committed in:** 0cb959e

**3. [Test added outside the plan's list] e2e/responsive.spec.ts**
- **Found during:** e2e planning
- **Issue:** The responsive spec covers the pages that were built for the phone rule. The substitution page had no entry.
- **Fix:** Added the substitution page to the list, so it is checked at 320, 375, 768, 1024 and 1280 px.
- **Verification:** the five new responsive tests pass on the built site.
- **Committed in:** dc7093f

**Total deviations:** 3 (1 new module, 1 changed existing expectation, 1 added e2e entry). All are listed above.
**Impact on plan:** No change to the page's behaviour beyond the plan. The changed expectation is the direct result of the shared map.

## Issues Encountered

- In the failing state, each banner test waits about 60 seconds for the banner before it fails. The passing runs finish quickly.
- The e2e run uses the headless shell at the path from the shared notes, because the Playwright build expected by the config is not installed. The run used the built site on port 4173 through the config's webServer.

## Checks run

| Check | Result |
|---|---|
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/substitution-share.test.tsx` | 9 passed (exit 0) |
| `npx vitest run --project engine tests/engine/catalogue.test.ts` | 15 passed (exit 0) |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/wrong-cipher-banner.test.tsx tests/ui/share/share-pages.test.tsx tests/ui/vigenere-regression.test.tsx` | 67 passed (exit 0) |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes tests/ui/atbash-share.test.tsx tests/ui/caesar-share.test.tsx tests/ui/affine-share.test.tsx` | 438 passed (exit 0) |
| `npx vitest run --project engine` (whole project) | 71 files, 1,099 tests passed (exit 0) |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` (whole project) | 77 files, 1,003 tests passed (exit 0) |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 62 warnings in the whole repo, one of them in the substitution page (see Issues) |
| `npm run format:check` | exit 0 |
| `npm run build` | exit 0, 88 HTML files, 42 cipher alias pages |
| `npx playwright test` (all projects, built site, headless shell) | 141 passed, 0 skipped (exit 0) |

## Lists of open or planned pages checked

- `tests/engine/catalogue.test.ts`: updated (open list and count).
- `tests/ui/page.test.tsx`: the planned check uses Enigma, which stays planned. No change.
- `e2e/a11y.spec.ts`: reads the catalogue, so the substitution page is covered in light and dark. Passed.
- `e2e/privacy-csp.spec.ts` and `scripts/smoke-live.mjs`: read the catalogue. Covered, no change.
- `e2e/routes.spec.ts`: counts 42 rows, unchanged.
- `scripts/postbuild.mjs`: copies every built cipher page to a .html alias, so substitution gained its alias (42 alias pages in the build). No change.
- Home page: lists from the catalogue, so the row reads Open. Verified in the screenshot.
- Attack index (`/attacks`): there is no such route in app/routes.ts, so nothing lists open pages there. Nothing to update.

## Visual checks

Screenshots of the built site were taken at 1280 and 360 px, in light and dark, for the substitution page and the home page. Coverage of the review: the 1280 light substitution page in full, the 1280 dark page at the top and in the leak and break sections, every 360 px phone capture in both themes (viewed as side-by-side montages, so small text was read only at a glance), and the home page at 1280 light and dark (top) and 360 light (top). Not every 1280 dark section was viewed.
- Top of page: Open in the lab and Copy link sit in the actions row with their helper, warning and length line at 1280 px. At 360 px the actions stack and nothing overflows.
- Sections: How it works (tape, listing, mapping picture), What it leaks (both charts), How it breaks (attack table, break source, hand board, search, ranked results area) render in both themes.
- Home page: Simple substitution cipher is marked Open, and the summary reads 6 open.
- No horizontal page scroll at either width (scrollWidth equals the viewport), one h1, no console errors.

## UI-SPEC items for this part: missing or different

- **Key field wraps at 360 px.** The 26 letter key in the cipher alphabet field wraps its last letter onto a second line. The UI-SPEC sets the field's height and font, not its width. Not changed here: the key area belongs to an earlier plan.
- **Break source toggle stacks at 360 px.** The shared BreakSource group shows its two options one above the other. It is a shared component and was not changed.
- **Attack index (`/attacks`) is not built.** The UI-SPEC's Attack index route has no page or route in this repository yet. This plan's files do not include it. Check the later plans in phase 3 for an owner.
- **Search running and finished states were not screenshotted in this plan.** The e2e specs exercise Run search, the finished text and the replay, and the search-results unit tests cover the rendering. The Cancel state and the score curve during a run were not captured by me.
- **Too-long link by length of the fragment** (the 2,000 character fragment limit, not the text limit) is covered by the shared CopyLink tests on other pages; this plan tests the text limit only.

## Not done or not verified

- Share test for break state is structural, not run-based. A finished search, a replay, a check and a reveal were not produced in the unit test, because that would start the worker. The payload builder takes only mode, step, text, key and section, so the search, replay, check and reveal cannot reach the link by construction, and the test asserts the absence of the practice key and the guess after a lock.
- MONO-04 is not marked. The substitution page is now complete, so the orchestrator can mark it after the ready-ids gate.
- STATE.md and ROADMAP.md were not changed, as instructed.

## Next Phase Readiness
- The substitution page is complete and open. MONO-04 can be marked by the orchestrator.
- Attack index route and the 26-letter key wrap at 360 px are open items for the phase, listed above.
- The shared wrong-cipher map is in use on all six pages. Any new page with a share value must add itself to CIPHER_PAGES.

## Self-Check: PASSED

Files: app/algorithms/substitution/share.ts, tests/ui/substitution-share.test.tsx, tests/ui/wrong-cipher-banner.test.tsx and this summary were found on disk.
Commits: fd929ca, c3c62ee, 0cb959e and dc7093f were found in the history of HEAD.
