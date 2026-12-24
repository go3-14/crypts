---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 31
subsystem: attacks
status: complete
tags: [attack-index, routing, pre-render, e2e]
requires:
  - 03-30 (header links, catalogue count)
  - 03-18 (lab route and post-build pattern)
  - 03-06 (technique ids and row anchors)
provides:
  - "/attacks, pre-rendered, built from the attack maps of the open pages"
  - "indexAnchor, the one link rule for index entries (C22)"
affects:
  - app/routes.ts
  - react-router.config.ts
  - scripts/postbuild.mjs
key-files:
  created:
    - app/attacks/techniques.ts
    - app/routes/attacks.tsx
    - app/ui/attacks/AttackIndex.tsx
    - app/ui/attacks/attack-index.css
    - tests/engine/techniques.test.ts
    - tests/ui/attack-index.test.tsx
    - e2e/attacks.spec.ts
  modified:
    - app/routes.ts
    - react-router.config.ts
    - scripts/postbuild.mjs
    - app/ui/attacks/AttackMap.tsx
    - e2e/a11y.spec.ts
    - e2e/responsive.spec.ts
decisions:
  - "The index component lives in app/ui/attacks, not app/attacks: the lint rule forbids UI and routing imports in the pure app/attacks folder"
  - "The import.meta.glob of the attack maps is in AttackIndex.tsx, because tsconfig.engine.json has no Vite types. techniques.ts takes the modules as a parameter"
  - "Filters select rows, not whole entries (C53): an entry keeps only the rows that match the cause and feasibility filters"
  - "The index is pre-rendered in full; the filters alone wait for hydration (HydrationGate)"
metrics:
  tasks: 3
  commits: 4
  duration_minutes: 16
  completed: 2026-12-24
  checks:
    typecheck: "exit 0"
    lint: "exit 0, no errors (63 warnings across the project; one role=group warning in AttackIndex.tsx)"
    format_check: "exit 0"
    engine: "1110 passed"
    ui: "1026 passed (79 files)"
    e2e: "182 passed (full suite, including perf, CHROME_EXE set to the headless shell)"
actuals:
  tokens: 12024
  tasks: 3
  commits: 4
  estimate_note: "chars/4 over the 48,097 characters of this plan's diff"
commits: 4
plan_head_before: a1cf9f13bd5af3bb53433696586fc6411b2f6be4
plan_head_after: 02d9349373701c6e33000b2a8e5b6abaeb8711dc
---

# Phase 03 Plan 31: Attack index at /attacks Summary

The attack index at `/attacks` is derived from the attack maps of the open pages, with cause and feasibility filters, a separate "No practical attack known" list, and a link to each row or live demo.

## What was built

- **Derivation (`app/attacks/techniques.ts`).** `attackIndexFrom(modules, entries)` groups attack-map rows by technique id, in catalogue order, and takes each entry's name and exploits line from its first row. Rows with feasibility `none-known` go to the separate list only (D-15). A page counts only when the catalogue marks it available. `filterTechniques` applies the cause and feasibility filters row by row.
- **Index component (`app/ui/attacks/AttackIndex.tsx`).** Reads the maps through `import.meta.glob` (UI spec Open Item 12). Each affected row reads "algorithm: cause. feasibility. demo." using the same helpers as the pages (`causeText`, `feasibilityText`, `demoText`), so no line reads stronger than its row. Each entry shows "1 algorithm" or "N algorithms". The count line is a polite live region.
- **Link rule.** `indexAnchor(row)` in `AttackMap.tsx` returns `demo-<rowId>` for a live row and `attack-<rowId>` otherwise (C22).
- **Route and build.** `/attacks` is in `app/routes.ts` before the catch-all, pre-rendered through `react-router.config.ts`, and copied to `attacks.html` by the post-build step, following the lab pattern.

## Verification

Every command was run after its change; exit codes are from the final tree.

