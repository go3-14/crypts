# Phase 2: AES and Trace Format Freeze - Research

**Researched:** 2026-12-23
**Domain:** Block-cipher step visualisation, shared trace format, Web Worker attacks, URL-fragment share links
**Confidence:** HIGH for AES values, step counts, square-attack behaviour and share-link decoding (all run in this session). MEDIUM for the trace-format and player changes (read from code, not prototyped in the repo). LOW for browser performance and literature attack costs (not measured or not verified).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

The user set the direction: step-by-step visuals in an easy format, not a copy of CrypTool. The decisions below were selected automatically (auto mode) and can be changed by the user.
### Step-by-step visuals
- **D-01:** The player opens at one step per operation (SubBytes, ShiftRows, MixColumns, AddRoundKey), about 41 steps for AES-128. A "Show each byte" control switches to one step per byte or column. Switching keeps the learner at the same operation
- **D-02:** Each operation shows the 4x4 state before and after, side by side, with one picture of its own: S-box lookup for SubBytes, row movement for ShiftRows, one column's matrix product for MixColumns, and state XOR round key for AddRoundKey
- **D-03:** Each step has one plain sentence saying what happens and one saying what it is for. Finite field arithmetic sits in a short expandable note, never in the main sentence
- **D-04:** A round strip above the player shows every round and the current operation, and is the control for jumping by round
- **D-05:** The key schedule is its own view with its own steps, linked from AddRoundKey
- **D-06:** Decryption uses the straightforward inverse cipher, so learners see the same operations undone in reverse order

### Input and formats
- **D-07:** The default example is the FIPS 197 Appendix B block and key, so every value on screen can be checked against the standard
- **D-08:** The page handles one 16-byte block. Shorter text is filled with zero bytes, shown as filler. Longer input is rejected with a reason and a pointer to modes of operation
- **D-09:** AES-128 is the default. AES-192 and AES-256 are selectable
- **D-10:** Text, hex, binary and Base64 are a format choice on each field. Changing format re-displays the same bytes and never changes them. Text means UTF-8

### Dependency highlighting and avalanche
- **D-11:** Hover or focus on an output byte highlights the bytes it came from in the previous step, with an option to trace back to the start of the round and to the input. The label says "could affect", because it shows structure, not measured influence
- **D-12:** The avalanche view flips one chosen input or key bit and shows a grid per round with the count of changed bits out of 128. It says that good diffusion is not proof of security

### Leaks and attacks
- **D-13:** The leak section says plainly that no statistic here is expected to reveal anything, that this is not a proof, and that real leaks come from misuse and implementation
- **D-14:** The live attack is the 4-round square attack on AES-128, run in the worker, showing the balanced-sum property, key byte candidates being eliminated, and recovery of the full key. A 3-round view shows why the property holds
- **D-15:** A demo box beside the attack compares the demo with real AES (rounds, data, work) and says full AES is not broken
- **D-16:** The side-channel overview is a separate block labelled as attacks on implementations. It may use a simulated model of table lookups and must say it is simulated. It never claims to measure real timing

### Shareable links
- **D-17:** State goes in the URL fragment as a versioned, compressed payload, capped in length before inflating and validated before use. Failure falls back to the example with a short message. — **Reversibility:** costly — published links must keep opening, so later versions have to read version 1
- **D-18:** A "Copy link" button creates the link. It says that anyone with the link can see the input and key. Links store step ids, not step numbers. Section links keep working alongside shared state

### Trace format freeze
- **D-19:** Trials of SHA-256, ECC, RC4 and a streaming attack live outside the shipped site and are removed or kept as test fixtures only. Findings are written down with every format change they caused
- **D-20:** The format is frozen after all four trials pass, with a version number and a written contract. — **Reversibility:** costly — all later algorithm pages depend on it
- **D-21:** AES code that passes the vectors is the code that drives the visuals. Round states are tested against FIPS 197, not only the final output

### Carried from Phase 1
- **D-22:** Load the attack worker in advance so the first attack does not wait on a slow connection
- **D-23:** Move InputPanel, RankedTable and ReliabilityHint back to shared components where AES needs them, with wording passed in
- **D-24:** Fix the flaky section navigation test and the "nearest measured length" wording for key lengths 9 and 11

### Claude's Discretion
- Exact wording, spacing, icons, component structure and animation within the design direction in PROJECT.md

### Deferred Ideas (OUT OF SCOPE)
- Workbench for running tools on the learner's own text: v2 (TOOL-01)
- Removing or weakening AES components: Phase 6 (LERN-02)
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description (from REQUIREMENTS.md) | Research Support |
|----|-------------------------------------|------------------|
| BLCK-05 | User can explore AES [all four round operations and key schedule, avalanche, reduced-round square attack, side-channel overview] | AES reference engine and vectors (sections AES Listings, Validation Architecture); square attack numbers (Square Attack); avalanche counts (Architecture Patterns) |
| PAGE-05 | User can enter and view data as text, hex, binary or Base64 where the algorithm works on bytes | Format handling is a pure function over 16 bytes; fast-check round-trip property (Validation Architecture) |
| PLAY-04 | User can hover or focus an output unit and see which inputs affected it | Composed-link design and structural dependency counts (Architecture Patterns) |
| PLAY-05 | User can jump by round or block, and long traces (such as SHA-256 and RC4) stay responsive | Segments and jump design; harness responsiveness measurements (Trial Plan) |
| PLAY-06 | User can flip one input bit and compare how the change spreads by round (avalanche view) | Two-trace diff design; avalanche statistics (Architecture Patterns) |
| ATTK-03 | User can see what a reduced or toy demo stands in for, with demo parameters beside real ones | Demo-versus-real panel test (Validation Architecture) |
| SITE-04 | User can share a link that restores the exact input, settings and step, without that data being sent to the server | Share-link payload, validation and privacy test (Share-Link Design, Security Domain) |
</phase_requirements>

## Summary

Phase 2 turns the Vigenère page into a template for a block cipher and freezes the trace format. Almost all of the algorithm risk is now retired by runs in this session. A reference AES in a scratchpad prototype agrees with `node:crypto` on 600 random blocks (200 per key size, encrypt and decrypt), matches the FIPS 197 Appendix B round states, the 2001 Appendix C vectors, and the NIST SP 800-38A round values for AES-128 and AES-256. The square attack works: the balanced-sum property holds for all 16 bytes after three full rounds (100/100), and recovery of the AES-128 master key is 200/200 with three chosen-plaintext sets (768 plaintexts) or 300/300 with two sets plus one check set (513 plaintexts). A run takes about 4 to 6 ms in Node.

The work that remains is in the app. The trace envelope has grid and tape panes but no words, bits or curve panes. Nothing draws the 4x4 grid yet. The player hard-codes the Encrypt and Decrypt labels and renders an empty tape window when there are no tape panes. The tabula uses `aria-activedescendant`, which departs from the APG grid pattern. `arrayTrace` is eager, which contradicts CONTEXT's "traces are lazy" note. The invariant check verifies `to` cells but not `from` cells. All of these are listed in the pitfalls with the file and line.

