# Phase 4: Remaining Classical Ciphers - Research

**Researched:** 2026-12-25
**Domain:** Classical cipher engines, staged attacks in Web Workers, statistical cipher identification
**Confidence:** HIGH for measured results, MEDIUM for design answers that depend on the decisions flagged below

<user_constraints>
## User Constraints (from CONTEXT.md)

Copied from `.planning/phases/04-remaining-classical-ciphers/04-CONTEXT.md` (read this session, lines 13 to 58).

### Locked Decisions
- **D-01:** The main step picture is a flat signal path: plugboard, three rotors and reflector side by side, with one line tracing the letter in and back out. The rotors visibly step before the letter is enciphered. There is no realistic keyboard-and-lamps view
- **D-02:** The machine is a full Enigma I: three rotors chosen from I to V, reflector B, start positions, ring settings and up to 10 plugboard pairs. Rings and plugboard start at neutral values inside a closed "More settings" part
- **D-03:** The crib view is hands-on first. The learner slides the crib along the ciphertext and clashing letters light up. A button then marks every position as possible or ruled out. The page says that this narrows positions and does not find the key
- **D-04:** The ciphertext-only search assumes the rings are at AAA and says so. It recovers rotors and start positions, then plugboard pairs. Each stage is shown separately with its own result. The page explains why unknown rings make the search much less reliable. Rings can still be set for encryption (D-02)
  - Amended 2026-12-25 by the user after research. The first version also recovered the rings. Measured success with random rings was too low (9 of 30 at 500 letters and 4 pairs, with 3 restarts)
- **D-05:** The search demo handles up to 4 plugboard pairs. The page states the cap, the text length needed and the measured success rate, and says that this search never recovered a 10-pair message in testing
  - Set 2026-12-25 by the user after research (18 of 20 at 500 letters and 15 of 20 at 300, with 4 pairs, rings at AAA and 20 restarts)
- **D-06:** Double stepping has a ready-made example that jumps to it. The page loads a short message that works straight away
- **D-07:** It is a "Which cipher is this?" section at the top of `/lab`, using the lab's text. Each reason links to the lab chart that shows it. **Reversibility:** costly. Its section address becomes a public link
- **D-08:** The result is a ranked list of families, best match first. Each family shows which measurements fit it and which do not, in plain sentences
- **D-09:** The measurements show first, with an optional family guess and a "Show the ranking" button. Guessing can be skipped
- **D-10:** Families that cannot be separated from the text are shown as a tie, with the reason. The tool shows measured accuracy for the text length and never an invented percentage
- **D-11:** Text under 200 letters gets "too short to say", with the measurements still visible and no ranking. From 200 to 400 letters, Autokey and Enigma are shown as a tie
  - Set 2026-12-25 by the user after research
- **D-12:** The reasons come from statistics only. The tool does not run attacks to separate close matches
- **D-13:** Playfair uses a 5x5 square with I and J sharing a cell and X as the filler letter. The rule used for each pair (rectangle, row or column) is shown on the square. The page states these conventions
- **D-14:** The Playfair attack states the text length it needs, from measurement. If testing shows it is not reliable, the page says so plainly
- **D-15:** Hill opens with a 2x2 key, with 3x3 available. It uses column vectors, stated on the page. The attack solves the key from known plaintext
- **D-16:** A Hill key that cannot be inverted is explained and cannot be used to encrypt. It is never silently changed. The known-plaintext solve also explains plaintext that cannot be inverted
- **D-17:** The Autokey page runs the same Kasiski test on Vigenere and Autokey ciphertext side by side, so the failure is visible. The attacks that work follow it
- **D-18:** The rail fence and columnar pages show the letter chart unchanged between plaintext and ciphertext
- **D-19:** Learners try rail counts, and drag columns by hand, before the automatic search runs. Dragging also needs a keyboard way to do it
- **D-20:** Learners act before they see the answer. Searches run at full speed and can be replayed afterwards. Short text is never blocked from an attack, and the expected success rate is shown before the run
- **D-21:** New pages follow the four standard sections, `/ciphers/<slug>` addresses, share links, "Open in the lab" and the attack index, which picks up new attack maps by itself
- **D-22 [informational]:** Research measures two things before planning promises them: the text length for a Playfair attack, and how far the staged Enigma search gets in a browser. If either misses the aim above, report it to the user before planning around it

### Claude's Discretion
- Which attacks the Autokey page runs, such as trying primer lengths with scoring, or a probable word
- How the crib and digram analysis on the Playfair page is laid out
- Column limits for the columnar search, and when it switches from trying every order to a guided search
- Which measurements the identification uses and how families are scored, as long as D-08 to D-12 hold
- Example messages, keys and texts
- Exact wording, spacing, icons, component structure and animation within the design direction in PROJECT.md

### Deferred Ideas (OUT OF SCOPE)
- Crib-based Bombe for Enigma: offered and not chosen
- Enigma M4 and other models or reflectors: offered and not chosen
- Neural identification, challenges, search and glossary (Phase 11)
</user_constraints>

<phase_requirements>
## Phase Requirements

Descriptions copied from `.planning/REQUIREMENTS.md` (read this session, lines 68 to 76 and 145).

| ID | Description | Research Support |
|----|-------------|------------------|
| POLY-02 | User can explore Autokey [why Kasiski fails, and the attacks that work instead] | M3: per-chain and primer hill climb results by length and primer length; Kasiski side by side (D-17) |
| POLY-03 | User can explore Enigma [rotor wiring and double stepping, no letter maps to itself, crib dragging, staged ciphertext-only search with its limits stated] | M2: staged search reach by length, plugboard size and ring setting; trace fit for the signal path; check of stepping and no-self-map rules |
| TRAN-01 | User can explore Playfair [key square, digram heatmap, digram-based attack with its text length needs stated] | M1: attack success by text length, scorer and time budget; browser timing (M6) |
| TRAN-02 | User can explore Hill [matrix encryption and invertibility, known-plaintext matrix solve] | Vector checks for 2x2 and 3x3 encryption, refusal of non-invertible keys and known-plaintext solve |
| TRAN-03 | User can explore rail fence [zigzag view, brute force over rails, unchanged letter frequencies] | M4: rail count recovery by length; trace fit for the zigzag grid with null cells |
| TRAN-04 | User can explore columnar transposition [column reordering, anagramming, digram scoring] | M4: width recovery and key recovery by length; trace fit for the column grid with links per moved cell |
| LERN-04 | User can paste ciphertext and see which classical cipher family it most resembles, with the statistical reasons | M5: top-1 and top-2 accuracy by length, per-family accuracy, confusion matrices, overlap of ranges |
</phase_requirements>

## Provenance Labels

- **[MEASURED: file]** A script run in this research pass. The result file or script is in the handoff folder `.git/gsd-handoff/phase4-research/` (named below). These are measurements of research copies of the algorithms in `lib/` and `m*.mjs`, not of product code. The product engine must reproduce them.
- **[READ: path:lines]** Read in the repository this session. Discrete values are quoted verbatim.
- **[CITED: url]** From an external page read this session.
- **[ASSUMED]** Design judgement or background knowledge not checked in this pass. Each one is in the Assumptions Log.

---

## Summary

Phase 4 adds six classical ciphers and one identification tool. The research was mostly measurement. Each measurement was run in code against published or round-trip checks, with the grids sized to fit the machine limit of ten processes.

The results change four decisions in CONTEXT.md. Read the next section before planning:

1. **Playfair works from about 300 letters.** A simulated annealing search on quadgram scores recovers the exact text in 16 of 20 runs at 300 letters with a 5 second budget, and in 19 of 20 runs at 600 letters. At 100 letters it fails most of the time. This answers D-14 with a stated length.
2. **The Enigma staged search cannot recover rings, and it reaches only about four plugboard pairs.** Stage 1 holds the rings at zero by design. With random rings and 300 letters, the true offsets rank first in 8 of 30 trials at four pairs, 1 of 30 at six, and 0 of 30 at eight or more. With rings at AAA and 20 restarts, end-to-end success is 18 of 20 at 500 letters with four pairs, 11 of 20 with six, and 3 of 20 with eight. Ten pairs gives 0 of 20 at every length measured. D-05's cap therefore lands at four pairs, not ten, and D-04's "then rings" stage does not work as written.
3. **Autokey resists Kasiski, and a primer hill climb recovers the primer.** The hill climb on quadgram scores recovers the exact primer in 20 of 20 runs at 100 letters for primer lengths 3 to 12, and at 50 letters for primer lengths 3 to 8 (19 or 20 of 20 each). The per-chain attack works only for short primers.
4. **Identification is usable from about 200 letters, and Autokey, Enigma and Hill3 stay confused below that.** Top-1 accuracy over nine families is 0.48 at 50 letters, 0.61 at 100, 0.77 at 200 and 0.86 at 400. The range-fit approach in the current analysis script fits poorly, so ranking by distance should be used for D-08.

**Primary recommendation:** Keep D-14, D-17, D-18 and D-19 as written. Change D-02, D-04 and D-05 as listed under "Decisions the measurements put in doubt" before the planner writes plans that promise a ten-pair search or ring recovery.

## Decisions the measurements put in doubt

This section lists every place where a measurement does not support a decision in CONTEXT.md. Each row names the measurement and the file it came from. The user must see this before planning (D-22).

