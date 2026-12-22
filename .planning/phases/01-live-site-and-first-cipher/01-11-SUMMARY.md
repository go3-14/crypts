---
phase: 01-live-site-and-first-cipher
plan: 11
subsystem: ui
tags: [vigenere, algorithm-page, player, tabula-recta, shift-view, attacks, registry, react-router, base-ui, vitest-browser]

# Dependency graph
requires:
  - phase: 01-live-site-and-first-cipher
    provides: "Trace, listing and builder (01-02), player store, transport, pseudocode and tape window (01-07), leak section (01-08), attack map, reliability, ranked results and runner (01-09), page frame, navigation and input panel (01-10)"
provides:
  - "Player: header line, tape window over input, key and output, a view slot, transport, pseudocode, worked step, What happens panel and the keyboard map dialog"
  - "TabulaRecta (26 by 26 Vigenere table with row and column bands) and ShiftView, both reading the latest letter step"
  - "VIGENERE_MANIFEST and the AlgorithmManifest type"
  - "getPage: glob-based lazy page registry keyed by folder name"
  - "The Vigenere page: input, four sections, key-driven trace, live analysis and the attack runner"
  - "The /ciphers/:slug route: not-found content, planned page, lazy page, per-page title"
affects: [01-12, phase-02 algorithm pages reusing the player, views and registry]

# Actuals (#2632): chars/4 over the files this plan changed (new and edited code, tests and CSS)
actuals:
  tokens: 52000
  tasks: 3
  commits: 5

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Views are chosen by a container query on the visual column (680px), not the viewport"
    - "KaTeX colours: sentinel hex values become role classes in Tex, so no inline style reaches the page"
    - "Registry: import.meta.glob over ./*/page.tsx, slug only selects a record entry"
    - "Attack input changes cancel a running attack and set the notice"

key-files:
  created:
    - app/ui/player/Player.tsx
    - app/ui/player/Player.css
    - app/algorithms/vigenere/views/TabulaRecta.tsx
    - app/algorithms/vigenere/views/ShiftView.tsx
    - app/algorithms/vigenere/views/views.css
    - app/algorithms/types.ts
    - app/algorithms/vigenere/manifest.ts
    - app/algorithms/registry.ts
    - app/algorithms/vigenere/page.tsx
    - app/algorithms/vigenere/page.css
    - tests/ui/page.test.tsx
  modified:
    - app/routes/cipher.tsx
    - app/ui/Tex.tsx
    - app/ui/attacks/AttackRunner.tsx
    - app/ui/attacks/attacks.css
    - app/ui/base.css
    - app/ui/input/InputPanel.tsx
    - app/ui/input/input.css
    - app/ui/player/Player.tsx
    - app/algorithms/vigenere/attack-map.ts
    - app/algorithms/vigenere/inputRules.ts
    - app/algorithms/vigenere/leak/leak.css
    - tests/ui/attack-map.test.tsx
    - tests/ui/attack-runner.test.tsx
    - tests/ui/input-panel.test.tsx

# Key decisions
key-decisions:
  - "The tape is one TapeWindow with input, key and output rows (plaintext, key, ciphertext in encrypt mode), not three TapeViews"
  - "Tabula recta and shift view visibility follow the visual column width (container query at 680px); below it the shift view is the only view and the switch is hidden"
  - "The tabula recta shows its focused cell readout under the grid; the same text is each cell's title for hover. There is no separate tooltip component"
  - "The worked step's numbers take role colours. KaTeX rejects CSS variables as colours, so the formula uses three sentinel hex values that Tex turns into the role classes"
  - "The keyboard map is a Base UI Dialog opened by the Keyboard keys button or the question mark key"
  - "The live region of What happens is polite while paused and off during playback"
  - "Use this key counts as verified only in encrypt mode when the candidate equals the reduced key used; otherwise it is an accepted candidate, not verified"

patterns-established:
  - "Each algorithm page reads its copy and rows from its own manifest and attack map; shared components take props only"
  - "Browser page tests render the route inside MemoryRouter and drive the real worker"