The share-link design is also settled by runs. fflate raw deflate with a bounded output buffer, a 2000-character length cap, and a valibot `strictObject` schema reject the decompression bomb, the unknown version, bad charsets, unknown keys and `__proto__` keys. fflate and valibot are both flagged SUS by the legitimacy gate because they are recent (too new), so the planner must add a human-verify checkpoint before installing them.

**Primary recommendation:** Build AES as one pure engine that emits operation-level steps, with byte-level sub-steps under the same operation id, and change granularity by mapping the current step id to its operation id. Add `words` and `bits` pane kinds in this phase, and add `curve` only as a trial-only kind. Draw the 4x4 state as a DOM grid with roving tabindex, not `aria-activedescendant`. Use the v1 fragment share payload above. Run the four trials from `tests/trials/` in the engine project, and freeze the format only after they pass.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| AES round computation and trace emission | Browser / Client (pure TS engine, no DOM lib) | Test harness (Node) | Engine must not import UI; CLAUDE.md requires one traced engine, with node:crypto only in tests |
| Step index, play, jump by round, granularity switch | Browser / Client (per-player Zustand store) | — | Playback is UI state, derived from the trace |
| 4x4 state before/after, round strip, key-schedule view | Browser / Client (React DOM) | — | 16 cells; CLAUDE.md allows canvas only for 256x256 grids and images, so this stays DOM |
| Dependency highlighting ("could affect") | Browser / Client | Engine (trace links) | Composition walks the trace's `from` links backwards; the engine supplies the links |
| Avalanche (flip one bit, two traces, diff) | Browser / Client | Engine | Two deterministic runs of the same engine; cheap at AES size |
| Square attack (run, progress, cancel) | Web Worker (`runAttackJob`) | — | Attack-runner contract; terminate to cancel |
| Share link encode / decode | Browser / Client (URL fragment) | — | No server; fragment is not sent in HTTP requests |
| Section navigation and `#how-it-works` anchors | Browser / Client | — | SectionNav uses `scrollIntoView`; it never writes the hash |
| Trials (SHA-256, ECC, RC4, streaming) | Test harness (engine Vitest project) | — | Outside the shipped bundle (D-19) |
| CSP and static hosting | CDN / Static (GitHub Pages) | Build (`scripts/postbuild.mjs`) | GitHub Pages cannot set headers, so CSP is a meta tag |

## Standard Stack

### Core (already installed; versions from package.json)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react, react-dom | 19.3.1 | UI | Project standard [VERIFIED: package.json] |
| react-router (framework mode, `ssr: false`, prerender) | 8.5.4 | Routing, pre-rendered catalogue pages | Project standard [VERIFIED: package.json] |
| zustand | 5.1.0 | Per-player playback store | Project standard [VERIFIED: package.json] |
| @base-ui/react | 1.9.0 | Headless primitives (Tabs, Tooltip, Toggle Group, Select) | Project standard; has no grid primitive, see Don't Hand-Roll [VERIFIED: package.json] |
| vite | 8.4.4 | Build, worker bundling (`worker.format: "es"`) [VERIFIED: vite.config.ts line 7] | Project standard |
| typescript | 7.0.2 | Type checking | Installed version [VERIFIED: package.json] |
| vitest | 5.1.2 | Engine (node) and ui (browser) projects | Project standard [VERIFIED: package.json] |
| playwright | 1.66.0 | ui project browser, e2e | Project standard [VERIFIED: package.json] |
| fast-check | ~4.11.0 | Property tests | Project standard [VERIFIED: package.json] |
| oxlint | 1.98.0 | Lint including `app/ui` and `app/engine` import rules [VERIFIED: .oxlintrc.json lines 10, 17] | Project standard |

Version discrepancy: CLAUDE.md lists newer versions (typescript 7.1.2, zustand 5.1.1, react-router 8.5.5, oxlint 1.99.0). The orchestrator's instruction is that installed package.json versions win. Do not upgrade in this phase.

### New (requires checkpoint before install)

| Library | Version | Purpose | Why |
|---------|---------|---------|-----|
| fflate | 0.8.4 | Raw deflate for link payload | Only compression library tested; 4.5 KB gzip, synchronous |
| valibot | 1.6.0 | Schema for decoded payload | strictObject rejects unknown keys and `__proto__`; 1.7 KB gzip |

Both packages are already present in `package-lock.json` as dev-only transitive dependencies (fflate under `@vitest/ui`; valibot under `@react-router/dev`). Phase 1 deliberately left them out until a phase needed them (01-CONTEXT.md, "Install only what Phase 1 uses"). This is that phase. Recommendation: add both as direct runtime dependencies with exact pins (`--save-exact`), matching the repo's exact-version convention.

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| fflate | Built-in `CompressionStream('deflate-raw')` | Async and unavailable to synchronous decode; output-size limit would need a stream reader. Not chosen. ASSUMED: browser support for `deflate-raw` was not checked |
| valibot | Hand-written type guards | Less code, but unknown-key and prototype handling would be hand-rolled, which is what a schema library is for |
| Hand-written roving-tabindex grid | React Aria Components grid | CLAUDE.md names React Aria as the alternative "if an accessible grid or table primitive becomes the main need". The AES state grid is that need. See Open Questions Q1 |
| Own RC4 for the trial | `node:crypto` rc4 | `rc4` is unavailable in Node's OpenSSL provider [VERIFIED: run] |

**Installation (planner, after checkpoint only):**
```bash
npm install --save-exact fflate@0.8.4 valibot@1.6.0
```
Not run in this session. Nothing was installed in the repository.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| fflate 0.8.4 | npm | 16 days (published 2026-12-07) | not retrieved | not retrieved | SUS (gate reason: too-new) | Flagged. Planner must add `checkpoint:human-verify` before install |
| valibot 1.6.0 | npm | 19 days (published 2026-12-04) | not retrieved | not retrieved | SUS (gate reason: too-new) | Flagged. Planner must add `checkpoint:human-verify` before install |

`fflate` [WARNING: flagged as suspicious — verify before using.]
`valibot` [WARNING: flagged as suspicious — verify before using.]

**Packages removed due to SLOP verdict:** none.
**Packages flagged as suspicious:** fflate, valibot. Both come from the gate's "too-new" reason and both already sit in the lock file as dev transitive dependencies. Publication dates come from `npm view` results recorded in this session. Downloads and source-repository fields were not retrieved, so the audit does not claim them. The human-verify step should confirm the source repository and the publisher before the direct install.

No other packages are recommended. Test oracles use `node:crypto` (built in) and the existing `@noble/*` devDependencies are not required for this phase, because no oracle beyond `node:crypto` is needed.

## Architecture Patterns

### Trace format changes

