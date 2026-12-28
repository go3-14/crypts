---
phase: 04-remaining-classical-ciphers
plan: 15
subsystem: algorithms
tags: [columnar-transposition, attack, search, quadgrams, worker, typescript, vitest]
requires:
  - phase: 04-remaining-classical-ciphers
    provides: columnar engine (columnarDecrypt, columnarOrderFromKeyword) from plan 04-04 and columnar data from plan 04-14
provides:
  - Column-anagramming search: full order enumeration up to width 8, a 30-restart climb above it
  - Width loop over 2 to 12, known-width order search, short-text flag
  - Registry key columnar-transposition/column-anagramming
affects: [04-22 measurement, 04-33 search panel, 04-44 columnar page]
status: complete
duration: 20min
completed: 2026-12-28
key-files:
  created:
    - app/algorithms/columnar-transposition/attacks/anagramSearch.ts
    - app/algorithms/columnar-transposition/attacks/index.ts
    - tests/engine/columnar-attack.test.ts
key-decisions:
  - "Enumeration at widths 2 to 8 visits every order, and the practice order BINGLEYS is the top result at width 8 (checked with the committed table)."
  - "A climb step tries column moves first (every from and to), then swaps. It takes the first move that raises the score and rescans, so a pass with no gain ends the restart."
  - "The width loop seeds each width with seed plus width, so one seed gives one fixed run."
  - "keywordForOrder turns an order into a keyword that columnarOrderFromKeyword reads back to the same order. The preview and the readout use columnarDecrypt through it."
requirements-completed: []
---

# Phase 4 Plan 15: Column-anagramming search

**Columnar search that tries every order up to width 8, climbs with column moves and swaps above it, ranks widths 2 to 12 by quadgram score, and streams progress from a generator job**

## What was built

- `COLUMNAR_FULL_WIDTH` (8), `COLUMNAR_CLIMB_RESTARTS` (30), `COLUMNAR_SHORT_TEXT_LETTERS` (50), `COLUMNAR_PREVIEW_LETTERS` (32).
- `permutations(width)` (Heap's algorithm, fresh array per value), `columnMove(order, from, to)`, `columnSwap(order, a, b)`, `keywordForOrder(order)`.
- `columnarOrderSearch(ciphertext, width, seed, scoreFn)` returns `{ width, order, score, method: "enumerate" | "climb", restarts, visited, restartLog }`. `columnarOrderSearchSteps` is the same as a generator of `OrderStep` values.
- `columnarWidthSearch(ciphertext, seed, scoreFn)` returns 11 `WidthEntry` values sorted by score, highest first. Each entry has `width, score, order, method, restarts, visited, preview, climbed`. `columnarWidthSearchSteps` is the generator form.
- `columnarAnagramJob(params)` is the registry job. Params: `{ ciphertext, seed, width?, binary, meta }`. It returns `{ mode, entries, top, flags, letters, climbed }` and throws `ColumnarSearchError` (`empty-text` or `width`).
- `COLUMNAR_ATTACKS` in `attacks/index.ts` has exactly one key, `columnar-transposition/column-anagramming`.

## Verification

- `npx vitest run --project engine tests/engine/columnar-attack.test.ts tests/engine/columnar-foundation.test.ts`: 35 passed.
- Checked: width 3 visits 6 orders; width 8 is `enumerate` with 40320 visits; width 10 is `climb` with 30 restart entries, and no restart ends below its start; same seed gives the same order; climb moves keep the letter counts; the width loop gives 11 sorted entries; 49 letters carry `short-text`, 50 do not; progress never decreases.
- `npm run typecheck`, `oxlint --type-aware` and `prettier --check` on the new files: exit 0.

## Deviations

- The job takes `binary` and `meta` in its params, as the substitution job does, because a worker must pass the table in as bytes. The plan's params list did not name them.
- The inner search reads a reading with a fast fill that follows `columnarDecrypt`. The preview uses `columnarDecrypt` itself, and a test checks that `keywordForOrder` round-trips the order.
- Progress is reported in 1000 units, with the widths as the outer count, so the percent is whole and never falls. The width-loop bug found in the test (a finished width counted twice) is fixed before the commit.

## Gaps for later plans

- The climb's first-improvement rule and the restart count are as the plan states. Whether the climb finds the practice order above width 8 is not measured here; plan 04-22 measures it.
- The width loop on the 200-letter practice text is not timed in this plan.
