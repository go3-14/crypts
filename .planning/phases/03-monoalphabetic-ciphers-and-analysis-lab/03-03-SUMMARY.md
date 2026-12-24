---
phase: 03-monoalphabetic-ciphers-and-analysis-lab
plan: 03
subsystem: share
tags: [share-codec, fragment, validation, router-state, untrusted-input, valibot]

# Dependency graph
requires:
  - phase: 02-vigenere-and-aes-share
    provides: version 1 fragment codec (encodeShare, decodeShare) and the Vigenere and AES share payloads
provides:
  - Version 1 share codec accepts the algorithm values caesar, atbash, affine and subst, additively
  - One shared map from each share algorithm value to its page name, slug and route
  - parseLabHandoff, a validator for the lab hand-off router state
affects: [03-11, 03-15, 03-16, 03-18, 03-29, 03-32]

# Actuals (#2632), chars/4 over the realized diff (+ and - lines), not a harness token count
actuals:
  tokens: 2243
  tasks: 3
  commits: 3

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Share algorithm values are one exported constant (SHARE_ALGORITHMS) that the picklist and the page map both read"
    - "Router state is parsed with a valibot schema and refused without throwing, before any use"

key-files:
  created:
    - app/share/cipherPages.ts
    - app/share/routerState.ts
    - tests/engine/share/monoalphabetic-share.test.ts
    - tests/engine/share/lab-handoff.test.ts
  modified:
    - app/share/codec.ts

key-decisions:
  - "The algorithm picklist is widened additively; schema version stays 1, so published aes and vig links decode unchanged"
  - "SHARE_ALGORITHMS is exported from codec.ts and used by both the picklist and the CIPHER_PAGES key type, so the two lists cannot drift"
  - "Route paths follow the catalogue slugs, because app/routes.ts serves every page as /ciphers/:slug: /ciphers/vigenere, /ciphers/caesar, /ciphers/atbash, /ciphers/affine, /ciphers/substitution, and /ciphers/aes for AES"
  - "The Vigenere page maps to the slug vigenere, while its share value stays vig"
  - "parseLabHandoff accepts an empty text (valid input), refuses arrays, non-objects, non-string text and text over 4000 characters, and never throws"
  - "The Atbash k value (reversed alphabet) is tested as a round-trip value. The codec only length-checks k, so plan 03-16 applies the value"

patterns-established:
  - "Pattern 1: a new share algorithm is one entry in SHARE_ALGORITHMS plus one entry in CIPHER_PAGES; the compiler then requires both"
  - "Pattern 2: untrusted router state is checked with type and length before use, and the validator stays free of window, history and location"

requirements-completed: []

coverage:
  - id: D1
    description: "Version 1 share codec accepts caesar, atbash, affine and subst with f set to text, refuses unknown values and keeps the 2000 character cap"
    verification:
      - kind: unit
        ref: "tests/engine/share/monoalphabetic-share.test.ts#monoalphabetic share payloads"
        status: pass
    human_judgment: false
  - id: D2
    description: "Existing Vigenere and AES share payloads still encode and decode unchanged"
    verification:
      - kind: unit
        ref: "tests/engine/share/monoalphabetic-share.test.ts#still decodes the existing Vigenere and AES payloads unchanged"
        status: pass
      - kind: unit
        ref: "tests/engine/aes/share-state.test.ts"
        status: pass
      - kind: unit
        ref: "tests/engine/share/vigenere-share.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "CIPHER_PAGES maps the six share algorithm values to name, slug and route"
    verification:
      - kind: unit
        ref: "tests/engine/share/lab-handoff.test.ts#CIPHER_PAGES"
        status: pass
    human_judgment: false
  - id: D4
    description: "parseLabHandoff refuses malformed or over-long router state and accepts valid text, including empty"
    verification:
      - kind: unit
        ref: "tests/engine/share/lab-handoff.test.ts#parseLabHandoff"
        status: pass
    human_judgment: false

# Metrics
duration: 5min (approximate; the plan start time was not captured, so this is from the commit timestamps)
completed: 2026-12-24
status: complete
---