1. **Pane kinds.** `Pane = TapePane | GridPane` today (`app/trace/types.ts`, line 49). Add `WordsPane` (key-schedule words, 32-bit values, and SHA-256 registers in the trial) and `BitsPane` (the 128-bit avalanche difference). Add `CurvePane` only for the ECC trial, and freeze it with the format only after that trial passes (D-19, D-20). The `Adapters` mapped type (`app/trace/types.ts`, line 114) forces an adapter per pane kind, so a new kind is a compile error until `app/trace/adapters.ts` covers it. Use that as the enforcement point for the freeze.
2. **Grid order.** `GridPane.order` is `"row" | "column"` (line 40). The AES state is column-major, which matches `gridIndex` (column order `col*rows+row`, `app/trace/adapters.ts`). Use `order: "column"`.
3. **Two detail levels.** Build one engine function with a granularity argument. Operation steps (`enc/r3/mix`) and byte or column steps (`enc/r3/mix/c2`) share the operation id as their prefix. Switching granularity calls `trace.find(opId(currentStep.id))` and keeps the learner on the same operation (D-01). Both traces are built from the same code path, so the same vectors test both.
4. **Segments and round jumps.** `Segment { id, title, start, length }` (line 92) gives one segment per round. The round strip (D-04) is the segment list. The reducer needs a segment-jump action; `jump` already exists (`app/player/reducer.ts`). Clamp the index at render (CR-01 fix pattern) on every granularity switch and jump.
5. **Composed dependency links.** `Link.from` is one hop: the cells the target was computed from in the previous step (`app/trace/types.ts`, line 54). Compose on hover by walking backwards through `from` sets: `sources(step, cell) = union of sources(prev, f) for f in from`. Compose lazily at hover time, not stored. Bounded size: the measured structural sets are 4 bytes after one round and 16 after two (below).
6. **Invariant check.** `traceViolations` (`app/trace/invariants.ts`, lines 6-65) checks changed cells against `to` only. Add a check that every `from` cell is a valid cell of the previous step, and that no `from` points forward.
7. **Avalanche diff.** Two traces (original and one bit flipped), compared at each `enc/r{n}/ark` step. Changed cells go in a `BitsPane` of 128 bits (16 bytes by 8 bits). Counts are out of 128. Measured values in the table below.

### Player and view changes

- `app/ui/player/Player.tsx` line 69 hard-codes `modeLabel: "Encrypt" | "Decrypt"`. AES needs "Key schedule" too. Make the label a per-algorithm prop.
- `app/ui/player/Player.tsx` line 147 renders `<TapeWindow>` unconditionally. With no tape panes (AES has grid panes only) it produces an empty focusable group. Render it only when tape panes exist.
- `app/ui/player/PlayerProvider.tsx`, `OWN_KEYS_SELECTOR` (lines 34-42), includes `[role="grid"]` and `button`. Arrow keys inside the AES grid will belong to the grid, so the player's step arrows do not work from there. The keyboard map must say so, and the transport bar and Space must work everywhere.
- `app/player/keymap.ts` ignores Ctrl, Alt and Meta chords (WR-13 fix). Keep that.
- The existing `TabulaRecta` (`app/algorithms/vigenere/views/TabulaRecta.tsx`, lines 151-156) uses `role="grid"`, `tabIndex={0}` and `aria-activedescendant`. Do not copy this for the AES grid (see Accessibility).
- Vigenère must keep working through every change. `app/algorithms/vigenere/page.tsx` lines 76-77 define `TAPE_PANE_IDS = ["in","key","out"]` and `OUTPUT_PANE_ID = "out"`. Any change to the pane filter or adapter map must keep those ids.

### Measured AES structure (values from runs in this session)

| Quantity | AES-128 | AES-192 | AES-256 | Source |
|----------|---------|---------|---------|--------|
| Rounds Nr | 10 | 12 | 14 | run `aes/counts.mjs` |
| Encrypt operations, per-operation steps | 40 | 48 | 56 | run |
| Encrypt positions incl. start, per-operation | 41 | 49 | 57 | run (D-01 "about 41" holds for AES-128) |
| Positions, per byte or column mapping | 533 | 637 | 741 | run; mapping: byte for SubBytes, ShiftRows and AddRoundKey, column for MixColumns |
| Key-schedule words total / generated | 44 / 40 | 52 / 46 | 60 / 52 | run (`expandKey` in `aes/aes-ref.mjs`) |

The per-byte count is for the mapping stated. A byte-level MixColumns (16 per round) would give 640 operations for AES-128 and is a planner choice.

**Structural dependency sets** (run `aes/deps.mjs`, a model of which input bytes can reach each output byte; not measured influence):
- One round back to the round start (ShiftRows then MixColumns): 4 bytes per output byte.
- Two rounds: 16 bytes (all of the state).

**Avalanche** (run `aes/avalanche.mjs`, 2000 trials, one-bit plaintext flip, bits changed out of 128 after each AddRoundKey):

| After | Mean | Min | Max |
|-------|------|-----|-----|
| Round 0 (input XOR K0) | 1 | 1 | 1 |
| Round 1 | 16.2 | 5 | 24 |
| Round 2 | 64.5 | 28 | 87 |
| Rounds 3 to 10 | about 64 | about 44 | about 87 |

The structural "could affect" sets (4, then 16 bytes) and the measured avalanche (16 of 128 bits after round 1) describe different things. The UI must not present the structural sets as influence (D-11).

### Pattern 1: One engine, two granularities, one trace envelope
**What:** A single AES function emits every operation with ids `enc/start`, `enc/r{n}/sub|shift|mix|ark`, and the byte or column sub-steps under the same operation id.
**When to use:** Always. Vectors then test the code that draws the visuals (D-21).
**Example:** Reference structure from `aes/aes-ref.mjs` (run; ids verified by reading the file this session):
```js
// Step ids as emitted by the scratchpad reference (run, matches node:crypto)
// enc/start, enc/r0/ark, enc/r{n}/sub, enc/r{n}/shift, enc/r{n}/mix (omitted in round Nr), enc/r{n}/ark
// Column-major state index: row + 4*col
```

### Pattern 2: Step ids as the share unit
**What:** Links store the step id, not the step number (D-18). Ids survive a change of granularity because the operation id is a prefix.

### Anti-patterns to avoid
- **Storing composed dependencies or the whole trace in state.** Derive them (CONTEXT says "never store the trace", CLAUDE.md "Trace: derived with useMemo").
- **Showing structural sets as measured influence.** Use "could affect" wording.
- **Adding a pane kind for one trial.** Add it only when a trial needs it, and record each format change it caused (D-19).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| DEFLATE for share links | Custom compressor | fflate 0.8.4 `deflateSync`/`inflateSync` (raw) | Verified round trip; bounded decode needs an output buffer, see pitfalls |
| Payload validation | Hand-written checks | valibot `strictObject` schema | Unknown keys and `__proto__` rejected (verified) |
| AES arithmetic in product code | WebCrypto or noble | Own traced engine | WebCrypto hides intermediate states (CLAUDE.md) |
| AES in tests | Hand-written oracle | `node:crypto` `aes-{128,192,256}-ecb` with no padding | Verified 600/600 agreement |
| SHA-256 and P-256 oracles | New npm packages | `node:crypto` `createHash('sha256')` and `createECDH('prime256v1')` | No new package risk |
| Roving focus for the 4x4 grid | Ad hoc key handler | Small hand-written roving-tabindex component (see Accessibility). Base UI has no grid primitive | Base UI's list is in CLAUDE.md; no grid, so keyboard logic is needed |
| Seeded randomness for challenges | `Math.random` | sfc32 seeded PRNG (CLAUDE.md) | Reproducible links; keys use `crypto.getRandomValues` |
| Base64url | Ad hoc alphabet mapping | Standard base64 then `+` to `-`, `/` to `_`, strip `=`; a single tested pair of functions | `+` becomes a space in `URLSearchParams`, so base64url is required |

