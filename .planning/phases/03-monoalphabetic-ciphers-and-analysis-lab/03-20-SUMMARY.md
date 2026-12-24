---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 20
subsystem: share
tags: [open-in-lab, router-state, privacy, lab-handoff]
requires:
  - phase: 03-03
    provides: parseLabHandoff (router state validation)
  - phase: 03-18
    provides: /lab reader and the text limit
  - phase: 03-19
    provides: lab working example and over-limit copy
provides:
  - OpenInLab, one shared "Open in the lab" control
  - Open in the lab on the Caesar, affine, Atbash and Vigenere pages
  - Lab label "Ciphertext from the {page} page" while the carried text is in the box
affects: [03-29 substitution page Open in the lab]
key-files:
  created:
    - app/share/OpenInLab.tsx
    - app/share/openInLab.css
    - tests/ui/open-in-lab.test.tsx
    - e2e/open-in-lab.spec.ts
  modified:
    - app/algorithms/caesar/page.tsx
    - app/algorithms/affine/page.tsx
    - app/algorithms/atbash/page.tsx
    - app/algorithms/vigenere/page.tsx
    - app/share/routerState.ts
    - app/lab/LabPage.tsx
key-decisions:
  - "The button carries the whole ciphertext: the output in Encrypt mode, the typed text in Decrypt mode, not the 400-character player window."
  - "Router state carries { text, page }. The page name is optional and dropped when it is not a string or is over 60 characters; it never refuses the hand-off."
  - "The label names the page only while the box still holds the carried text. Editing the text or choosing an example returns the label to Text to analyse."
  - "Affine is disabled whenever the multiplier is invalid, in both modes, with the reason beside the button. Vigenere is disabled whenever the key is invalid, in Encrypt mode only, because its visuals keep the last valid key but no ciphertext is made with it. Decrypt uses the typed text, which needs no key."
  - "Vigenere keeps its Copy link outside the input panel, unchanged. Open in the lab is the only control in its row 3."
  - "Atbash break text returns to the UI-SPEC wording, with the button beside it. The lab sentence that stood in for the button is gone."
patterns-established:
  - "Hand-off text in router state only, validated with parseLabHandoff on the receiving side."
metrics:
  tasks: 3
  commits: 3
  completed: 2026-12-24
status: complete
commits: 3
plan_head_before: 9c243d843c2b305ca603dd4eb667e03209dafe66
plan_head_after: 28f6e45842696a28a8b54b7cff1d68a85d774e8a
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
---

# Phase 3 Plan 20: Open in the lab on the classical pages Summary

**One shared "Open in the lab" control hands the whole ciphertext of the Caesar, affine, Atbash and Vigenere pages to /lab through router state, so the text never reaches the address, a request or storage.**

## Performance

- **Duration:** about 75 minutes of work in this session, plus build and e2e runs
- **Started:** 2026-12-24T13:00:41Z
- **Completed:** 2026-12-24 (see git log)
- **Commits:** 3 code commits (`7944ede`, `32ab0bf`, `28f6e45`) plus this summary

## Accomplishments

- OpenInLab (app/share/OpenInLab.tsx) navigates to /lab with `{ text, page }` and never puts text in the path, the search or the hash.
- The four pages wire the control into their input row 3. Atbash also has it in the break section.
- The lab reads the page name and labels its text "Ciphertext from the {page} page" with the ciphertext triangle, while the box still holds the carried text.
- Disabled states give a reason beside the button: empty text, and the invalid key cases described above.

## Task Commits

1. **Task 1: Caesar tracer and the shared control** - `7944ede` (feat): OpenInLab, routerState page name, lab label, Caesar wiring, tests/ui/open-in-lab.test.tsx.
2. **Task 2: affine, Atbash and Vigenere** - `32ab0bf` (feat): the three pages, the no-key reasons, the Atbash break wording, and the test cases for each page and for the lab with no state.
3. **E2E on the built site** - `28f6e45` (test): e2e/open-in-lab.spec.ts, 7 tests.

## Files Created/Modified

See key-files above. Outside the plan's file list, and needed for C47 as the orchestrator notes require: `app/share/routerState.ts` (optional page name), `app/lab/LabPage.tsx` (the page label), and `e2e/open-in-lab.spec.ts` (the e2e the notes ask for).

## Where the router keeps the state (exact)

React Router stores the navigation state in the browser's history entry, as `window.history.state`. The privacy spec read it on the lab page after the hand-off:

`{"usr":{"text":"<carried text>","page":"Caesar cipher"},"key":"<random key>","idx":1}`

This is the session history entry. It is not in the URL, not in localStorage and not in sessionStorage, and it is not sent in any request. It survives a reload in the same tab and is not shared with a new tab.

## Verification

| Check | Command | Result |
|---|---|---|
| Install | `npm ci --prefer-offline`, `npm run typegen` | exit 0 |
| Typecheck | `npm run typecheck` | exit 0 |
| Format | `npx prettier --check app tests scripts e2e` | exit 0 |
| Lint | `npm run lint` | 0 errors; warnings are in code this plan did not change, or in existing lines of touched pages |
| Engine project | `npx vitest run --project engine` | 69 files, 1025 tests pass |
| UI project | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 73 files, 940 tests pass |
| Build | `npm run build` | exit 0 |
| E2E chromium (all specs incl. a11y, responsive, share, layout, routes) | `CHROME_EXE=$HOME/.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell npx playwright test --project=chromium` | 125 passed, 1 skipped, exit 0 |
| E2E hand-off spec | same, `e2e/open-in-lab.spec.ts` | 7 passed |
| E2E perf | same, `--project=perf` | 131 passed, 1 skipped, exit 0 |

