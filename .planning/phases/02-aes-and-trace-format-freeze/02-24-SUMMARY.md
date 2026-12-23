---
phase: 02-aes-and-trace-format-freeze
plan: 24
subsystem: ui
tags: [aes, key-schedule, trace, words-view, round-strip, player, fips-197]
status: complete

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 11
    provides: buildAesKeyTrace with the key/start and key/w{i} step ids, the words pane and the key listing
  - phase: 02-aes-and-trace-format-freeze
    plan: 16
    provides: usePlayerSelector, WordsView and RoundStrip
  - phase: 02-aes-and-trace-format-freeze
    plan: 17
    provides: the AES page wiring that plan 25 mounts the key schedule into
provides:
  - Arithmetic words panes (prev, back, rot, sub, rcon, new) on every generated word step, checked against the engine
  - Round key segments rk0 to rkNr that partition the key trace
  - KeySchedule, the key schedule player with its own store, word picture, grouped words and jump requests
  - RoundStrip edge cues (D-43) and a noun prop; WordsView firstIndex prop
affects: [plan 25 (mounts KeySchedule and holds the jump request), plan 22 (freeze relies on words panes only)]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 19800
  tasks: 3
  commits: 4

# Commit ledger (#3968): measured from git rev-list over the plan base.
commits: 4
plan_head_before: 759b03a273a815958758b600ad8f763df8b84e53
plan_head_after: 91f9155fc910d73c37ad93821080bcbde4f38b17

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Arithmetic panes are one-cell words panes. Each cell links to cells of the previous step (D-37), so the trace invariant holds for panes that appear on a single step"
    - "The engine word is the reference: the trace builder checks RotWord, SubWord and Rcon against the expanded word and throws on disagreement"
    - "The key schedule player reads its jump request through a nonce ref, so a request runs once per nonce"
    - "Strip edge cues are data attributes on the frame, set after scroll and resize, so scrolling never re-renders the strip"

key-files:
  created:
    - app/algorithms/aes/ui/KeySchedule.tsx
    - app/algorithms/aes/ui/keySchedule.css
    - tests/engine/aes/keyTrace.test.ts
    - tests/ui/aes/keySchedule.test.tsx
  modified:
    - app/algorithms/aes/keyTrace.ts
    - app/algorithms/aes/copy.ts
    - app/algorithms/aes/ui/RoundStrip.tsx
    - app/algorithms/aes/ui/roundStrip.css
    - app/ui/views/WordsView.tsx

key-decisions:
  - "Orchestrator decision: key trace line ids stay start and word, and the links follow D-37 and D-38. Every arithmetic pane links only to cells of the previous step (the words pane), so no link names a same-step pane"
  - "Orchestrator decision: the words are grouped by round key. Only groups with a computed word are shown, the group being built is shown with its pending words, and the rest is one line, for example 9 more round keys to come"
  - "Orchestrator decision: round chips hidden to the left or right get an edge fade and a small arrow (D-43). The cue is set from scroll and resize events and never scrolls the page"
  - "Orchestrator decision: the word picture shows the words going in, each operation with its result, and the new word, in reading order, with a tag (Going in, Operation, Result) and one sentence per row (D-42). Ordinary words are three rows (temp, the word Nk places earlier, the new word). The AES-256 SubWord-only case has no RotWord and no Rcon row"
  - "The Rcon constant is not hard-coded. The engine does not export it, so the rcon pane holds SubWord XOR Rcon, taken from the engine word, and the builder checks that the low 24 bits of that difference are zero. The picture reads the round constant from the top byte of (rcon XOR sub)"
  - "Pane roles: original key words and their back/prev inputs are key role, generated words and arithmetic values are state (intermediate). The words pane keeps the key role, as plan 11 set it"
  - "The round key in use is the segment that holds the step (rk by segment). At step 0 of AES-256 that is rk0, so the chip for round key 1 lands on step 0 without moving the in-use outline, as the plan specifies"
  - "The words line Words of round key n: ... appears only when the in-use group is complete. The plan test named step 1 for it, but round key 1 has words 5 to 7 pending there, so the test checks step 4"
  - "Orchestrator decision (revision): What it is for is given by kind, computed from Nk and Nr. Start: a separate 16-byte key for the start and for every round, with the key stretched into Nr+1 round keys. Rotate: RotWord, SubWord and Rcon make the word hard to predict, and without them every round key is a plain XOR mix of the cipher key. Sbox (AES-256): one more S-box pass halfway through each group of 8 words. Plain: the XOR passes the change on, so one changed word affects the words after it. Each claim was checked against the schedule: without SubWord the recurrence is linear, and index 4 mod 8 is the halfway point of an 8-word group"
  - "Orchestrator decision (revision): the group being built and the one before it are open. Every earlier group sits in a closed Collapsible labelled Show round keys 0 to N (Show round key 0 for one group). Its open state is held in KeySchedule, so it survives each step. The closed view keeps the transport at about the same height from step to step"
  - "Orchestrator decision (revision): a group says being built until its four words are done, then complete. The in use wording is removed from the key schedule. WordsView keeps its own in use default for other callers, and the group outline class is key-group--current"