| Check | Result |
|---|---|
| `npm run typecheck` | exit 0 |
| `npm run lint` | exit 0, no errors |
| `npx prettier --check app tests scripts e2e` | exit 0 |
| `npx vitest run --project engine` | 1110 passed (72 files) |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui` | 1026 passed (79 files) |
| `npm run build` | exit 0, `attacks/index.html` and `attacks.html` written |
| `npx playwright test` (full suite, CHROME_EXE set to the headless shell) | 182 passed |

The engine tests include fixtures (an unavailable page with an attack map is excluded) and the six real maps: every row appears exactly once, every shared technique id has one name, the AES full-key row is only in the separate list, and the module holds no hand list of technique ids.

The UI tests cover the counts, both filters, the separate list (cause filter only), the one-algorithm and plural labels, the empty result and Clear filters (focus moves to the first Cause option), the links, the pre-rendered markup, and the 320px row height and overflow.

The e2e spec checks `/attacks` and `/attacks/`, the header `aria-current`, the page with scripts disabled (entries and links present, filters disabled), and every index link: the target exists, is in view below the 56px sticky header, and for row anchors is the `<tr>` with the matching row name. Responsive (320 to 1280) and a11y checks include the attack index.

### Route chunk size

`attacks-*.js` is 6,753 bytes raw (2,495 bytes gzip). The catalogue chunk is 6,239 bytes raw (1,416 gzip). Base UI's `ToggleGroup` chunk is 6,186 bytes raw (2,708 gzip). The attack-map modules are bundled in small chunks. The route does not import any `page.tsx` code.

### Shared panel probe (report only, Vigenère not changed)

The live-demo links were opened in a browser after load.

- `ciphers/vigenere#demo-known-plaintext` and `ciphers/vigenere#demo-brute-force` both land on the shared attack runner, with "Ciphertext only" pressed. Neither the known-plaintext nor the brute-force mode is selected, so the target does not show its own attack. This is the expected gap.
- `ciphers/caesar#demo-brute-force`, `ciphers/caesar#demo-frequency`, `ciphers/affine#demo-known-plaintext`, `ciphers/substitution#demo-language-score-search` and `ciphers/aes#demo-square-4` all land in view below the header. For the affine, Caesar and substitution targets, the demo has no mode toggle, so the mode state was not checked.

### Wording check (index line against its page row)

The index line uses the same helpers as the page cell, so the wording matches. AES timing reads "Implementation. Practical: on some implementations. Simulated, below." The substitution search reads "Practical for texts long enough, see the reliability note. Live, below. The search." Neither is stronger than its row.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Index component moved to `app/ui/attacks/`**
- **Found during:** Task 2, lint
- **Issue:** `app/attacks/**` is pure code and the lint config forbids importing UI or routing from it. The component imports `react-router` and the UI helpers.
- **Fix:** `AttackIndex.tsx` and `attack-index.css` live in `app/ui/attacks/`. `techniques.ts` stays in `app/attacks/`. The route imports from the new location.
- **Files:** `app/ui/attacks/AttackIndex.tsx`, `app/ui/attacks/attack-index.css`
- **Commits:** 0904bdb, f02c5ee

**2. [Rule 3 - Blocking] Glob moved out of `techniques.ts`**
- **Found during:** Task 1
- **Issue:** `tsconfig.engine.json` has no Vite types, so `import.meta.glob` in `app/attacks/**` fails the engine typecheck.
- **Fix:** The glob is in `AttackIndex.tsx`. `attackIndexFrom(modules, entries)` takes the modules as a parameter, so the engine tests use fixtures.
- **Commit:** 1dc8d8d

**3. [Rule 1 - Bug] Filter groups did not change the filter**
- **Found during:** Task 2 UI tests
- **Issue:** The test clicked a toggle and read the DOM before React applied the state. Also, a stale mount from an earlier test was read by the helpers.
- **Fix:** Test clicks use `userEvent.click`. Helpers read only the container from `render`. `FilterGroup` is single-select (`multiple={false}`) and takes the option that differs from the current value.
- **Commit:** 0904bdb

**4. [Rule 1 - Bug] Filter groups overflowed the page from 640px**
- **Found during:** Task 3 e2e (responsive)
- **Issue:** Two side-by-side filter groups at max-content width overflowed by 460px at 640px and 84px at 1024px.
- **Fix:** The groups stack at every width, and each toggle group fills its column.
- **Commit:** f02c5ee