# Phase 03 Plan 03: Share codec widening, cipher page map and lab hand-off validator Summary

**Version 1 share links now carry caesar, atbash, affine and subst values, with one shared page map and a length-checked lab hand-off validator**

## Performance

- **Duration:** about 5 min (approximate, from commit timestamps)
- **Started:** not captured
- **Completed:** 2026-12-24
- **Tasks:** 3 of 3
- **Files modified:** 5 (4 created, 1 modified)

## Accomplishments

- The share codec accepts the four classical algorithm values without a schema version change, so published Vigenere and AES links still decode.
- The 2000 character cap on the input and key fields still binds for the new values, and unknown algorithm values are refused.
- `CIPHER_PAGES` gives the wrong-cipher banner one map from algorithm value to name, slug and route for all six pages.
- `parseLabHandoff` refuses malformed router state before any use, with a 4000 character limit on the text.

## Task Commits

Each task was committed atomically:

1. **Task 1: failing caesar round-trip test (red)** - `c69aa91` (test)
2. **Task 2: widen the algorithm picklist and keep existing links decoding (green)** - `c1890af` (feat)
3. **Task 3: cipher page map and lab hand-off validator** - `cdc9bc8` (feat)

**Plan metadata:** recorded in the SUMMARY commit that follows this file (docs: complete plan 03-03).

## Files Created/Modified

- `app/share/codec.ts` - Adds the exported SHARE_ALGORITHMS constant and widens the algorithm picklist to aes, vig, caesar, atbash, affine, subst. Schema version, field caps and the rest are unchanged.
- `app/share/cipherPages.ts` - New. CIPHER_PAGES (name, slug, route for six pages) and the ShareAlgorithm and CipherPage types.
- `app/share/routerState.ts` - New. parseLabHandoff, a valibot check that never throws and never touches window, history or location.
- `tests/engine/share/monoalphabetic-share.test.ts` - New. Caesar round trip (the red test), atbash, affine and subst round trips, refusal of des, the 2000 character cap, and Vigenere and AES payloads still decoding.
- `tests/engine/share/lab-handoff.test.ts` - New. Validator cases (valid, empty, 4000 and 4001 characters, number text, null, missing text, string, array, undefined) and the six-key CIPHER_PAGES map.

## Decisions Made

- The picklist change is additive only. Version 1 stays, so no existing link changes meaning.
- SHARE_ALGORITHMS is the single source for the picklist and for the CIPHER_PAGES key type. Adding an algorithm later fails the typecheck until its page entry exists.
- The validator uses `v.object` (extra keys are ignored) and refuses arrays explicitly. The text limit is 4000 UTF-16 code units, which is the valibot `maxLength` measure.
- An empty hand-off text is valid input, so the lab can tell an empty text from a missing one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Exported SHARE_ALGORITHMS from codec.ts**
- **Found during:** Task 2 (picklist widening)
- **Issue:** The plan lists the picklist as a literal change, but CIPHER_PAGES (Task 3) also needs the six values. Two separate literal lists could drift apart and make a wrong-cipher banner point at a missing page.
- **Fix:** Moved the six values into an exported `as const` array in codec.ts. The picklist reads it, and CIPHER_PAGES is typed by it.
- **Files modified:** app/share/codec.ts, app/share/cipherPages.ts
- **Verification:** `npm run typecheck` exit 0. The CIPHER_PAGES key test compares its keys with SHARE_ALGORITHMS.
- **Committed in:** c1890af (Task 2 commit)

**2. [Formatting] Prettier applied to the five changed files**
- **Found during:** Final checks
- **Issue:** `npm run format:check` flagged app/share/routerState.ts.
- **Fix:** `npx prettier --write` on the five files this plan changed. The only content effect was line wrapping. The comment was reworded to remove the word "history" (see Issues Encountered).
- **Files modified:** app/share/routerState.ts (and the other four plan files, which already matched)
- **Verification:** `npm run format:check` exit 0.
- **Committed in:** cdc9bc8 (Task 3 commit)

