---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 18
subsystem: ui
tags: [lab, routing, prerender, router-state, privacy, text-analysis, section-nav]

# Dependency graph
requires:
  - phase: 03-03
    provides: parseLabHandoff, the validated router-state reader for the lab hand-off
  - phase: 03-17
    provides: labModel and labLetters, the lab measures (used here only for the letter count)
provides:
  - The /lab route, pre-rendered, with a static header and a lazy lab page behind Suspense
  - The lab input with the working Vigenere example, the Example select, Clear behind a confirmation, and the 4,000 character refusal rule
  - The router-state hand-off read once on mount through parseLabHandoff
  - The sticky section nav with the seven lab measure links, using the shared SectionNav
  - lab.html alias and lab stylesheet links in the post-build step
affects: [03-19 lab sections, Open in the lab buttons on the classical cipher pages]

# Actuals (#2632): chars/4 over the realized files, the same scale as the plan estimate.
actuals:
  tokens: 7884
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Lab text is never written to the address, storage or a request. Over-limit text is refused, not cut."
    - "Route build checks live in the node engine project (route table, pre-render list, post-build alias order)."

key-files:
  created:
    - app/routes/lab.tsx
    - app/lab/LabPage.tsx
    - app/lab/LabSectionNav.tsx
    - app/lab/lab.css
    - tests/ui/lab-page.test.tsx
    - tests/ui/lab-handoff.test.tsx
    - tests/engine/lab-shell.test.ts
  modified:
    - app/routes.ts
    - react-router.config.ts
    - scripts/postbuild.mjs
    - .planning/WINDOWS.md

key-decisions:
  - "The lab opens on the Vigenere analysis example (D-17). A plain visit, or an invalid or missing router state, shows that example."
  - "Over 4,000 characters the lab refuses the text: no letter count, no figures, and a message that says so. This follows the plan and the orchestrator note, not the older UI-SPEC wording that analyses the first 4,000 characters."
  - "The lab uses the input-panel shell classes with its own markup, not the shared InputPanel, because the shared panel's mode toggle, key field and Plaintext or Ciphertext labels do not fit the lab."
  - "The section nav lists the seven measures in UI-SPEC order (Letters, Digrams, Common pairs, Index and entropy, Repeats, Autocorrelation, Key length). The heatmap and text alternatives are inside those sections, so they have no link of their own."
  - "The lazy lab page's stylesheets are linked into lab/index.html by the post-build step, as the cipher pages already are, so the body never shows unstyled."
  - "The Content-Security-Policy source in postbuild is unchanged. The lab adds no network request and no third-party resource."

patterns-established:
  - "Hand-off: router state is read once from the first render into a ref, then checked by parseLabHandoff before use."
  - "Clear and example replacement use the shared ReplaceDialog with the copy passed in."

requirements-completed: []
# ANLZ-01, ANLZ-03 and ANLZ-04 are listed in this plan's frontmatter but are not finished here. This plan delivers the
# shell only. The measures (letter counts, digram heatmap, common pairs, index and entropy, repeats) are built in plan
# 03-19, so those requirements stay open until 03-19 lands.

coverage:
  - id: D1
    description: "The /lab route is pre-rendered with its heading, the lab fields and the Loading copy, and lab.html is an identical alias"
    requirement: "ANLZ-01"
    verification:
      - kind: automated
        ref: "tests/engine/lab-shell.test.ts#lists /lab in the pre-render array"
        status: pass
      - kind: e2e
        ref: "build: lab/index.html and lab.html (cmp identical), h1 Text analysis lab"
        status: pass
  - id: D2
    description: "The lab opens on the working example, and an invalid or missing hand-off loads it"
    requirement: "ANLZ-01"
    verification:
      - kind: unit
        ref: "tests/ui/lab-page.test.tsx#with no router state the field holds the working example"
        status: pass
      - kind: unit
        ref: "tests/ui/lab-page.test.tsx#an invalid router state loads the working example"
        status: pass
  - id: D3
    description: "Text over 4,000 characters is refused with no figures, and exactly 4,000 is accepted"
    requirement: "ANLZ-01"
    verification:
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#a typed text of 4001 characters shows the limit message"
        status: pass
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#a text of exactly 4000 characters is accepted"
        status: pass
  - id: D4
    description: "Clear asks first, and confirming returns the empty state; Keep my text leaves the text"
    verification:
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#Clear opens the confirmation"
        status: pass
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#Keep my text leaves the text in place"
        status: pass
  - id: D5
    description: "Carried text never reaches the address or storage, and the lab sends no request outside its origin"
    verification:
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#loading router state leaves the address and the storage unchanged"
        status: pass
      - kind: e2e
        ref: "temporary spec: typed text keeps search and hash empty, no storage value holds it, all requests stay on the base origin (removed afterwards)"
        status: pass
  - id: D6
    description: "The section nav lists the seven measures in order, and each link targets its section"
    verification:
      - kind: unit
        ref: "tests/ui/lab-handoff.test.tsx#the section nav lists the seven measures in order"
        status: pass
  - id: D7
    description: "The lab is accessible in light and dark (axe, serious and critical)"
    verification:
      - kind: e2e
        ref: "temporary spec: axe on /lab in light and dark (removed afterwards); the existing a11y suite does not cover /lab"
        status: pass