**Key insight:** The share and decode path is the only part of the phase that accepts untrusted input. Every hand-written piece there is a risk; the schema and the decompressor each handle their part.

## Common Pitfalls

### Pitfall 1: Row-major flattening of the AES state
**What goes wrong:** FIPS 197 displays state tables as rows, but the state is column-major. A row-major flatten gives a plausible but wrong state.
**Why it happens:** The published tables are row-major on the page.
**How to avoid:** Index as `row + 4*col`. Test the round states against FIPS 197-upd1 Appendix B (D-21) using a flattened, column-major comparison.
**Warning signs:** Round-1 SubBytes values that differ from the FIPS table only in transposition.

### Pitfall 2: Testing only the final output
**What goes wrong:** Output matches while an intermediate step is wrong or mislabelled. The first scratchpad reference did this: decrypt labels were inconsistent and the start step duplicated the first AddRoundKey, and only the step list exposed it.
**How to avoid:** Assert the step id list and each round state against FIPS 197 and the NIST round values (D-21, WR-22 pattern).

### Pitfall 3: Square attack key-schedule direction
**What goes wrong:** The reverse key schedule assumed round key 10. The attack recovers round key 4, so the master-key recovery was 0/200 on the first run.
**How to avoid:** Parameterise `reverseSchedule(roundWords, R)` with R = the recovered round. Fixed in scratchpad; recovery then went to 184/200 with two sets and 200/200 with three.
**Warning signs:** Recovery 0 percent while candidate elimination looks right.

### Pitfall 4: One lambda set is not enough
**What goes wrong:** One set leaves about 255/256 false candidates per byte. Recovery of a unique key was 0 for one set.
**How to avoid:** Three sets (768 plaintexts) or two sets plus a check set (513 plaintexts). Show the candidate count shrinking per set (D-14).

### Pitfall 5: Decompression bomb in the share link
**What goes wrong:** `inflateSync` with no options has no output limit. A 1,994-character link expands to 1,525,678 bytes (measured). The `out` option silently truncates to the buffer length, so a full buffer looks like valid output.
**How to avoid:** Cap the encoded length at 2000 characters, inflate into a buffer of cap+1 bytes, and reject when the result is longer than the cap. Wrap decode in try/catch: truncated or garbage input throws `unexpected EOF`.
**Warning signs:** Decode time above roughly 30 ms, or a successful decode whose size equals the buffer size exactly.

### Pitfall 6: Streaming inflate delivers whole chunks
**What goes wrong:** A single push of a bomb delivered 4 MB in one callback before the check ran.
**How to avoid:** Use the one-shot `inflateSync` with an output buffer, as above. If streaming is ever used, push small chunks (64 bytes in the probe) and check after each one.

### Pitfall 7: URLSearchParams and `+`
**What goes wrong:** `+` in a fragment parameter is decoded as a space.
**How to avoid:** base64url only.

### Pitfall 8: Section anchors and shared state in one fragment
**What goes wrong:** `#s=v1.XXX&sec=how-it-works` breaks native anchor scrolling because the browser looks for an element with that id. SectionNav never writes the hash, so nothing currently resolves a conflict.
**How to avoid:** Put the section in the payload (`sec`). Keep plain `#how-it-works` as a section link, detected by the absence of `=`. Scroll in code after hydration.

### Pitfall 9: Reading the hash before hydration
**What goes wrong:** No fragment exists during pre-render, and a `window` read during render breaks the build (CLAUDE.md, routing gap decision).
**How to avoid:** Read the fragment in an effect after hydration only.

### Pitfall 10: Writing the hash while typing
**What goes wrong:** `location.hash` assignment triggers scrolling and a history entry per keystroke.
**How to avoid:** Replace the history entry, and keep the scroll position. The exact React Router 8 option name for this was not verified (ASSUMED: `navigate(..., { replace: true, preventScrollReset: true })`), so confirm it during setup.

### Pitfall 11: Vigenère analysis text does not fit in a link
**What goes wrong:** A 4000-letter analysis text (`ANALYSIS_CHAR_LIMIT`) cannot fit in 2000 link characters. Measured capacity is about 2000 English letters, and 2296 random-looking letters.
**How to avoid:** Show a "too long to share" warning before the Copy link button, as D-18 and the CONTEXT note for links require. Decide the Vigenère share limit explicitly (Open Questions Q4).

### Pitfall 12: Trace snapshots described as lazy
**What goes wrong:** CONTEXT says "Traces are lazy: `at(index)` builds a full snapshot". The code builds steps eagerly (`arrayTrace` in `app/trace/index.ts`, line 8; Vigenère trace builds steps at line 137 of `app/algorithms/vigenere/trace.ts`).
**Measured:** RC4-sized trace (3000 steps by 256 cells) with a copy per step takes about 5 ms to build and about 6.9 MB of heap (about 3.6 MB with structural sharing). Eager is affordable at that size.
**How to avoid:** Keep the eager builder for Phase 2. Correct the wording in the phase documents and record it in the format contract.

### Pitfall 13: Arrow keys inside the grid
**What goes wrong:** The AES grid (`role="grid"`) takes the arrow keys, so the player's step-with-arrows shortcut stops working when focus is in the grid.
**How to avoid:** Document it in the keyboard map. Keep Space and the transport buttons global. Only arrow keys inside the grid move the cell.

### Pitfall 14: Empty focusable group from TapeWindow
**What goes wrong:** `Player.tsx` line 147 renders the tape window with no tape panes, producing an empty focusable group (described above).
**How to avoid:** Render it only when tape panes exist.

### Pitfall 15: Validation that only checks `to`
**What goes wrong:** A `from` cell that does not exist in the previous step passes the invariant check, and dependency highlighting then silently highlights nothing.
**How to avoid:** Add the `from` check (Architecture Patterns, item 6).

### Pitfall 16: Carried review findings that this phase could repeat