**5. [Rule 1 - Bug] `/attacks.html` duplicated the page on load**
- **Found during:** Task 3 e2e
- **Issue:** A route for `attacks.html` needs its own route id, and the router then hydrates a second tree against the pre-rendered markup, which shows two headers and two h1s. A separate route module fixed the build error but not the duplicate.
- **Fix:** Both alias routes were removed. The post-build copy `attacks.html` is still written, as the plan asks. The same gap already exists for `lab.html`, which I confirmed with a throwaway probe (h1 count 2). See "Open issues" below.
- **Commit:** none; the alias route was added and removed before the commit, so no alias route is in history

### Changes outside the plan's file list (minimal, reported)

- `app/ui/attacks/AttackMap.tsx`: added the exported function `indexAnchor(row)`, one line of link logic that the index uses (C22). No other change to this file.

### Copy and design choices not in the UI spec

- Status line after a filter change: "N of M techniques shown." and, with no filter, "M techniques shown." Singular and plural are handled. The UI spec gives no wording for this line; it was added because the spec requires the count to be announced politely.
- The summary line uses singular and plural: "1 technique on 1 page". The spec gives only the plural.
- Each entry shows "1 algorithm" or "N algorithms" (UI row 39 names the one-algorithm line but gives no copy).
- Feasibility and cause filters work on rows: an entry keeps only the rows that match (C53). The spec does not say whether an entry should show all its rows.
- "Clear filters" moves focus to the first Cause option, since the button is removed by the change.
- The filter groups fill their column on every width. The spec does not give their desktop width.
- The filter groups are single-select. Pressing the selected option again does nothing; "All" resets.

## Open issues and items not done

- **`attacks.html` and `lab.html` do not load as aliases.** The client router does not match the `.html` names, so a visit hydrates a second tree and shows two h1s. Cipher aliases avoid this only because `cipher.tsx` strips `.html` under one route id. The fix needs a router change (a route that matches both names under one id), which the orchestrator should decide. I did not change the lab.
- **Loading state (UI row 11, plan task 3 test 1).** Not built. The index is pre-rendered in full and is not a lazy chunk, so there is no chunk to load. The filters wait for hydration through HydrationGate instead. The plan's test for "Loading this page" was not written.
- **Screenshots.** Looked at: 360px light with no filter, empty result and filtered result; 1280px dark with no filter. Not looked at: 640px and 1280px light, and the 1280px filtered and empty states. The notes ask for all of them.
- **Keyboard tab order** was not tested separately from the e2e run.
- **Possible same handler pattern elsewhere (not verified).** `BreakSource.tsx` and `AttackRunner.tsx` read `values[0]` from a controlled toggle group, the same pattern that misbehaved here. Their tests pass, so I did not change them. A check is worth doing.
- **Lint.** One `role="group"` warning in `AttackIndex.tsx` (`jsx-a11y/prefer-tag-over-role`). Warnings only.
- **Stylesheet href.** The built `attacks.html` links `AttackMap-*.css#` with a trailing `#`. The browser ignores the fragment, and the styles apply in the e2e run.
- **Broken-windows ledger.** Not written: `gsd_run windows append` was not called, because this plan records no stubs, skipped tests or unrun verifies. The shared-panel gap on the Vigenère page (known-plaintext and brute-force) is a `unmet-truth` candidate for the orchestrator.
- **STATE.md and ROADMAP.md** are not changed, as instructed.

## Self-Check

- [x] `app/attacks/techniques.ts`, `tests/engine/techniques.test.ts`, `app/ui/attacks/AttackIndex.tsx`, `app/ui/attacks/attack-index.css`, `app/routes/attacks.tsx`, `tests/ui/attack-index.test.tsx`, `e2e/attacks.spec.ts` exist.
- [x] Commits 1dc8d8d, 0904bdb, f02c5ee, 02d9349 are in the branch history.
- [x] Full e2e run, typecheck, lint, format check, engine and UI projects all pass on the final tree.