# Duration
metrics:
  duration: 8 min
  completed: 2026-12-24
  started: 2026-12-24T10:56:21Z

plan_head_before: 1a8c7b9844dd17e467d45774a4e8fe1720a2d53e
plan_head_after: b2d48149d72e7710c4a6c0c6c4ef5688f2335e57
commits: 3
status: complete
---

# Phase 3 Plan 18: Text analysis lab shell Summary

Text analysis lab shell at /lab: a pre-rendered page with a private header, the working Vigenere example, a router-state hand-off read through parseLabHandoff, a 4,000 character refusal rule, Clear behind a confirmation, and a seven-link sticky section nav. The measures are filled in by plan 03-19.

## Performance

- **Duration:** about 8 minutes (started 2026-12-24T10:56:21Z)
- **Tasks:** 3
- **Files changed:** 11

## Accomplishments

- /lab is a route, registered before the catch-all and listed in the pre-render array. The build writes `lab/index.html` with the lab heading, the lab stylesheets and the Loading copy, and `lab.html` is a byte-identical alias.
- The lab page opens on the Vigenere analysis example (D-17). Router state is read once on the first render and checked by parseLabHandoff. A valid state loads its text, and an invalid or over-long state loads the example.
- Typed text over 4,000 characters shows the limit message and no figures. The text stays in the box. Exactly 4,000 characters is accepted.
- Clear the text opens a confirmation that names what is removed. Keep my text leaves the text. Choosing an example with different text asks first.
- The section nav lists Letters, Digrams, Common pairs, Index and entropy, Repeats, Autocorrelation and Key length, each linking to its section id.
- The lab never writes its text to the address, storage or a request. The post-build CSP source is unchanged.

## Task Commits

1. **Task 1: /lab route shell with the working example and hand-off** - `8b7415b` (feat)
2. **Task 2: limit, clear confirmation and section nav** - `b2c176d` (feat)
3. **Task 3: lab.html alias and lab stylesheet links in the build** - `b2d4814` (feat)

## Files Created/Modified

- `app/routes/lab.tsx` - route module: static header, Suspense around the lazy lab page, error boundary
- `app/lab/LabPage.tsx` - lab shell: example select, text field, count and limit line, Clear, replace dialog, section anchors
- `app/lab/LabSectionNav.tsx` - the seven nav entries on the shared SectionNav
- `app/lab/lab.css` - lab header and body layout
- `app/routes.ts` - the lab route entry before the catch-all
- `react-router.config.ts` - `/lab` in the pre-render array
- `scripts/postbuild.mjs` - `copyLabPage` (lab.html alias) and the lab page in the stylesheet linking
- `tests/ui/lab-page.test.tsx`, `tests/ui/lab-handoff.test.tsx` - 11 browser tests
- `tests/engine/lab-shell.test.ts` - 5 build-config tests (route order, pre-render, Loading copy, alias order, CSP source)
- `.planning/WINDOWS.md` - one stub entry for the section placeholder (see Known Stubs)

## Decisions Made

See `key-decisions` in the frontmatter. The main ones: the refusal rule over 4,000 characters, the seven-link nav, and no reuse of the shared InputPanel.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Post-build links the lab's lazy stylesheets**
- **Found during:** Task 3
- **Issue:** The lab body is a lazy chunk, so its stylesheets would load after its markup, the case the cipher pages already handle.
- **Fix:** `linkPageStyles` now maps the `app/lab/LabPage.tsx` manifest key to `lab/index.html` through `pageFileFor`. The CSP lines are unchanged.
- **Files modified:** scripts/postbuild.mjs
- **Commit:** b2d4814

