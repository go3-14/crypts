---
phase: 01-live-site-and-first-cipher
plan: 07
subsystem: ui
tags: [player, reducer, zustand, base-ui, katex, tape, pseudocode, keyboard, vitest-browser]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Trace envelope with Step.ran, typed tape panes, tapeValue and the Vigenere listing and trace (plan 01-02); the catalogue, tokens, base styles and Base UI theme switch (plan 01-03)"
provides:
  - "Pure step, line, jump, home, end, toggle, pause, speed and tick reducer with clamps (app/player/reducer.ts)"
  - "Pure key to action mapping (app/player/keymap.ts)"
  - "Per-instance Zustand store and context, the player key listener and the scrubbing flag (PlayerProvider, usePlayer)"
  - "Playback timer at INTERVAL_MS for the current speed (usePlayback)"
  - "Transport bar: five icon buttons with tooltips, the Step slider, the counter, the Speed select and the Keyboard keys button"
  - "KaTeX display component with trust off (Tex)"
  - "Generic tape view for one pane, with role marker shapes, key dividers and the current-cell marks (TapeView)"
  - "Aligned tape window: plaintext, key and ciphertext rows stacked per text line in one panel, with letters per line measured from the panel width (TapeWindow)"
  - "Shared tape row (label, marker and cells) used by TapeView and TapeWindow (TapeRow)"
  - "Container-only scrolling helper that moves only the scrollable container's scrollTop (keepInView)"
  - "Pseudocode panel with the main and ran marks and role-coloured variable letters (PseudocodePanel)"
  - "Worked step panel that renders the general and worked formulas, or nothing (WorkedStep)"
  - "Browser test that checks stepping, playback, End, Escape and a passed-through character against the Vigenere trace"
affects: [01-10, 01-11, 01-12, phase-02-aes-page, phase-03-monoalphabetic-pages]

# Actuals (#2632): chars/4 over the 16 code files this plan changed (55659 characters). Not a harness token count.
actuals:
  tokens: 13914
  tasks: 3
  commits: 4

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Reducer is pure and clamps every index; the Zustand store only holds it and reads lastIndex and lineSize from its own state"
    - "Playback uses a tick action that keeps playing; a manual step pauses, as the UI contract requires"
    - "Key shortcuts attach natively to the player root and skip controls that keep their own keys (button, input, select, slider, grid)"
    - "Role meaning carries four cues: text label, marker shape, tint and border style, plus the text shade on the pseudocode"
    - "Only Tex and Icon insert HTML, from constant strings; the grep gate lists exactly app/root.tsx, app/ui/Icon.tsx and app/ui/Tex.tsx"

key-files:
  created:
    - app/player/reducer.ts
    - app/player/keymap.ts
    - app/ui/player/PlayerProvider.tsx
    - app/ui/player/usePlayback.ts
    - app/ui/player/Transport.tsx
    - app/ui/player/player.css
    - app/ui/Tex.tsx
    - app/ui/views/TapeView.tsx
    - app/ui/views/TapeRow.tsx
    - app/ui/views/TapeWindow.tsx
    - app/ui/views/scroll.ts
    - app/ui/player/PseudocodePanel.tsx
    - app/ui/player/WorkedStep.tsx
    - tests/engine/player-reducer.test.ts
    - tests/ui/player-sync.test.tsx
    - tests/ui/tape-window.test.tsx
  modified: []

# Key decisions
key-decisions:
  - "Playback sends a tick action rather than a step action, because a step pauses playback and the timer must keep playing. Ticks stop at lastIndex, as steps do."
  - "The playback timer is started by Transport, not by PlayerProvider. The provider and the hook import each other otherwise. One Transport per player."
  - "The Zustand import is createStore from zustand/vanilla and useStore from zustand (zustand 5.1.0 re-exports the React hooks from the root)."
  - "Enter on a tape cell does not jump in Phase 1. Cells are not focusable and have no Enter handler; the tape is one tab stop with arrow movement (the flagged UI conflict)."
  - "The step counter reads Step k of N with N the character count, from lastIndex = trace.length - 1."
  - "Numbers in the worked line take no role colour in Phase 1 (the flagged worked-line colour deviation)."
  - "The step slider uses Thumb getAriaLabel for its name Step. Pointer down on the control sets scrubbing; the committed value clears it."
  - "Following the current line sets only the scrollable container's scrollTop (keepInView). scrollIntoView is not used anywhere in the player, because it can move the whole page during playback."
  - "The current column is outlined in every row of the aligned window, and the accent bar is drawn once, above the top row of the current line."