| # | Decision | What the measurement shows | Source | What it means for planning |
|---|----------|----------------------------|--------|-----------------------------|
| 1 | **D-04**: the staged search "recovers rotors and start positions, then rings, then plugboard pairs" | Stage 1 scores 60 rotor orders times 26 cubed window starts (1,054,560 candidates) with the rings held at `[0, 0, 0]`. With random rings and 0 pairs, the true offset ranks first in 16 of 30 trials. With 4 pairs it ranks first in 8 of 30, and with 6 pairs in 1 of 30. Stage 2 finds the true ring pair in 8 of 16 trials where the truth is in its top 20, at 0 pairs. | [MEASURED: m2 grid, `results/m2/grid/random_*.jsonl`] | The ring stage cannot be recovered after stage 1 as designed. Choose one: (a) the demo fixes rings at AAA and says so, or (b) rings get their own measured stage with a cost check. Option (b) would multiply the stage 1 candidate count by 26 cubed. It was not measured, and its browser cost is [ASSUMED] to be too high. |
| 2 | **D-05**: the plugboard cap "at what measured success supports" | With AAA rings, 3 restarts (the grid), end-to-end success at 500 letters: 4 pairs 17 of 20, 6 pairs 12 of 20, 8 pairs 4 of 20, 10 pairs 0 of 20. With 20 restarts on a separate 20-trial run: 4 pairs 18 of 20, 6 pairs 11 of 20, 8 pairs 3 of 20, 10 pairs 0 of 20. At 300 letters, 4 pairs gives 15 of 20 with 20 restarts. | [MEASURED: m2 grid and `results/m2/restarts20/`] | The cap is four pairs with at least 500 letters for about 90 percent success. Ten pairs is not supported by the current design. The page must say so, as D-05 already requires. |
| 3 | **D-22**: "how far the staged Enigma search gets in a browser" | In a headless Chromium 160 worker, stage 1 with the table takes 1.4 s to build and 0.85 s to search for 300 letters, with 1,054,560 candidates. Eight workers doing the same job take 3.2 s wall. The reach in pairs is the limit in row 2, not the speed. | [MEASURED: m6-driver, `results/m6/browser.json`] | Speed is not the constraint. The aim of ten pairs misses the measured reach by six pairs or more. Report this to the user before planning (D-22). |
| 4 | **D-14**: the Playfair attack "states the text length it needs" | Quadgram annealing with a 5 second schedule: 3 of 20 at 100 letters, 15 of 20 at 200, 16 of 20 at 300, 16 of 20 at 400, 19 of 20 at 600, 20 of 20 at 1000. With a 15 second budget (one anytime schedule), 19 of 20 at 300. Digram-only scoring is worse: 7 of 20 at 300 and 17 of 20 at 1000. | [MEASURED: `aggregate-m1.mjs` on `results/m1/main/`] | D-14 can be answered: state "about 300 letters, and below 200 letters the attack usually fails". The "5 second" or "15 second" budget must appear on the page with the rate (D-20). |
| 5 | **D-20**: "the expected success rate is shown before the run" | The rate depends on the budget. At 300 letters: 16 of 20 at 5 seconds, 19 of 20 at 15 seconds. The 30 second anytime rates were measured under 10-way parallel load, where the median trial took 54 to 72 seconds. | [MEASURED: m1 grid] | The rate shown must name the budget. The measured rates are for Node on this machine. Browser rates are different (row 3 and M6). |
| 6 | **D-11**: "the length limit comes from measurement" | Top-1 over nine families: 0.48 at 50 letters, 0.61 at 100, 0.77 at 200, 0.86 at 400. Autokey top-1 is 0.37 at 100 and 0.51 at 200. Enigma is 0.31 at 100 and 0.55 at 200. No length below 400 gives Autokey or Enigma top-1 above 0.6. | [MEASURED: `results/m5/analysis.json`] | Recommend 200 letters for "too short to say" for the whole result, and a separate warning for Autokey and Enigma below 400. This is a product choice that the user must confirm. |
| 7 | **D-10 and D-08**: ties and "which measurements fit" | Counting how many families each test sample fits inside their tuning ranges: at 200 letters, 1,353 of 1,800 samples fit no family range and 16 fit more than one. The true family is inside its range for only 400 of 1,800. The range method is not usable for ties. | [MEASURED: `results/m5/test.json` and `analysis.json`] | Use distance-based ranking for the order, and show a tie when the top two families are close. The closeness rule is not measured. It needs a measurement before it is written as a rule. |
| 8 | **D-12**: "statistics only" | Autokey is confused with Enigma in 50 of 200 samples and Enigma with Autokey in 55 of 200 at 200 letters. Statistics alone cannot separate them at this length. | [MEASURED: M5 confusion matrix at 200] | This is expected. The page must show a tie for Autokey and Enigma below about 400 letters, not a guess. |
| 9 | **Project rule (CLAUDE.md): implementations tested against published vectors where they exist** | The Enigma vectors measured here are the rotor wirings and reflector B from a cited page, and the AAAAA test values that the same page tags "[citation needed]". A published 1930 German message did not reproduce. The Enigma correctness claim rests on round-trip, no-self-map and stepping checks, not on a confirmed published vector. | [MEASURED: `check-vectors.json`; `check-1930*.mjs`] [CITED: https://en.wikipedia.org/wiki/Enigma_rotor_details] | Tell the user before the Enigma tests are written. The plan must not claim a published-vector match for the full machine until one is found. |

Rows 1 and 2 are the blockers for POLY-03. The rest can proceed with the changes listed.

**Resolved by the user on 2026-12-25 (these win over the text below where the two differ):**
- Rows 1 to 3: the search demo assumes rings at AAA and handles up to 4 plugboard pairs. See the amended D-04 and D-05.
- Rows 6 and 8: no ranking below 200 letters, and Autokey and Enigma are a tie from 200 to 400 letters. See the amended D-11.
- Correction to row 1: the ring stage was run and is unreliable, not impossible. With random rings, no plugboard and 300 letters, the full search succeeded in 18 of 30 trials.
- Still open for planning: the closeness rule for other ties (row 7) needs a measurement, and a published full-machine Enigma vector is still needed (row 9).

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Cipher encrypt and decrypt, traced | Browser (pure TypeScript engine) | - | The engine is pure and runs without a backend (CLAUDE.md constraints). |
| Attack search (Playfair anneal, Enigma staged search, Autokey hill climb, columnar search) | Browser Web Worker | - | Attacks run in workers and stream progress (CLAUDE.md). |
| Cipher identification statistics | Browser (lab page, engine statistics) | - | Runs on the lab text. No attacks are run (D-12). |
| Shared state (inputs, key, settings) | Browser URL fragment | - | Privacy constraint: the fragment only, never the query string (CLAUDE.md). |
| Static serving and pre-rendering | CDN / static host | Build step | Pages are pre-rendered (React Router, CLAUDE.md). |
| Persistence | - | - | None. Nothing is stored beyond the URL and local theme choice. |

## Standard Stack

No new npm package is needed. Every piece Phase 4 uses is already in the repository, or is our own code.

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| react-router | 8.5.4 | Routes and pre-rendering | [READ: package.json, `"react-router": "8.5.4"`] |
| vite | 8.4.4 | Build and workers | [READ: package.json, `"vite": "8.4.4"`] |
| typescript | 7.0.2 | Typecheck | [READ: package.json, `"typescript": "7.0.2"`] |
| zustand | 5.1.0 | Player state | [READ: package.json dependencies] |
| vitest | 5.1.2 | Unit tests | [READ: package.json devDependencies] |
| playwright | 1.66.0 | Browser timing and e2e | [READ: package.json, `"playwright": "1.66.0"`] |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| fflate, valibot | in package.json | Share link compression and validation | Decoding shared links only (see Security Domain). |
| Own engine | - | Every classical cipher | Classical ciphers are small. A library would hide the steps the page must show. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Own Enigma engine | A published Enigma library | Hides the stepping and the wiring the page must show. Not checked for licence or maintenance, so not used. [ASSUMED] |
| Own annealing for Playfair | The Phase 3 hill climb with restarts | The Phase 3 climb was not measured on Playfair, so it cannot be used without a measurement. The measured result uses annealing. |

**Installation:** none. No package is added. If a package is later needed, it must pass the package legitimacy check before it is installed. None was needed in this research pass.

## Package Legitimacy Audit

No external packages are recommended by this research, so the audit table is empty. The only packages named are the existing ones above, read from `package.json` this session.

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** none.

## Architecture Patterns

### Trace fit for each cipher (checked against the frozen format)

The trace envelope is in `app/trace/types.ts` (read this session, lines 36 to 47 for grids and 28 to 34 for tapes):

```
export interface GridPane extends PaneBase {
  kind: "grid";
  format: Format;
  rows: number;
  cols: number;
  // How the cells array maps onto rows and columns. AES state is column-major.
  order: "row" | "column";
  // null marks an empty cell.
  cells: readonly (Value | null)[];
  rowLabels?: string[];
  colLabels?: string[];
}
```

[READ: app/trace/types.ts:36-47]. The tape kind has `format`, `cells` and an optional `filled` (lines 28 to 34).

A step is the pane snapshot plus `links` (`to` in this step, `from` in the previous step). `app/trace/types.ts` lines 85 to 90 say `` `to` is a cell in this step. `from` are cells in the previous step. ``, and lines 106 to 124 define `Step` with `id`, `line`, `ran`, `panes`, `marks`, `links`, `note` and optional `ask` and `skipped`.

The version is `export const TRACE_FORMAT_VERSION = 1;` [READ: app/trace/version.ts:1]. `app/trace/FORMAT.md` (line 25) says a pane kind change "needs a new value of `TRACE_FORMAT_VERSION`", and line 20 says version 1 "has not been released, because the branch is local only, so `TRACE_FORMAT_VERSION` stays 1". The release state must be checked before an in-place amendment is made. [ASSUMED: the branch is still unreleased. The repo does not show it.]

**Checked this session.** `check-trace.mjs` builds one-step-per-hop sample traces for each cipher and runs the repository's own `traceViolations` on them through `loadEngine`. All five samples report zero violations. A negative control (`check-trace-negative.mjs`) reports the expected violation when a link names a pane that is not in the previous step, so the zero result is a real pass. [MEASURED: check-trace.mjs, check-trace-negative.mjs]

| Cipher | Panes used | Fit | Notes |
|--------|-----------|-----|-------|
| Enigma | tape for window, plugboard pairs and the signal; the flat signal path is drawn from these | Fits | Rotor wiring as a 3 by 26 grid (rows are rotors) is planned. It was not checked in the sample run. [ASSUMED] |
| Playfair | grid 5 by 5 (`order: "row"`), tape for the pair | Fits | The square is constant, so `from` is empty for it. Each output letter links to two square cells. |
| Hill | grid 2 by 2 for the key, tape for the block, grid for output | Fits | Column vectors stated on the page (D-15). |
| Rail fence | grid rows by cols with `null` for empty cells, tape for the read-off | Fits | The zigzag is a grid with nulls, as `null` is defined in the format. |
| Columnar | grid rows by cols with `null` for the last short row, `colLabels` for the key | Fits | Each moved cell has one link. A moved empty cell has an empty `from` list. |

**Recommendation:** No format addition is needed for the six ciphers. The Enigma flat signal path is a React view that reads the tape and grid panes of the trace. The view is not a new pane kind, so no version change is needed. The alternative of a versioned pane kind is not required by any measured sample.

**Sample Enigma step object (from `check-trace.mjs`, checked with `traceViolations`, zero violations):**

```ts
{
  id: "enc/p1/step",
  line: { listing: "enigma", id: "step" },
  ran: ["step"],
  panes: [
    { kind: "tape", id: "window", label: "Window L M R", role: "state", format: "dec", cells: [0, 1, 12] },
    { kind: "tape", id: "plugboard", label: "Plugboard pairs", role: "key", format: "char", cells: ["A", "M", "F", "I"] },
    { kind: "tape", id: "in", label: "Letter in", role: "plain", format: "char", cells: ["A"] },
  ],
  marks: [],
  links: [{ to: { pane: "window", cell: 2 }, from: [{ pane: "window", cell: 2 }] }],
  note: "The right rotor steps from L to M before the letter is enciphered.",
}
```

[MEASURED: check-trace.mjs] The step is a sample for the planner. The product step builder will differ.

### Reuse from Phase 3 and what must be generalised

| Piece | Where | Reuse | Generalise or change |
|-------|-------|-------|----------------------|
| Restarts, replay, score curve pattern | [READ: app/engine/substitution-search.ts:33-41] | Pattern: `export const DEFAULT_RESTARTS = 20;`, `export const MAX_RESTARTS = 60;`, `export const SEARCH_STALL_LIMIT = 1000;` | The stall limit and restart counts are measured for substitution. Playfair and Enigma have their own measured settings (M1, M2). |
| Text cap for search | [READ: app/engine/substitution-search.ts:41] `export const SEARCH_TEXT_LETTER_LIMIT = 400;` | Do not copy as is | Playfair was measured at 600 and 1000 letters. A 400 letter cap would cut the measured range. Give each cipher its own limit. |
| Quadgram and digram scoring | [READ: app/analysis/ngram.ts] | Yes | Digram and quadgram scoring work at the measured sizes. |
| English statistics | [READ: app/analysis/english.ts] `export const ENGLISH_IOC = 0.0667;` and `export const RANDOM_IOC = 0.0385;` | Yes | Identification uses these. |
| Kasiski, IoC, columns, candidates | [READ: app/analysis/kasiski.ts, ioc.ts, columns.ts, candidates.ts] | Yes | Autokey side-by-side (D-17) and Vigenere use them unchanged. |
| Quadgram table | [READ: app/analysis/data/english-quadgrams.meta.json] (`"floor": 0.01`, `"lo": -7.980079`, `"hi": -2.487039`) | Yes | The same table serves Playfair and Enigma scoring. |
| Attack types | [READ: app/attacks/types.ts:39-40, 46-47, 54-58, 66-68, 78-82] | Yes | The attack map row needs `technique`, `cause`, `feasibility` and `demo`. The values are quoted in the Code Examples section. |
| Lab, sharing, pages | CONTEXT.md canonical refs | Yes | Named in CONTEXT.md. Not re-read in this pass. [ASSUMED] |

**Must be new:** the Playfair annealing (moves: cell swap, row swap, column swap, reflection), the Enigma stepping engine with double stepping, the Hill matrix solver mod 26, the rail fence and columnar engines, and the identification statistics module (nine features, see M5).

### Pattern 1: Staged Enigma search (after the decisions above)
**What:** Stage 1 ranks rotor order and window with the table; stage 2 ranks ring pairs; stage 3 searches the plugboard with a restart climb.
**When to use:** Only with rings at AAA in the demo until decision 1 is settled.
**Measured form:** Stage 1 with `stage1Table` takes 0.89 s for 300 letters after a one-time 1.7 s table build in Node. Direct stepping takes 22.1 s for the same candidates, a 24.9 times speed-up with the maximum absolute difference of 0 in the sampled entries. [MEASURED: time-stage1.mjs, results in the handoff folder]

### Anti-Patterns to Avoid
- **Ring recovery after window recovery:** stage 1 cannot see the rings (decision 1). Do not promise it.
- **Ten plugboard pairs in the demo:** measured 0 of 20 at every length with the current design (decision 2).
- **One digram or quadgram budget for every cipher:** Playfair and Enigma have different measured budgets. Use each one's measured setting.
- **Per-chain Autokey attack for long primers:** it fails above primer length about 9 at 100 letters. Use the primer hill climb.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Hill key inverse mod 26 | An ad hoc inverse | Adjugate and determinant mod 26, with a gcd check | The check-vectors run covers invertible, non-invertible and known-plaintext solve cases. [MEASURED: check-vectors.mjs] |
| Kasiski and IoC | New code | `app/analysis/kasiski.ts`, `ioc.ts` | Used unchanged for D-17 and identification. |
| Random ring and key draws for puzzles | `Math.random` | Seeded PRNG (per CLAUDE.md) | Required for shareable puzzles. |
| Enigma rotor wirings | Typed from memory | The cited table, with a check | Wirings were checked against the cited page this session. [CITED: https://en.wikipedia.org/wiki/Enigma_rotor_details] |

## Common Pitfalls

### Pitfall 1: Enigma stage 1 assumes rings at AAA
**What goes wrong:** Random rings give the true offset rank 1 in 16 of 30 at 0 pairs, 8 of 30 at 4 pairs, and 0 of 30 at 8 or more pairs (300 letters).
**Why it happens:** Stage 1 builds `machineTable(o, [0, 0, 0])` and ranks each window (rings zero).
**How to avoid:** Fix rings at AAA in the search demo and say so on the page (D-02 neutral start), or add a measured ring stage.
**Warning signs:** Stage 1 "truth offset top-1" falls to zero as pairs rise, even with a generous budget.
[MEASURED: m2 grid; READ: handoff lib/enigma-search.mjs `stage1Tables`]

### Pitfall 2: Plugboard climbs with few restarts
**What goes wrong:** The grid used 3 restarts. At 300 letters with 10 pairs, that gives 6 of 20 with quadgram scoring. With 20 restarts it gives 11 of 20.
**Why it happens:** The climb stops in a local optimum with 5 to 9 pairs found.
**How to avoid:** Use 20 restarts, and digram scoring for the plugboard, which was the best scorer at 500 letters (20 of 20 with 20 restarts).
**Warning signs:** Fraction of letters right stays near 0.1 while the true key scores higher.
[MEASURED: m2-stage3.mjs, results in `results/m2/stage3/`]

### Pitfall 3: Playfair runs too short, or at 100 letters
**What goes wrong:** At 100 letters with a 5 second budget, 3 of 20 runs recover the exact text. The 15 second budget gives 9 of 20.
**Why it happens:** Failures are search failures (the search "stuck") at 100 letters for quadgrams, and scoring failures for digrams (13 of 18 at 100 letters are the wrong key scoring higher).
**How to avoid:** State the length (D-14). Below 200 letters, say the attack usually fails. Use quadgram scoring for the attack.
**Warning signs:** The "winner above truth" count rises as the text shortens (scoring limit), and the "stuck" count rises at a fixed budget (search limit).
[MEASURED: aggregate-m1.mjs]

### Pitfall 4: Copying the Phase 3 text cap into Playfair
**What goes wrong:** `SEARCH_TEXT_LETTER_LIMIT = 400` would cut the measured range. Playfair at 600 and 1000 letters gives 19 and 20 of 20 at 5 seconds.
**Why it happens:** The constant was set for substitution.
**How to avoid:** Give each cipher its own limit.
**Warning signs:** A Playfair result that looks the same at 400 and 1000 letters because the input was cut.
[READ: app/engine/substitution-search.ts:41; MEASURED: m1 grid]

### Pitfall 5: Autokey per-chain attack for long primers
**What goes wrong:** At 100 letters the per-chain attack gets the primer exact in 0 of 20 runs for primer lengths 10 to 12, and 2 of 20 at 9.
**Why it happens:** Each chain of the primer is scored alone, and errors in early letters spread.
**How to avoid:** Use the primer hill climb with quadgram scores, which gave 20 of 20 for every primer length at 100 letters.
**Warning signs:** The per-chain exact count falls as primer length rises.
[MEASURED: m3-autokey.mjs, `results/m3/attacks_L*.jsonl`]

### Pitfall 6: Kasiski on Autokey gives few repeats
**What goes wrong:** At 100 letters the median count of repeated sequences in Autokey is 1. At 300 letters it is 4. Vigenere gives 0 and 10.
**Why it happens:** Autokey uses the plaintext as the key, so repeats are rare.
**How to avoid:** Show the repeat count and say that few repeats means the test cannot find the key length (D-17). Do not present an empty result as a finding.
**Warning signs:** Autokey top IoC length is at k in 1 of 20 runs at 300 letters, against 11 of 20 for Vigenere.
[MEASURED: `results/m3/kasiski_L100.jsonl`, `results/m3/kasiski_L300.jsonl`]

### Pitfall 7: Columnar width at 50 letters
**What goes wrong:** The width is chosen exactly in 13 of 20 runs at 50 letters, and 20 of 20 at 100 letters.
**Why it happens:** Short texts do not separate widths on quadgram score.
**How to avoid:** State that columnar at short length may pick the wrong width (D-19, the hand-drag path helps).
**Warning signs:** Width ranking changes between runs of the same text.
[MEASURED: m4 grid]

### Pitfall 8: Range-fit identification
**What goes wrong:** Only 400 of 1,800 samples fall inside the true family's range at 200 letters, and 1,353 fit no family's range.
**Why it happens:** Ranges from one book do not cover another book's spread.
**How to avoid:** Rank by distance, and show ties only from a measured rule.
**Warning signs:** Many samples with no family in range.
[MEASURED: analysis.json, test.json]

### Pitfall 9: Eight browser workers
**What goes wrong:** Eight Playfair workers each took 10.4 to 10.6 seconds, against 5.5 seconds for one worker.
**Why it happens:** The workers share the machine's cores with the rest of the system.
**How to avoid:** Cap the default worker count below eight, and measure on the target machine before setting it. The number four is [ASSUMED]; it was not measured.
**Warning signs:** Per-worker times climb as workers are added.
[MEASURED: m6-driver, `results/m6/browser.json`]

### Pitfall 10: Playfair square reading order
**What goes wrong:** Row or column swaps change the decryption, but cyclic shifts do not. A page that does not state the square's reading order is not checkable.
**How to avoid:** State the convention on the page (D-13). The rectangle, row and column rules are checked on the square.
**Warning signs:** Two learners get different plaintexts from the same key.
[MEASURED: check-vectors.mjs, 25 cyclic shifts identical; 0 of 200 texts stay the same after a row swap and after a column mirror]

## Code Examples

Vector checks (values from the published Playfair pitfall vector in `.planning/research/PITFALLS.md`):

```js
// check-vectors.mjs: our Playfair convention reproduces the PITFALLS.md vector
// 'hide the gold in the tree stump' / 'playfair example' -> BMODZBXDNABEKUDMUIXMMOUVIF
```

[MEASURED: check-vectors.mjs, "Playfair 'hide the gold in the tree stump' / 'playfair example'" passes]

Full verified result list (26 checks, all `ok`):

| Check | Result |
|-------|--------|
| Vigenere ATTACKATDAWN / LEMON | LXFOPVEFRNHR, pass |
| Autokey ATTACKATDAWN / QUEENLY | pass (against PITFALLS.md value QNXEPVYTWTWP) |
| Rail fence 3 rails WEAREDISCOVEREDFLEEATONCE | pass (against PITFALLS.md value WECRLTEERDSOEEFEAOCAIVDEN) |
| Hill 3x3 ACT / GYBNQKURP | pass, POH |
| Hill non-invertible key refused | pass |
| Hill known-plaintext solve | pass |
| Playfair PITFALLS vector | pass |
| Playfair 25 cyclic shifts identical | pass |
| Playfair row swap and column mirror change decryption | pass (200 of 200 texts change) |
| Columnar ZEBRAS on WEAREDISCOVEREDFLEEATONCE | pass, EVLNACDTESEAROFODEECWIREE |
| Enigma I-II-III, B, rings AAA, start AAA: AAAAA | pass, BDZGO |
| Enigma I-II-III, B, rings BBB, start AAA: AAAAA | pass, EWTYX |
| Enigma double step from ADU | pass, ADV, AEW, BFX |
| Enigma no self-map over 60000 presses with plugboard | pass |
| Enigma reciprocity | pass |
| machineTable equals rotor path (2000 pairs) | pass |
| Stage-1 table equals Enigma class (20 settings) | pass |

[MEASURED: check-vectors.json, 26 entries, `fails: 0`]

Note: the earlier run printed 27 checks. The saved file has 26, and all are `ok`.

Enigma 1930 message (Wikipedia "Grill (cryptology)"): the indicator decrypts (ABLABL), but the 90-letter body matches 36 of 90 letters with every convention variant tried. Not reproduced, and not used as a vector. [MEASURED: check-1930*.mjs]

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Kasiski test on Autokey | Primer hill climb with quadgram scoring | n/a (research practice) | The attack the page shows works where Kasiski fails. |
| Per-chain Autokey attack | Primer hill climb | Measured here | Per-chain fails above primer 9 at 100 letters. |

**Deprecated/outdated:** the Phase 3 fixed text cap for the search. Not for Phase 4 (Pitfall 4).

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A full ring stage would be too slow in a browser, since it multiplies the candidate count by 26 cubed | Decision 1 | Option (b) in decision 1 could be feasible. Measure before choosing it. |
| A2 | The branch is unreleased, so an in-place trace amendment is allowed | Architecture Patterns | A release would need a new version and FORMAT section. |
| A3 | Eight workers is too many; four is a good default | Pitfall 9 | Wrong default slows the page. Measure on target hardware. |
| A4 | The Enigma wiring as a 3 by 26 grid fits the trace | Trace fit | Not checked. Run a sample before use. |
| A5 | A published Enigma library is not worth using | Alternatives | Not checked for licence or maintenance. |
| A6 | The lab page details (seven sections, `LabSectionNav.tsx`) match CONTEXT.md | Reuse | Not re-read in this pass. |
| A7 | No classical cipher library exists that would give the steps the page needs | Don't Hand-Roll | Not searched. |
| A8 | The 200 letter "too short" threshold (decision 6) | Decisions 6 | A product choice, not a measurement. |

**If this table is empty:** not empty. Each row above needs user confirmation before it becomes a locked decision.

## Open Questions

1. **Ring recovery (decision 1).**
   - What we know: Stage 1 holds rings at zero, and fails with random rings at 4 or more pairs.
   - What's unclear: whether a ring stage is feasible in a browser.
   - Recommendation: fix rings at AAA for the demo, and measure a ring stage separately before promising it.
2. **Plugboard cap (decision 2).**
   - What we know: four pairs at 500 letters gives 18 of 20 with 20 restarts.
   - What's unclear: whether six pairs can reach 90 percent with a better stage 1.
   - Recommendation: cap at four pairs for the first release.
3. **Too-short threshold (decision 6).**
   - What we know: Autokey and Enigma top-1 is about 0.5 at 200 letters.
   - Recommendation: 200 letters for the whole result, 400 for Autokey and Enigma. User to confirm.
4. **Tie rule (decision 7).**
   - What we know: range fit is poor.
   - What's unclear: the closeness threshold for a tie.
   - Recommendation: measure a tie rule on the tuning book before writing it.
5. **Enigma published vector (decision 9).**
   - What we know: the 1930 message did not reproduce.
   - Recommendation: find a second published worked example before claiming a vector match.
6. **Release state of the trace format (A2).**
   - Recommendation: check the release state before any amendment.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All scripts, tests, build | ✓ | v26.12.0 | - [MEASURED: `node -v`] |
| Playwright package | Browser timing and e2e | ✓ | 1.66.0 [MEASURED: node require of playwright package.json] | - |
| Chromium (headless) | Browser timing (M6) | ✓ | 160.0.8195.19 [MEASURED: m6-driver] | The CI headless shell was not run. [NOT MEASURED] |
| Playwright browser cache | e2e | ✓ | chromium-1255, chromium_headless_shell-1255 and -1259 present in the user cache [MEASURED: directory listing] | - |
| Cores and memory | Measurement limits | ✓ | 16 cores, about 15 GB, shared with the user (from the task brief) | - |

**Missing dependencies with no fallback:** none.
**Missing dependencies with fallback:** none. The CI headless shell has not been run. Run e2e with it before opening a PR (team note, not verified here).

## Validation Architecture

`workflow.nyquist_validation` is `true` in `.planning/config.json` [READ: .planning/config.json:27].

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.1.2 (unit), playwright 1.66.0 (e2e) [READ: package.json] |
| Config file | `vitest.config.ts`, `playwright.config.ts` [READ: repository root] |
| Quick run command | `npm run test:engine` [READ: package.json scripts] |
| Full suite command | `npm test` and `npm run test:e2e` [READ: package.json scripts] |
| Typecheck and lint | `npm run typecheck`, `npm run lint` (oxlint, type-aware) [READ: package.json scripts] |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| POLY-02 | Autokey encrypt, decrypt, primer hill climb recovers primer at 100 letters | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| POLY-03 | Enigma double step, no self-map, reciprocity, stage-1 table equals class | unit (engine, property) | `npm run test:engine` | ❌ Wave 0 |
| TRAN-01 | Playfair cyclic equivalence, row swap changes decryption, PITFALLS vector | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| TRAN-02 | Hill invertible, non-invertible refused, known-plaintext solve | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| TRAN-03 | Rail fence round trip, rail recovery | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| TRAN-04 | Columnar round trip and ZEBRAS vector | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| LERN-04 | Identification statistics match M5 features | unit (engine) | `npm run test:engine` | ❌ Wave 0 |
| All | Trace checker zero violations for each new cipher | unit | `npm run test:engine` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npm run test:engine`
- **Per wave merge:** `npm test`
- **Phase gate:** `npm test` green, `npm run test:e2e` green, `npm run build` clean (pre-render errors show only in build)

### Wave 0 Gaps
- [ ] Engine test files for each cipher (none exist yet for Phase 4)
- [ ] Shared fixtures for the vector checks (the research copies can be the source)
- [ ] e2e specs for each new page, following the existing `e2e/` pattern (existing specs include `attack.spec.ts`, `open-in-lab.spec.ts` and `privacy-csp.spec.ts`)
- [ ] Browser timing as a repeatable check, not only in research

## Security Domain

`security_enforcement` is enabled (absent or true in `.planning/config.json`, line 52: `"security_enforcement": true`) [READ: .planning/config.json:52].

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts |
| V3 Session Management | no | No sessions |
| V4 Access Control | no | Static site |
| V5 Input Validation | yes | Valibot for decoded share links, length cap before inflate (CLAUDE.md) |
| V6 Cryptography | yes (teaching only) | Own engine, labelled as teaching code; no hand-rolled security claims |

### Known Threat Patterns for this stack

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Oversized or malformed share fragment (decompression bomb) | Denial of service | Cap encoded length before inflate, then validate with Valibot. Fall back to the page example (CLAUDE.md) |
| Pasted text causing long analysis | Denial of service | Cap the analysed length in the identification tool; attacks run in workers with cancel (CLAUDE.md) |
| Share state in the query string leaking | Information disclosure | Fragment only (CLAUDE.md). An e2e spec named `privacy-csp.spec.ts` exists; its content was not read in this pass |
| Script injection through pasted text in the UI | Tampering | React escaping; no `dangerouslySetInnerHTML` for user text [ASSUMED: not checked in the repository] |
| Third-party requests | Information disclosure | `connect-src 'self'` and no CDN fonts (CLAUDE.md hosting section) |

The security note for teaching code: the page must say that these ciphers are broken and not for protecting data.

## Sources

### Primary (HIGH confidence)
- `.planning/phases/04-remaining-classical-ciphers/04-CONTEXT.md` (read this session, lines 13 to 58)
- `.planning/REQUIREMENTS.md` (read this session, lines 68 to 76, 145, 223 to 228, 270)
- `app/trace/types.ts` (read this session)
- `app/trace/FORMAT.md` (read this session, lines 20, 25, 236, 258 to 283)
- `app/trace/version.ts` (read this session)
- `app/attacks/types.ts` (read this session)
- `app/engine/substitution-search.ts` (read this session, lines 33 to 41)
- `app/analysis/english.ts` (read this session, lines 13 and 16)
- `app/analysis/data/english-quadgrams.meta.json` (read this session)
- `package.json`, `.planning/config.json` (read this session)
- [CITED: https://en.wikipedia.org/wiki/Enigma_rotor_details] (fetched this session; wirings and notches; the AAAAA test values are tagged "[citation needed]" on this page)
- [CITED: https://cryptomuseum.com/crypto/enigma/working.htm] (fetched this session; confirms double stepping for the middle rotor)

### Secondary (MEDIUM confidence)
- `.planning/research/PITFALLS.md` (read in an earlier pass this session; the test values cited above)

### Tertiary (LOW confidence)
- None used as a basis for a claim.

### Measurement files (handoff folder `.git/gsd-handoff/phase4-research/`)
- `results/m1/` (Playfair, 360 trial lines, aggregated by `aggregate-m1.mjs`)
- `results/m2/grid/` (Enigma, 1,200 trial lines), `results/m2/restarts20/` (160 lines), `results/m2/stage3/` (120 lines)
- `results/m3/` (Autokey attacks and Kasiski, 800 and 40 lines)
- `results/m4/` (rail and columnar, 160 lines)
- `results/m5/tune.json`, `results/m5/test.json`, `results/m5/analysis.json`
- `results/m6/browser.json`
- `results/check-vectors.json` (26 checks, `fails: 0`)
- Scripts: `check-vectors.mjs`, `check-trace.mjs`, `check-trace-negative.mjs`, `check-1930*.mjs`, `time-stage1.mjs`, `m1-playfair-trials.mjs`, `aggregate-m1.mjs`, `m2-enigma-trials.mjs`, `m2-stage3.mjs`, `aggregate-m2.mjs`, `m3-autokey.mjs`, `m4-transposition.mjs`, `m5-identify.mjs`, `analyse-identify.mjs`, `m6-server.mjs`, `m6-driver.mjs`, `lib/`, `browser/`
- The corpus is not in the handoff folder. It is Project Gutenberg text. `corpus/pg1342/book.txt` is Pride and Prejudice (ebook 1342), and `corpus/pg11/book.txt` is Alice in Wonderland (ebook 11). Fetch them from the Gutenberg site to rerun. SHA-256 checksums: pg1342 `db9ada266958b1876bb95abedc2e9531813daafcb2ff9c6cf1218d1bfe856883`, pg11 `01b38ea4c710a84bc18d0bd41271a5a1a92b94e97b2812f4dece97d4a694725e`.

## Measured results

### M1: Playfair attack success by text length

Quadgram scoring with simulated annealing. Temperature schedule T0 = L/15 and T1 = L/150, chosen by tuning on Alice in Wonderland and tested on Pride and Prejudice. Each cell is 20 trials with a Wilson 95 percent interval. Node, 10 worker processes running at once.

| Length | Quad, own 5 s schedule | Quad, 15 s checkpoint | Quad, 30 s checkpoint | Digram, own 5 s schedule |
|--------|------------------------|-----------------------|-----------------------|--------------------------|
| 100 | 3/20 [0.05, 0.36] | 9/20 [0.26, 0.66] | 9/20 [0.26, 0.66] | 2/20 [0.03, 0.30] |
| 200 | 15/20 [0.53, 0.89] | 18/20 [0.70, 0.97] | 18/20 [0.70, 0.97] | 6/20 [0.15, 0.52] |
| 300 | 16/20 [0.58, 0.92] | 19/20 [0.76, 0.99] | 19/20 [0.76, 0.99] | 7/20 [0.18, 0.57] |
| 400 | 16/20 [0.58, 0.92] | 20/20 [0.84, 1.00] | 20/20 [0.84, 1.00] | 13/20 [0.43, 0.82] |
| 600 | 19/20 [0.76, 0.99] | 20/20 [0.84, 1.00] | 20/20 [0.84, 1.00] | 18/20 [0.70, 0.97] |
| 1000 | 20/20 [0.84, 1.00] | 19/20 [0.76, 0.99] | 19/20 [0.76, 0.99] | 17/20 [0.64, 0.95] |

The 15 and 30 second columns are checkpoints of one anytime schedule. The 5 second column is its own schedule, so the 5 second checkpoint of the anytime run is not the same as the own 5 second schedule. The anytime 5 second checkpoint gave 6, 2, 1, 1, 0 and 0 exact, which shows a schedule must be sized for its budget.

Failure split (`aggregate-m1.mjs`): at 100 letters, all 17 quadgram failures in the 5 second run were searches that stuck. Digram failures at 100 letters were mostly the wrong key scoring higher (13 of 18).

Browser check (M6, Chromium 160 headless, one worker): 2,500,000 iterations at 300 letters took 5.5 s, and 850,000 iterations at 1000 letters took 6.2 s. Eight workers each doing the 300 letter job took 10.4 to 10.6 s each.

**Length for D-14:** about 300 letters for 80 percent with a 5 second budget, and about 600 letters for 95 percent. Below 200 letters the attack usually fails. [MEASURED: aggregate-m1.mjs]

### M2: Enigma staged ciphertext-only search

Stage 1 ranks all 60 rotor orders times 26 cubed window starts (1,054,560 candidates) with rings at AAA, using the Enigma I model with reflector B. Stage 2 ranks ring pairs for the top 20 offsets. Stage 3 searches the plugboard by hill climb from the stage 1 and 2 result. The grid uses 0, 2, 4, 6, 8 and 10 pairs.

**End-to-end success, AAA rings, 3 restarts, 20 trials, N = 20 candidates (exact plaintext):**

| Length | K0 | K2 | K4 | K6 | K8 | K10 |
|--------|----|----|----|----|----|-----|
| 100 | 5/20 | 2/20 | 2/20 | 0/20 | 0/20 | 0/20 |
| 200 | 17/20 | 12/20 | 7/20 | 1/20 | 0/20 | 0/20 |
| 300 | 20/20 | 19/20 | 14/20 | 3/20 | 0/20 | 0/20 |
| 500 | 19/20 | 20/20 | 17/20 | 12/20 | 4/20 | 0/20 |

**End-to-end success, random rings, 3 restarts, 30 trials:**

| Length | K0 | K2 | K4 | K6 | K8 | K10 |
|--------|----|----|----|----|----|-----|
| 100 | 1/30 | 1/30 | 0/30 | 0/30 | 0/30 | 0/30 |
| 200 | 16/30 | 5/30 | 0/30 | 0/30 | 0/30 | 0/30 |
| 300 | 18/30 | 12/30 | 7/30 | 1/30 | 0/30 | 0/30 |
| 500 | 13/30 | 13/30 | 9/30 | 2/30 | 0/30 | 0/30 |

**Stage 1 truth offset ranked first (AAA rings, 300 letters):** K0 20/20, K2 20/20, K4 20/20, K6 10/20, K8 1/20, K10 0/20. Random rings: K0 16/30, K2 9/30, K4 8/30, K6 1/30, K8 0/30, K10 0/30.

**Restart-20 rerun (AAA, 20 trials each, separate seeds):**

| Cell | Stage 1 truth first | End-to-end N = 20 |
|------|---------------------|-------------------|
| 300 letters, 4 pairs | 20/20 | 15/20 |
| 300 letters, 6 pairs | 13/20 | 8/20 |
| 300 letters, 8 pairs | 1/20 | 0/20 |
| 300 letters, 10 pairs | 0/20 | 0/20 |
| 500 letters, 4 pairs | 20/20 | 18/20 |
| 500 letters, 6 pairs | 20/20 | 11/20 |
| 500 letters, 8 pairs | 13/20 | 3/20 |
| 500 letters, 10 pairs | 0/20 | 0/20 |

**Stage 3 alone (true order, window and AAA rings given), 20 trials, exact plugboard:**

| Cell | IoC r3 / r20 | Digram r3 / r20 | Quad r3 / r20 |
|------|--------------|-----------------|---------------|
| 300 letters, 6 pairs | 9 / 9 | 20 / 20 | 20 / 20 |
| 300 letters, 8 pairs | 13 / 14 | 18 / 20 | 12 / 18 |
| 300 letters, 10 pairs | 11 / 16 | 10 / 16 | 6 / 11 |
| 500 letters, 6 pairs | 18 / 18 | 20 / 20 | 20 / 20 |
| 500 letters, 8 pairs | 20 / 20 | 20 / 20 | 17 / 20 |
| 500 letters, 10 pairs | 18 / 19 | 12 / 20 | 6 / 18 |

The stage 3 search reaches 18 to 20 of 20 at 500 letters for up to 10 pairs with 20 restarts and digram scoring. The end-to-end failures are upstream, in stage 1 and 2. The stage 3 result is the reason for Pitfall 2.

**Timing (Node, one process):** stage 1 with the precomputed table: 0.89 s for 300 letters after a 1.7 s one-time table build. Direct stepping without the table: 22.1 s. [MEASURED: time-stage1.mjs]. Browser (M6): stage 1 build 1.4 s and search 0.85 s for one worker; eight workers 3.2 s wall, each building its own table.

**Reach for D-05:** four pairs at 500 letters with 20 restarts gives 18 of 20 end-to-end. Six pairs gives 11 of 20. Eight and ten pairs give 3 of 20 and 0 of 20.

### M3: Autokey attacks and Kasiski side by side

Primer hill climb (quadgram score, 20 restarts) and per-chain chi-squared attack, 20 trials each, primer lengths 3 to 12. Exact primer recovered:

| Length | k=3 | k=6 | k=9 | k=10 | k=12 |
|--------|-----|-----|-----|------|------|
| 50, per-chain | 13/20 | 0/20 | 0/20 | 0/20 | 0/20 |
| 50, hill climb | 20/20 | 20/20 | 16/20 | 14/20 | 4/20 |
| 100, per-chain | 20/20 | 9/20 | 2/20 | 0/20 | 0/20 |
| 100, hill climb | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 200, per-chain | 20/20 | 19/20 | 7/20 | 5/20 | 1/20 |
| 200, hill climb | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |
| 400, per-chain | 20/20 | 20/20 | 19/20 | 17/20 | 18/20 |
| 400, hill climb | 20/20 | 20/20 | 20/20 | 20/20 | 20/20 |

The hill climb at 50 letters falls for primer 9 to 12. At 100 letters it is exact for every primer length tested. Probable-word attack (word ATTACK at position 0): exact at 100 letters for primer 3 to 6 (20/20 each), 15/20 at 7 and 8, 9/20 at 9, and 1/20 at 10 to 12.

**Kasiski side by side (D-17), 20 trials, k random 3 to 12:**

| Length | Autokey median repeats | Autokey top IoC at k | Vigenere median repeats | Vigenere top IoC at k |
|--------|------------------------|----------------------|-------------------------|-----------------------|
| 100 | 1 | 2/20 | 0 | 8/20 |
| 300 | 4 | 1/20 | 10 | 11/20 |

Median share of repeats divisible by k (trials with any repeat): Autokey 0 at 100 letters (11 trials) and 0 at 300 letters (20 trials). Vigenere 1 at 100 letters (8 trials) and 0.8 at 300 letters (20 trials). [MEASURED: m3-autokey.mjs kasiski mode]

### M4: Rail fence and columnar

Rail fence: true rail count from {2, 3, 4, 5, 6, 8}, ranked by digram and quadgram scoring, 20 trials each.

| Length | Rail count exact | Ranked first (digram) | Ranked first (quad) |
|--------|------------------|----------------------|---------------------|
| 50 | 20/20 [0.84, 1.00] | 20/20 | 20/20 |
| 100 | 20/20 [0.84, 1.00] | 20/20 | 20/20 |
| 200 | 20/20 [0.84, 1.00] | 20/20 | 20/20 |
| 400 | 20/20 [0.84, 1.00] | 20/20 | 20/20 |

Columnar: true width from {4, 5, 6, 7, 8, 10, 12}. Full enumeration for widths up to 8. A 30-restart swap climb for widths 9 to 12.

| Length | Width chosen exact | Known-width key exact | Messages with complete grid |
|--------|--------------------|-----------------------|-----------------------------|
| 50 | 13/20 [0.43, 0.82] | 14/20 [0.48, 0.85] | 3/20 |
| 100 | 20/20 [0.84, 1.00] | 19/20 [0.76, 0.99] | 11/20 |
| 200 | 18/20 [0.70, 0.97] | 16/20 [0.58, 0.92] | 12/20 |
| 400 | 18/20 [0.70, 0.97] | 19/20 [0.76, 0.99] | 10/20 |

Known-width key misses (1 to 4 of 20) were not split by width, so their cause is not established. A complete grid has no empty cells. Width choice was exact for 11 of 11 complete grids at 100 letters, 12 of 12 at 200, and 9 of 10 at 400. [MEASURED: m4-transposition.mjs]

### M5: Cipher identification

Nine families: English, Monoalphabetic, Transposition (rails 2 to 8 or columnar width 3 to 8), Vigenere (key 3 to 12), Autokey (primer 3 to 12), Enigma (random three of five rotors, random rings and window, 0 to 10 pairs), Playfair, Hill2 and Hill3. Lengths 50, 100, 200, 400 and 1000. Nine statistics per sample: IoC, peak periodic IoC over periods 2 to 20, chi-squared, sorted L1, digram periodicity, two block features, double letter features and triple block. Tuning on Alice in Wonderland (200 per family and length). Test on Pride and Prejudice (200 per family and length, separate seeds).

**Top-1 and top-2 accuracy (test, 1,800 samples per length):**

| Length | Top-1 | Top-2 | Tuning top-1 |
|--------|-------|-------|--------------|
| 50 | 0.484 | 0.658 | 0.513 |
| 100 | 0.614 | 0.772 | 0.671 |
| 200 | 0.772 | 0.894 | 0.814 |
| 400 | 0.857 | 0.949 | 0.876 |
| 1000 | 0.880 | 0.954 | 0.918 |

**Per-family top-1 (test, 200 samples each):**

| Family | 50 | 100 | 200 | 400 | 1000 |
|--------|----|-----|-----|-----|------|
| English | 0.745 | 0.840 | 0.840 | 0.935 | 0.960 |
| Monoalphabetic | 0.805 | 0.845 | 0.945 | 0.950 | 0.850 |
| Transposition | 0.860 | 0.870 | 0.945 | 0.970 | 0.950 |
| Vigenere | 0.330 | 0.540 | 0.835 | 0.880 | 0.915 |
| Autokey | 0.100 | 0.365 | 0.510 | 0.770 | 0.820 |
| Enigma | 0.220 | 0.310 | 0.550 | 0.835 | 0.980 |
| Playfair | 0.535 | 0.690 | 0.885 | 0.875 | 0.905 |
| Hill2 | 0.365 | 0.665 | 0.780 | 0.795 | 0.725 |
| Hill3 | 0.400 | 0.405 | 0.660 | 0.705 | 0.815 |

At 200 letters the standard error of a per-family figure is about 0.035 at 0.5. Differences under about 0.07 should not be read as ranking.

**Confusion matrix, 200 letters (rows true, columns predicted, test):**

| True \ Pred | Eng | Mono | Trans | Vig | Auto | Enig | PF | Hill2 | Hill3 |
|-------------|-----|------|-------|-----|------|------|----|-------|-------|
| English | 168 | 4 | 27 | 0 | 0 | 0 | 0 | 1 | 0 |
| Monoalphabetic | 0 | 189 | 3 | 6 | 0 | 0 | 2 | 0 | 0 |
| Transposition | 2 | 0 | 189 | 8 | 0 | 0 | 1 | 0 | 0 |
| Vigenere | 0 | 4 | 0 | 167 | 8 | 7 | 2 | 6 | 6 |
| Autokey | 0 | 0 | 0 | 26 | 102 | 50 | 0 | 15 | 7 |
| Enigma | 0 | 0 | 0 | 19 | 55 | 110 | 0 | 6 | 10 |
| Playfair | 0 | 4 | 0 | 5 | 0 | 0 | 177 | 14 | 0 |
| Hill2 | 0 | 3 | 0 | 9 | 8 | 12 | 9 | 156 | 3 |
| Hill3 | 0 | 0 | 0 | 15 | 23 | 21 | 0 | 9 | 132 |

**Confusion matrix, 100 letters (rows true, columns predicted, test):**

| True \ Pred | Eng | Mono | Trans | Vig | Auto | Enig | PF | Hill2 | Hill3 |
|-------------|-----|------|-------|-----|------|------|----|-------|-------|
| English | 168 | 5 | 21 | 1 | 0 | 0 | 4 | 0 | 1 |
| Monoalphabetic | 2 | 169 | 2 | 8 | 0 | 0 | 14 | 5 | 0 |
| Transposition | 17 | 5 | 174 | 2 | 0 | 0 | 2 | 0 | 0 |
| Vigenere | 0 | 12 | 2 | 108 | 21 | 16 | 7 | 16 | 18 |
| Autokey | 0 | 1 | 0 | 55 | 73 | 38 | 2 | 9 | 22 |
| Enigma | 0 | 0 | 0 | 37 | 60 | 62 | 1 | 6 | 34 |
| Playfair | 0 | 13 | 0 | 15 | 1 | 1 | 138 | 30 | 2 |
| Hill2 | 0 | 8 | 0 | 10 | 10 | 5 | 16 | 133 | 18 |
| Hill3 | 0 | 2 | 0 | 43 | 33 | 30 | 2 | 9 | 81 |

**Reading for D-08 to D-12:** At 200 letters, the confusions that matter are Autokey and Enigma (50 and 55 samples), Hill3 goes to Autokey (23 of 200) and Enigma (21 of 200). At 100 letters, Vigenere, Autokey, Enigma and Hill3 form a cluster. English and Transposition are confused in 21 and 17 samples at 100 letters, which is a known pair.

**Tie rule:** not measured. See Decision 7.

### M6: Browser timing

Chromium 160.0.8195.19 headless, driven by Playwright 1.66.0, from the local static server. One and eight workers.

| Step | Workers | Wall (ms) | Per-worker (ms) |
|------|---------|-----------|-----------------|
| Playfair, 300 letters, 2.5M iterations | 1 | 5,496 | 5,496 |
| Playfair, 300 letters, 2.5M iterations | 8 | 10,610 | 10,280 to 10,609 (each) |
| Playfair, 1000 letters, 0.85M iterations | 1 | 6,155 | 6,154 |
| Playfair, 1000 letters, 0.85M iterations | 8 | 13,176 | 12,890 to 13,175 (each) |
| Enigma stage 1, 300 letters | 1 | 2,271 | build 1,425, search 845 |
| Enigma stage 1, 300 letters | 8 | 3,208 | search 1,174 to 1,705 (each); build 1,499 (first worker) |

Zero errors in the 10 steps (`driver.log`). Two single-worker runs of the 300 letter Playfair step took 5,496 and 5,479 ms. Two eight-worker runs took 10,610 and 10,621 ms. [MEASURED: m6-driver, results/m6/browser.json]

## Open Items Not Measured

- **Bundle size.** Not measured. The existing quadgram data is 456,976 bytes [MEASURED: `ls` of `app/analysis/data/`]. The Enigma table is built at run time and is not shipped. The size of the new code has not been measured with the repository's build.
- **Pre-render cost.** Not measured. Do not write into `build/`. Measure in CI with the real build.
- **CI headless shell.** Not run. Browser results above are for the local Chromium 160 headless.
- **Hill ciphertext-only attack.** Not in scope (D-15 asks for known plaintext only).
- **Crib view and Enigma picture.** No measurement needed. They are presentation.
- **Lab placement and "Open in the lab" hand-off.** CONTEXT.md states them. Not re-read in this pass.
- **Tie rule and closeness threshold.** Not measured (decision 7).
- **Published Enigma vector.** Not found (decision 9).
- **Worker count on target hardware.** Only 1 and 8 were measured here.
- **Digram scorer at longer budgets.** Only the 5 second digram schedule was run. The 15 and 30 second digram runs were not measured.
- **Scratch-only code.** The Enigma and Playfair code in `lib/` is a research copy. It is not product code.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (versions read from `package.json`)
- Trace fit: HIGH for the five samples checked with `traceViolations`; the Enigma 3 by 26 grid is ASSUMED
- Playfair length: HIGH for the 20-trial cells, MEDIUM for transfer to other books (one tuning book, one test book)
- Enigma reach: HIGH for AAA rings as measured; the random-ring result is HIGH for stage 1
- Identification: HIGH for the top-1 numbers on one test book; MEDIUM for the threshold choices, which are product decisions
- Pitfalls: HIGH for measured items; the Enigma correctness claim is MEDIUM until a published vector is found

**Research date:** 2026-12-25
**Valid until:** 2027-01-25 for browser timings (Chromium changes). Engine results hold until the engine code changes.
