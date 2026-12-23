---
phase: 02-aes-and-trace-format-freeze
plan: 09
subsystem: ui
tags: [react, shared-ui, input-panel, ranked-table, reliability-note, replace-dialog, vigenere, lint-boundary]

# Dependency graph
requires:
  - phase: 02-03
    provides: the reliability note wording with the next longer measured length, carried into ReliabilityHint
provides:
  - shared input shell app/ui/input/InputPanel.tsx that takes every Vigenere string and count as a prop
  - shared confirmation dialog app/ui/input/ReplaceDialog.tsx
  - shared ranked candidate table app/ui/attacks/RankedTable.tsx with a copy prop
  - shared reliability note app/ui/attacks/ReliabilityNote.tsx with lead and body passed in
affects: [plan 12 (AES page reuses InputPanel, ReplaceDialog, RankedTable and ReliabilityNote), Vigenere page]

# Actuals (#2632), chars/4 over the full contents of the files changed
actuals:
  tokens: 18381
  tasks: 3
  commits: 2
plan_head_before: 89b1b76eb3956d692ecb272583b5851dfeec39f8
plan_head_after: f8376421b3436f6245798cda215924f4997a761e

# Tech tracking
tech-stack:
  added: []
  patterns:
    - shared components take algorithm wording as props (copy object or plain strings), so app/ui never imports from app/algorithms
    - a reliability note splits into a shared shell (lead, body) and an algorithm builder that writes the words

key-files:
  created:
    - app/ui/input/ReplaceDialog.tsx
    - app/ui/attacks/ReliabilityNote.tsx
  moved:
    - app/ui/input/InputPanel.tsx (from app/algorithms/vigenere/ui/InputPanel.tsx)
    - app/ui/input/input.css (from app/algorithms/vigenere/ui/input.css)
    - app/ui/attacks/RankedTable.tsx (from app/algorithms/vigenere/ui/RankedTable.tsx)
  modified:
    - app/algorithms/vigenere/page.tsx
    - app/algorithms/vigenere/ui/ReliabilityHint.tsx
    - tests/ui/input-panel.test.tsx
    - tests/ui/reliability-ranked.test.tsx

key-decisions:
  - "The shell receives the key message, the key and analysed letter counts, the limit message and the example source note as props. The Vigenere page computes them with the same helpers as before."
  - "The example source note is passed as a ReactNode, not a string, so the 'Read the source' link stays in the note."
  - "The Replace input dialog copy is a constant in the shared shell and goes into ReplaceDialog as props. It does not name an algorithm."
  - "The ranked table copy (column heading, matched label, no-match sentence) is a RankedTableCopy object passed by the caller."

patterns-established:
  - "Shared ui under app/ui/input and app/ui/attacks takes algorithm words as props. The lint zone for app/ui stays clean."

requirements-completed: [PAGE-05]

# Metrics
duration: not timed
completed: 2026-12-23
status: complete
---

# Phase 02 Plan 09: Shared Vigenere input and attack UI Summary

**The Vigenere input shell, Replace input dialog, ranked table and reliability note now live in shared ui folders with their wording passed in, so app/ui no longer imports from app/algorithms, and the Vigenere page renders the same text.**

## Performance

- **Duration:** not timed
- **Tasks:** 3 (executed as 2 commits, see Deviations)
- **Files changed:** 9 at HEAD (3 moved, 2 new, 4 modified)

## Accomplishments

- Moved the input shell and its stylesheet to `app/ui/input/`. The shell imports nothing from the Vigenere folders.
- Split the Replace input confirmation into `ReplaceDialog`, with its copy passed in.
- Moved `RankedTable` to `app/ui/attacks/`. Its column heading, matched label and no-match sentence come in through a `copy` prop.
- Added `ReliabilityNote` to `app/ui/attacks/`. The Vigenere `ReliabilityHint` keeps its path and props and builds the lead and body from the Vigenere measurements, including the next longer measured length wording from plan 03.
- The Vigenere page, input tests, ranked table tests and reliability tests pass unchanged in assertions. Only import paths and the new props changed.

## Moved and new components: final path and props

### InputPanel (moved, `app/ui/input/InputPanel.tsx`)