patterns-established:
  - "Key schedule step ids: key/start, key/w{i}; segment ids rk0 to rkNr, titles Round key N"
  - "KeySchedule has no engine import. It reads the trace through buildAesKeyTrace and derives Nr from the segment count"

requirements-completed: [BLCK-05]

# Metrics
duration: not recorded
completed: 2026-12-23

---

# Phase 2 Plan 24: AES key schedule view Summary

**Key schedule player with its own counter, a word picture for each generated word (RotWord, SubWord, Rcon, XOR), words grouped by round key, a round key strip with edge cues, and jump requests from the AddRoundKey link**

## Performance

- **Tasks:** 2 of 2 complete
- **Commits:** 2 (`00e1de3`, `940c978`), plus this summary
- **Files:** 4 created, 5 modified, 1821 insertions and 99 deletions across the plan commits

## Accomplishments

- `buildAesKeyTrace` gives each generated word step the arithmetic panes that the picture shows (prev, back, new, plus rot, sub and rcon at multiples of Nk, and sub alone for AES-256 at index 4 mod 8). All are words panes, so no pane kind is added. Step ids and the existing links are kept.
- The key trace is checked against the engine's expanded words. For step 1 of AES-128 (Appendix B key) the panes hold RotWord cf4f3c09, SubWord 8a84eb01, rcon 8b84eb01 and new word a0fafe17. The round key 1 words a0fafe17, 88542cb1, 23a33939 and 2a6c7605 match FIPS 197.
- Round key segments rk0 to rkNr partition the steps. rk0 is the start step. AES-128 rk2 starts at step 5. AES-256 rk1 has length 0 at step 0.
- `KeySchedule` is a second `Player` with its own store. It shows `Key schedule, AES-n` and `Step i of last` (40, 46 or 52). The listing is empty, so no pseudocode renders. Decrypt shows the note "Decryption uses round keys from {Nr} down to 0."
- The word picture reads in order: the words going in, each operation with its result, and the new word. Each row has a tag, a label, the value in bytes, and one sentence. Ordinary words show only three rows.
- Words are grouped by round key. Groups with no computed word are hidden and summed up in one line, for example "9 more round keys to come" at step 1 of AES-128. The group being built is outlined and says "being built" until its four words are done, then "complete". The group before it is open. Earlier groups sit in a closed Collapsible, so the view stays about the same height from step to step.
- The round key strip has edge cues on each side that has hidden chips, updated on scroll and resize. The page does not scroll.
- A jump request (`{ round, nonce }`) moves the player to the first word of the round key once per nonce.

## Exported names later plans need

`app/algorithms/aes/ui/KeySchedule.tsx`
- `KeySchedule(props: KeyScheduleProps)`. Props: `keyBytes: Uint8Array`, `keySize: 128 | 192 | 256` (type `KeySchedulePlayerKeySize`), `direction: "encrypt" | "decrypt"`, `jumpRequest?: KeyJumpRequest | null`.
- `KeyJumpRequest { round: number; nonce: number }`. Throws `RangeError` when `keyBytes.length * 8` differs from `keySize`.

`app/algorithms/aes/keyTrace.ts`
- `buildAesKeyTrace(key: Uint8Array): Trace` (unchanged signature), `AES_KEY_LISTING_ID`, `AES_KEY_LISTING`.
- New: `type KeyWordKind = "rotate" | "sbox" | "plain"`, `keyWordKindOf(index: number, nk: number): KeyWordKind`, `rotWord(word: number): number`, `subWord(word: number): number`.

`app/algorithms/aes/copy.ts`
- New: `keyScheduleExplainFor(index: number | null, nk: number, nr: number, kind: KeyWordKind = "plain"): Sentences` (null is the start step; nr gives the round key count in the start purpose), `keyTempFormula(index, nk, kind): string`, `keyRowSentence(row: KeyRow, index, nk): string`, `roundKeySentence(round: number): string`, `KEY_ROW_LABELS`, type `KeyRow`.

`app/ui/views/WordsView.tsx`
- New optional prop `firstIndex?: number` (default 0), so a group shows its word numbers. Highlight indexes count cells from 0 in the pane passed.

`app/algorithms/aes/ui/RoundStrip.tsx`
- New optional prop `noun?: string` (default `"Round"`, the key schedule passes `"Round key"`). Edge cues are set as `data-more-left` and `data-more-right` on `.round-strip__frame`.

## Step ids, line ids and pane ids

- Steps: `key/start`, then `key/w{i}` for i from Nk to 4 * (Nr + 1) - 1. Lines: `start` and `word`.
- Panes on a generated step: `words` (all words, role key), `prev`, `rot`, `sub`, `rcon` (only at multiples of Nk), `sub` alone (AES-256 at index 4 mod 8), `back`, `new`. Each is a one-cell words pane, and every one is linked to cells of the previous step.
- Segments: `rk0` to `rkNr`, titles `Round key N`. The key schedule has no `key` segment any more.

## Task Commits