**2. [Rule 1 - Bug in the test] Limit test typed the text, not router state**
- **Found during:** Task 2
- **Issue:** The first 4,001 character test passed the text as router state. parseLabHandoff refuses it, so the example loaded instead, as designed.
- **Fix:** The test types the text into the field. The hand-off refusal is covered by a separate test.
- **Files modified:** tests/ui/lab-handoff.test.tsx
- **Commit:** b2c176d

### Plan and specification conflicts resolved

**3. Section nav has seven entries, not nine.** The plan's must_haves list nine section ids, including `heatmap` and `text-alternatives`. UI-SPEC lists seven nav entries. I followed UI-SPEC. The heatmap and the text alternatives sit inside the digram and common-pairs sections, so plan 03-19 can add their ids there without a nav change.

**4. Over-limit text is refused.** UI-SPEC says the lab analyses the first 4,000 characters. The plan and the orchestrator note say refuse, with no computation from the excess. I implemented the refusal. The over-limit copy says the lab "shows no figures for a longer text", which replaces the UI-SPEC wording. Recorded here so the copy owner can confirm.

**5. Shared InputPanel not used.** Its mode toggle, key field and Plaintext or Ciphertext labels do not fit the lab. The lab uses the same `input-panel` shell classes with its own markup. It still reuses ReplaceDialog and the Phase 1 section nav.

**6. Some checks live in the node project.** The route table, the pre-render list and the alias order are read from config and source, so they are in `tests/engine/lab-shell.test.ts`. The ui project runs in a browser and cannot read them. The Loading copy is checked in source, because the lazy page resolves before a browser test can observe the fallback.

**7. Test 5 wording.** The plan says every section shows its results on a plain visit. Results come with plan 03-19. The test checks that no section shows the empty copy.

**8. Not implemented: the "carried text missing" message.** UI-SPEC shows a message when the lab opens from a page's hand-off but the state is gone. Router state alone cannot tell a missing hand-off from a plain visit, and the plan says missing state loads the example silently. Left for plan 03-19 or the hand-off buttons in the cipher pages, if the copy owner wants it.

**9. Code point count versus code unit limit.** The typed limit counts code points, as the count line does. The hand-off check uses valibot `maxLength`, which counts UTF-16 code units. A carried text with many astral characters can therefore be refused earlier than the typed limit. Cipher pages carry at most 400 characters, so this has no practical effect.

## Known Stubs

| File | Line | Reason |
|------|------|--------|
| app/lab/LabPage.tsx | 236 | Each section body reads "Measures for this section are not built yet." until plan 03-19 fills the measures. Recorded in `.planning/WINDOWS.md` (entry 4). |

## Authentication Gates

None.

## Verification

| Check | Result |
|-------|--------|
| Worktree branch check | ok (exit 0) |
| `npm ci --prefer-offline`, `npm run typegen` | exit 0, exit 0 |
| `npx vitest run --project engine tests/engine/lab-shell.test.ts` | exit 0, 7 tests (after the postbuild block) |
| `npx vitest run --project ui tests/ui/lab-page.test.tsx tests/ui/lab-handoff.test.tsx` | exit 0, 11 tests |
| `npm run build` | exit 0. `lab/index.html` pre-rendered, `lab.html` identical (cmp), postbuild reports 4 pages with linked styles |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0 (three pre-existing warnings in other files, none in lab files) |
| `npm run format:check` | exit 0 |
| `npx vitest run --project engine` (whole project) | exit 0, 50 files, 815 tests |
| `npx vitest run --project ui` (whole project, run alone) | exit 0, 53 files, 695 tests |
| `playwright test` routes, layout, privacy-csp, alias (chrome-headless-shell 1255) | exit 0, 20 passed |
| `playwright test` a11y | exit 0, 9 passed |
| Temporary `e2e/zz-tmp-lab-03-18.spec.ts` (axe light and dark, address and storage, origins, lab.html) | exit 0, 4 passed. The file was deleted afterwards and is not committed |

Not run: `tests/trials` (node measuring project, unaffected by these files), `e2e/lab-timing.spec.ts` (plan 03-19), and the aes, attack, gate, responsive, smoke, theme and share e2e specs, which this plan does not touch.

## Known Limits

- Lab sections show placeholders until plan 03-19. The lab is not usable for measures yet.
- `ANLZ-01`, `ANLZ-03` and `ANLZ-04` remain open for plan 03-19.
- The "Open in the lab" buttons on the classical pages are not built in this plan.

## Self-Check: PASSED

Checked after writing this file: all 10 created or modified source and test files exist, this SUMMARY exists, and the three task commits (8b7415b, b2c176d, b2d4814) are ancestors of HEAD.
