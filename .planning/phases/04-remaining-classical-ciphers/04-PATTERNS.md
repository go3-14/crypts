# Phase 4: Remaining Classical Ciphers - Pattern Map

**Mapped:** 2026-12-28
**Sources read:** 04-CONTEXT.md, 04-RESEARCH.md, 04-UI-SPEC.md (approved; read to line 874 of 1370 in full, the rest by grep), 03-PATTERNS.md, and the tracked repository at branch `phase-04-remaining-classical-ciphers`.
**Files analyzed:** about 70 new or modified files (six algorithm folders, one lab section, shared UI moves, tests and e2e lists).
**Analogs found:** 60 of 70 have an exact or role-match analog. The rest are listed under "No Analog Found".

## How to use this file

- Every analog path was checked with `git ls-files` or `git grep` on 2026-12-28. Paths are tracked source. No mirror path is named.
- Line numbers were read in this pass. Symbol names are given next to them so the planner can find code if lines drift.
- Where UI-SPEC and RESEARCH disagree, this file lists the disagreement under "Mismatches and open items". It does not choose silently.
- Nothing in this file changes code. It is planner input.
- Phase 3 is merged into the tree. Caesar, affine, Atbash and substitution are open (`available: true`) in `app/catalogue/catalogue.json`, so the Phase 3 PATTERNS.md file list is now the existing state, not the plan.

## Read-first summary for the planner