| Finding (01-REVIEW.md) | How Phase 2 could repeat it | Guard |
|-----------------------|----------------------------|-------|
| CR-01: shortening text while past the new end crashed the page | Granularity switch or a round jump past the end | Clamp at render on every change; test it |
| CR-02: finished attack shows results for old input | Square attack result shown after the input or key changes | Invalidate the run on any change (`invalidateRun`) |
| CR-03: reliability sentence stated a rate measured under a different condition | Avalanche or square-attack counts quoted without their condition | Each number states its parameters (rounds, sets, trials) beside it |
| WR-04: cancelled run reports keys tried as "candidates" | Square attack cancel path | Label progress by the actual unit |
| WR-10: Run attack moves focus to the body | Run square attack button | Keep focus on the control or the result heading |
| WR-11: attack status not announced | Square attack progress | Polite live region for status; not for every tick |
| WR-12: tabula focus cell never reset | AES grid focus after a step change | Focus follows the step (roving index set from the step) |
| WR-13: shortcut handler ignores modifiers | New keys in the AES player | Keep the modifier guard |
| WR-14: disabled button with no reason | Square attack disabled state | Show the reason text |
| WR-16: attack map link not rendered | AES attack map entry | Test the rendered link, not the data |
| WR-18: example source recorded but never shown | FIPS and NIST example sources | Show the source next to the default example |
| WR-19: Vigenère-specific code in shared folders | D-23 moving components back to shared | Move with wording passed in; keep Vigenère imports out of shared |
| WR-22: tests still pass with the feature broken | Output-only tests for AES | Assert step ids and round states (Pitfall 2) |
| WR-23: four shortcut selectors can never match | New selectors for the AES grid | Test each selector against the rendered DOM |
| WR-24: unreachable worker undefined-factory branch | Square attack worker entry | Test the worker entry path |

**Carried Phase 1 items:**
- D-24 "nearest measured length" wording: `app/algorithms/vigenere/ui/ReliabilityHint.tsx` line 37 reads "the nearest measured length, ${reliability.columnM}, is used". The lookup at `app/algorithms/vigenere/attacks/reliability.ts` line 101 picks the next higher measured column (`TABLE_M.findIndex((m) => m >= Math.max(keyLength, 3))`). The wording should say "the next longer measured length". Note the file is under `app/algorithms/vigenere/ui/`, not `app/ui/` as CONTEXT D-23 implies. Confirm which key lengths the table has no column for before changing the sentence.
- D-24 flaky section-navigation test: not investigated in this session. The 01-REVIEW-FIX note says it failed once under full parallel load.
- D-22 worker preloading: `app/workers/attack.worker.ts` is built as a module worker; preload with a `<link rel="modulepreload">` or an early `new Worker` in an effect. Not measured.

## Code Examples

### Share payload decode order (run in `share/share-proto.mjs`; 2000 and 16 KB values from that file)

```ts
// Sketch of the order used in the verified prototype. Not compiled in the repository.
import { inflateSync } from "fflate";
import * as v from "valibot";

const MAX_LINK_CHARS = 2000;          // verified cap
const MAX_INFLATED_BYTES = 16 * 1024; // verified output cap; buffer is cap + 1

const Payload = v.strictObject({
  v: v.literal(1),
  a: v.picklist(["aes", "vig"]),
  m: v.picklist(["e", "d"]),
  s: v.pipe(v.string(), v.maxLength(40)), // step id
});

export function decodeShare(fragmentValue: string): unknown | null {
  if (fragmentValue.length > MAX_LINK_CHARS) return null;          // 1. length cap
  if (!fragmentValue.startsWith("v1.")) return null;               // 2. version prefix
  const body = fragmentValue.slice(3);
  if (!/^[A-Za-z0-9_-]*$/.test(body)) return null;                 // 3. base64url charset
  let bytes: Uint8Array;
  try {
    bytes = inflateSync(base64urlToBytes(body), { out: new Uint8Array(MAX_INFLATED_BYTES + 1) }); // 4. bounded inflate
  } catch { return null; }
  if (bytes.length > MAX_INFLATED_BYTES) return null;
  let json: unknown;
  try { json = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); } catch { return null; } // 5. UTF-8 and JSON
  const r = v.safeParse(Payload, json);                             // 6. schema
  return r.success ? r.output : null;
}
```

Verified in the prototype: round trip, bomb-sized link rejected ("inflated payload too large"), unknown version rejected, bad charset rejected, garbage rejected, unknown key rejected, bad step id rejected, `__proto__` payload rejected (`accepted: false`, prototype not polluted). The `base64urlToBytes` helper is not shown; write and test it separately.