# Requirement IDs copied verbatim from the plan frontmatter. The orchestrator's ready-ids gate decides when they are marked complete; this plan did not edit REQUIREMENTS.md. PAGE-07 is shared with plans 01-03 and 01-11.
requirements: [PLAY-01, PLAY-02, PLAY-03, PAGE-07]
requirements-completed: [PLAY-01, PLAY-02, PLAY-03, PAGE-07]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "Reducer clamps every index to 0 through lastIndex, stops playback at the end, moves by a character or a line, keeps speed within the four presets, and the key map covers the listed keys and nothing else"
    requirement: "PLAY-01"
    verification:
      - kind: unit
        ref: "tests/engine/player-reducer.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "Transport controls step, scrub, play, pause, change speed and go to either end; playback runs on the interval and never starts on load; Space, End and Escape work from the focused tape"
    requirement: "PLAY-01"
    verification:
      - kind: integration
        ref: "tests/ui/player-sync.test.tsx#starts paused at step 0 of 12, #Space starts playback, #End goes to the last step, #Escape pauses playback while it runs"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pseudocode marks the main line and every other ran line, and a passed-through character highlights pass-output with its own ran lines"
    requirement: "PLAY-02"
    verification:
      - kind: integration
        ref: "tests/ui/player-sync.test.tsx#Step forward updates the counter, the output cell, the marks and the formula together, #a passed-through space highlights pass-output"
        status: pass
    human_judgment: true
    rationale: "The weight and contrast of the marks on screen (dotted border, bar and surface) are judged by eye; the test checks the classes, not the look"
  - id: D4
    description: "The worked formula appears for letter steps, shows the value 11 at step 1 of ATTACKATDAWN with LEMON, and renders nothing for a passed-through step"
    requirement: "PLAY-03"
    verification:
      - kind: integration
        ref: "tests/ui/player-sync.test.tsx#Step forward updates the counter, the output cell, the marks and the formula together, #a passed-through space highlights pass-output"
        status: pass
    human_judgment: false
  - id: D5
    description: "The tape shows each role with a text label and a distinct marker shape, a middle dot for cells not produced, a hatched not-used cell, key dividers at letter boundaries, and a tape window of at most 360px that keeps the current line in view"
    requirement: "PAGE-07"
    verification:
      - kind: integration
        ref: "tests/ui/player-sync.test.tsx#starts paused at step 0 of 12 (middle dot), #End goes to the last step (cell 11 reads R)"
        status: pass
      - kind: other
        ref: "screenshots in light and dark at 1280px: long text (scroll inside 360px), a 64-letter key (rows of 16), a passed-through step; not committed"
        status: pass
    human_judgment: true
    rationale: "Overall legibility and balance of the tape in both themes need a person to look at the rendered page"
  - id: D6
    description: "KaTeX output is inserted with trust off and throwOnError off, and the worked formula scrolls inside its panel at 320px instead of widening the page"
    requirement: "PLAY-03"
    verification:
      - kind: other
        ref: "app/ui/Tex.tsx contains trust: false; grep -rl dangerouslySetInnerHTML app lists app/root.tsx, app/ui/Icon.tsx and app/ui/Tex.tsx; 320px screenshot of WorkedStep"
        status: pass
    human_judgment: false

# Metrics
duration: "approximately 15 min (the plan start time was not captured)"
completed: 2026-12-23
status: complete
commits: 4
plan_head_before: 6f7918c51e203694c6bcd3f4f19ae2085126c6de
plan_head_after: df79f8b
---

# Phase 1 Plan 07: Shared Step Player Summary

**Shared step player: a pure reducer with clamped steps, lines, speed and a timer tick, a Base UI transport with a Step slider, a tape view with role shapes, and a pseudocode panel that marks the main line and every ran line**

## Performance

- **Duration:** approximately 15 min (the plan start time was not captured)
- **Started:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 3 of 3
- **Files:** 12 changed (12 created, 0 pre-existing files modified)