The first full chromium run failed with `ERR_CONNECTION_REFUSED` on port 4173 partway through. The port was free when checked, and a second full run passed with no refused connections. I did not find the cause, and I did not change the test set between the two runs.

The ui run used `CHROME_EXE=/usr/bin/chromium`. The e2e runs used the Playwright headless shell (build 1255), the browser the CI uses, per the shared instructions.

The Vigenere regression file `tests/ui/vigenere-regression.test.tsx` passes unchanged.

Existing tests changed: none. The Atbash break copy changed on purpose, and no test asserted the old wording.

## Screenshots

Taken with the built site at 1280 and 360, light theme, in `/tmp/claude-1000/s/499901115786/scratchpad/shots-03-20/`:

- Viewed: `caesar-1280.png`, `caesar-360.png`, `lab-after-caesar-1280.png`, `atbash-1280.png`, `vigenere-1280.png`, `affine-1280.png`.
- Not viewed: `affine-360.png`, `atbash-360.png`, `vigenere-360.png`, the four `lab-after-*-360.png` shots, and `lab-after-affine-1280.png`, `lab-after-atbash-1280.png`, `lab-after-vigenere-1280.png`. They were generated with no console errors and no horizontal overflow (page widths matched the viewport in every case).

In the viewed shots the button sits in the input panel with its helper beside it, Copy link beside it on the four pages (Vigenere keeps Copy link outside the panel, as before), and the lab shows the triangle label with the carried text.

## UI-SPEC items for this part: missing or different

- **Carried text missing message** (UI-SPEC rows "Carried text missing", "Carried text missing in a new tab"): not shown. The orchestrator decided on plan 03-19 that a visit to /lab without state shows the working example with no message, because the lab cannot tell a lost hand-off from a normal visit. Implemented that way.
- **Substitution page**: not in this plan. Owned by plan 03-29.
- **Disabled reasons**: the UI-SPEC names no copy for them. Used `Enter some text first. Then the lab can open it.` (empty text) and `Fix the key first. No ciphertext is made with this key.` (invalid affine or Vigenere key). The affine invalid-multiplier output copy is not repeated beside the button, so the existing affine tests stay unique.
- **Helper line**: shown beside the button as "Opens the text in the lab. It stays in this browser and is not in the address." (UI-SPEC copy row), wording as written.
- **Lab example select**: while a carried text is in the box, the select still shows the Vigenere example label. The UI-SPEC does not say what the select shows then. Left as plan 03-18 built it.
- **Lab label on a page name**: `{page}` uses the catalogue name (for example "Caesar cipher", "Vigenère cipher"). The UI-SPEC leaves the form open.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Page name in the hand-off and in the lab label**
- **Found during:** Task 1
- **Issue:** C47 requires the lab to name the page the text came from. The plan's state had only `text`, and the lab had no label for it.
- **Fix:** routerState.ts returns an optional `page` (string, 1 to 60 characters, dropped otherwise). LabPage.tsx shows the triangle label while the box holds the carried text.
- **Files modified:** app/share/routerState.ts, app/lab/LabPage.tsx (outside the plan's file list; the orchestrator notes require this)
- **Commit:** 7944ede

**2. [Judgment] Affine and Vigenere disabled when the key makes no ciphertext**
- **Found during:** Task 2
- **Issue:** The plan did not say what the button does with an invalid key. Vigenere's visuals keep the last valid key, so a carried text would be encrypted with a key the learner did not type.
- **Fix:** Affine is disabled whenever the multiplier is invalid, in both modes, as the orchestrator notes say. Vigenere is disabled whenever the key is invalid in Encrypt mode. Decrypt uses the typed text, which needs no key.
- **Commit:** 32ab0bf

**3. [Copy] Atbash break text**
- Break text returned to the UI-SPEC wording and the button sits under it. No test asserted the old wording.

### Other additions

- e2e/open-in-lab.spec.ts: added, as the orchestrator notes ask for e2e on the built site. Not in the plan's file list.

## Known Stubs

None.

## Threat Flags

None. The hand-off uses no network, no storage and no query string. The lab validates the state with parseLabHandoff.

## Self-Check: PASSED

- Created files exist: app/share/OpenInLab.tsx, app/share/openInLab.css, tests/ui/open-in-lab.test.tsx, e2e/open-in-lab.spec.ts.
- Commits 7944ede, 32ab0bf and 28f6e45 exist on branch worktree-agent-a270e2a0926f7b755.
- STATE.md and ROADMAP.md were not changed.
- ANLZ-01 is not marked complete: the substitution page's button is plan 03-29.

## Measured commits

The plan-head ledger is `9c243d843c2b305ca603dd4eb667e03209dafe66`. Commits from the ledger to HEAD at write time: 3. HEAD at write time: `28f6e45842696a28a8b54b7cff1d68a85d774e8a`.