1. **Task 1: arithmetic panes, round key segments and copy** - `00e1de3` (feat)
2. **Task 2: key schedule player, word picture, grouped words, strip cues** - `940c978` (feat)
3. **Revision: per-kind reasons, earlier round keys in a Collapsible, being-built labels** - `91f9155` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Monospace on the words sentence**
- **Found during:** screenshot review at 320 px
- **Issue:** The "Words of round key n" line was set entirely in monospace, so the sentence read like code.
- **Fix:** Only the hex words are in a monospace span (`.key-group__hex`).
- **Commit:** included in `940c978`

### Other differences from the plan text

- **Words line test step.** The plan test expects "Words of round key 1: a0fafe17 ..." whenever round key 1 is in use. At step 1 round key 1 has three pending words, so the line cannot be complete. The test checks it at step 4 instead.
- **Chip names.** The strip names its chips "Round key N" through the new `noun` prop, so the accessible names are correct for round keys.
- **Keyboard keys.** The key schedule passes its own key rows (Right and Left arrow mean one word step). The plan named an `AES_KEY_ROWS` constant, which does not exist in the repository.
- **Pane roles.** The plan said intermediate. The Role type has no `intermediate` value, so generated words use `state`, which is the intermediate role in the UI spec.

### Revision (coordinator review)

- **What it is for** was a generic sentence. It is now given by kind, computed from Nk and Nr (see the decision above). All four claims were checked, and none needed correcting.
- **Height grows with every step.** Earlier round keys were all open, so on a phone the transport moved about 2,500 px down the page. The group being built and the one before it are now open, and earlier groups sit in a closed Collapsible with its open state kept while stepping. A test at 320 px checks that the transport's position relative to the player top differs by less than one group's height between AES-128 steps 8 and 40 (both ordinary words, so the picture has the same three rows).
- **in use** is replaced by **being built**, and **complete** once the four words are done. The strip, the WordsView default and its in-use text are unchanged for other callers.
- The trigger reads Show round keys 0 to N when closed and Hide round keys 0 to N when open.

## Test results

- `npm run typecheck`: exit 0 (both tsconfig projects).
- `npm run lint`: exit 0. The warnings are in files this plan did not change. No warning names a file from this plan after the test helper was removed.
- `npx prettier --check` on every file this plan touched: clean.
- `npm run typecheck`: exit 0 after the revision.
- `npm run lint`: exit 0. The key schedule files have no warnings.
- `npx prettier --check` on every file this plan touched: clean.
- `npx vitest run --project engine tests/engine/aes`: 10 files, 233 tests passed (after the revision, includes the new per-kind copy test).
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes`: 9 files, 185 tests passed (after the revision). The key schedule file has 26 tests, including the 320 px transport height test and the Collapsible open state test.
- The full UI project was last run before the revision (24 files, 315 passed). The revision changed only KeySchedule, its CSS, copy.ts and the key schedule tests, and the shared WordsView and RoundStrip were not changed in it. It was not rerun for the revision.
- Not run: the e2e tests, `npm run build`, and the full engine project (only `tests/engine/aes` changed in the engine).

## Screenshots

Full-height captures at 320 and 1280 px, in light and dark, are in the session scratchpad folder `key-shots` (24 PNG files, named `<scene>-<width>-<theme>.png`). They were retaken after the revision: AES-128 words 4 and 5, AES-256 word 12, the end and decrypt, plus the end state with the earlier round keys open (`aes128-end-earlier-open`). They are not committed. The temporary screenshot test and its output folder were removed.

What I checked by eye: the picture rows are labelled and each has one sentence, and the "What it is for" text is the new per-kind reason; the group being built is outlined and says "being built" (or "complete") in both themes; the closed trigger sits above the open groups at the end state, and the open state shows all eleven groups; the right-hand cue shows on the strip at 320 px and not at 1280 px where all chips fit; decrypt shows its note. Fixed earlier: the monospace sentence.

## Open issues

- **Words at 320 px.** The words view has a 136px column minimum, so at 320 px the words list one per row. The plan's "two per row on phone" applies from 375 px. With the earlier groups closed, the view is short; the open end state is about 11 groups tall.
- **Duplicate words at step 0.** The cipher key appears in the Cipher key picture and again in the round key 0 group. This is deliberate, and the sentence in the group explains it, but it repeats the same four words.
- **Not mounted.** `KeySchedule` is not on the AES page. Plan 25 mounts it, holds the jump request in page state, and connects the AddRoundKey link.

## Self-Check

- Created files exist: `app/algorithms/aes/ui/KeySchedule.tsx`, `app/algorithms/aes/ui/keySchedule.css`, `tests/engine/aes/keyTrace.test.ts`, `tests/ui/aes/keySchedule.test.tsx`.
- Modified files exist: `app/algorithms/aes/keyTrace.ts`, `app/algorithms/aes/copy.ts`, `app/algorithms/aes/ui/RoundStrip.tsx`, `app/algorithms/aes/ui/roundStrip.css`, `app/ui/views/WordsView.tsx`.
- Commits exist on the branch `worktree-agent-a787881f68aece0e6`: `00e1de3`, `940c978`, `91f9155`, base `759b03a`.

## Self-Check: PASSED
