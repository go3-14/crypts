---
phase: 01-live-site-and-first-cipher
plan: 10
subsystem: ui
tags: [algorithm-page, section-navigation, input-panel, base-ui, dialog, select, toggle-group, intersection-observer, vitest-browser]

# Dependency graph
requires:
  - phase: 01-01
    provides: "Engine limits (KEY_MAX_LETTERS, PLAYER_CHAR_LIMIT, ANALYSIS_CHAR_LIMIT), checkKey and lettersOf"
  - phase: 01-03
    provides: "Catalogue entries, StatusBadge, TeachingNotice, Icon and the colour tokens"
  - phase: 01-04
    provides: "Example texts (EXAMPLES, WORKED_EXAMPLE, ANALYSIS_EXAMPLE) for the example select"
provides:
  - "AlgorithmHeader: breadcrumb, h1, subtitle, status badge with as-of date and the unconditional teaching notice"
  - "AlgorithmBody: 1200px page frame with 32px, 24px and 16px gutters"
  - "SectionNav: sticky section navigation with scroll-driven active state, exact 120px and 116px margins and no URL writes"
  - "keyErrorMessage and textLimitMessage: Vigenere input copy kept in app/algorithms/vigenere"
  - "InputPanel: mode toggle, example select, reset dialog, text and key fields, counts, markers and live key messages"
affects: [01-11, 01-12, later algorithm pages reusing the frame, navigation and input panel]

# Actuals (#2632): chars/4 over the realized diff of the files this plan created
actuals:
  tokens: 8423
  tasks: 2
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Algorithm-specific copy lives in app/algorithms/vigenere and reaches the generic panel through props"
    - "Scroll-spy: an IntersectionObserver triggers a recompute from section tops, a scroll listener catches top crossings the observer misses"
    - "Inline CSS custom property on the navigation container carries the breakpoint-dependent margin"
    - "Live key message split: the visible message is immediate, a visually hidden polite region is updated after 300ms"

key-files:
  created:
    - app/ui/algorithm/AlgorithmPage.tsx
    - app/ui/algorithm/SectionNav.tsx
    - app/ui/algorithm/algorithm.css
    - app/algorithms/vigenere/inputRules.ts
    - app/ui/input/InputPanel.tsx
    - app/ui/input/input.css
    - tests/ui/input-panel.test.tsx
    - tests/ui/section-nav.test.tsx
  modified: []

# Key decisions
key-decisions:
  - "Sections carry no scroll-margin-top. The document scroll-padding-top carries the margin. Both together put a clicked section at 240px (measured), so the offset is applied once"
  - "The active section is the last section whose top has crossed the margin, recomputed on IntersectionObserver callbacks and on scroll. The observer alone misses top crossings that do not change intersection state"
  - "A click holds the active state on its target until the programmatic scroll settles (or 3 seconds), so the smooth scroll does not flicker the active item"
  - "The key message is shown at once. Only the polite live region waits 300ms, so screen readers do not announce each keystroke"
  - "Phone and desktop margins are chosen by a media query hook and written as --section-scroll-margin on the nav container; the CSS handles the bar heights"
  - "Reset to example opens the Base UI Dialog only when the text or key differ from the selected example, otherwise it applies at once"

patterns-established:
  - "Browser tests set the viewport explicitly (1280 x 800 for desktop margins) because the default test viewport is a phone width"
  - "Browser tests compare complete message strings, because toHaveTextContent in this harness is an exact match"

