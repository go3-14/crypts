---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 30
subsystem: ui
tags: [header, navigation, home, responsive, accessibility, react-router, css]

# Dependency graph
requires:
  - phase: 03-29
    provides: the six open pages and the catalogue count the home summary reads
provides:
  - the Attacks and Lab links in the desktop header (640px and up), labelled Attacks and Lab
  - a phone links row, 44px high and not sticky, first in the page content below 640px
  - one SiteLinks component used by the header row, the phone row and the home page
  - the home summary and the two home links (Attack index, Text analysis lab) beside Open Vigenère
affects: [03-31 attack index (the /attacks target of these links), phase 03 ship gate (SITE-03)]

# Actuals (#2632). Same chars/4 scale as the plan estimate, over the realized diff.
actuals:
  tokens: 4101
  tasks: 3
  commits: 3

plan_head_before: e77c2853b2fb0445c2ab67e7f322d05b2798111a
plan_head_after: fbeb1f68163ae69b883c47dd40eab59abf4c8177

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "One links component rendered in two rows; CSS picks the visible row by width so only one is in the accessibility tree and the tab order"
    - "Current-page marker from NavLink (aria-current=page) styled as a 2px accent underline"

key-files:
  created:
    - app/ui/SiteLinks.tsx
    - tests/ui/site-nav.test.tsx
  modified:
    - app/root.tsx
    - app/ui/base.css
    - app/routes/home.tsx

key-decisions:
  - "Header labels are Attacks and Lab, and home labels are Attack index and Text analysis lab, as UI-SPEC's copy tables say. The plan's header wording was overruled by UI-SPEC"
  - "Home links sit beside the Open Vigenère button on desktop, as UI-SPEC's home section says. The plan's placement under the summary was overruled"
  - "The phone row is shown by CSS below 640px and hidden from 640px up. No script reads the width, so the page does not shift on hydration"
  - "The header nav is named Site and the phone row Site links. Home links are not wrapped in a landmark, so there is one navigation landmark per visible row"
  - "The home summary count was already computed by summaryLine() from the catalogue, so home.tsx needed no change to the count"
  - "Links use react-router NavLink (client navigation, like the wordmark link). There is no typed-text guard on the site, so following these links behaves as the other links do"

patterns-established:
  - "SiteLinks variant prop picks the label set (header or home) and the paths stay /attacks and /lab"

requirements-completed: []
# SITE-03 is NOT complete. It needs the attack index at /attacks, which plan 03-31 builds. This plan only adds the links.

# Metrics
duration: 11min
completed: 2026-12-24
status: complete
---

# Phase 3 Plan 30: Attack index and lab links in the site header and on the home page

**The header shows Attacks and Lab on desktop, a 44px links row scrolls away on phones, and the home page links both pages beside its open count computed from the catalogue**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-24T14:16:15Z
- **Completed:** 2026-12-24T14:27:17Z
- **Tasks:** 3
- **Files modified:** 5 (plus 2 created)

## Accomplishments
- The desktop header (640px and up) keeps its 56px height and shows Attacks and Lab after the wordmark and before the theme switch. The current page is underlined 2px in the accent colour with aria-current="page".
- Below 640px the same two links sit in a 44px row that is the first block of the page content. The row is not sticky, so it scrolls away and the sticky header stays 56px. Section navigation offsets are unchanged (120px desktop, 116px phone, measured on the built site).
- Only one links row is in the accessibility tree and the tab order at any width (checked at 320, 360, 639, 640, 768 and 1280).
- The home page shows "42 pages in 10 families. 6 open." beside the Open Vigenère button, with Attack index and Text analysis lab as plain underlined links. On phone each takes its own line, at least 44px high.

## Task Commits

Each task was committed atomically:

1. **Task 1: desktop header links and the 56px header** - `b926468` (feat)
2. **Task 2: phone links row that scrolls away** - `a587229` (feat)
3. **Task 3: home summary and home links** - `fbeb1f6` (feat)

**Plan metadata:** recorded in the final docs commit (SUMMARY only; STATE.md and ROADMAP.md are not changed by this plan).

## Files Created/Modified
- `app/ui/SiteLinks.tsx` - the two links (paths /attacks and /lab, labels by variant), shared by the header, the phone row and the home page
- `app/root.tsx` - header start group (wordmark and desktop nav named Site); phone row nav named Site links, first inside main before the outlet
- `app/ui/base.css` - site-header start group, desktop and phone row visibility by width, current-page underline, phone link height, home actions layout
- `app/routes/home.tsx` - the summary line and the Open Vigenère button in an actions group with the home links
- `tests/ui/site-nav.test.tsx` - 11 browser tests: header links and hrefs, 56px header, theme switch, phone row placement, 44px height, not sticky, 320px fit and theme switch not covered, one row per width, home links, home summary from the catalogue, phone wrap of home links