## Accomplishments

- `app/player/reducer.ts` is pure, has no React import, and clamps every index to 0 through lastIndex. Manual steps, line jumps, Home, End and jumps pause playback. A tick advances while playing and stops at lastIndex. Speed moves one preset and stays at the ends.
- `app/player/keymap.ts` maps Space, the arrows (Shift for a line), Home, End, Up, Down and Escape. Every other key maps to null.
- The player store is created per instance in a `useState` initializer. The keydown listener is attached to the player root and skips controls that keep their own keys.
- The Transport has Go to start, Step back, Play or Pause, Step forward and Go to end, each with an aria-label and a tooltip. It also has the Step slider, the counter `Step k of N`, the Speed select (0.5x, 1x, 2x, 4x) and the Keyboard keys button.
- `TapeView` draws one pane in lines of 16 cells. It has a text label and a marker per role (filled circle, filled diamond, filled triangle, hollow square, star), a middle dot for cells not produced, a hatched "not used" cell with the title "not used", dashed key dividers counted over letters only, and the current-cell outline and bar. The window is at most 360px high and keeps the current line in view.
- `PseudocodePanel` marks the main line with a 4px ink bar, the surface-2 background, weight 600 and the tag "current". It marks other ran lines with a dotted left border and the tag "ran". It colours standalone P, p, K, k, C and c with their role text shade.
- `WorkedStep` renders the general and worked formulas through `Tex` (display mode) and renders nothing for steps without a formula.
- The browser test drives the real Vigenere trace through the player: it checks the counter, the output cell, the main and ran marks, the worked value 11, Space to play and pause, End, Escape, and a passed-through space with no worked step.
- `TapeWindow` (added after the first hand-off) aligns the three tapes by column in one panel. Each text line shows its rows stacked, then a gap. Letters per line are measured with ResizeObserver after mount: as many 36px cells as fit, at most `lineSize` and at least 8. The window is one tab stop and scrolls inside itself at 360px.
- `TapeRow` is the shared row. `TapeView` and `TapeWindow` both render through it, so the cell code exists once.

## Task Commits

Each task was committed atomically:

1. **Task 1: Pure player reducer and key mapping with engine tests** - `88c7d59` (feat)
2. **Task 2: Store, playback timer and transport bar** - `ba70ca3` (feat)
3. **Task 3: Tape view, pseudocode with the ran marks, worked step and the behaviour test** - `a29554a` (feat)

**Course correction (after the first hand-off):** aligned tape window and the shared tape row - `df79f8b` (feat)

**Plan metadata:** this SUMMARY is committed separately, after the three task commits.

## Files Created/Modified

- `app/player/reducer.ts` - SPEED_PRESETS, INTERVAL_MS, PlayerState, PlayerAction (with the tick action), initialPlayerState and reduce
- `app/player/keymap.ts` - actionForKey
- `app/ui/player/PlayerProvider.tsx` - PlayerProvider (store, context, player key listener) and usePlayer
- `app/ui/player/usePlayback.ts` - usePlayback timer
- `app/ui/player/Transport.tsx` - Transport bar
- `app/ui/player/player.css` - Shared player styles (extra file, see Deviations)
- `app/ui/Tex.tsx` - KaTeX display component, trust off
- `app/ui/views/TapeView.tsx` - Tape view for one pane
- `app/ui/player/PseudocodePanel.tsx` - Pseudocode panel with the main and ran marks
- `app/ui/player/WorkedStep.tsx` - Worked formula panel
- `tests/engine/player-reducer.test.ts` - 20 reducer and key map tests
- `tests/ui/player-sync.test.tsx` - 6 browser tests on the Vigenere trace

## Verification Results