1. **A new algorithm page is registered in about ten places, and only some are automatic.** The checklist in section 4 gives file and line for each. Automatic: the page glob (`app/algorithms/registry.ts` line 5), the route `ciphers/:slug` (`app/routes.ts` line 5), the prerender list (`react-router.config.ts`, built from the catalogue), and the attack worker glob (`app/workers/attack.worker.ts`). Manual: the catalogue flag, the codec value, `CIPHER_PAGES`, the hash ids, the lab link, and every count-sensitive test in section 5.
2. **`CIPHER_PAGES` is typed `Record<ShareAlgorithm, CipherPage>`** (`app/share/cipherPages.ts` lines 17-19). Adding a value to `SHARE_ALGORITHMS` without a `CIPHER_PAGES` entry is a compile error. Use this as the guard.
3. **The e2e and unit tests hard-code the open set.** `tests/engine/catalogue.test.ts` lines 76-85 (the six available slugs), lines 117-119 ("42 pages in 10 families. 6 open." and `openCount()` of 6), `tests/engine/share/lab-handoff.test.ts` line 53 (`CIPHER_PAGES` length 6), `tests/engine/attack-map-technique.test.ts` line 69 (length 9) and `e2e/lab.spec.ts` lines 42-46. Section 5 lists all of them.
4. **Attack keys are merged flat.** `app/workers/attack.worker.ts` merges every `attacks/index.ts` with `Object.assign`. Two keys that match overwrite each other with no error. Existing keys are not uniform: `vigenere/brute-force`, `affine/brute-force` and `caesar/...` are prefixed, but `language-score-search` (`app/algorithms/substitution/attacks/index.ts` line 64) and `aes-square-4` (`app/algorithms/aes/attacks/index.ts` line 40) are not. Every Phase 4 key must be prefixed, for example `playfair/quadgram-anneal`. A test should assert uniqueness.
5. **The Playfair length claim in UI-SPEC does not match the measured band.** UI-SPEC D-14 quotes 19 of 20 at 300 letters "at the 15 second checkpoint budget". RESEARCH M1 says those checkpoints come from one 30 second anytime run and are not a 15 second schedule. The own 5 second schedule gives 16 of 20 at 300 letters (0.80), which is below the 0.9 "usually works" line used by the band lookup. See Mismatch A.
6. **The reliability pattern exists and is the template.** `app/algorithms/substitution/attacks/reliability.json` (source block, measure block, rows, restart study), `app/algorithms/substitution/reliability.ts` (typed read, cap, lookup), `scripts/measure-substitution.mjs` (parts and combine), `tests/trials/monoalphabetic.test.ts` (seeded trial that reads the committed file). Section 6 gives the details.
7. **Shared components that several plans need are named in section 7.** The main conflict points are `app/catalogue/catalogue.json`, `app/share/codec.ts`, `app/share/cipherPages.ts`, `app/lab/LabPage.tsx`, `app/lab/LabSectionNav.tsx`, `app/ui/views/StateGrid.tsx`, `app/ui/attacks/RankedTable.tsx`, `app/ui/input/InputPanel.tsx`, and the count tests. Put each of those in one owner plan.
8. **Enigma and Autokey are in the Polyalphabetic family.** `e2e/lab.spec.ts` line 8 defines `CLASSICAL_FAMILIES` as Monoalphabetic and Polyalphabetic, and the expected list on line 46 must gain `autokey` and `enigma` (Enigma's catalogue entry is at `app/catalogue/catalogue.json` line 64, family "Polyalphabetic"). Check the family of the other four new entries before the planner writes the list.

---

## File Classification

Columns: file (new or modified), role, data flow, closest analog, match quality. Paths under `app/algorithms/<slug>/` apply to each of the six new folders (`autokey`, `enigma`, `playfair`, `hill`, `rail-fence`, `columnar-transposition`). Slug and folder names differ for two pages: the folder for the rail fence is `rail-fence` (the research said so; the catalogue slug is `rail-fence`), and the codec value is `rail`, not the slug (UI-SPEC). Check `app/catalogue/catalogue.json` before naming the folder.

### Engine and analysis

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/engine/autokey.ts` | new | utility (pure cipher) | transform | `app/engine/vigenere.ts` (`encrypt` line 62, `decrypt` line 66, `checkKey` line 73, `lettersOf` line 94) | role-match |
| `app/engine/enigma.ts` | new | utility (rotors, stepping, plugboard) | transform | `app/engine/monoalphabetic.ts` (pure per-letter maps) | partial |
| `app/engine/playfair.ts` | new | utility (square, rules, annealing) | transform | `app/engine/substitution-search.ts` (lines 33-41 constants, restarts, `runRestarts`) and `app/engine/substitution.ts` | role-match |
| `app/engine/hill.ts` | new | utility (mod 26 matrices, inverse, solve) | transform | `app/engine/affine.ts` (`inverseMultiplier` style, gcd checks) | role-match |
| `app/engine/railfence.ts` | new | utility (zigzag, read-off) | transform | `app/engine/vigenere.ts` | role-match |
| `app/engine/columnar.ts` | new | utility (columns, order, search) | transform | `app/engine/substitution-search.ts` (search shape) | partial |
| `app/analysis/identify.ts` (or `app/lab/identify/*.ts`) | new | utility (nine statistics, distance ranking) | transform | `app/lab/model.ts` (`labModel`) and `app/analysis/candidates.ts` (`meanIocByLength` line 18) | role-match |
| `app/analysis/ngram.ts` | existing, extend (trigram and quadgram counts of user text) | utility | transform | itself, `app/analysis/bigram.ts` | exact |
| `app/analysis/shiftRanking.ts` | existing | utility (ranking on `chiSquared`) | transform | itself | exact |
| `app/engine/limits.ts` | existing, add per-cipher constants or leave | config | n/a | itself (lines 2-4: `KEY_MAX_LETTERS` 64, `PLAYER_CHAR_LIMIT` 400, `ANALYSIS_CHAR_LIMIT` 4000) | exact |
| `app/engine/rng.ts` | existing | utility (seeded PRNG) | transform | itself, check its API before reuse (not read in depth) | partial |

Note: `app/analysis/shiftRanking.ts` exists. RESEARCH M9 and the Phase 3 PATTERNS said no ranking helper existed. Phase 3 added it, so Mismatch M9 is closed.

### Algorithm folders (one set per new page)

| File (per folder) | Status | Role | Data flow | Closest analog | Match |
|-------------------|--------|------|-----------|----------------|-------|
| `manifest.ts` | new | config | n/a | `app/algorithms/vigenere/manifest.ts`, `app/algorithms/substitution/manifest.ts` | exact |
| `attack-map.ts` | new | config (rows with `technique`) | n/a | `app/algorithms/substitution/attack-map.ts`, `app/algorithms/vigenere/attack-map.ts` | exact |
| `trace.ts` | new | service (trace builder with engine cross-check) | transform | `app/algorithms/vigenere/trace.ts`, `app/algorithms/substitution/trace.ts` | exact |
| `listing.ts` | new | config (pseudocode ids) | n/a | `app/algorithms/substitution/listing.ts` | exact |
| `examples.ts` | new | config (examples with `ExampleSource`) | n/a | `app/algorithms/vigenere/examples.ts`, `app/algorithms/substitution/examples.ts` | exact |
| `practice.ts` | new | config (hidden practice key and text) | n/a | `app/algorithms/substitution/practice.ts`, `app/algorithms/caesar/practice.ts` | exact |
| `share.ts` | new | service (payload build and apply) | request-response | `app/algorithms/substitution/share.ts`, `app/algorithms/vigenere/share.ts`, `app/algorithms/affine/share.ts` | exact |
| `page.tsx` | new | component (page frame and sections) | request-response | `app/algorithms/substitution/page.tsx` (sections 98-102, hash ids 109-113, `SECTION_IDS` 133, entry 124-131) | exact |
| `attacks/index.ts` | new | registry (prefixed keys) | n/a | `app/algorithms/vigenere/attacks/index.ts` (lines 9-13) | exact |
| `attacks/reliability.json` | new | data (measured rates with source block) | batch | `app/algorithms/substitution/attacks/reliability.json` | exact |
| `reliability.ts` | new | utility (typed read, cap, lookup) | transform | `app/algorithms/substitution/reliability.ts`, `app/algorithms/affine/reliability.ts` | exact |
| `attacks/<name>.ts` (generator or climb) | new | worker attack (streaming) | streaming | `app/algorithms/vigenere/attacks/bruteForce.ts`, `app/algorithms/substitution/attacks/search.ts`, `app/algorithms/substitution/attacks/searchJob.ts` | exact |
| `attacks/<name>.worker.ts` (optional) | new | worker entry | streaming | `app/algorithms/substitution/attacks/search.worker.ts` | role-match |
| `ui/<KeyArea>.tsx` | new | component (key slot for InputPanel) | request-response | `app/algorithms/affine/ui/AffineKeyArea.tsx`, `app/algorithms/caesar/ui/CaesarKeyArea.tsx`, `app/algorithms/substitution/ui/SubstitutionKeyArea.tsx` | exact |

Per-page extras with a role-match analog:

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `autokey/ui/KeyStreamPicture.tsx` | new | component (three tape rows and link lines) | transform | `app/ui/views/TapeView.tsx`, `app/ui/views/TapeRow.tsx` | role-match |
| `autokey/ui/PrimerClimb` (or reuse `app/ui/attacks/*`) | new | component | streaming | `app/algorithms/substitution/ui/SearchRunner.tsx`, `app/algorithms/substitution/ui/ReplayPanel.tsx` | role-match |
| `enigma/ui/SignalPath.tsx` | new | component (flat path over tape and grid panes) | transform | `app/ui/views/TapeRow.tsx`, `app/ui/views/StateGrid.tsx` | partial |
| `enigma/ui/RotorWindows.tsx` | new | component | transform | `app/ui/views/TapeWindow.tsx` | partial |
| `enigma/ui/CribStrip.tsx` | new | component (Slider with marks) | event-driven | `app/ui/analysis/LetterBars.tsx` only for style; Base UI Slider used in `app/algorithms/caesar/ui/ShiftWheel.tsx` | partial |
| `playfair/ui/PlayfairSquare.tsx` | new | component (5 by 5 grid) | event-driven | `app/ui/views/StateGrid.tsx` (generalise) and `app/ui/views/useRovingGrid.ts` | role-match |
| `playfair/ui/PairReverse.tsx` | new | component | transform | none | none |
| `hill/ui/MatrixSteps.tsx` | new | component (matrix, dot products, determinant) | transform | `app/algorithms/affine/ui/SolvePanel.tsx` and `app/algorithms/affine/ui/MappingPicture.tsx` | role-match |
| `rail-fence/ui/RailZigzag.tsx` | new | component (grid with null cells) | transform | `app/ui/views/StateGrid.tsx` (generalise) | partial |
| `columnar-transposition/ui/ColumnBoard.tsx` | new | component (pointer and keyboard reorder) | event-driven | `app/algorithms/substitution/ui/HandBoard.tsx` (hand board, locks) and `app/algorithms/substitution/hand/board.ts` | partial |
| `columnar-transposition/ui/MoveButtons` | new | component | event-driven | `app/algorithms/substitution/ui/HandBoard.tsx` | partial |

Shared UI moves and changes (see section 7 for the owner):

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/ui/analysis/ScoreCurve.tsx` | move from `app/algorithms/substitution/ui/ScoreCurve.tsx` | component (SVG line, restart marks) | streaming | itself | exact |
| `app/ui/attacks/SearchRunner.tsx`, `app/ui/attacks/ReplayPanel.tsx`, `app/ui/attacks/useSearchRun.ts` | move from `app/algorithms/substitution/ui/` | component and hook | streaming | itself | exact |
| `app/ui/views/StateGrid.tsx` | modified: `rows` and `cols` props, defaults 4 and 4 | component | n/a | itself | exact |
| `app/ui/attacks/RankedTable.tsx` | modified: `SHOWN` (line 40) becomes a `limit` prop; add `sourceColumn` values "Primer", "Rails", "Width", "Restart" | component | transform | itself | exact |
| `app/ui/input/InputPanel.tsx` | modified: row 3 action slot for "Open in the lab" | component | request-response | itself, `keyArea` slot at line 51 | exact |
| `app/ui/attacks/AttackMap.tsx` | modified: `id="attack-<rowId>"` on the row | component | n/a | itself | exact |
| `app/ui/analysis/Heatmap26.tsx` | used unchanged | component | event-driven | itself | exact |
| `app/ui/analysis/KasiskiTable.tsx`, `IocChart.tsx`, `LetterBars.tsx` | used unchanged with copy props | component | transform | itself | exact |
| `app/ui/attacks/BreakSource.tsx` | used unchanged | component | event-driven | itself | exact |
| `app/ui/Icon.tsx` | not changed (no icon in Phase 4) | component | n/a | itself | exact |

Routes, lab, share and wiring:

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/catalogue/catalogue.json` | modified: six `available` flags (Autokey lines near 40-60 region, Enigma line 68, others per slug) | config | n/a | itself, `substitution` entry lines 22-30 | exact |
| `app/share/codec.ts` | modified: `SHARE_ALGORITHMS` lines 14-21 gain six values | service | n/a | itself | exact |
| `app/share/cipherPages.ts` | modified: six `CIPHER_PAGES` entries (`subst` block at lines 24-28) | config | n/a | itself | exact |
| `app/lab/LabPage.tsx` | modified: new first section `which-cipher` | route component | request-response | itself, `LabSection` at line 63 | exact |
| `app/lab/LabSectionNav.tsx` | modified: first entry `{ id: "which-cipher", label: "Which cipher" }` before line 6 | component | n/a | itself, lines 5-13 | exact |
| `app/lab/identify/IdentifyPanel.tsx` (or `app/ui/lab/*`) | new | component | request-response | `app/lab/sections/MeasureSection.tsx` | role-match |
| `app/lab/sections/HeatmapSection.tsx` | modified: "Read pairs as" ToggleGroup | component | event-driven | itself | exact |
| `app/lab/sections/DigramSection.tsx`, `RepeatSection.tsx`, `LetterSection.tsx` | modified for view toggles and readouts | component | event-driven | itself | exact |
| `app/lab/sections/MeasureSection.tsx` | modified: key length readout (`KeyLengthSection`) | component | transform | itself | exact |
| `app/share/OpenInLab.tsx` | new (no file exists yet) | component (router state) | event-driven | `app/share/CopyLink.tsx` | role-match |
| `app/routes/lab.tsx` | modified only if router state is read | route | request-response | itself, `HydrationGate` at line 51 | exact |

### Tests and end-to-end

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `tests/engine/<cipher>.test.ts`, `<cipher>.property.test.ts` | new | test (engine) | batch | `tests/engine/vigenere.test.ts`, `tests/engine/vigenere.property.test.ts` | exact |
| `tests/engine/<cipher>-rows.test.ts` | new | test (attack map rows) | batch | `tests/engine/substitution-rows.test.ts` | exact |
| `tests/engine/<cipher>-trace.test.ts` | new | test (`traceViolations`) | batch | `tests/engine/trace-contract.test.ts`, `tests/trials/rc4.test.ts` | exact |
| `tests/engine/<cipher>-reliability.test.ts` | new | test (lookup) | batch | `tests/engine/reliability-lookup.test.ts` | exact |
| `tests/trials/<cipher>.test.ts` | new | test (seeded trial reading the committed JSON) | batch | `tests/trials/monoalphabetic.test.ts` | exact |
| `tests/ui/<page>.test.tsx` | new | test (ui, browser) | event-driven | `tests/ui/attack-map.test.tsx`, `tests/ui/attack-index.test.tsx` | role-match |
| `e2e/<page>.spec.ts` | new | e2e | request-response | `e2e/substitution-search.spec.ts`, `e2e/routes.spec.ts` | role-match |
| Count tests (section 5) | modified | test | n/a | itself | exact |

**Count:** about 70 distinct paths. Each new algorithm folder repeats the same 12 to 15 files.

---

## Pattern Assignments

Each assignment names the analog, the file and symbol to copy, and what changes for the new page. Excerpts are short. The planner should copy structure from the analog and not invent a new shape.

### Autokey (`app/algorithms/autokey/`, controller-like page, request-response with worker attacks)

**Analogs:** `app/algorithms/vigenere/` (frame, share, examples, Kasiski leak); `app/algorithms/substitution/` (attack runner and reliability, replay).

- **Leak (D-17):** `app/ui/analysis/LeakSection.tsx`, `KasiskiTable.tsx` (props for copy, per Phase 3 M8), `IocChart.tsx`. The Vigenère page imports `LeakSection` from `app/ui/analysis/LeakSection` (`app/algorithms/vigenere/page.tsx` line 76 region). Use the same import for the two panels. The repeat-distance sentences are page code, not new analysis: `app/analysis/kasiski.ts` `repeatedSequences` (line 44) gives repeats and distances.
- **Engine:** `app/engine/vigenere.ts` `encrypt` (62), `decrypt` (66), `checkKey` (73), `lettersOf` (94). Autokey adds the plaintext to the key stream. Copy the shape (pure functions, discriminated check result).
- **Attacks:** primer hill climb is new (use the substitution climb shape: `app/algorithms/substitution/attacks/search.ts` and `searchJob.ts`). Probable word and per-chain are new small generators. Use `app/algorithms/vigenere/attacks/bruteForce.ts` as the generator shape (yield every `PROGRESS_EVERY` steps).
- **Key slot:** `app/algorithms/vigenere/inputRules.ts` for `keyErrorMessage` and length rules (1 to 12 letters). Copy the message functions.
- **Examples and practice:** `app/algorithms/vigenere/examples.ts` (`ExampleSource`, `withCiphertext`, lines 1-40). Practice text is a separate file, like `app/algorithms/substitution/practice.ts`, and its key is hidden (never in a link).
- **Share:** `app/algorithms/vigenere/share.ts` (`buildXPayload`, `applyXPayload` with `wrong-cipher`, text limit constant). Use `f: "text"` and a real step id, as Phase 3 did (`app/algorithms/affine/share.ts`). Mismatch M3 of Phase 3 still applies: `f` and `s` are required by `SharePayloadSchema` (`app/share/codec.ts` lines 23-31).
- **Reliability:** primer climb rates come from a committed JSON (section 6). The per-chain and word rows have their own rows in the same file or separate files.

### Enigma (`app/algorithms/enigma/`, component-heavy, worker staged search)

**Analogs:** `app/algorithms/substitution/` for the staged search (`searchRun.ts`, `replay.ts`, `results.ts`, `ui/SearchRunner.tsx`, `ui/ReplayPanel.tsx`, `ui/ScoreCurve.tsx`, `ui/useSearchRun.ts`); `app/algorithms/substitution/hand/board.ts` and `check.ts` for the crib marks.

- **Engine:** new `app/engine/enigma.ts`. Pure. Rotor wirings and reflector B come from the cited table (RESEARCH Don't Hand-Roll). Stepping with double step. No DOM import (lint rule for `app/engine/**`).
- **Stage 1 table and candidates:** new, sized by RESEARCH M2 (60 rotor orders times 26 cubed, 1,054,560 candidates). It needs its own limits constant, not `SEARCH_TEXT_LETTER_LIMIT` (`app/engine/substitution-search.ts` line 41 = 400). RESEARCH Pitfall 4 applies.
- **Stage 2 and 3:** `app/engine/substitution-search.ts` `runRestarts` (the restart climb with `SEARCH_STALL_LIMIT` line 33, `DEFAULT_RESTARTS` line 37, `MAX_RESTARTS` line 39). Copy the restart and stall shape. Enigma uses 20 restarts (measured) and digram scoring for the plugboard (RESEARCH Pitfall 2).
- **Crib view:** no analog for the slider-with-marks. Base UI Slider is used in `app/algorithms/caesar/ui/ShiftWheel.tsx` (Phase 3). Marks are plain cells, like `HandBoard.tsx`.
- **Signal path:** no pane kind (UI-SPEC Trace fit). The view reads tape and grid panes from `app/trace/types.ts` (`GridPane` lines 36-47). It reuses `app/ui/views/TapeRow.tsx` and `TapeWindow.tsx`. RESEARCH A4 (3 by 26 wiring grid) is ASSUMED; run `traceViolations` on one sample before the view is written.
- **Keys and link:** `SHARE_ALGORITHMS` value `enigma`. The link field `k` is one canonical text form: write and parse in one function (UI-SPEC Share links). Pattern: `app/algorithms/affine/share.ts`.
- **Practice:** `app/algorithms/substitution/practice.ts` shape: text, hidden settings, source line.
- **Check control:** "Check the top settings", compares with practice settings, reveals only on match. Pattern: `app/algorithms/substitution/hand/check.ts` (`check`-style discriminated result).
- **Double stepping example:** a button that sets a fixed setting and message (D-06). Pattern: `app/algorithms/substitution/examples.ts` (examples as data).

### Playfair (`app/algorithms/playfair/`, square and worker annealing)

**Analogs:** `app/algorithms/substitution/` (searchJob, search.worker, searchRun, results, quadgrams, reliability, replay). The Playfair annealing is new; the quadgram scorer and table loader are reusable.

- **Quadgram table:** `app/algorithms/substitution/quadgrams.ts` (`loadQuadgrams`, used by `tests/engine/quadgram-load.test.ts`). Reuse, do not copy. The binary is `app/analysis/data/english-quadgrams.q8` with `english-quadgrams.meta.json` (`floor` 0.01, `lo` -7.980079, `hi` -2.487039 per RESEARCH).
- **Scorer:** `app/engine/substitution-search.ts` `prepareText` and `scoreKey` (used by `tests/engine/search-job.test.ts` line 16). Digram scoring for Playfair is new code on `app/analysis/ngram.ts` and `app/analysis/bigram.ts`.
- **Worker job:** `app/algorithms/substitution/attacks/searchJob.ts` (`PROGRESS_INTERVAL_MS` line 19) and `search.worker.ts`. Copy the job shape, which posts progress and a final result. The Playfair climb must yield about every 500 evaluations (`SEARCH_PROGRESS_EVERY` line 34).
- **Results and replay:** `app/algorithms/substitution/results.ts`, `replay.ts`, `searchRun.ts` (run state; messages from another job never change the run, per `tests/engine/search-run.test.ts`). Move the UI (`ReplayPanel`, `SearchRunner`) to `app/ui/attacks/` first (section 7).
- **Heatmap:** `app/ui/analysis/Heatmap26.tsx` used unchanged (J row and column empty, as UI-SPEC says). Keyboard model: `app/algorithms/vigenere/views/TabulaRecta.tsx` with `app/ui/views/useRovingGrid.ts` (`frameProps` and `cellProps`).
- **Square:** `app/ui/views/StateGrid.tsx`, generalised to 5 by 5 (currently fixed at 4 by 4, `SIDE = 4`, per UI-SPEC Shared components; the AES regression test stays).
- **Reliability:** section 6. Playfair text cap is its own (research Pitfall 4).
- **Check control:** compares decrypted text with the practice plaintext (UI-SPEC Playfair). Copy the pattern in `app/algorithms/substitution/hand/check.ts`.

### Hill (`app/algorithms/hill/`, matrix and known-plaintext solve)

**Analogs:** `app/algorithms/affine/` (engine with gcd and inverse, `SolvePanel.tsx` for the two-pair solve, `KeySearch.tsx`, `AffineKeyArea.tsx`, `MappingPicture.tsx`, `share.ts`, `practice.ts`, `reliability.ts`).

- **Engine:** new `app/engine/hill.ts`. Use `app/engine/affine.ts` gcd and inverse helpers as the shape (inverse by extended Euclid). Determinant check: gcd with 26 must be 1 (D-16). Known-plaintext solve: adjugate times inverse of the plaintext matrix (RESEARCH Don't Hand-Roll).
- **Solve UI:** `app/algorithms/affine/ui/SolvePanel.tsx` (two-pair solve, form and results). Copy the result states (none, one, several).
- **Matrix picture:** `app/algorithms/affine/ui/MappingPicture.tsx` for the SVG picture pattern. The Hill matrix uses `StateGrid` (generalised) and NumberFields (Base UI NumberField is in use in the input panel).
- **Key area:** `app/algorithms/affine/ui/AffineKeyArea.tsx` (key slot). Use the `keyArea` slot of `InputPanel` (`app/ui/input/InputPanel.tsx` line 51).
- **Share:** the size and matrix entries in one text form (UI-SPEC). Pattern: `app/algorithms/affine/share.ts`.
- **Reliability:** Hill has no measured search. The known-plaintext solve is exact (no rate). The "Brute force over keys" row is text only. No `reliability.json` is needed for Hill unless the planner adds a search.

### Rail fence (`app/algorithms/rail-fence/`, grid and rail count search)

**Analogs:** `app/algorithms/caesar/` for the single-number key and the ranking (`reliability.ts`, `ShiftWheel`-free `CaesarKeyArea.tsx`, `keyRows.ts`); `app/ui/attacks/RankedTable.tsx` for the ranking table (`limit` 10 or 9 rows, `sourceColumn` "Rails"); `app/ui/views/StateGrid.tsx` (generalised) for the zigzag.

- **Engine:** new `app/engine/railfence.ts`. Round trip and rail recovery (RESEARCH validation table). Vector: WEAREDISCOVEREDFLEEATONCE, 3 rails gives WECRLTEERDSOEEFEAOCAIVDEN (RESEARCH check-vectors).
- **Ranking:** `app/analysis/shiftRanking.ts` is the Caesar ranking. Rail ranking uses the same pattern on `app/analysis/ngram.ts` scores (quadgram sum). Copy the structure from `shiftRanking.ts`.
- **Letter charts:** `app/ui/analysis/LetterBars.tsx` (two identical charts, `role` props).
- **Reliability:** rail count rates from M4 (20 of 20 at 50 to 400 letters per RESEARCH). Measured file in section 6 format.

### Columnar transposition (`app/algorithms/columnar-transposition/`, grid and hand reorder with search)

**Analogs:** `app/algorithms/substitution/hand/board.ts`, `hand/check.ts`, `hand/hints.ts`, `ui/HandBoard.tsx` (hand board with locks and keyboard), `app/algorithms/substitution/searchRun.ts` and `attacks/searchJob.ts` (climb and replay). `app/ui/views/StateGrid.tsx` for the grid.

- **Engine:** new `app/engine/columnar.ts`. ZEBRAS vector: WEAREDISCOVEREDFLEEATONCE gives EVLNACDTESEAROFODEECWIREE (RESEARCH check-vectors).
- **Hand board:** `app/algorithms/substitution/hand/board.ts` (state of the board, moves) is the closest state model. Columns are blocks, not letters, so the model is new. Keep the same discipline: pure state, tests in `tests/engine/hand-board.test.ts` (which imports `hand/board` and `hand/hints`).
- **Keyboard:** pick-up, Left, Right, Space, Escape (UI-SPEC). `HandBoard.tsx` has the roving keyboard; `app/ui/views/useRovingGrid.ts` has the grid keys.
- **Search:** full enumeration up to the width the planner sets, climb above it (RESEARCH M4 and UI-SPEC). Use `searchJob.ts` shape. Replay is shown only when a climb ran.
- **Reliability:** width and order rates from M4 (section 6 format).

### Lab "Which cipher is this?" (`app/lab/`, identification)

**Analogs:** `app/lab/model.ts` (`labModel`, the lab's text statistics), `app/lab/reference.ts` (English reference values), `app/lab/sections/MeasureSection.tsx` (`MeasureSection`, `KeyLengthSection`), `app/analysis/*` (`ioc.ts`, `kasiski.ts`, `candidates.ts`, `frequency.ts`, `english.ts`, `bigram.ts`, `ngram.ts`, `columns.ts`).

- **Placement:** `app/lab/LabPage.tsx` `LabSection` (line 63 region) renders each section with its id and heading. The new section is first. Its id `which-cipher` is public and never changes after release (D-07).
- **Nav:** `app/lab/LabSectionNav.tsx` lines 5-13 (seven entries today). Add `which-cipher` as the first entry (eight entries, UI-SPEC).
- **Statistics:** nine measurements are listed in RESEARCH M5 and UI-SPEC. Entropy and displacement are new (`app/analysis/entropy.ts` does not exist; Phase 3 planned it, check). Reuse `ioc.ts` and `english.ts` (`ENGLISH_IOC` line 13, `RANDOM_IOC` line 16).
- **Ranking:** distance-based (RESEARCH Pitfall 8). No range-fit. The tie rule is not measured (Mismatch F).
- **Reference values:** `app/lab/reference.ts` (`REFERENCE_LAGS` used in `tests/engine/lab-reference.test.ts` line 51). Add the new English reference values as a committed, sourced constant (UI-SPEC C68).
- **Reason links:** set view state in the lab state, not the address (UI-SPEC "Reason links"). Pattern: `app/lab/sections/HeatmapSection.tsx` and `app/lab/model.ts` for the view state, not `location`.
- **Test:** `tests/engine/lab-model.test.ts` (assertions on counts and digram values). Copy its style for the identification statistics test. Add the trials test in section 6 for the ranking accuracy.

---

## Shared Patterns

### Page frame, sections and header
- **Source:** `app/ui/algorithm/AlgorithmPage.tsx` (`AlgorithmHeader`, `AlgorithmBody`), `app/ui/algorithm/SectionNav.tsx`, `app/routes/cipher.tsx` (lines 58-70, `HydrationGate` at line 70).
- **Apply to:** all six new pages.
- **Rule:** the four sections are `overview`, `how-it-works`, `what-it-leaks`, `how-it-breaks` (substitution `SECTIONS`, `app/algorithms/substitution/page.tsx` lines 96-102). Attack anchors are added to the hash reader list only (`HASH_IDS`), never to `SECTIONS`.

### Share state and the fragment
- **Source:** `app/share/codec.ts` (`SHARE_ALGORITHMS` 14-21, `SharePayloadSchema` 23-31, `MAX_LINK_FRAGMENT_CHARS` line 8), `app/share/readLink.ts` (`sectionInHash`, line 14), `app/share/useFragmentState.ts`, `app/share/cipherPages.ts`.
- **Rule:** the payload key is `s1`. Bare keys are section or anchor ids. Hash reading happens in an effect (`sectionInHash`, `app/algorithms/substitution/page.tsx` line 143 and the AES example at `app/algorithms/aes/page.tsx` line 361).
- **Wrong-cipher banner:** `bannerOf` (`app/share/BadLinkBanner.tsx`). `CIPHER_PAGES` supplies the name and route. Phase 3 M11 is done for the four monoalphabetic pages, so the new values only need the map entries.

### Attack run, progress and results
- **Source:** `app/workers/useAttack.ts` (hook, preload, terminate), `app/ui/attacks/AttackRunner.tsx`, `app/ui/attacks/AttackMap.tsx`, `app/ui/attacks/RankedTable.tsx`, `app/ui/attacks/ReliabilityNote.tsx`, `app/ui/attacks/Markers.tsx`.
- **Rule:** the reliability note goes above Run for searches and under the ranking for hand rankings (UI-SPEC C56).

### Technique field (attack index)
- **Source:** `app/attacks/types.ts` `AttackMapRow` (`technique` field, lines 110-120 region, `AttackTechnique` interface above it), `app/attacks/techniques.ts` (grouping; `techniqueCount`).
- **Rule:** one name per technique id. The attack index counts techniques by id. Use the ids from UI-SPEC "Attack map rows and public anchors" (for example `primer-hill-climb`, `crib-dragging`, `staged-search`, `quadgram-anneal`, `known-plaintext`, `brute-force-keys`, `brute-force-rails`, `column-anagramming`). `brute-force-keys` and `known-plaintext` already exist on other pages with the names "Brute force over keys" and "Known plaintext" (UI-SPEC copies them exactly).

### Feasibility rule for the none-known list
- **Source:** `e2e/attacks.spec.ts` lines 151-157.
- **Rule:** only the AES `full-key` row may have `feasibility: "none-known"`. Phase 4 rows must use `practical`, `toy-only` or `misuse-only`. A new row with `none-known` fails this e2e test.

### Errors and copy
- **Engine errors:** throw `RangeError` for impossible parameters (`app/algorithms/vigenere/attacks/bruteForce.ts`). Return a discriminated union for user checks (`checkKey` in `app/engine/vigenere.ts`).
- **UI errors:** copy from the page's `inputRules.ts` (Vigenère, line set not re-read) or the page's key area module.
- **Never** `dangerouslySetInnerHTML` for user text.

### Data files with source records
- **Source:** `app/algorithms/substitution/attacks/reliability.json` (`source` block, `measured`, `seed`, `measure` block), `app/analysis/data/english-bigrams.json`, `app/algorithms/vigenere/examples.ts` (`ExampleSource`).
- **Rule:** every measured value has a source block, a measured date and the script name. The copy quotes only values in the file (UI-SPEC Reliability rule).

### Accessibility and the roving grid
- **Source:** `app/ui/views/useRovingGrid.ts` (`frameProps`, `cellProps`, Home and End, Ctrl+Home and Ctrl+End), `app/algorithms/vigenere/views/TabulaRecta.tsx`, `app/algorithms/aes/ui/RoundStrip.tsx`.
- **Rule:** one tab stop per grid. Player keys do not fire inside grids or sliders.

---

## Worker protocol (section 4 of the request)

**Registering an attack.**
1. Create `app/algorithms/<slug>/attacks/index.ts` exporting `attacks: AttackRegistry` with prefixed keys, for example `"playfair/quadgram-anneal": (params) => anneal(params as AnnealParams)`. Pattern: `app/algorithms/vigenere/attacks/index.ts` lines 9-13.
2. The worker globs `../algorithms/*/attacks/index.ts` (`app/workers/attack.worker.ts`, glob near line 12) and merges with `Object.assign` (merge loop near lines 19-21). No edit to the worker is needed for a new page.
3. A duplicate key overwrites silently. Add a test that asserts every key in the merged registry is unique and prefixed by its folder (no test exists today; the substitution and AES keys are unprefixed, see the summary item 4).
4. Factories validate parameters and throw `RangeError` synchronously (before the generator starts). The worker turns a throw into an `error` message (`attack.worker.ts`, the `try` around `factory(message.params)`).
5. `AttackRegistry` and `AttackFactory` types are in `app/attacks/types.ts`. `AttackRun<R>` is a generator of `AttackProgress` (`done`, `total`, `label`, `snapshot`).

**Messages (`app/workers/protocol.ts`).**
- `StartMessage` (lines 5-10): `type: "start"`, `jobId`, `attack`, `params`. Only message the page sends.
- `ProgressMessage` (lines 18-24): `type: "progress"`, `jobId`, `done`, `total`, `label`, `snapshot`. Plain data only.
- `DoneMessage` (line 28): posted once, nothing follows it.
- `ErrorMessage` (line 35): `message` text.
- `FromWorker` union (line 42).
- There is no cancel message. Cancel is `terminate()` (`app/workers/useAttack.ts` lines 48-51). A busy loop cannot read a message, so the page never sends one.

**Budgets and limits (values in the code now).**
- Harness: `DEFAULT_HARNESS_OPTIONS` in `app/workers/harness.ts` lines 27-30: `sliceMs: 40`, `progressIntervalMs: 50`. Progress is posted at the first yield after the interval, so the throttle is in the harness, not in each attack.
- Yield contract: `app/attacks/types.ts` (comment above `AttackRun`): at most a few milliseconds of work between yields.
- Substitution search constants, `app/engine/substitution-search.ts`: `SEARCH_STALL_LIMIT` 1000 (line 33), `SEARCH_PROGRESS_EVERY` 500 (line 34), `SEARCH_LOG_LIMIT` 500 (line 35), `DEFAULT_RESTARTS` 20 (line 37), `MIN_RESTARTS` 1 (line 38), `MAX_RESTARTS` 60 (line 39), `SEARCH_TEXT_LETTER_LIMIT` 400 (line 41). Do not reuse the 400 cap for Playfair (RESEARCH Pitfall 4). Give each Phase 4 cipher its own constant.
- Substitution job: `app/algorithms/substitution/attacks/searchJob.ts` `PROGRESS_INTERVAL_MS` 75 (line 19). The worker may set its own interval; the harness interval still applies.
- Engine limits, `app/engine/limits.ts`: `KEY_MAX_LETTERS` 64 (line 2), `PLAYER_CHAR_LIMIT` 400 (line 3), `ANALYSIS_CHAR_LIMIT` 4000 (line 4). The UI-SPEC share cap is 400 input characters and 2000 link characters (`MAX_LINK_FRAGMENT_CHARS`, codec line 8).
- Worker count: not capped in the code. RESEARCH Pitfall 9 measured 8 workers at about double the per-worker time. The cap is not measured (Mismatch I). Use one worker per job and state it.

**Progress and cancel on the page.**
- `useAttack()` (`app/workers/useAttack.ts` line 34) returns `{ state, preload, start, cancel, reset }`. The interface starts at line 17 (`AttackState`) and line 36 (`preload` type).
- `preload` creates a worker before Run. Pattern: `app/algorithms/aes/ui/AesAttacks.tsx` lines 337-345 (effect calls `preload()`). The new pages do the same in an effect, never during render.
- `preloadedRef` (line 44) marks a worker made by preload that has not run a job. Terminate resets it (lines 48-51).
- Escape cancels a running search when focus is in the run area (UI-SPEC). The button is the normal cancel.

**Hydration gate.**
- `app/ui/HydrationGate.tsx` and `app/ui/useHydrated.ts`. `app/routes/cipher.tsx` line 70 wraps the page in `HydrationGate`. `app/routes/lab.tsx` line 51 does the same for the lab. The gate and the hook are the way to keep `window`, `localStorage`, `Worker` and canvas out of server rendering (CLAUDE.md). Read the hash, the lab text and the worker only after hydration.

---

## Reliability file pattern (section 3 of the request)

Template: the substitution folder, measured in Phase 3, is the closest complete example.

1. **Script:** `scripts/measure-substitution.mjs`. Header comment (lines 1-12) gives usage: `--corpus PATH --out PATH --date YYYY-MM-DD --seed N --texts N --length N [--restarts N] [--part I --of K] [--purpose grid|restart-study]`, and `--combine --corpus PATH --parts DIR --out PATH --date YYYY-MM-DD --seed N`. The script runs the page's own engine through `loadEngine` (`scripts/measure-common.mjs` line 134), so it measures the shipped code, not a copy.
2. **Shared helpers:** `scripts/measure-common.mjs` exports `REPO_ROOT` (line 29), `MIN_CORPUS_BYTES` (30), `parseOptions` (34), `checkCorpus` (62), `corpusLetters` (98), `mulberry32` (116), `sha256File` (127), `loadEngine` (134), `writeResult` (146), `runMain` (154). New scripts import these. Edits to this file are a shared change (section 7).
3. **Parallel parts:** the substitution script writes part files (kind `substitution-part`, read by `--combine`). Use the same for Playfair, Enigma and the identification runs, so long runs can be split across processes (RESEARCH: ten processes limit).
4. **Committed file:** `app/algorithms/<slug>/attacks/reliability.json` with keys `source` (title, author, url, licence, retrieved, corpusSha256, corpusLetters), `measured`, `seed`, `restarts`, `measure` (ranking, success, sampling, script), `rows` (`letters`, `texts`, `successes`, `rate`), and optional `restartStudy.rows`. Copy the shape from `app/algorithms/substitution/attacks/reliability.json`.
5. **Lookup:** `app/algorithms/<slug>/reliability.ts` imports the JSON, casts it to a typed table, and reads the band with `bandFor` (`app/attacks/reliabilityLookup.ts` line 38). `lookupReliability` (line 57) is the generic lookup. The substitution `reliability.ts` header (lines 1-12) explains the rule: the largest measured length at or below the text's letters, capped at its own limit; then the largest restart count at or below the chosen count. If the file is absent, the status is `not-measured` and the note gives no rate.
6. **Trials test:** `tests/trials/monoalphabetic.test.ts` (lines 1-30 read) reads the committed JSON and runs the page's example with a seed, and asserts the result against the stored band. It does not measure anything new. Copy it for each page (`tests/trials/<slug>.test.ts`).
7. **Engine test for the lookup:** `tests/engine/reliability-lookup.test.ts` (existing) covers the generic lookup; add one per page for the cap and the not-measured case.
8. **Research scripts:** the measurement scripts named in RESEARCH (`m1-playfair-trials.mjs`, `m2-enigma-trials.mjs`, `m3-autokey.mjs`, `m4-transposition.mjs`, `m5-identify.mjs`, `m6-driver.mjs` and `lib/`) are in the handoff folder, not in the repository. This pass did not check that folder. They must be ported into `scripts/measure-<slug>.mjs` using the repository engine (the research copies are not product code, per RESEARCH "Open Items").

---

## Section 5: Count-sensitive and list-sensitive tests

These grow when six pages and one lab section are added. Each row names the file, the line, what it asserts, and the change.

| # | File and line | Asserts today | Change for Phase 4 |
|---|---------------|---------------|--------------------|
| 1 | `tests/engine/catalogue.test.ts` line 47 | `ENTRIES` length 42 | Unchanged (no entry added). Confirm |
| 2 | `tests/engine/catalogue.test.ts` lines 50-53 (families in order) | `FAMILIES` (10 families) | Unchanged if the six new entries use existing families. Check the Playfair, Hill, rail and columnar family names in the catalogue. A new family changes this list and the "10 families" string |
| 3 | `tests/engine/catalogue.test.ts` lines 76-85 | `available` slugs: aes, affine, atbash, caesar, substitution, vigenere | Add autokey, enigma, playfair, hill, rail-fence, columnar-transposition (twelve slugs) |
| 4 | `tests/engine/catalogue.test.ts` lines 79-83 | Subtitles for atbash, vigenere, aes | Add a truthy subtitle check for each new available entry (catalogue subtitles are in the JSON) |
| 5 | `tests/engine/catalogue.test.ts` lines 117-119 | `summaryLine()` "42 pages in 10 families. 6 open." and `openCount()` 6 | "42 pages in 10 families. 12 open." and 12 |
| 6 | `tests/engine/catalogue.test.ts` lines 123-124, 136 | `filterByStatus` "topic" 7 and "all" 42; `groupByFamily` total 42 | Unchanged |
| 7 | `tests/engine/share/lab-handoff.test.ts` line 53 | `Object.keys(CIPHER_PAGES)` length 6 | 12. Lines 50-52 compare with `SHARE_ALGORITHMS` (automatic) |
| 8 | `tests/engine/share/lab-handoff.test.ts` lines 68-70 | One example `CIPHER_PAGES` entry (substitution) | Add one check per new value, or keep as is |
| 9 | `tests/engine/share/monoalphabetic-share.test.ts` line 46 and lines 66-70 | Round trip for atbash, affine and subst with `f: "text"` | Add a round trip for each new value, with its own describe block |
| 10 | `tests/engine/attack-map-technique.test.ts` lines 1-6 | `ALL_ROWS` built from `VIGENERE_ATTACK_MAP` and `AES_ATTACK_MAP` only | Add the six new maps (Phase 3 maps were not added here, so Caesar etc. are also missing; add all ten) |
| 11 | `tests/engine/attack-map-technique.test.ts` line 69 | `ALL_ROWS` length 9 | Sum of all rows on all pages (update with the maps) |
| 12 | `tests/engine/attack-map-technique.test.ts` lines 12-40 (`EXPECTED_TECHNIQUE`) and line 90 | One expected id and name per row key, length equals `ALL_ROWS.length` | One entry per new row. Use the UI-SPEC row table (section "Attack map rows and public anchors") for ids and names |
| 13 | `tests/engine/substitution-rows.test.ts` lines 5-60 | Row id list and techniques for substitution | Copy this file for each new page (`<cipher>-rows.test.ts`) with the UI-SPEC row ids |
| 14 | `tests/ui/attack-index.test.tsx` line 28 | `TOTAL_ROWS` summed from `PAGE_ROWS` | Add the six maps to `PAGE_ROWS` (its list of pages is hard-coded at the top of the file; not read in full in this pass, check) |
| 15 | `tests/ui/attack-index.test.tsx` lines 115, 180-181, 197 | Link count equals `TOTAL_ROWS`; "N algorithms" text; full list length | Recheck after the maps are added. The count in the summary line ("{n} techniques on {m} pages") is computed (UI-SPEC) |
| 16 | `tests/ui/page.test.tsx` lines 151-161 | `/ciphers/<slug>` is a planned page (a slug that stays planned) | Pick a slug that is still planned after this phase (for example `hill` will be open, so choose from the remaining planned entries) |
| 17 | `e2e/attacks.spec.ts` lines 3-9 (imports) and 11-18 (`PAGES`) | Ten monoalphabetic and Vigenère and AES maps | Add the six new maps and import them |
| 18 | `e2e/attacks.spec.ts` line 157 | `noneKnown` list is `["aes:full-key"]` | Unchanged. New rows must not use `none-known` (see Shared Patterns) |
| 19 | `e2e/lab.spec.ts` line 8 and lines 41-46 | `CLASSICAL_FAMILIES` (Monoalphabetic, Polyalphabetic) and the expected list of available classical slugs | Add `autokey` and `enigma` (Polyalphabetic). Check the family of the other four new entries before adding them |
| 20 | `e2e/alias.spec.ts` lines 5-9 (`PAGES`, three entries) and line 85 (second list including substitution) | Alias and heading checks | Add the new slugs and headings to the list at line 85 (not read in full; check the list that holds them) |
| 21 | `e2e/open-in-lab.spec.ts` line 140 | List of `[path, heading]` pairs for pages | Add six pairs |
| 22 | `e2e/share.spec.ts` line 243 (table with slug and name) | Slug and name rows for share tests | Add six rows if the test iterates the table |
| 23 | `e2e/responsive.spec.ts` line 9 | List of `{ name, address }` pages | Add six rows |
| 24 | `e2e/smoke.spec.ts` line 68 | List of `{ slug, run }` with a Run label | Add rows for the pages with a worker run |
| 25 | `tests/engine/lab-model.test.ts` and `tests/engine/lab-reference.test.ts` | Counts for the existing lab measures (26 letters, 20 lags) | Unchanged unless the identification reuses the model. New identification tests add their own counts |
| 26 | Lab nav count | No test found that counts `LAB_NAV_SECTIONS` (it has seven entries at `app/lab/LabSectionNav.tsx` lines 5-13). Search for tests that name the lab sections before changing the nav | Eight entries after the change. Check `tests/ui` and `e2e/lab.spec.ts` for the section list |

---

## Section 7: Shared files and plan conflicts

Each row is a file that two or more plans would touch. The owner column is the plan that should edit it. Other plans only read it.

| File | Touched by | Recommended owner | Notes |
|------|-----------|-------------------|-------|
| `app/catalogue/catalogue.json` | all six pages (flip), home count | one final "registration" plan, or the planner's first plan | Flip only the page that is done, in the page's own plan, to keep the page reachable only when complete. Do not flip before the page exists (`PlannedPage` otherwise) |
| `app/share/codec.ts` (`SHARE_ALGORITHMS`) | six pages | one plan adds all six values at once | Additive. Existing links still decode |
| `app/share/cipherPages.ts` | six pages | same plan as codec | Type-checked against `SHARE_ALGORITHMS` |
| `tests/engine/catalogue.test.ts` | six pages (lines 76-85, 117-119) | final registration plan | Counts |
| `tests/engine/share/lab-handoff.test.ts`, `monoalphabetic-share.test.ts` | six pages | final registration plan | Counts |
| `tests/engine/attack-map-technique.test.ts` | six pages (rows, technique ids) | final registration plan | Ids must be unique per name |
| `tests/ui/attack-index.test.tsx` | six pages | final registration plan | `PAGE_ROWS` list |
| `e2e/attacks.spec.ts`, `e2e/lab.spec.ts`, `e2e/alias.spec.ts`, `e2e/open-in-lab.spec.ts`, `e2e/responsive.spec.ts`, `e2e/smoke.spec.ts`, `e2e/share.spec.ts` | six pages | final registration plan (or each page adds its own row) | Lists. Merge conflicts are likely if two plans edit the same list |
| `app/lab/LabPage.tsx`, `app/lab/LabSectionNav.tsx`, `app/lab/sections/*` | lab identification plan, and digram and letter view toggles | lab plan owns all of them | Nav is seven to eight entries |
| `app/ui/views/StateGrid.tsx` | Playfair (5 by 5), Hill (2 by 2 and 3 by 3), rail zigzag, columnar grid | one plan generalises it first (rows, cols) with the AES regression test | Other plans depend on it, so run it first |
| `app/ui/attacks/RankedTable.tsx` (`SHOWN` line 40 to `limit`; `sourceColumn`) | Autokey, rail fence, columnar, Playfair, Enigma stage 1 | one plan | Used by many pages |
| `app/ui/input/InputPanel.tsx` (action row slot for "Open in the lab") | all six pages and the Vigenère page | one plan | Vigenère and AES render it, so changes need the existing tests to pass |
| `app/ui/attacks/AttackMap.tsx` (`id="attack-<rowId>"`) | all six pages | one plan | Small change |
| `app/algorithms/substitution/ui/ScoreCurve.tsx`, `SearchRunner.tsx`, `ReplayPanel.tsx`, `useSearchRun.ts` (moves to `app/ui/`) | substitution (its own imports), Playfair, Enigma stage 2, Autokey climb, columnar climb | one plan does the move first | Substitution page imports change in the same plan |
| `app/ui/analysis/KasiskiTable.tsx`, `IocChart.tsx` (copy props) | Autokey, lab identification | the Autokey plan (Phase 3 M8 is not yet done, check) | Two UI tests import these paths |
| `app/share/OpenInLab.tsx` (new) and `app/routes/lab.tsx` (router state read) | six pages, lab | one plan (new file) | No code uses router state today (Phase 3 M5). Validate length and type |
| `app/engine/limits.ts` | per-cipher limits | one plan | Add constants, do not change existing ones |
| `app/attacks/types.ts` | none expected | n/a | `technique` already present |
| `app/workers/*` | none expected | n/a | Protocol is fixed |
| `react-router.config.ts`, `app/routes.ts` | none expected | n/a | Prerender list and routes are automatic |
| `scripts/measure-common.mjs` | every measure script | one plan (if a helper is added) | Edits conflict; add helpers only in one plan |
| `scripts/postbuild.mjs` | none expected | n/a | Check the CSS links for new pages after the first build (`linkPageStyles`) |
| `app/algorithms/vigenere/page.tsx` | Autokey (LeakSection), share map | the Autokey plan only reads it | Large file (1175 lines in Phase 3), use grep |

---

## Mismatches and open items

| ID | Severity | Source says | Code or other source says | Resolution used here |
|----|----------|-------------|---------------------------|----------------------|
| A | high | UI-SPEC D-14 row: Playfair "Usually works (19 of 20)" at 300 letters, "at the 15 second checkpoint budget" | RESEARCH M1: the 15 and 30 second columns are checkpoints of one anytime run, not a 15 second schedule. Own 5 second schedule at 300 letters is 16 of 20 (0.80). Band line in `app/attacks/reliabilityLookup.ts` `bandFor` (line 38): check its thresholds before quoting a band | The planner must either measure a dedicated 15 second schedule, or state the 5 second rate and its band. Do not copy the 15 second figure without that measurement (D-22) |
| B | high | UI-SPEC: "Lab nav: eight entries" with `which-cipher` first | `app/lab/LabSectionNav.tsx` has seven entries | Add one entry. No conflict, noted for the count tests (section 5 row 26) |
| C | medium | UI-SPEC component inventory: 9 Base UI modules, 57 import statements | Phase 3 PATTERNS counted 39 import statements across the same nine modules. Not recounted in this pass | Recount with the grep in UI-SPEC before the planner uses the count as a budget |
| D | medium | UI-SPEC Design System: Base UI `1.9.0` installed | CLAUDE.md lists 1.10.0. Phase 3 M14 noted the same | Use the installed version (UI-SPEC) and tell the user |
| E | high | D-02 and research: Enigma published vector not found | RESEARCH row 9 and Open Item 5: the 1930 message did not reproduce | The "About the checks" copy uses the not-claimed wording until a vector passes (UI-SPEC "About the checks"). Do not write a vector test that claims a match |
| F | high | D-10 and UI-SPEC: ties beyond Autokey and Enigma use a closeness rule. UI-SPEC cites a fallback "C94" | "C94" is not defined in the files read in this pass. RESEARCH row 7: the closeness rule is not measured | Measure the tie rule before the ranking is written. Do not invent the threshold |
| G | medium | RESEARCH A4 (3 by 26 Enigma wiring grid fits the trace) | ASSUMED, not run | Run `traceViolations` on one Enigma sample in the first Enigma plan |
| H | medium | RESEARCH M1 to M6 scripts in `.git/gsd-handoff/phase4-research/` | Not in the repository. This pass did not read that folder | Port the scripts into `scripts/` (section 6, item 8) |
| I | medium | UI-SPEC does not cap worker count | RESEARCH Pitfall 9: 8 workers roughly doubled per-worker time (M6). The cap of about 4 is ASSUMED | Measure on the target machine before the cap is set |
| J | low | UI-SPEC shared components: `ReplayPanel` and `SearchRunner` move to `app/ui/attacks/` | Both are still in `app/algorithms/substitution/ui/` (checked with `git ls-files`) | The move is still needed (section 7) |
| K | medium | RESEARCH Pitfall 4 and UI-SPEC: Playfair text cap | `SEARCH_TEXT_LETTER_LIMIT` is 400 (`app/engine/substitution-search.ts` line 41). Playfair was measured at 600 and 1000 letters | Give Playfair its own limit (1000 or more, decided by the planner) |
| L | low | UI-SPEC Enigma: "Replay" copy depends on the climb accepting only improving moves | Not verified for the Enigma stage 2 climb (new code) | Planner confirms in the climb code (UI-SPEC Open Item 27) |
| M | medium | Attack keys: UI-SPEC and RESEARCH use bare ids such as `primer-hill-climb` for rows | Attack registry keys need folder prefixes (section 4 item 4). Row ids and registry keys are different namespaces | Keep row ids as UI-SPEC gives them; registry keys use the prefix form |
| N | medium | UI-SPEC: "Open in the lab" on the six pages, "no code calls navigate with state" (Phase 3 M5) | Unchanged in this pass | New code. Validate the state as untrusted (type and length 4000, `ANALYSIS_CHAR_LIMIT`) |
| O | low | UI-SPEC: "Icon map: no new icon" | `app/ui/Icon.tsx` unchanged | Consistent. The Phase 3 `lock` icon is already there (verify) |

---

## No Analog Found

| File | Role | Data flow | Reason | Guidance |
|------|------|-----------|--------|----------|
| `app/engine/enigma.ts` (rotors, stepping, plugboard) | utility | transform | No rotor or stepping code exists | RESEARCH Architecture and Don't Hand-Roll. Wirings from the cited table, checked by round trip and stepping tests |
| `app/engine/playfair.ts` annealing (moves: cell swap, row swap, column swap, reflection) | service | streaming | The Phase 3 hill climb was not measured on Playfair (RESEARCH Alternatives) | Write the annealing new, with the measured schedule (`T0 = L/15`, `T1 = L/150`, RESEARCH M1) |
| `app/engine/hill.ts` (mod 26 inverse, adjugate, known-plaintext solve) | utility | transform | Affine has a 2 by 2 analog only, not for matrices | New code, RESEARCH check-vectors list |
| `app/engine/columnar.ts` (order enumeration and climb) | service | streaming | No columnar code exists | New code, RESEARCH M4 |
| `app/engine/railfence.ts` | utility | transform | No zigzag code exists | New code, RESEARCH check-vectors |
| `app/ui/attacks/*` slider with marks (crib strip) | component | event-driven | No slider with cell marks | Base UI Slider plus plain cells |
| `app/ui/analysis/PairReverse.tsx` (Playfair pair and reverse) | component | transform | No such view | Values computed from the square, tested for every ordered pair |
| Open in the lab hand-off (router state) | service | event-driven | No `navigate(..., { state })` and no `location.state` read (Phase 3 M5) | New code, validate as untrusted |
| Autokey primer hill climb and probable word | service | streaming | Only the substitution climb is similar | Write new, use the substitution climb shape |
| Identification (nine statistics and distance ranking) | utility | transform | Range-fit is rejected by RESEARCH Pitfall 8; no distance ranking exists | Write new in `app/analysis/` or `app/lab/identify/`; tie rule not measured (Mismatch F) |
| Entropy and displacement coincidence | utility | transform | `app/analysis/entropy.ts` is not in the tracked list | Write new, with the null rules from `app/analysis/ioc.ts` |

---

## Metadata

**Analog search scope:** `app/algorithms/` (all six Phase 3 and Phase 2 folders and the registry), `app/analysis/`, `app/attacks/`, `app/engine/`, `app/share/`, `app/workers/`, `app/ui/` (attacks, input, analysis, views, algorithm), `app/lab/`, `app/routes/`, `app/catalogue/`, `scripts/`, `tests/` (engine, ui, trials), `e2e/`.

**Verified in this pass:** the tracked file list of each directory above (`git ls-files`), the registry, codec, cipher pages, routes, react-router config, attack worker, protocol, harness options, attack types, limits, substitution page sections and hash ids, substitution reliability JSON and TypeScript header, the measurement helper exports, the trials test header, catalogue entries for substitution and enigma, the count tests named in section 5, and the e2e PAGES and family lists.

**Not read in depth (check before the planner depends on it):** `app/lab/model.ts`, `app/lab/reference.ts`, `app/lab/sections/*` bodies, `app/ui/HydrationGate.tsx`, `app/workers/useAttack.ts` body beyond the cited lines, `app/ui/input/InputPanel.tsx` body, `app/ui/attacks/AttackRunner.tsx` body, `app/attacks/reliabilityLookup.ts` thresholds (`bandFor` line 38), `app/engine/rng.ts`, `tests/ui/attack-index.test.tsx` `PAGE_ROWS` (top of file), `e2e/alias.spec.ts` line 85 list, the catalogue entries of the six new slugs (only substitution and enigma were read), `scripts/measure-substitution.mjs` body.

**Pattern extraction date:** 2026-12-28
