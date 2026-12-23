---
phase: 02-aes-and-trace-format-freeze
plan: 16
subsystem: ui
tags:
  [aes, player, round-strip, words-view, keyboard, selector-hook, accessibility]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 05
    provides: segmentAt, segmentStartFor, clampToTrace and the Trace envelope
  - phase: 02-aes-and-trace-format-freeze
    plan: 08
    provides: useRovingGrid (roving tab stop, arrow keys, onEscape consume rule)
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: AES encrypt and decrypt traces with segments r0 to rNr, and the key schedule words trace
provides:
  - usePlayerSelector, a selector hook on the player store that re-renders only when its slice changes
  - WordsView and wordHex, the shared words pane view (hex, in-use marker, not-yet-computed cells)
  - RoundStrip and roundOrder, the round chips with segment jumps, decrypt order, keyboard and phone operation line
  - Grid Escape fall-through (Escape pauses playback when a grid does not consume it) and the data-keys-owner key guard
affects:
  [
    plan 17 (AES page wiring and aes.css),
    plan 18 (dependency highlight),
    plan 24 (key schedule player),
    plan 25 (AES attack runner pages),
  ]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 11638
  tasks: 2
  commits: 4

# Commit ledger (#3968): measured from the per-plan ledger file, never narrated.
commits: 4
plan_head_before: 34e202f08c0697b67c25b46518c81728376230a3
plan_head_after: f4453f2aac433d9e76ae2b8ab2d56ede0106a560

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Player keys are handled on the document after the component's own React handlers, so a grid or the round strip can consume a key first (stopPropagation) and any key it leaves reaches the player"
    - "Owners of their own keys are marked by OWN_KEYS_SELECTOR (controls, grids, sliders, and any data-keys-owner element)"
    - "Views read one slice of the player store with usePlayerSelector, so hovering or changing speed does not re-render them"
    - "A strip's tab stop is reset during render when the current chip changes, instead of in an effect"

key-files:
  created:
    - app/algorithms/aes/ui/RoundStrip.tsx
    - app/algorithms/aes/ui/roundStrip.css
    - app/ui/views/WordsView.tsx
    - app/ui/views/words.css
    - tests/ui/aes/roundStrip.test.tsx
    - tests/ui/aes/wordsView.test.tsx
    - tests/ui/player-keys.test.tsx
  modified:
    - app/ui/player/PlayerProvider.tsx

key-decisions:
  - "The player's keydown listener moved from the player root to the document. React runs its handlers on the root container, which sits between the player and the document, so only a document listener can see whether a grid consumed Escape. A mutation check (listener back on the root) fails the grid-consume test."
  - "The data-keys-owner guard lives in PlayerProvider, not Player.tsx. The keydown handler is in PlayerProvider (Player.tsx has no key handler), so the guard sits in OWN_KEYS_SELECTOR beside the other owners."
  - "The round strip never uses scrollIntoView. It moves only the track's own scrollLeft, so a strip below the fold does not move the page on mount or on a round change (coordinator direction, overriding the plan's block nearest wording)."
  - "usePlayerSelector delegates to the store with useShallow, so an object slice is compared shallowly. usePlayer already took a selector and is kept unchanged."
  - "Each chip's accessible name carries the word Round (aria-label), and its visible text is only the number, and for the current chip the operation. This keeps the text the plan's tests read (for example 10 Start in decrypt)."
  - "The words view shows two words per row on phone (136px column minimum), as UI spec Key schedule view says. It was one column before the screenshots showed a 44-row list."

patterns-established:
  - "Round chip names: non-current Round N; current Round N OP, current (the visible text is N OP)"
  - "The operation line below the strip is rendered only when currentOperation is given, and is shown only on phone by CSS"

requirements-completed: [PLAY-05] # the strip and its keyboard, jumps and clamping are built and tested; the strip is not yet mounted on the AES page (plan 17), so the orchestrator decides whether PLAY-05 is marked complete

# Metrics
duration: not recorded (the run was interrupted by a network failure and resumed from its commits)
completed: 2026-12-23
---

# Phase 2 Plan 16: Round strip, words view and selector hook Summary

**Round strip with segment jumps, decrypt order and grid-aware Escape, a words view for key schedule words, and a usePlayerSelector hook that keeps hover and speed changes from re-rendering views**

## Performance

- **Tasks:** 2 of 2 complete, plus two follow-up commits from review (words layout on phone, strip scroll fix)
- **Commits:** 4 (`90b0114`, `f26afdf`, `aec5922`, `f4453f2`), measured from the ledger
- **Files:** 8 created, 1 modified

## Accomplishments

