---
phase: 04-remaining-classical-ciphers
plan: 01
subsystem: engine
tags: [autokey, polyalphabetic, trace, share-codec, cipher-pages]

# Dependency graph
requires:
  - phase: 03-monoalphabetic-ciphers-and-analysis-lab
    provides: trace envelope (tape panes, links, traceViolations), share codec v1, CIPHER_PAGES registry, affine trace and listing pattern
provides:
  - Autokey engine: primer check (1 to 12 letters), key stream, encrypt and decrypt
  - Autokey listing (ids init-primer, primer-part, from-text, shift, emit) and encrypt trace that passes traceViolations
  - Six share picklist values (autokey, enigma, playfair, hill, rail, columnar) and their CIPHER_PAGES entries
affects: [Autokey page plan, Enigma, Playfair, Hill, rail fence and columnar pages, lab identification]

# Actuals (#2632), same chars/4 scale as the plan estimate
actuals:
  tokens: 10055
  tasks: 3
  commits: 3
  plan_head_before: 6e1699283bba2511e66ef7cea8c8eeeaf4cac0c3
  plan_head_after: b21be0e46fcfa57aa249fd8f092f7c00ff5dccc5

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Autokey key stream drawn in as the trace goes: the key tape uses filled, and each derived key letter links to the plaintext letter that gave it"
    - "Primer refusal: checkPrimer returns a reason and message; encrypt, decrypt and the trace throw AutokeyPrimerError and produce no output"

key-files:
  created:
    - app/engine/autokey.ts
    - app/algorithms/autokey/listing.ts
    - app/algorithms/autokey/trace.ts
    - tests/engine/autokey.test.ts
    - tests/engine/autokey-trace.test.ts
    - tests/engine/share/classical-codec.test.ts
  modified:
    - app/share/codec.ts
    - app/share/cipherPages.ts
    - tests/engine/share/lab-handoff.test.ts
    - tests/ui/wrong-cipher-banner.test.tsx

key-decisions:
  - "Autokey input is normalised with lettersOf from app/engine/vigenere.ts, the existing letter normaliser. app/engine/format.ts is the byte codec and has no letter helper."
  - "A primer with any character other than an ASCII letter is refused, not cleaned. Letters are folded to capitals. The refusal copy is the UI-SPEC copy."
  - "Text is reduced to its ASCII letters before encryption, so the plaintext tape shows letters only. The page must say so."
  - "The trace caps the text at PLAYER_CHAR_LIMIT letters, as the affine trace does. The engine itself is linear and adds no cap."
  - "The six new picklist values are appended after the Phase 3 values. The payload schema and the v1 prefix are unchanged, so Phase 3 links decode, and a fixed Phase 3 link is tested byte for byte."
  - "The Autokey route entries in CIPHER_PAGES point at pages not yet built. The catalogue is unchanged, so those routes stay planned until each page plan runs."

patterns-established:
  - "Engine and trace for a polyalphabetic cipher return the same letters as the engine, and the trace throws if they diverge"
  - "Share picklist additions update CIPHER_PAGES in the same commit series, so the Record type keeps every value covered"

requirements-completed: [POLY-02, POLY-03, TRAN-01, TRAN-02, TRAN-03, TRAN-04]  # IDs copied from the plan. Only the engine, codec and registry parts are done here; the page-level parts of these requirements stay open for the Autokey page and the transposition plans.

# Metrics
duration: 5min
completed: 2026-12-28
status: complete
---

# Phase 4: Remaining Classical Ciphers, Plan 01 Summary

**Autokey encrypt and decrypt pass the QUEENLY vector both ways, the encrypt trace passes traceViolations, and the share codec and page registry cover all twelve share values.**

## Performance

- **Duration:** about 5 min
- **Started:** 2026-12-28T11:23:58Z
- **Completed:** 2026-12-28 (about 11:29 UTC)
- **Tasks:** 3 of 3
- **Files modified:** 10 (6 created, 4 modified)