---

**Total deviations:** 2 (1 missing-critical, 1 formatting)
**Impact on plan:** Both are small and stay inside the plan's files. No scope creep. The map test lives in lab-handoff.test.ts, which the plan listed for the validator, so no extra test file was added.

## Issues Encountered

- The first version of the routerState.ts comment used the word "history". The acceptance criterion says the module must not reference window, history or location, so the comment was reworded. A grep shows no such reference now.
- The lint run reports existing warnings in app/share/useFragmentState.ts, app/share/CopyLink.tsx, app/algorithms/aes/page.tsx, app/algorithms/vigenere/page.tsx and app/algorithms/vigenere/leak/ColumnHistograms.tsx. These files are not touched by this plan. `npm run lint` exits 0.

## Checks Run

| Check | Command | Exit | Result |
|-------|---------|------|--------|
| Worktree branch verify | wtcheck.sh against bc254bb | 0 | worktree check ok |
| Red step, caesar test | `npx vitest run --project engine tests/engine/share/monoalphabetic-share.test.ts` | 1 | expected red: encodeShare refused caesar |
| Red step, hand-off test | `npx vitest run --project engine tests/engine/share/lab-handoff.test.ts` | 1 | expected red: cipherPages module not found |
| Widened share tests plus existing AES and Vigenere | `npx vitest run --project engine tests/engine/share/monoalphabetic-share.test.ts tests/engine/aes/share-state.test.ts tests/engine/share/vigenere-share.test.ts` | 0 | 3 files, 19 tests passed |
| Hand-off and page map | `npx vitest run --project engine tests/engine/share/lab-handoff.test.ts` | 0 | 10 tests passed |
| All share tests | `npx vitest run --project engine tests/engine/share` | 0 | 5 files, 55 tests passed |
| Whole engine project | `npx vitest run --project engine` | 0 | 42 files, 726 tests passed |
| Type generation | `npm run typegen` | 0 | ok |
| Typecheck (app and engine) | `npm run typecheck` | 0 | ok |
| Lint | `npm run lint` | 0 | exit 0, existing warnings only (see Issues) |
| Format | `npm run format:check` | 0 | after prettier on the plan's five files |

Setup: `npm ci --prefer-offline` exit 0, "found 0 vulnerabilities". No package was added, removed or upgraded, and package.json is unchanged.

## Not Run

- The UI project and the Playwright end-to-end suite were not run. The plan's verification names only the engine project, and the change is to the engine-side codec and helpers. tests/ui/page.test.tsx renders /ciphers/caesar, which belongs to a later plan's page work, so that test was not checked here.
- The production build was not run.

## Requirements

- MONO-01, MONO-02, MONO-03, MONO-04 and ANLZ-01 are listed in the plan frontmatter. This plan delivers only the share groundwork for them, so none is marked complete here. `requirements-completed` is empty, and `requirements mark-complete` was not run. The orchestrator should decide when the sibling plans finish.

## State Files

- STATE.md and ROADMAP.md were not edited, as the orchestrator instructed.

## Known Stubs

None.

## Threat Flags

None. The only new trust boundary is router state into parseLabHandoff, which is in the plan's threat model (T-03-06) and is covered by the length and type tests. The codec widening stays inside the existing T-03-04 mitigations (length cap before inflate, valibot schema, picklist).

## Next Phase Readiness

- Plans 03-11, 03-15, 03-16 and 03-29 can build Copy link payloads with the four new algorithm values.
- Plan 03-18 can use parseLabHandoff for the lab hand-off read.
- Plan 03-32 needs the end-to-end check that the lab hand-off text never reaches the address.

---
*Phase: 03-monoalphabetic-ciphers-and-analysis-lab*
*Completed: 2026-12-24*

## Self-Check: PASSED

Checked after writing this file, before the commit.
- All six created or modified files exist on disk.
- Commits c69aa91, c1890af and cdc9bc8 are ancestors of HEAD.
- The two new share modules contain no window, history or location reference.