- `usePlayerSelector(selector)` reads one slice of the player store. Object slices compare shallowly. A test shows that a speed change does not re-render a probe that reads the index, and a step does not re-render a probe that reads only the play state.
- Escape from a grid: when the grid does not consume Escape (no pin to clear), the key reaches the player and pauses playback. When the grid consumes it, playback keeps running. The other step keys (Space, arrows, Home, End) still do not fire inside a grid, and a control test proves End moves the player outside the grid.
- `data-keys-owner` elements keep their keys. The round strip root carries it, and step keys pressed with focus in the strip do not move the index, while the same key outside the strip does.
- `WordsView` draws a words pane as an ordered list: hex padded to eight digits, a text marker "in use" on highlighted cells, and "not yet computed" on null cells. It shows two words per row on phone and more on wider screens.
- `RoundStrip` draws one chip per round: 0 to Nr in encrypt, Nr down to 0 in decrypt. Clicking or pressing Enter or Space on a chip jumps to `segmentStartFor` the round's segment, clamped with `clampToTrace`. A round with no segment does nothing. The current chip reads its round and operation (for example `1 SubBytes`, or `0 Start` and `10 Start` at the start step). The strip has one tab stop, Left and Right arrows move focus, and the current chip is kept inside the track. On phone the chips show the number only and a line reads `Current operation: {operation}.`.
- The strip's scroll is confined to its own track. A strip below the fold does not move the page on mount or when the round changes.

## Exported names later plans need

`app/ui/player/PlayerProvider.tsx`

- New: `usePlayerSelector<T>(selector: (state: PlayerStore) => T): T`. Throws outside a `PlayerProvider`.
- Unchanged: `PlayerProvider`, `usePlayer`, `PlayerStore`, `PlayerProviderProps`.

`app/ui/views/WordsView.tsx`

- `WordsView({ pane: WordsPane; highlight?: readonly number[]; label: string })`, `WordsViewProps`, `wordHex(value: number): string`.
- Throws `RangeError` for a pane whose format is not `hex`, and for a word outside the unsigned 32-bit range.

`app/algorithms/aes/ui/RoundStrip.tsx`

- `RoundStrip(props: RoundStripProps)`. Props: `trace: Trace`, `currentIndex: number` (clamped inside), `rounds: number` (Nr), `direction: "encrypt" | "decrypt"`, `segmentIdOf: (round: number) => string`, `currentOperation?: string` (pass `"Start"` at the start step), `onJump: (index: number) => void`, `label: string` (pass `"Round"`).
- `roundOrder(rounds: number, direction: RoundDirection): number[]`, `RoundDirection`, `RoundStripProps`.
- Plan 17 must pass `direction="decrypt"` for decrypt, and `segmentIdOf={(r) => "r" + r}` for the AES trace.

Keyboard contract (for every later player page)

- A component that handles its own Escape returns `true` from `onEscape` only when it consumed the key. Otherwise Escape pauses the player.
- Mark a non-button element that owns its keys with `data-keys-owner`.

## Task Commits

1. **Selector hook, grid Escape fall-through, words view** - `90b0114` (feat)
2. **Round strip with segment jumps, decrypt order and keyboard** - `f26afdf` (feat)
3. **Words view: two words per row on phone** - `aec5922` (fix, found in screenshots)
4. **Round strip scroll confined to its own track** - `f4453f2` (fix, from review)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Keydown listener moved to the document**

- **Found during:** Task 1, when writing the Escape test
- **Issue:** The player listened on its root. React handlers in a grid run after that native listener, so the player always saw Escape before the grid could consume it. A grid pin would have been cleared and playback would have paused at the same time.
- **Fix:** The listener is on `document`, and it checks that the target is inside the player root. A grid that consumes Escape stops propagation (already done by `useRovingGrid`), so the player never sees it.
- **Verification:** With the listener back on the root, the "leaves playback running when the grid consumes it" test fails.
- **Files modified:** app/ui/player/PlayerProvider.tsx
- **Commit:** `90b0114`

**2. [Rule 1 - Bug] Round strip scrolled the page**

- **Found during:** review (coordinator)
- **Issue:** `scrollIntoView` with block nearest scrolls every scrollable ancestor, including the window. A strip below the fold moved the page on load and on each round change.
- **Fix:** The effect sets the track's `scrollLeft` only. The 4px edge matches the track's padding and keeps the focus ring inside.
- **Verification:** New test with a 3000px spacer above the strip: `window.scrollY` stays 0 on mount and after a round change, and the current chip is inside the track. With `scrollIntoView` put back, the test fails.
- **Files modified:** app/algorithms/aes/ui/RoundStrip.tsx, tests/ui/aes/roundStrip.test.tsx
- **Commit:** `f4453f2`

**3. [Rule 1 - Bug] Words view was a 44-row list on phone**

- **Found during:** screenshots
- **Issue:** The column minimum of 200px gave one column at 320 px, so the key schedule ran past two screens. UI spec Key schedule view asks for two words per row on phone.
- **Fix:** Column minimum 136px. Test: two items share a row at 375 px, and a 60-word schedule never widens the page at 320 or 1280 px.
- **Commit:** `aec5922`