## Accomplishments

- Autokey engine in pure TypeScript: `checkPrimer`, `autokeyKeyStream`, `autokeyEncrypt`, `autokeyDecrypt`, and the typed `AutokeyPrimerError`. ATTACKATDAWN with primer QUEENLY gives QNXEPVYTWTWP, and decryption gives ATTACKATDAWN.
- Primer rules: 1 to 12 letters accepted, 0 and 13 refused with the UI-SPEC copy and no output, digits and symbols refused rather than dropped. A text shorter than the primer uses only the first primer letters.
- Autokey listing with the UI-SPEC step ids, and an encrypt trace on the frozen tape pane kind. It has one link per key letter after the primer, to the plaintext letter that produced it, and passes `traceViolations` with an empty list.
- Six share picklist values appended after the Phase 3 values. The codec prefix, length caps and payload schema are unchanged. A fixed Phase 3 link still decodes to the same bytes.
- `CIPHER_PAGES` has twelve entries with the catalogue names and `/ciphers/` routes. The catalogue file itself is untouched.

## Task Commits

Each task was committed atomically:

1. **Task 1: Autokey engine, listing and encrypt trace (tracer)** - `8458b54` (feat)
2. **Task 2: Six share codec values** - `95e8000` (feat)
3. **Task 3: CIPHER_PAGES entries and the lab handoff count** - `b21be0e` (feat), with the banner test fix described below

Plan metadata: this SUMMARY is committed as the final commit of this plan. The orchestrator owns STATE.md and ROADMAP.md.

## Files Created/Modified

- `app/engine/autokey.ts` - primer check, key stream, encrypt and decrypt (pure TypeScript, no DOM)
- `app/algorithms/autokey/listing.ts` - encrypt pseudocode with the UI-SPEC ids
- `app/algorithms/autokey/trace.ts` - encrypt trace: plaintext tape, key stream tape with `filled`, ciphertext tape, links per derived key letter
- `app/share/codec.ts` - six values appended to `SHARE_ALGORITHMS` (only the list changed)
- `app/share/cipherPages.ts` - six `CIPHER_PAGES` entries
- `tests/engine/autokey.test.ts` - vectors both ways, primer refusals, short text, round trips
- `tests/engine/autokey-trace.test.ts` - traceViolations, link count and targets, empty and short text, primer refusal, player cap
- `tests/engine/share/classical-codec.test.ts` - six round trips, Enigma k field, unknown algorithm, too-long encode and decode, v1 prefix and no query string, fixed Phase 3 link
- `tests/engine/share/lab-handoff.test.ts` - count 12, keys match the picklist, routes under `/ciphers/`
- `tests/ui/wrong-cipher-banner.test.tsx` - the page map is typed over the six pages that exist (see Deviations)

## Decisions Made

- Letter normalisation uses `lettersOf` from `app/engine/vigenere.ts`. The plan named `app/engine/format.ts`, which is the byte codec and has no letter helper. No second normaliser was written.
- The engine returns the refusal reason (`empty`, `length`, `not-letters`) together with the UI-SPEC message, and the throwing paths carry the same reason and message.
- The key stream is drawn in with the `filled` field of the tape pane, so later key letters appear at the step that uses them. This matches the frozen format without a new pane kind.
- Non-letters are removed before encryption, as the UI-SPEC input rule says. The plaintext tape therefore shows letters only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Letter normaliser location**
- **Found during:** Task 1
- **Issue:** The plan says to reuse a letter helper in `app/engine/format.ts`. That file holds only the AES byte codec.
- **Fix:** Used `lettersOf` from `app/engine/vigenere.ts`, the existing ASCII letter normaliser. Nothing new was written for this.
- **Files modified:** `app/engine/autokey.ts`
- **Verification:** The Autokey tests fold lower case, drop punctuation, and pass the vector.
- **Committed in:** `8458b54`