## Decisions Made
- UI-SPEC copy wins over the plan where they differ. The header shows "Attacks" and "Lab" and the home page shows "Attack index" and "Text analysis lab". The plan's test names for the header were changed to match.
- The home links sit beside the button on desktop, as UI-SPEC's home section says.
- CSS, not a script, chooses the phone or desktop row, so the page does not move on hydration.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Current-page marker and landmark naming**
- **Found during:** Task 1 and Task 2
- **Issue:** UI-SPEC requires a 2px accent underline and aria-current on the current header link, and unique landmark names. The plan named neither.
- **Fix:** NavLink supplies aria-current="page" and CSS draws the underline. The header nav is named "Site" and the phone row "Site links". The home links are not inside a navigation landmark.
- **Files modified:** app/ui/base.css, app/root.tsx, app/ui/SiteLinks.tsx
- **Verification:** the Lab link is underlined on the lab page at 360, 640 and 1280px in light and dark (screenshots reviewed). The site-nav tests check that one "Attacks" link is exposed at each width.
- **Committed in:** b926468, a587229

**2. [Plan wording overruled by UI-SPEC] Header and home labels, home link placement**
- **Found during:** Task 1 (test design) and Task 3
- **Issue:** the plan asked for "Attack index" and "Text analysis lab" in the header and the links under the summary. UI-SPEC's copy tables and home section say "Attacks" and "Lab" in the header, and the links beside the button on the home page.
- **Fix:** followed UI-SPEC. SiteLinks takes a variant that picks the label set. Paths are the same.
- **Files modified:** app/ui/SiteLinks.tsx, app/routes/home.tsx
- **Committed in:** b926468, fbeb1f6

**Total deviations:** 2 (1 auto-added UI-SPEC requirement, 1 plan wording overruled by UI-SPEC)
**Impact on plan:** no scope creep. Both follow the approved UI-SPEC.

## Issues Encountered
- The plan's home count test expected a computed count, but `summaryLine()` already computed it from the catalogue. No code change was needed for the count. The tests read the computed value and prove it changes with the catalogue data.

## Checks Run

| Check | Result |
|-------|--------|
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/site-nav.test.tsx` | exit 0, 11 passed |
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, 3 warnings, all in files this plan does not touch (vigenere/page.tsx, hand-board.test.tsx, lab-timing.spec.ts) |
| `npm run format:check` | exit 0 |
| `npx vitest run --project engine` | exit 0, 71 files, 1099 tests |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | exit 0, 78 files, 1014 tests |
| `npm run build` | exit 0 (88 HTML files, 42 alias pages) |
| Playwright `--project=chromium` on the built site, headless shell | exit 0, 155 passed (includes the a11y and CSP specs) |
| Playwright `--project=perf` on the built site, headless shell | exit 0, 161 passed |
| Built-site check script (widths 320, 360, 639, 640, 768, 1280 on home, Vigenère and lab) | 96 of 97 passed; the failure is pre-existing, see Deferred Issues |
| Link landing addresses on the built site | Lab from the desktop header lands on /crypts/lab; Attacks lands on /crypts/attacks; home Text analysis lab and phone Lab land on /crypts/lab |
| Section navigation offsets on the built site | 120px desktop and 116px phone, unchanged |
| Hydration shift on the lab at 360px | h1 at the same position before and after hydration |
| Screenshots | 18 viewport shots (home, Vigenère, lab at 360, 640, 1280 px, light and dark), all reviewed |

## Deferred Issues

- **Attack index not yet built (plan 03-31).** The Attacks links point at /attacks, which currently shows the not-found page. Until 03-31 lands, these cannot be checked: the index page content, the 2px current-page underline when the learner is on /attacks, and any e2e step that expects the index heading after clicking Attacks. Only the addresses are checked now.
- **Pre-existing horizontal overflow on the home page at 640px (not caused by this plan).** The catalogue family rows (`.family` grid at 240px plus a 1fr column) are 370px wide in a 592px column, so the page scrolls sideways by 26px. Measured on the built site with this plan's elements removed, the page is still 666px wide. The e2e responsive spec samples 320, 375, 768, 1024 and 1280 px and does not sample 640px. Out of scope for this plan; it needs a fix to the family row layout in a later plan.

## Next Phase Readiness
- 03-31 builds /attacks. Once it exists, the Attacks links resolve and the current-page underline can be checked on that page.
- SITE-03 stays open until the attack index exists (03-31).

## Self-Check

- Created files exist: app/ui/SiteLinks.tsx, tests/ui/site-nav.test.tsx (verified by the test run and git commits).
- Commits exist: b926468, a587229, fbeb1f6 (on branch worktree-agent-ae44a2efb09660402).
- STATE.md and ROADMAP.md were not changed by this plan.

## Self-Check: PASSED