# Requirement IDs copied verbatim from the plan frontmatter. The orchestrator's ready-ids gate decides when they are marked complete; this plan did not edit REQUIREMENTS.md.
requirements-completed: []
requirements: [PAGE-01, PAGE-02, PAGE-03, PAGE-06, SITE-01]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "The Vigenere page renders its title and the teaching notice; unknown slugs show No page at this address; a planned slug shows the planned page"
    requirement: "SITE-01"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#the Vigenere page renders its title and the teaching notice, #an unknown slug shows the not-found content, #a planned slug shows the planned page"
        status: pass
    human_judgment: false
  - id: D2
    description: "A key edit changes the output tape (cell 0 reads K with CIPHER, T with LEMON) and the leak section"
    requirement: "PAGE-03"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-03: a key edit changes the output tape and the leak charts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Ciphertext-only attack after the LEMON edit ranks LEMON first in the ranked table"
    requirement: "PAGE-03"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-03: the attack reads the new ciphertext after a key edit"
        status: pass
    human_judgment: false
  - id: D4
    description: "Decrypt with LXFOPVEFRNHR and key LEMON, End reaches step 12 of 12 and the output tape reads ATTACKATDAWN"
    requirement: "PAGE-03"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-03: decrypt reads the plaintext back at the end of the tape"
        status: pass
    human_judgment: false
  - id: D5
    description: "Reset to example applies at once when input matches the example and asks through the Replace input dialog after an edit"
    requirement: "PAGE-03"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-03: Reset to example applies at once, and asks first after an edit"
        status: pass
    human_judgment: false
  - id: D6
    description: "The overview states Broken as of 2026-12-23"
    requirement: "PAGE-02"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-02: the overview states the security status and its date"
        status: pass
    human_judgment: false
  - id: D7
    description: "The Index of coincidence note is closed by default and opens to its body"
    requirement: "PAGE-06"
    verification:
      - kind: integration
        ref: "tests/ui/page.test.tsx#PAGE-06: the index of coincidence note is closed until it is opened"
        status: pass
    human_judgment: true
    rationale: "PAGE-06 is a flagged assumption: the note bodies come from the Copywriting Contract and were not reviewed for content"
  - id: D8
    description: "Layout and look of the composed page: desktop light and dark, phone 390px and 320px, step 60, Best fit for all columns, finished attack, running brute force, decrypt and invalid key"
    requirement: "PAGE-01"
    verification:
      - kind: other
        ref: "screenshots in the scratchpad shots/01-11 folder (not committed); no sideways overflow at 390px or 320px measured in Chromium"
        status: pass
    human_judgment: true
    rationale: "Screenshots were taken and checked by eye for the desktop full page, step 60, the running brute force and the phone player. The remaining images were not inspected closely"

# Metrics
duration: "not recorded (the plan start time was not captured)"
completed: 2026-12-23
status: complete
commits: 5
plan_head_before: 4f65f1ba04c855cf1b5dc89b64b01ce4dd9c6d01
plan_head_after: a3dca3e
---

# Phase 1 Plan 11: Vigenere Page Assembly Summary

**The Vigenere page assembled from the parts of plans 01-02 to 01-10: a player with one aligned tape, a tabula recta and shift view, a manifest, a lazy registry, the four sections, live analysis and attacks, and the /ciphers/:slug route**

## Performance

- **Duration:** not recorded
- **Tasks:** 3 of 3, plus one polish commit and one visual fix commit
- **Commits:** 5 (measured from plan_head_before to HEAD)

## Accomplishments

- `Player` (app/ui/player/Player.tsx) composes the header line (Encrypt, step k of N; Line n of 10), the tape window over input, key and output, the view slot, the transport, the pseudocode, the worked step and a What happens panel. It also owns the keyboard map dialog.
- `TabulaRecta` is a 26 by 26 table with the key row band, the plaintext column band and the output intersection. Arrow keys move one focused cell and the grid is one tab stop. `ShiftView` shows the plaintext alphabet over the key-shifted alphabet with the labels from the contract.
- `VIGENERE_MANIFEST` supplies the three summary sentences, the facts (formulas as KaTeX display), the security status (Broken, as of 2026-12-23), the quantum row, and two closed Collapsible notes with the Copywriting Contract bodies.
- `getPage` is a registry built by `import.meta.glob` over `./*/page.tsx`. A slug only selects a record entry; it is never an import path (T-01-16).
- `app/routes/cipher.tsx` shows the not-found content, the planned page for unavailable or page-less entries, and otherwise the header and a lazy page inside Suspense with the fallback "Loading this page". `meta()` sets "{name} | Crypts".
- The page wires the key edit, the mode, the reset dialog, the leak section (debounced 150ms), and the attack runner (ciphertext only, known plaintext, brute force up to five letters). Key and text changes cancel a running attack with the notice.
- Browser tests (tests/ui/page.test.tsx, 9 tests) cover assertions (a) to (h) of the plan.