Exports: `InputPanel`, `InputPanelProps`, `ExampleOption`, `InputMode`.

| Prop | Type | Notes |
|------|------|-------|
| `mode` | `InputMode` (`"encrypt" \| "decrypt"`) | Renamed from `Mode` |
| `onModeChange` | `(mode: InputMode) => void` | |
| `text` | `string` | |
| `onTextChange` | `(text: string) => void` | |
| `keyRaw` | `string` | |
| `onKeyChange` | `(keyRaw: string) => void` | |
| `keyMessage` | `string \| null` | Replaces `keyCheck` and `lastValidKey` |
| `keyLetterCount` | `number` | Replaces the computed count |
| `analysedLetters` | `number` | Replaces the computed count |
| `limitMessage` | `string \| null` | Replaces the computed text-limit message |
| `examples` | `readonly ExampleOption[]` | `ExampleOption` is `{ id: string; label: string }` |
| `selectedExampleId` | `string` | |
| `exampleSourceNote` | `ReactNode \| null` | Replaces `exampleSource`. Null hides the note |
| `onSelectExample` | `(id: string) => void` | |
| `differsFromExample` | `boolean` | |
| `onConfirmReset` | `() => void` | |
| `resetOpen` | `boolean` | |
| `setResetOpen` | `(open: boolean) => void` | |
| `acceptedUnverified` | `boolean` | |

### ReplaceDialog (new, `app/ui/input/ReplaceDialog.tsx`)

Exports: `ReplaceDialog`, `ReplaceDialogProps`.

| Prop | Type |
|------|------|
| `open` | `boolean` |
| `title` | `string` |
| `body` | `string` |
| `confirmLabel` | `string` |
| `cancelLabel` | `string` |
| `onConfirm` | `() => void` |
| `onCancel` | `() => void`, runs when the dialog closes without confirmation |

### input.css (moved, `app/ui/input/input.css`)

Content unchanged (git rename, 0 lines changed). Imported by `InputPanel`.

### RankedTable (moved, `app/ui/attacks/RankedTable.tsx`)

Exports: `RankedTable`, `RankedCandidate`, `RankedTableCopy`.

| Prop | Type |
|------|------|
| `candidates` | `readonly RankedCandidate[]` |
| `matchedRank` | `number \| null` |
| `closestRank` | `number \| null` |
| `closestCorrect` | `number \| null` |
| `keyLength` | `number` |
| `onUseKey` | `(key: string) => void` |
| `copy` | `RankedTableCopy` (new) |

`RankedTableCopy` is `{ keyColumn: string; matchedLabel: string; noMatchText: (closestRank: number, closestCorrect: number, keyLength: number) => string }`.

The Vigenere page passes `keyColumn: "Key candidate"`, `matchedLabel: "Matches the key you used"` and a `noMatchText` that builds the same sentence as before.

### ReliabilityNote (new, `app/ui/attacks/ReliabilityNote.tsx`)

Exports: `ReliabilityNote`. Props: `lead: string` (the full stop is added by the component), `body: string`. Renders the same `role="note"` markup, info icon and bold lead as the old hint.

### ReliabilityHint (kept in place, `app/algorithms/vigenere/ui/ReliabilityHint.tsx`)

Exports unchanged: `ReliabilityLimits`, `ReliabilityHint`. Props unchanged: `reliability`, `letterCount`, `limits`. It now renders `ReliabilityNote` with the lead and body it builds.

## Deleted old paths

These paths no longer exist. Each was moved with `git mv`, so history follows the file. No duplicate copies remain. `grep` for the three old paths in `app` and `tests` returns nothing.

- `app/algorithms/vigenere/ui/InputPanel.tsx` (now `app/ui/input/InputPanel.tsx`)
- `app/algorithms/vigenere/ui/input.css` (now `app/ui/input/input.css`)
- `app/algorithms/vigenere/ui/RankedTable.tsx` (now `app/ui/attacks/RankedTable.tsx`)

## Task Commits