requirements-completed: [PAGE-01, PAGE-03, PAGE-04, PAGE-08]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Algorithm header renders breadcrumb, title, subtitle, status badge with as-of date and the teaching notice, pre-rendered with no browser API"
    requirement: "PAGE-08"
    verification: []
    human_judgment: true
    rationale: "Rendered and reviewed in screenshots only. No automated assertion on the header in this plan; the page-level end-to-end check is plan 01-12"
  - id: D2
    description: "Teaching-only notice is always rendered under the title with no dismiss control"
    requirement: "PAGE-08"
    verification: []
    human_judgment: true
    rationale: "Structural check by inspection of AlgorithmHeader (TeachingNotice rendered unconditionally). Built-page assertion belongs to plan 01-12"
  - id: D3
    description: "Sticky section navigation: four buttons in order, aria-current on the active one, click scrolls the section to the margin, active state follows the scroll, hash never written"
    requirement: "PAGE-01"
    verification:
      - kind: integration
        ref: "tests/ui/section-nav.test.tsx#clicking What it leaks scrolls it to the margin and marks the button active"
        status: pass
      - kind: integration
        ref: "tests/ui/section-nav.test.tsx#scrolling so How it works is under the margin makes it the active item"
        status: pass
      - kind: integration
        ref: "tests/ui/section-nav.test.tsx#clicking a section button never changes the location hash"
        status: pass
    human_judgment: false
  - id: D4
    description: "Key messages for empty, invalid character and too-long keys keep the last valid key in the message; the space is named as the word space"
    requirement: "PAGE-04"
    verification:
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#a key with a space names the space and keeps showing the last valid key"
        status: pass
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#an empty key shows the empty-key message"
        status: pass
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#a key of 65 letters shows the too-long message"
        status: pass
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#a key of 64 letters shows no key message"
        status: pass
    human_judgment: false
  - id: D5
    description: "Text counts and the player limit message; empty text shows the empty-state copy"
    requirement: "PAGE-04"
    verification:
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#401 letters show the player limit and the count line"
        status: pass
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#empty text shows the empty-state heading"
        status: pass
    human_judgment: false
  - id: D6
    description: "Reset to example applies at once when the input matches the example, and asks through a dialog before replacing differing input"
    requirement: "PAGE-03"
    verification:
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#Reset to example opens the dialog first and replaces only on Replace input"
        status: pass
      - kind: integration
        ref: "tests/ui/input-panel.test.tsx#Keep my input closes the dialog without replacing the input"
        status: pass
    human_judgment: false
  - id: D7
    description: "Page frame, input panel layout, phone stacking and dark theme contrast of the built components"
    requirement: "PAGE-03"
    verification: []
    human_judgment: true
    rationale: "Judged from screenshots in light and dark (desktop and phone). The phone section navigation strip was not inside the captured area and was not reviewed visually"

# Metrics
duration: approximately 30min (not timed)
completed: 2026-12-23
status: complete
---

# Phase 1 Plan 10: Algorithm Page Frame, Section Navigation and Input Panel Summary

**Sticky section navigation with exact scroll margins, a pre-rendered algorithm header with the teaching notice, and an input panel that explains invalid keys and text limits while keeping the last valid key**

## Performance

- **Duration:** approximately 30 min (not timed)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 2
- **Files modified:** 8 created, 0 modified

## Accomplishments

- The page frame (`AlgorithmBody`, 1200px maximum) and the pre-rendered header (`AlgorithmHeader`) with status badge, as-of date and the teaching notice, which has no close control and no prop that hides it
- Sticky section navigation (`SectionNav`) with four buttons in order, `aria-current="true"` and a 2px accent underline on the active one, scroll-driven active state that changes when a section top crosses the 120px (desktop) or 116px (phone) margin, and no URL writes
- Vigenere input copy in `app/algorithms/vigenere/inputRules.ts`: empty, invalid character (the space named as the word space) and too-long key messages, each ending with the last valid key, plus the player limit sentence
- `InputPanel`: Encrypt and Decrypt toggle, Example select over `EXAMPLES`, Reset to example with a confirmation dialog only when the input differs from the example, plaintext or ciphertext field with its role marker, key field with the live key length and an error state (2px danger border, icon, message), counts under the text field, and the empty-state copy
- Eight browser tests in two files, all passing in Chromium (13 test cases with the navigation and input groups)

## Task Commits

Each task was committed atomically:

1. **Task 1: Algorithm header, page frame and sticky section navigation** - `2e90e1c` (feat)
2. **Deviation fix: section scroll-margin removed** - `afbf5df` (fix)
3. **Task 2: Input rules, input panel, and the behaviour tests** - `3ae2bd6` (feat)

**Plan metadata:** recorded by the final docs commit for this plan (see the completion report)

_Note: the fix commit sits between the two task commits because it was found while the Task 2 tests ran against Task 1 code._

## Files Created/Modified

- `app/ui/algorithm/AlgorithmPage.tsx` - `AlgorithmHeader` and `AlgorithmBody`
- `app/ui/algorithm/SectionNav.tsx` - sticky navigation, scroll-driven active state, click behaviour
- `app/ui/algorithm/algorithm.css` - frame, header and navigation styles (extra file, see deviations)
- `app/algorithms/vigenere/inputRules.ts` - `keyErrorMessage`, `textLimitMessage`
- `app/ui/input/InputPanel.tsx` - the input panel with its Base UI select, toggle group and dialog
- `app/ui/input/input.css` - panel, control and dialog styles (extra file, see deviations)
- `tests/ui/section-nav.test.tsx` - click, scroll and hash behaviour of the navigation
- `tests/ui/input-panel.test.tsx` - key, text, reset and accepted-candidate behaviour