## Verification Results

| Check | Command | Result |
|---|---|---|
| Type check | `npx tsc -p tsconfig.json --noEmit` | exit 0 (final tree) |
| Lint | `npx oxlint --type-aware --config .oxlintrc.json app tests` | exit 0, warnings only (pre-existing histogram and runner a11y warnings, one static-components warning in cipher.tsx) |
| Engine suite | `npx vitest run --project engine` | 13 files, 169 tests passed |
| Browser suite | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 10 files, 76 tests passed (includes page.test.tsx, 9) |
| Build | `npm run build` | exit 0; build/client/crypts/ciphers/vigenere/index.html has `<title>Vigenère cipher | Crypts</title>` and the h1 |
| Overflow | Chromium at 390px and 320px | document scroll width equals the viewport (390 and 320) after the fixes |
| Console | Chromium on the dev server | no errors from this page's code; one hydration warning, see Deviations (pre-existing, site-wide) |

Behaviour results asserted by the tests:
- **Decrypt read-back:** LXFOPVEFRNHR with key LEMON, End, reaches step 12 of 12 and the output tape reads ATTACKATDAWN.
- **Rank 1 after the LEMON edit:** the first row of the ranked table contains LEMON. The test asserts the row text; the rank score itself is not recorded here.
- **Brute force number field:** 1 to 12. Lengths 1 to 5 run live; above 5 the run button is disabled and bruteTimeCopy is shown. The count line reads `26^m = n keys` (for example 26^5 = 11,881,376 keys).
- **Key edit:** cell 0 of the output tape reads K with CIPHER and T with LEMON after one step.

## Deviations from Plan

### Changes requested after the plan was written

1. **One tape window, not three TapeViews.** The player uses `TapeWindow` (plaintext, key and ciphertext stacked and aligned) for the tape.
2. **The player builds the explanation, the live region and the keyboard dialog.** What happens shows `step.note`; the polite live region is off during playback; the keyboard map is a Base UI Dialog opened from the button or `?`.
3. **Desktop layout:** visual 1fr, panel 400px, 32px gap; stacked below 1024px.
4. **Route:** unknown slugs show not-found content, unavailable or page-less slugs show PlannedPage, and available ones show the lazy page. No second main landmark. Per-page titles through meta.
5. **Polish commit (4cf01de)** covered all six items. Details are below.

### Auto-fixed issues

**1. [Rule 3 - Blocking] Phone overflow**
- **Found during:** screenshot checks at 390px.
- **Issue:** the page was 479px wide at 390px. Causes: the histogram plots let sliding bars spill past the card; the attack runner's grid track sized to the mode toggle, which I had just capped to its buttons.
- **Fix:** clip the histogram plot and svg (leak.css); give the runner a `minmax(0, 1fr)` track and let the toggle wrap (attacks.css). Measured after the fix: 390 and 320 wide with no sideways scroll.
- **Commit:** a3dca3e.

**2. [Rule 1 - Bug] Duplicated intro**
- The How it breaks intro sentence was in both the page and AttackMap. The page copy was removed. Commit a3dca3e.

### Other deviations

**3. Files outside files_modified (listed as the brief allows, and where the plan asked):**
- `app/algorithms/types.ts` was created. Step 2 of the plan says to create it if absent.
- New CSS next to components: `app/ui/player/Player.css`, `app/algorithms/vigenere/views/views.css`, `app/algorithms/vigenere/page.css`.
- Edited for the polish items: `app/ui/base.css` (12px on `.button`, `.theme-switch`, `.filter-group`), `app/ui/input/input.css` (role colour on labels, select ellipsis and chevron), `app/ui/attacks/attacks.css` (toggle width, runner grid), `app/ui/attacks/AttackRunner.tsx` (thousands separators), `app/ui/Tex.tsx` (role classes for sentinel colours), `app/ui/player/Player.tsx` (formula hook for the worked step).
- Test copy updated for the requested copy changes: input-panel.test.tsx (space message), attack-runner.test.tsx (1,240 of 4,000), attack-map.test.tsx (Toy parameters only).

**4. Tabula recta visibility.** The plan's "hidden below 640px, shown from 680px" is applied to the visual column width (container query at 680px), as UI-SPEC says ("visual column 680px or more"). A viewport-based rule would hide the table in a 1024px window where the column is narrower than 680px.

**5. Tooltip.** The tabula recta shows its focused-cell readout as text under the grid, and each cell carries the same wording as its `title` for hover. There is no separate tooltip component.