### Other differences from the plan text

- **`data-keys-owner` in PlayerProvider, not Player.tsx.** The plan's acceptance grep for Player.tsx will return 0. Player.tsx has no keydown handler: the handler lives in PlayerProvider, so the guard is in `OWN_KEYS_SELECTOR` there. Player.tsx is listed in `files_modified` but is deliberately unchanged. Its default key map still describes Escape as before, and the AES page passes its own `keyRows`.
- **`usePlayerSelector` is not a second store path.** `usePlayer` already took a selector. The new hook adds shallow comparison for object slices and is the name the plan and later plans cite. `usePlayer` is unchanged.
- **Chip accessible name by aria-label, not a hidden span.** The plan asked for a visually hidden "Round " span. That would make the chip text start with "Round", which breaks the plan's own test (first decrypt chip reads "10"). The aria-label gives the same accessible name without changing the visible text.
- **Tab stop reset during render.** The strip resets its tab stop with the React "adjust state while rendering" pattern when the current chip changes, instead of with an effect. This avoids a stale arrow move reapplying after the current chip changes and comes back.
- **Words view throws for non-hex formats.** The plan only asked for hex. The other formats throw a `RangeError` rather than showing a wrong value.
- **CSS files.** `app/algorithms/aes/ui/roundStrip.css` and `app/ui/views/words.css` were added (allowed by the brief). `aes.css` and `player.css` are untouched.

## Test results

- `npm run typecheck`: exit 0 (both tsconfig projects).
- `npm run lint`: exit 0. It reports 19 warnings in files this plan did not touch (Avalanche, AttackRunner, ColumnHistograms, BitsView, grid.test, harness.test, StateGrid, ThemeSwitch, useFragmentState, CopyLink). None names a file from this plan.
- `npx prettier --check` on the eight touched files: clean.
- Targeted runs: `tests/ui/aes/roundStrip.test.tsx` 24 passed; `tests/ui/aes/wordsView.test.tsx` 9 passed; `tests/ui/player-keys.test.tsx` 6 passed.
- Full UI project, run twice (before and after the scroll fix): 22 files, 266 tests passed, exit 0. The Vigenère player tests (player-sync, vigenere-regression, page, tabula-follow, tape-window) are inside that run and pass.
- Mutation checks, both reverted: listener on the root fails the grid-consume test; `scrollIntoView` fails the below-the-fold test.
- Engine tests not run: no file under `app/engine` or `app/trace` changed.

Screenshots (not committed; kept outside the repository): encrypt AES-128 strip, decrypt AES-256 strip, and the key-schedule words view at 320 and 1280 px, light and dark. Checked by eye: the strips scroll inside their boxes with the current chip in view, the phone operation line shows, the words grid is two per row on phone, and the current chip inverts correctly in dark mode. The temporary harness test was removed, and so was the `.vitest` cache.

## Open issues

- **Not mounted on the AES page.** `app/algorithms/aes/page.tsx` is not in this plan's files, so the strip and words view are not yet on any page. Plan 17 wires them. The start step needs `currentOperation="Start"`.
- **Escape from a chip is ignored.** A chip is a button and keeps its keys, as the UI spec rule "a focused control keeps its own keys" says. The Escape order in the spec lists grids only, so this is a behaviour to confirm in the UI review.
- **Page scroll on arrow keys.** `useRovingGrid` calls `focus()` on the new chip after an arrow key, which scrolls the page if the strip is below the fold. That only happens on a keystroke on a chip, never on mount or a round change. Fixing it would need `preventScroll` in the shared hook, which is outside this plan's files.
- **`.vitest/` is not ignored.** Test runs create a `.vitest/` cache in the repository root, which shows as untracked. A `.gitignore` entry would fix it, but `.gitignore` is not in this plan's files.
- **PLAY-05.** The UI parts are built and tested, but the strip is not on the page yet. The orchestrator decides whether to mark PLAY-05 complete.

## Self-Check

- Created files exist: `app/algorithms/aes/ui/RoundStrip.tsx`, `app/algorithms/aes/ui/roundStrip.css`, `app/ui/views/WordsView.tsx`, `app/ui/views/words.css`, `tests/ui/aes/roundStrip.test.tsx`, `tests/ui/aes/wordsView.test.tsx`, `tests/ui/player-keys.test.tsx`.
- Modified file exists: `app/ui/player/PlayerProvider.tsx`.
- Commits exist on the branch: `90b0114`, `f26afdf`, `aec5922`, `f4453f2`.
- The working tree is clean apart from this SUMMARY, and the temporary screenshot harness and `.vitest/` are removed.

## Self-Check: PASSED