## Decisions Made

- The section margin is applied once, by the document scroll padding. The plan asked for both `scroll-margin-top` on sections and `scroll-padding-top` on the document. Measured in Chromium with both set, a clicked section landed at 240px (the test expected 120px). The sections therefore carry no scroll margin.
- The IntersectionObserver is used as the trigger, as the plan says, with `rootMargin` `-120px 0px -60% 0px`. Each callback recomputes the active section from the section tops. A passive scroll listener also recomputes, because a section top can cross the margin without changing its intersection state.
- The live key announcement is a separate visually hidden polite region updated 300ms after the last change. The visible message is immediate, so a sighted user does not wait.
- The phone margin is chosen by a media-query hook and written to `--section-scroll-margin` on the navigation container, so the value and the bar heights in CSS come from one place.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Section scroll margin doubled the click offset**
- **Found during:** Task 2 (browser test for the click behaviour, run against Task 1 code)
- **Issue:** With `scroll-margin-top` on each section and `scroll-padding-top` on the document, `scrollIntoView` placed the section top at 240px instead of 120px. Measured directly before the fix.
- **Fix:** Removed the per-section `scroll-margin-top`. The document `scroll-padding-top` carries the margin for clicks and for focus, so focus is still never hidden under the sticky bars.
- **Files modified:** `app/ui/algorithm/SectionNav.tsx`
- **Verification:** `tests/ui/section-nav.test.tsx` click test and hash test pass; section top after click is 120px within 2px.
- **Committed in:** `afbf5df`

### Other Changes from the Plan (no behaviour change to the contract)

**2. Extra CSS files next to the components**
- The brief allows new styles in a CSS file next to the component when the plan names none. `app/ui/algorithm/algorithm.css` and `app/ui/input/input.css` were added. `app/ui/base.css` and `app/ui/tokens.css` were not edited.

**3. Scroll listener added to the observer**
- The plan's IntersectionObserver alone does not fire when a section top crosses the margin inside the observed band, so a passive scroll listener also triggers the same recompute.

**4. Click holds the active state during the smooth scroll**
- Not in the plan. Without it the active item moved through intermediate sections during the scroll. The hold releases when the target reaches the margin or after 3 seconds.

**Total deviations:** 1 auto-fixed (Rule 1), plus 3 structural decisions listed above. **Impact:** the navigation contract (margins, active rule, no hash write) is met and tested. The phone margin and the strip behaviour were not checked in a browser test.

## Issues Encountered

- The first run failed on test assertions, not on the components. `toHaveTextContent` with a string is an exact match in this harness, and `getByText` did not find a substring. The tests now compare complete sentences.
- The test viewport defaults to a phone width, so the desktop margin tests set 1280 x 800 explicitly.

## Stub Tracking

No stubs. Every control in the panel is wired to a prop. The panel's `onTextChange`, `onKeyChange` and `onSelectExample` are supplied by the page in plan 01-11.

## Requirement Notes

- `requirements-completed` copies the plan's `requirements` field verbatim. Four IDs are shared with sibling plans, so the ready-ids gate governs when they are marked complete:
  - PAGE-01 is also declared by plan 01-11
  - PAGE-03 is also declared by plan 01-11
  - PAGE-04 is also declared by plan 01-01
  - PAGE-08 has no sibling declaration
- REQUIREMENTS.md was not edited, as the brief requires.

## Self-Check: PASSED

- Files: all eight created files exist in the worktree.
- Commits: `2e90e1c`, `afbf5df` and `3ae2bd6` are ancestors of HEAD.
- Verification run: `npx tsc -p tsconfig.json --noEmit` exits 0; `npx oxlint --type-aware --config .oxlintrc.json` on the new files exits 0; `npx vitest run --project ui tests/ui/input-panel.test.tsx tests/ui/section-nav.test.tsx` gives 13 passed of 13.
- Acceptance greps: `How it works|What it leaks|How it breaks` in SectionNav.tsx gives 3 lines; `location.hash|history.replaceState|history.pushState` gives 0; `--section-scroll-margin` gives 1; `TeachingNotice` in AlgorithmPage.tsx gives 2; `export function keyErrorMessage|export function textLimitMessage` in inputRules.ts gives 2; `Replace input|Keep my input` in InputPanel.tsx gives 3; `Nothing to analyse yet` in InputPanel.tsx gives 1.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