### Square attack call (run in `aes/square.mjs`)
```js
// Exported in the prototype: reducedEncrypt, lambdaSet, candidatesForSet, reverseSchedule(roundWords, R)
// Three sets recovered the AES-128 master key in 200/200 runs.
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| AES Appendix C test vectors in FIPS 197 | Appendix C removed; points to NIST example values | FIPS 197-upd1 (2023) | Cite the 2001 vectors as "FIPS 197 (2001) Appendix C", and use NIST example values for round states |
| CrypTool-style step pictures | Step-by-step pictures with a plain-sentence description per step (D-03) | This phase | Matches the user's direction |
| `aria-activedescendant` on a grid | Roving tabindex on cells (APG grid pattern) | APG current pattern | Use for the AES grid |
| Chart and grid libraries for this | d3 maths and SVG only; DOM for the 4x4 grid | CLAUDE.md | Avoid Recharts, Plotly, and the d3 meta package |

**Deprecated or outdated:**
- `@material/web`: maintenance mode (CLAUDE.md). Do not use.
- Trial list in PITFALLS.md Pitfall 9 (Vigenère, CBC, RSA, streaming): superseded by CONTEXT D-19 (SHA-256, ECC, RC4, streaming).

## Trial Plan (Success Criterion 5)

Trials live in `tests/trials/` and run in the engine Vitest project. This means adding `tests/trials/**/*.test.ts` to `vitest.config.ts` (engine include, line 12) and to `tsconfig.engine.json` (line 25 covers only `tests/engine/**/*.ts`). Nothing goes under `app/algorithms/*/attacks/`, because `app/workers/attack.worker.ts` lines 12-13 glob those and would ship the trials.

| Trial | Oracle (run) | Pass criterion | Measured so far |
|-------|--------------|----------------|-----------------|
| SHA-256 | `node:crypto` sha256 digest; round-0 values from the ARCHITECTURE paper check | Digest equals oracle on 200 random messages; words pane renders 32-bit registers (`>>> 0`) | Digest of "abc" is `ba7816bf…15ad`; round-0 `a=5d6aebcd`, `e=fa2a4622`, both match (run) |
| ECC | Toy curve y² = x³ + 2x + 2 mod 17 by exhaustive enumeration; `node:crypto` ECDH on P-256 | Point operations match enumeration; P-256 3G matches ECDH; curve pane renders | Toy curve: 19 points including infinity, order 19, 2G=(6,3), 3G=(10,6), lambda 2 (run). P-256 3G x=`5ecbe4d1a6330a44c8f7ef951d4bf165e6c6b721efada985fb41661bc6e7fd6c`, y=`8734640c4998ff7e374b06ce1a64a2ecd82ab036384fb83d9a79b127a27d5032` (run) |
| RC4 | RFC 6229 (key `0102030405`, offsets 0 to 15) | Keystream equals `b2 39 63 05 f0 3d c0 27 cc c3 52 4a 0a 11 18 a8`; trace of 256-cell state builds within budget | Own RC4 matches RFC 6229 (run). `node:crypto` has no rc4 (run) |
| Streaming attack | `runAttackJob` with 2^20 candidates in the harness | Max gap between progress ticks ≤ 100 ms (ASSUMED threshold); cancel stops within one slice | Harness: max gap 46 ms, 7 ticks in 313 ms wall. Synchronous loop: 0 ticks in 189 ms (run) |

**Responsiveness measure (PLAY-05):** In Chromium during playback, count `longtask` entries over 50 ms (PerformanceObserver) and report the maximum. Not run. Treat the 100 ms threshold as ASSUMED until measured in the browser.

**Harness overhead:** the harness calls the clock on every generator step and adds about 65 percent wall-time overhead. Yield in batches of candidates, not per candidate.

**Format freeze:** After all four trials pass, write the version number and contract in the phase docs. Record every format change a trial caused (D-19).

## Square Attack (D-14, ATTK-03)

Reduced cipher: AddRoundKey, three full rounds, round 4 without MixColumns. Balanced-sum property after three full rounds: verified for all 16 bytes (100/100). Per-set false candidates per byte: about 255/256.

| Configuration | Chosen plaintexts | Unique key | Master key recovered | Time (Node, per run) |
|---------------|------------------|------------|----------------------|----------------------|
| 1 lambda set | 256 | no unique key | n/a | not reported |
| 2 lambda sets | 512 | 184/200 | 184/200 when unique | about 4 ms |
| 3 lambda sets | 768 | 200/200 | 200/200 | about 6 ms |
| 2 sets + check pair (enumerate remaining) | 513 | 300/300 | 300/300 | median 4.3 ms, p95 5.1 ms, max 18.8 ms |

Check-pair variant: mean 1.07 combinations, max 4 (run). Recommendation: the 2-set plus check variant, since it is smaller and its worst case is measured.

**Demo versus real (D-15, ATTK-03):** The panel compares 4 rounds with 10 rounds (AES-128); 513 or 768 chosen plaintexts with 2^128 data; the demo's work in ms against the full cipher's. The literature cost of the full square attack was not verified (see Assumptions Log A6). Do not state a literature figure without a source.

**Side-channel block (D-16):** labelled simulated, using a toy table-lookup timing model. It must not claim to measure real timing.

## Share-Link Design (SITE-04, D-17, D-18)

- **Payload (v1):** JSON with short keys. Fields: `v` (literal 1), `a` (`"aes"` or `"vig"`), `m` (`"e"` or `"d"`), `s` (step id), `i` (input, hex or text), `k` (key), `f` (format), `n` (AES key size), `sec` (section id). Size for an AES state: 137 bytes JSON, 112 bytes deflated, 150 base64url characters (run).
- **Vigenère:** 400 English letters gives 403 base64url characters with deflate (run).
- **Fragment:** `#v1.<base64url(deflateRaw(JSON))>`. Plain `#how-it-works` continues to work as a section link (Pitfall 8).
- **Read point:** after hydration, in an effect (Pitfall 9).
- **Write point:** on each change of input or settings, replace the history entry (Pitfall 10).
- **Failure:** any decode failure falls back to the page example with a short message. Never throw to the user, and never echo the rejected payload.
- **Version:** v1 is permanent. Future versions add a branch; v1 links keep opening (D-17).
- **Privacy:** the fragment is not part of the HTTP request. The e2e test `e2e/privacy-csp.spec.ts` records request URLs and asserts that only base-origin requests occur, so extend it to assert that the payload never appears in any request URL.
- **Warning copy (D-18):** "Anyone with this link can see the input and key."

## Accessibility: 4x4 state grid (D-02, PLAY-04, WR-12)

APG grid pattern (https://www.w3.org/WAI/ARIA/apg/patterns/grid/). Recommended structure:

- A container with `role="grid"`, `aria-label` such as "State before SubBytes, 4 by 4", and `aria-readonly="true"`.
- Rows with `role="row"`; cells with `role="gridcell"` and one of them at `tabindex="0"` (roving tabindex). All others at `tabindex="-1"`.
- Arrow keys move focus between cells, Home and Ctrl+Home go to the first cell, End and Ctrl+End to the last. Focus follows the step: when the step changes, the roving cell is reset to the cell that changed (WR-12).
- Each cell's accessible name: "row 1, column 2, value 0x3f, changed by SubBytes" (text rather than colour, per UI-SPEC non-colour cues).
- Hover or focus on an output cell: highlight its sources and announce "could affect N bytes" in a polite live region. The live region is suppressed during playback (UI-SPEC rule).
- Enter or Space on a cell: trace back to the round start; Escape clears.
- The existing tabula uses `aria-activedescendant` with a focusable grid. Do not copy it; it does not give each cell a name or position in the grid.
- axe-core checks each page in light and dark (CLAUDE.md, e2e).

Base UI does not include a grid primitive (CLAUDE.md lists its components), so this roving logic is written by hand. Test it in the ui Vitest project with real key events.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Build, all tests | yes | v26.12.0 (engines `>=26`) | — |
| npm | Install, `npm view` | yes | 11.20.0 | — |
| Chromium at `/usr/bin/chromium` | ui project, e2e | yes | not version-checked | Playwright bundled chromium (cache `chromium-1255` present) |
| `CHROME_EXE` environment variable | ui project (Phase 1 used `CHROME_EXE=/usr/bin/chromium`) | must be set | — | Playwright default browser |
| npm registry access | Install of fflate and valibot | yes (used in this session) | — | — |
| GitHub Pages | Deploy and live check | not testable here | — | `scripts/serve-built.mjs` for local e2e |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none that block.

## Validation Architecture

### Test Framework

| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (engine project, node; ui project, browser via Playwright), fast-check ~4.11.0, Playwright 1.66.0 (e2e), axe-core |
| Config files | `vitest.config.ts` (engine include line 12, ui include line 19), `playwright.config.ts`, `tsconfig.engine.json` |
| Baseline | `npx vitest run --project engine` in this session: 14 test files, 184 tests, all passed (1.47 s) (run) |
| Quick run command | `npx vitest run --project engine` |
| Full suite command | `npm run typecheck && npm run lint && npm test && npm run build && npm run test:e2e` (ui project: `CHROME_EXE=/usr/bin/chromium npm run test:ui`) |

### Phase Requirements to Test Map

| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| BLCK-05 | Round states match FIPS 197 App B and NIST round values for AES-128/192/256 | unit | `npx vitest run --project engine tests/engine/aes/vectors.test.ts` | Wave 0 |
| BLCK-05 | Encrypt and decrypt agree with `node:crypto` on random blocks | property | `npx vitest run --project engine tests/engine/aes/oracle.test.ts` | Wave 0 |
| BLCK-05 | Key schedule words match the NIST expansion (44/52/60 total words) | unit | same file | Wave 0 |
| PAGE-05 | text, hex, binary, Base64 round trip without changing bytes | property (fast-check) | `npx vitest run --project engine tests/engine/format/roundtrip.test.ts` | Wave 0 |
| PLAY-04 | Structural sets are 4 bytes after one round, 16 after two | unit | `npx vitest run --project engine tests/engine/aes/deps.test.ts` | Wave 0 |
| PLAY-05 | Jump by round lands on the segment start; granularity switch keeps the operation id | unit + ui | `npx vitest run --project engine tests/engine/player/segments.test.ts` | Wave 0 |
| PLAY-05 | Long trace stays responsive | browser long-task measurement | `npm run test:e2e -- e2e/responsive.spec.ts` | Wave 0 (new) |
| PLAY-06 | Bit flip gives 1 bit at round 0; per-round means in the measured ranges | unit | `npx vitest run --project engine tests/engine/aes/avalanche.test.ts` | Wave 0 |
| ATTK-03 | Demo panel shows 4 rounds beside 10 rounds, and the simulated label | ui | `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui tests/ui/aes/demo.test.tsx` | Wave 0 |
| SITE-04 | Share payload round trip; bomb, bad version, bad charset, unknown key, `__proto__` all rejected | unit | `npx vitest run --project engine tests/engine/share/decode.test.ts` | Wave 0 |
| SITE-04 | Payload never sent in a request | e2e | `npm run test:e2e -- e2e/privacy-csp.spec.ts` | exists; extend |
| Criterion 5 | SHA-256, ECC, RC4 and streaming trials pass their oracles | unit | `npx vitest run --project engine tests/trials` | Wave 0 |
| Criterion 4 | Vigenère still works after trace changes | unit + e2e | `npx vitest run --project engine` and `npm run test:e2e` | exists |

### Sampling Rate
- **Per task commit:** `npx vitest run --project engine`
- **Per wave merge:** `npm run typecheck && npm run lint && npm test`
- **Phase gate:** full suite green, plus `npm run build` (pre-render errors appear only at build time) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/engine/aes/vectors.test.ts`: FIPS 197 App B round states, NIST SP 800-38A round values, FIPS 197 (2001) App C ciphertexts
- [ ] `tests/engine/aes/oracle.test.ts`: `node:crypto` agreement (200 blocks per key size)
- [ ] `tests/engine/aes/deps.test.ts`, `avalanche.test.ts`
- [ ] `tests/engine/format/roundtrip.test.ts`
- [ ] `tests/engine/share/decode.test.ts`
- [ ] `tests/engine/player/segments.test.ts`
- [ ] `tests/trials/*.test.ts`: four trials; add `tests/trials/**/*.test.ts` to `vitest.config.ts` and `tsconfig.engine.json`
- [ ] `tests/ui/aes/demo.test.tsx`, `tests/ui/aes/grid.test.tsx` (keyboard and roving focus)
- [ ] `e2e/responsive.spec.ts` (long-task measurement)
- [ ] Extend `e2e/privacy-csp.spec.ts` for the fragment payload
- [ ] Add `fflate` and `valibot` as direct dependencies after the checkpoint

*(Existing infrastructure covers the Vigenère behaviour already, so no Wave 0 gap there.)*

## Security Domain

Required: `security_enforcement` is true (absent or enabled), `security_asvs_level` 1, `security_block_on` "high" (`.planning/config.json`).

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts |
| V3 Session Management | no | No sessions; state lives in the fragment |
| V4 Access Control | no | Static site, no server data |
| V5 Input Validation | yes | Length cap, charset check, bounded inflate, valibot `strictObject`, `picklist` for enumerations |
| V6 Cryptography | yes (caveat) | AES is a teaching implementation, labelled as such. Never used for real data. Tests use `node:crypto` only. No product claims of security |
| V7 Error Handling and Logging | yes | Decode failures return a short message; no payload echo |
| V8 Data Protection | yes | Links carry input and key; D-18 warning before Copy link |
| V14 Configuration | yes | CSP meta tag from `scripts/postbuild.mjs`; `frame-ancestors` cannot be set in a meta tag, so it is not claimed |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Decompression bomb in a shared link | Denial of service | 2000-character cap; output buffer of cap+1; reject if longer (verified) |
| Malformed or unknown payload keys, including `__proto__` | Tampering | valibot `strictObject`; `__proto__` rejected, prototype not polluted (verified) |
| Unknown or future version | Tampering | Reject and fall back to the example (verified) |
| Script injection through payload text | Tampering / XSS | React escaping only. No `dangerouslySetInnerHTML` for payload-derived text |
| Input leaking through a link | Information disclosure | Fragment only, never a query string; privacy e2e; visible warning (D-18) |
| Over-long analysis text in a link | Denial of service (size) | Length cap; "too long to share" warning |
| Weak demo mistaken for real AES | Misrepresentation | Demo box beside real AES; "full AES is not broken" (D-15, ATTK-03) |

## Project Constraints (from CLAUDE.md)

Source: `.claude/CLAUDE.md` (project instructions). Treat as locked, like CONTEXT decisions.

- Vite, React and TypeScript, built as a static site. No backend.
- React Router 8 framework mode with build-time pre-rendering, not a bare SPA.
- Pure TypeScript crypto engine, compiled with no DOM lib, no dependence on the UI or `window`.
- Web Workers for attacks: `worker.format: 'es'`; cancel by terminating the worker; progress throttled to about 10 to 20 messages a second; no `SharedArrayBuffer`.
- Every implementation tested against published vectors where they exist. Vectors and round states are tested, not only final output.
- Trace format: one shared envelope with typed panes. Test it against SHA-256, ECC, RC4 and a streaming attack before freezing.
- SVG with D3 scales for charts; canvas only for 256x256 grids and images. The 4x4 AES state is therefore DOM.
- Custom components with Material 3 colour tokens. `@material/web` is in maintenance mode, do not use it.
- Privacy: user input stays in the browser; shared state goes in the URL fragment, never the query string.
- Desktop first.
- No Google Fonts or other CDN requests. No Jest or jsdom.
- Use `>>> 0` and `Math.imul` for 32-bit words; `bigint` for public-key arithmetic; avoid bigint for SHA-3 lanes.
- Pseudo-random: seeded PRNG for challenges, `crypto.getRandomValues` for keys, never `Math.random`.
- GSD workflow enforcement: repo edits go through a GSD command (`/gsd-execute-phase`, `/gsd-quick`, `/gsd-fast`, `/gsd-debug`), not direct edits.
- Conventions and architecture sections in CLAUDE.md are not yet populated.

## Assumptions Log

> Claims tagged `[ASSUMED]` below need user or planner confirmation before they become locked decisions.

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The 100 ms progress-gap threshold for the streaming trial | Trial Plan | Trial could pass or fail on a bad threshold; measure in the browser and set the value |
| A2 | Browser responsiveness of the square attack and RC4 trace is acceptable | Trial Plan, Validation | Node measurements do not show browser cost; long tasks not measured |
| A3 | `navigate(..., { replace: true, preventScrollReset: true })` is the correct React Router 8 way to write the fragment | Pitfall 10 | Scroll jumps or history flood; verify in setup |
| A4 | Hand-written roving-tabindex grid is less work than adopting React Aria for one grid | Accessibility, Open Questions Q1 | More keyboard code to maintain |
| A5 | AES-192 SP 800-38A key `8e73b0f7da0e6452c810f32b809079e562f8ead2522c6b7b` and block are correct as recalled. The ciphertext `bd334f1d6e45f25ff712a214571fa5cc` was produced by `node:crypto`; the NIST page was not read | AES Listings | A fixture from memory could be wrong; confirm against the NIST AES-192 example before use |
| A6 | Literature cost of the full 4-round square attack | Square Attack | Demo versus real comparison could be wrong; cite a source or omit the number |
| A7 | `CompressionStream('deflate-raw')` support was not checked | Alternatives | Only matters if the planner swaps fflate |
| A8 | Source repository and publisher for fflate and valibot | Package Audit | Checkpoint must confirm them |
| A9 | Browser long-task measurement will be reported as max long task during playback | Trial Plan | Measure method may need changing |

**If this table is empty:** not applicable. Several claims are assumed as listed.

## Open Questions

1. **Grid primitive: hand-written roving tabindex or React Aria Components?**
   - What we know: Base UI has no grid primitive. CLAUDE.md names React Aria as the alternative "if an accessible grid or table primitive becomes the main need". The AES state grid is central to this phase.
   - What's unclear: whether a new dependency is worth it for one 4x4 grid.
   - Recommendation: hand-write the roving tabindex (it is small), test with real key events in the ui project and axe. Revisit if the grid is reused in Phase 3 or later.

2. **One trace with a granularity argument, or two traces?**
   - What we know: an operation id is a prefix of its byte ids, so `find()` can map between them. Eager traces are affordable at AES size.
   - Recommendation: one builder with a granularity argument, two traces cached per key size.

3. **Is the curve pane needed before the ECC trial passes?**
   - Recommendation: add it as a trial-only kind. Freeze it only after the trial passes, and record the change (D-19).

4. **Vigenère share limit.**
   - What we know: 2000 link characters hold about 2000 English letters. `ANALYSIS_CHAR_LIMIT` is 4000. `PLAYER_CHAR_LIMIT` is 400.
   - Recommendation: share the player text (up to 400 letters, verified fit) and warn for longer analysis text. Confirm with the user.

5. **React Router 8 fragment write option.** A3 above. Verify in setup.

6. **Flaky section-navigation test (D-24).** Root cause not investigated. The planner should add a task to reproduce it under parallel load before changing it.

7. **Lazy or eager traces.** CONTEXT says lazy; the code is eager. Recommendation: eager for Phase 2 and correct the CONTEXT wording in the contract.

8. **Exact pins for fflate and valibot.** Phase 1 deferred them. Recommendation: add exact pins in this phase, after the checkpoint.

## Sources

### Primary (HIGH confidence, verified by running in this session)
- scratchpad `aes/aes-ref.mjs`, `aes/verify.mjs`, `aes/verify-nist.mjs`, `aes/verify-nist256.mjs`, `aes/counts.mjs`, `aes/deps.mjs`, `aes/avalanche.mjs`, `aes/square.mjs`, `aes/square2.mjs`: AES reference, vector and oracle agreement, counts, structure, attack runs
- scratchpad `share/fflate-probe.mjs`, `probe2.mjs`, `probe3.mjs`, `share-proto.mjs`, `share-limits.mjs`, `valibot-probe.mjs`, `share/proto-check.mjs`, `bundle/build.mjs`: fflate, valibot and share-link behaviour
- scratchpad `trials/harness-probe*.mts`, `trials/oracles.mjs`, `trials/rc4-check.mjs`, `trials/snapshot-probe.mjs`: trial oracles and harness timing
- `npx vitest run --project engine` in the repository: 14 files, 184 tests, passed (run)
- `npm view` registry data for fflate and valibot (run earlier in this session)
- Package legitimacy gate, `gsd_run query package-legitimacy check --ecosystem npm fflate valibot`: SUS, reason too-new (run)

### Primary (HIGH confidence, read in the repository)
- `.planning/phases/02-aes-and-trace-format-freeze/02-CONTEXT.md` (full read)
- `.planning/REQUIREMENTS.md` (requirement text), `.planning/ROADMAP.md` (Phase 2 success criteria), `.planning/config.json` (nyquist and security flags)
- `.planning/phases/01-live-site-and-first-cipher/01-REVIEW.md` (findings index), `01-CONTEXT.md`, `01-UI-SPEC.md` (data roles, step player, keyboard, accessibility)
- `app/trace/types.ts`, `app/trace/adapters.ts`, `app/trace/invariants.ts`, `app/trace/index.ts`, `app/player/reducer.ts`, `app/player/keymap.ts`, `app/ui/player/PlayerProvider.tsx`, `app/ui/player/Player.tsx`, `app/algorithms/vigenere/views/TabulaRecta.tsx`, `app/algorithms/vigenere/ui/ReliabilityHint.tsx`, `app/algorithms/vigenere/attacks/reliability.ts`, `app/algorithms/vigenere/page.tsx`: line references cited inline (read in the research pass)
- `package.json`, `vite.config.ts`, `vitest.config.ts`, `tsconfig.engine.json`, `.oxlintrc.json`, `.claude/CLAUDE.md`: versions, configuration, project constraints

### Secondary (MEDIUM confidence)
- NIST FIPS 197-upd1, Appendix B round states (read from the PDF page image; matched in the scratchpad): https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.197-upd1.pdf
- NIST AES example values (AES_Core128 and AES_Core256, Bassham): https://csrc.nist.gov/CSRC/media/Projects/Cryptographic-Standards-and-Guidelines/documents/examples/AES_Core128.pdf and AES_Core256.pdf
- RFC 6229 (RC4 keystream vectors): https://www.rfc-editor.org/rfc/rfc6229
- WAI-ARIA APG grid pattern: https://www.w3.org/WAI/ARIA/apg/patterns/grid/

### Tertiary (LOW confidence)
- Literature cost of the square attack: not verified (Assumptions A6)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH for installed versions and the two new packages' registry facts; MEDIUM for the package legitimacy audit (downloads and source repository not retrieved)
- Architecture (trace, player, links): MEDIUM. Read from code and planned, not yet prototyped in the repository
- AES values, step counts, dependency sets, avalanche, square attack, share decode: HIGH (run)
- Pitfalls: HIGH for items verified in code or in runs; MEDIUM for review-finding carry-over (titles only, reproductions not run)
- Browser performance and accessibility behaviour: LOW (not measured in a browser)

**Research date:** 2026-12-23
**Valid until:** 2027-01-22 for package versions (fast-moving; re-check the registry before install). 2027-06-30 for AES values and the trace design (stable).