**6. Worked step colours.** The trace formulas and their tests are unchanged. The page builds a coloured worked formula from the step's tape values with `\textcolor` and three sentinel hex values (#000001 plaintext, #000002 key, #000003 ciphertext). KaTeX rejects CSS variables as colours. `Tex` swaps each sentinel's inline style for the role class, so no style attribute reaches the page and the colour follows the theme. Trust stays off.

**7. Known-plaintext coverage** is computed synchronously for the live label by running the generator to completion (it is O(length of the known text)).

### Complexity wording: checked against the code (polish item 2)

- **Kasiski:** O(n) to index repeats of a fixed seed length is right. The code also extends each repeat to the right and runs a containment filter over distinct repeats. On very repetitive text (for example one letter repeated) the extension and the filter can cost O(n²). The wording now says so.
- **Index of coincidence by key length:** matches. Each length 1 to 20 costs O(n + 26m), so O(n) per length and O(20n) across lengths.
- **Per-column frequency:** the code tries 26 shifts per column and scores each with the chi-squared over the column. The total is 26n + 676m, which is O(n + m) with constant 26 on n. The ciphertext-only attack runs this for the five kept lengths, a constant factor. Written as O(n + 26 × 26 × m) as requested.
- **Known plaintext:** matches. Cost is O(L) for the known text plus constant work for the 32-letter preview and at most 20 key positions.
- **Brute force:** matches. Every key of length m is scored over all n letters, O(26^m × n).
- **Key reuse:** there is no key-reuse attack in the engine or the registry. The row is a description. Combining two ciphertexts letter by letter is O(n).
- **Toy parameters only:** capitalised in the feasibility note.

### Polish items (commit 4cf01de)

1. Labels take their role colours: `.field-label` had its own colour rule that overrode the role class, so it was removed. Markers already use `currentColor`. The example select has a chevron. The select value is ellipsised on one line. An invalid space says "Remove the space."
2. Complexity as above.
3. The attack mode toggle is only as wide as its buttons.
4. Buttons and toggle groups on the home page and header have 12px corners.
5. Partial-run counts: "Partial. Cancelled after 1,240 of 4,000 candidates." (test updated).
6. Numbers in the worked step use their role colours (see deviation 6).

## Known Issues Not Fixed (outside this plan's files)

- **Hydration warning, site-wide.** When a theme is saved in localStorage, React logs "A tree hydrated but some attributes of the server rendered HTML didn't match the client properties". The cause is the theme script in `app/root.tsx` and `app/ui/theme.ts`, which sets `data-theme` on `<html>` before hydration. The home page shows it too. With no saved theme there is no warning. The fix belongs in root.tsx (for example `suppressHydrationWarning` on `<html>`, or a server-safe theme attribute). That file is not in this plan's files, so it is reported, not changed.
- **Dev-only console errors.** The dev server showed 504 "Outdated Optimize Dep" responses and a failed import of the client entry after a dependency re-optimise. These do not occur in the built site.

## Stub Tracking

No stubs. The explanation panel, keyboard map and both views are implemented. Lint still reports the accepted jsx-a11y warnings from plans 01-08 and 01-09 (histogram plot group, runner progress and status roles).

## Requirement Notes

- PAGE-01, PAGE-02, PAGE-03, PAGE-06 and SITE-01 are listed in the frontmatter. `requirements-completed` is empty: the orchestrator's ready-ids gate decides when they are marked complete. PAGE-03 and PAGE-01 are shared with plan 01-10.
- REQUIREMENTS.md, WINDOWS.md, STATE.md, state.json and ROADMAP.md were not edited.
- PAGE-06 is a flagged assumption: the note text is the Copywriting Contract's, but it has not been reviewed for content.

## Threat Flags

None new. Slugs only select entries in a pre-built record (T-01-16 mitigation). Attack and text input reach the trace and the workers as data only. KaTeX is fed trace formulas and the page's sentinel colours with trust off.

## Self-Check

- Files: the created and modified files above exist in the worktree at HEAD a3dca3e.
- Commits: 5ee0e80, 6a33408, 61b0771, 4cf01de and a3dca3e are on the branch worktree-agent-ac735e48c33df4a28.
- Tests: engine 169 passed; browser 76 passed, including the 9 page tests.
- Policy: no em dashes in the files written. No home-directory paths or personal details.

---
*Phase: 01-live-site-and-first-cipher*
*Completed: 2026-12-23*