1. **Tasks 1 and 2, shell and table move:** `6997832` feat(02-09): move input shell and ranked table to shared ui
2. **Task 2, reliability note split:** `f837642` feat(02-09): share the reliability note, keep Vigenere wording

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Example source note needs to be a node, not a string**
- **Found during:** Task 1
- **Issue:** The plan typed `exampleSourceNote` as `string \| null`. The current source line contains a "Read the source" link, so a string would drop the link and change the visible text.
- **Fix:** The prop is `ReactNode \| null`. The Vigenere page builds the node with `exampleSourceLine(source)` at module scope. The DOM text and the link are the same as before.
- **Files modified:** `app/ui/input/InputPanel.tsx`, `app/algorithms/vigenere/page.tsx`
- **Commit:** `6997832`

**2. [Rule 2 - Missing critical] `lastValidKey` prop removed from the shell**
- **Found during:** Task 1
- **Issue:** The plan replaced `keyCheck` but kept the other props. `lastValidKey` was used only to compute the key message and the key letter count, which the page now computes. Keeping it would leave an unused prop.
- **Fix:** Removed from `InputPanelProps`. The page passes `keyMessage` and `keyLetterCount` instead.
- **Commit:** `6997832`

### Plan-directed adjustments

**3. Commit layout.** Tasks 1 and 2 share `app/algorithms/vigenere/page.tsx` and `tests/ui/reliability-ranked.test.tsx`. The first commit therefore carries the `RankedTable` move with the page wiring and the reliability test import. The second commit carries `ReliabilityNote` and the `ReliabilityHint` rewrite. Tests were run on the final tree (see Test results). They were not run separately at the first commit.

**4. Shell copy.** The Replace input dialog wording is a constant in `InputPanel.tsx` (`REPLACE_COPY`) and goes into `ReplaceDialog` as props. The wording names no algorithm. The brief allowed the copy to be passed in. It is generic, so keeping the constant in the shell was the simpler choice.

**5. Dialog close path.** `ReplaceDialog` calls `onCancel` when the dialog closes without confirmation (Keep my input, Escape or backdrop). The old inline dialog called `setResetOpen(open)`. The effect is the same: the dialog closes and the input stays.

No auth gates. No architectural changes.

## Open items for later plans

- `RankedTable` still contains two notes that describe the attack's ranking (the gap between rank 1 and rank 2, and the average log-probability and ciphertext-only sentences). They are not parameterised. Plan 12 (AES) does not need them as they stand. If AES reuses the table, these lines need the same copy-prop treatment.
- The ranked table's `Top` label and `Use this key` button are not parameterised either. They are generic wording, so they stay.

## Test results

Baseline, recorded on the unchanged tree before the first edit (`89b1b76`):
- ui project: 114 passed (13 files)
- engine project: 276 passed (18 files)

After the plan (final tree, `f837642`):
- `npx vitest run --project ui`: **114 passed (13 files)**, exit 0
- `npx vitest run --project engine`: **276 passed (18 files)**, exit 0
- Targeted run of `tests/ui/input-panel.test.tsx`, `tests/ui/reliability-ranked.test.tsx` and `tests/ui/page.test.tsx`: 54 passed, exit 0
- `npm run typecheck` (tsconfig.json and tsconfig.engine.json): exit 0
- `npm run lint` (app, tests, scripts, e2e): exit 0. It reports 11 warnings, none in a file changed by this plan. They are in `app/algorithms/vigenere/leak/ColumnHistograms.tsx`, `app/routes/cipher.tsx`, `app/ui/attacks/AttackRunner.tsx`, `app/ui/ThemeSwitch.tsx`, `app/ui/views/StateGrid.tsx` and `tests/engine/harness.test.ts`. These warnings predate this plan.
- `npx oxlint --type-aware --config .oxlintrc.json app`: exit 0, the shared-ui lint zone passes
- `npx prettier --check` on every changed file: passes
- `grep -rln vigenere app/ui`: no matches. No file under `app/ui` names the Vigenere folder or imports from `app/algorithms`.
- Scan of changed files for em dashes, en dashes and home paths: none

## Self-Check

- Created files found: all 9 source and test files, and this SUMMARY.
- Commits found in history: `6997832`, `f837642`.
- Old paths gone: `app/algorithms/vigenere/ui/InputPanel.tsx`, `input.css`, `RankedTable.tsx`.
- No co-author or other attribution line in either commit.

## Self-Check: PASSED