| Check | Command | Result |
|---|---|---|
| Reducer and key map | `npx vitest run --project engine tests/engine/player-reducer.test.ts` | 20 passed, exit 0 |
| Engine suite | `npx vitest run --project engine` | 10 files, 127 tests passed |
| Engine typecheck | `npx tsc -p tsconfig.engine.json --noEmit` | exit 0 |
| App typecheck | `npx tsc -p tsconfig.json --noEmit` | exit 0 |
| Lint of player files | `npx oxlint --type-aware --config .oxlintrc.json app/ui/player app/ui/views app/ui/Tex.tsx app/player` | exit 0, no warnings |
| Browser player test | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/player-sync.test.tsx` | 6 passed, exit 0 |
| Aligned window test | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/tape-window.test.tsx` | 5 passed, exit 0 |
| All browser tests | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 11 passed, exit 0 |
| dangerouslySetInnerHTML gate | `grep -rl dangerouslySetInnerHTML app` | app/root.tsx, app/ui/Icon.tsx, app/ui/Tex.tsx |
| Trust off | `grep -c "trust: false" app/ui/Tex.tsx` | 1 |
| Formatting | `npx prettier --check` on the new files | all pass |

Visual checks (not committed): screenshots were taken of the step player at step 1, at a passed-through step, with long text and a 64-letter key, and of the worked step at 320px, in light and dark. They were viewed and the issues they showed were fixed (tape wrap, tint on pending and not-used cells). They are kept outside the repository.

Aligned window (screenshots, not committed): the 374-character analysis example (`ANALYSIS_EXAMPLE`) with key CIPHER (6 letters, so dividers fall every 6 letters) at step 60 of 374, in light and dark, at a 1000px panel and at a 390px viewport. At 390px the labels sit above the rows and 9 letters fit per line. The earlier LEMON screenshot used a divider length of 6 by mistake; these use the real key length.

## Decisions Made

- A tick action drives playback. The plan's timer dispatches a step, but a step pauses playback, so the reducer keeps step as a manual action and adds tick for the timer.
- Transport starts the timer. Starting it from the provider would create an import cycle with the hook.
- Enter on a tape cell does not jump (the flagged UI conflict). The tape is one tab stop, and arrow keys move the step.
- Numbers in the worked line are not coloured in Phase 1 (the flagged deviation).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Playback would have paused on every tick**
- **Found during:** Task 2
- **Issue:** The plan's timer dispatches `step +1`, and the plan's reducer sets `playing` to false on every step, so playback could never run.
- **Fix:** Added a `tick` action that advances one step, keeps playing, and stops at lastIndex. Manual steps still pause.
- **Files modified:** app/player/reducer.ts, app/ui/player/usePlayback.ts
- **Verification:** reducer tests for tick (keeps playing, stops at the end); browser test "Space starts playback".
- **Committed in:** 88c7d59 and ba70ca3

**2. [Rule 1 - Bug] Tape cells picked up the role tint over the pending and not-used styles**
- **Found during:** Task 3 visual check
- **Issue:** `.tape--cipher .tape__cell` outranked `.tape__cell--pending`, so cells not yet produced and the hatched key cells showed the role tint.
- **Fix:** The two state rules are scoped to `.tape .tape__cell--…`, which wins the tie.
- **Files modified:** app/ui/player/player.css
- **Verification:** screenshot of a passed-through step in both themes.
- **Committed in:** a29554a

**3. [Rule 1 - Bug] Tape lines wrapped onto a second row**
- **Found during:** Task 3 visual check
- **Issue:** Cells had a 2px margin and wrapped inside a line when the visual column was narrower than 688px, so one line of 16 cells broke into two rows.
- **Fix:** Lines do not wrap (`flex-wrap: nowrap`). Cells are 36px and shrink to a 32px minimum; the page chooses a smaller lineSize on narrow screens.
- **Files modified:** app/ui/player/player.css
- **Verification:** screenshot with long text; the tape window scrolls and shows 16 cells per line.
- **Committed in:** a29554a

**4. [Rule 2 - Missing critical] Keyboard listener needed a role and a lint-clean attachment**
- **Found during:** Task 2 lint
- **Issue:** A keydown handler on a plain div triggers the jsx-a11y rules.
- **Fix:** The listener is attached natively to the player root through a ref in an effect. No role is added, and the rule is not disabled.
- **Files modified:** app/ui/player/PlayerProvider.tsx
- **Committed in:** ba70ca3

### Interpretations and other deviations

**5. Extra file: app/ui/player/player.css.** The brief allows a new CSS file next to the components when the plan names none. Listed here as the deviation. app/ui/base.css and app/ui/tokens.css were not edited.

**6. Playback timer lives in Transport.** `usePlayback()` is called from Transport, not from PlayerProvider, to avoid an import cycle. Only one Transport per player is supported.