**2. [Rule 3 - Blocking] Wrong-cipher banner test broke the typecheck**
- **Found during:** Task 3
- **Issue:** `tests/ui/wrong-cipher-banner.test.tsx` typed a `Record<ShareAlgorithm, ComponentType>` over the page stubs. The picklist now has twelve values, so `npm run typecheck` failed. This file was not in the plan's file list.
- **Fix:** The map is typed over the six pages that exist (`LivePage`). The 30 ordered pairs are unchanged. The Phase 4 pages join the map when they are built.
- **Files modified:** `tests/ui/wrong-cipher-banner.test.tsx`
- **Verification:** `npm run typecheck` exits 0. The banner test passes 31 of 31 under the ui project.
- **Committed in:** `b21be0e`

**3. [Rule 2 - Missing critical] Primer length limit in the engine path**
- **Found during:** Task 1
- **Issue:** The threat register (T-04-03) asks for the engine input to be limited by `PLAYER_CHAR_LIMIT`. The engine itself is linear, so a cap there would silently truncate output.
- **Fix:** The cap is applied in the trace, as the affine trace does. The engine refuses a primer outside 1 to 12 letters, which is the primer limit T-04-03 names.
- **Files modified:** `app/algorithms/autokey/trace.ts`
- **Verification:** A test checks that a 450-letter text gives 401 steps (400 letters plus the start) and no violations.
- **Committed in:** `8458b54`

**Total deviations:** 3 (2 blocking, 1 missing critical). No scope creep.

## Issues Encountered

- After Task 2 (`95e8000`), `npm run typecheck` failed until Task 3 added the `CIPHER_PAGES` entries. The intermediate commit is therefore not typecheck-clean. The final commit `b21be0e` is clean. This is the planned task order.
- The plan's "Every key of SHARE_ALGORITHMS has an entry" is enforced by the typed `Record`, as it should be. The banner test deviation above follows from it.

## Verification

Exit codes from the commands run in the worktree after the last commit:

| Command | Exit | Result |
|---------|------|--------|
| `npm ci --prefer-offline` | 0 | installed, no packages changed |
| `npm run typegen` | 0 | |
| `npx vitest run --project engine tests/engine/autokey.test.ts tests/engine/autokey-trace.test.ts` | 0 | 22 tests pass |
| `npx vitest run --project engine tests/engine/share/classical-codec.test.ts tests/engine/share/monoalphabetic-share.test.ts` | 0 | 14 tests pass |
| `npx vitest run --project engine tests/engine/share/lab-handoff.test.ts` | 0 | 12 tests pass |
| `npm run typecheck` | 0 | after the banner fix (it was 1 before) |
| Plan verification block (the four engine files above) | 0 | 43 tests pass |
| `git diff` on `app/catalogue/catalogue.json` | 0 | empty |
| `npx vitest run --project engine` (whole project) | 0 | 75 files, 1149 tests pass |
| `npm run lint` | 0 | warnings only, all in files this plan did not touch |
| `npm run format:check` | 0 | |
| `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/wrong-cipher-banner.test.tsx` | 0 | 31 tests pass |

Checks on the committed diff: no em dashes or en dashes in the changed files, no attribution lines in the commit messages, and `git diff -U0 app/share/codec.ts` shows added lines only inside the picklist.

## Known Stubs

- `app/share/cipherPages.ts`: the six new entries point at `/ciphers/autokey`, `/ciphers/enigma`, `/ciphers/playfair`, `/ciphers/hill`, `/ciphers/rail-fence` and `/ciphers/columnar-transposition`. No page exists at those routes yet. This is intended by the plan, because the catalogue keeps them unavailable until each page plan runs.

## Self-Check: PASSED

- All seven files named in the plan's Files list and the new SUMMARY exist on disk.
- Commits `8458b54`, `95e8000` and `b21be0e` are ancestors of HEAD.
- The SUMMARY holds no em dashes or en dashes.