**7. PlayerProvider renders a wrapper div** with the class `player` (and `player--scrubbing` while the slider is dragged). The listener is on this div.

**8. TapeView renders one pane, not three rows.** The plan's truth describes plaintext, key and ciphertext rows aligned by character. The page (plan 01-11) composes three TapeViews with the same lineSize, and passes `focusable={false}` to two of them so the tape keeps one tab stop. The current-cell bar sits above the current cell, not in a shared top row, because a single pane cannot place it in the composed top row.

**9. Recovered role marker.** The plan lists four markers. UI-SPEC also defines a five-point star for the recovered role, so the view draws a star for it.

**10. Scoped lint suppressions in TapeView.** The tape root is `role="group"` with a tab stop, and the cell spans take a pointer click. Each suppression names the rule and sits directly above the element it covers. The reasons are in the comments.

**11. Explanation text is not rendered in this plan.** The plan's tasks cover the formula (WorkedStep) but not the "What happens" explanation panel, so PLAY-03's explanation text and the passed-through explanation are not shown here. The page composition (plan 01-11) renders `step.note`.

**12. Keyboard map dialog and the question mark key are not built here.** The keyboard keys button calls an optional `onOpenKeys` prop, and the `?` key calls an optional `onHelp` prop on PlayerProvider. The page supplies both.

**13. [Course correction] Aligned tape window added.** The coordinator asked for three tapes to be comparable letter by letter on long text. The window is `TapeWindow`: one surface-1 panel, rows stacked per text line, labels in a 112px left column when the panel is at least 640px wide and above the rows otherwise (a container query, so the label placement follows the panel and not the page). Verified by `tests/ui/tape-window.test.tsx` (5 tests): DOM order per line, scrolling that moves only the window's scrollTop with the page position unchanged, one bar above the top row, key dividers before letters 6 and 11 with LEMON on letters only, a narrower panel holding fewer letters per line, and the width fit.

**14. TapeView no longer uses scrollIntoView.** It follows the current line through `keepInView`, so the page does not move during playback. The earlier note about the bar (deviation 8) is superseded: a single pane draws its bar on the current line's row, and the window draws it once above the top row.

**Total deviations:** 4 auto-fixed (1 bug in the playback design, 2 visual bugs, 1 lint-related structure) and 8 interpretations or flagged items. **Impact:** None on the reducer contract or on the pure trace. The UI parts beyond the transport and the tape window (explanation panel, keyboard dialog, page layout) belong to plans 01-10 and 01-11.

## Issues Encountered

- The first typecheck run used the wrong relative import path (`../../../player`). Fixed before commit ba70ca3.
- Vitest does not process CSS unless configured to, so screenshots needed a temporary config outside the repository. The config and screenshot test were removed before the commits.

## Stub Tracking

Known Stubs: none in the code. The keyboard map dialog and the explanation panel are not built in this plan (see deviations 11 and 12). They are left to the page composition, so the stop is planned, not a silent stub.

Stub and requirement notes for the phase ledger (not written by this executor, per the parallel-wave rule): the page composition must render the explanation (`step.note`) and the keyboard map dialog.

## Threat Flags

None. KaTeX is the only HTML insertion added in this plan, it receives trace formulas only, and trust is off. Key handling changes the step index only, and the reducer clamps it.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The Vigenere page (plan 01-10 and 01-11) can compose `PlayerProvider`, `Transport`, three `TapeView` instances, `PseudocodePanel` and `WorkedStep` from `app/ui/player` and `app/ui/views`.
- Later algorithm pages reuse the same parts. They supply a listing, a trace and `lineSize` and do not touch the player.
- Requirement IDs are listed above. This plan did not run `requirements mark-complete` and did not edit REQUIREMENTS.md. PAGE-07 is shared with plans 01-03 and 01-11.

## Self-Check

Checked after writing this file.

- Files: the 12 files listed under Files Created/Modified exist in the worktree.
- Commits: `88c7d59`, `ba70ca3` and `a29554a` are ancestors of HEAD.
- Tests: the reducer file passes 20 tests, and the browser test passes 6 tests.
- Policy: no em dashes and no home-directory paths in this file or in the commit messages.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
