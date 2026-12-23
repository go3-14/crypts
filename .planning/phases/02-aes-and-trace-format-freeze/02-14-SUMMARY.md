---
phase: 02-aes-and-trace-format-freeze
plan: 14
subsystem: ui
tags: [aes, leak-analysis, chi-squared, histogram, d3-scale, svg, counter-mode-sample]

# Dependency graph
requires:
  - phase: 02-aes-and-trace-format-freeze
    plan: 06
    provides: encryptStates and decryptStates in app/engine/aes.ts (AesRun, expandKey)
provides:
  - leakSample, the 4096-block counter sample with output and input byte histograms
  - chiSquared, the chi-squared statistic against uniform for a 256-value histogram
  - UNIFORM_PERCENT (0.39) and CHI_SQUARED_DF (255)
  - WhatItLeaks, the What it leaks section with two SVG histograms, reading and limits
affects: [02-27 (mounts WhatItLeaks on the AES page), leak section copy, How it breaks]

# Actuals (#2632): chars/4 over the realized diff, same scale as the estimate.
actuals:
  tokens: 6067
  tasks: 2
  commits: 3

# Commit ledger (#3968): measured from the per-plan ledger file, never narrated.
commits: 3
plan_head_before: afc1ecfe6bb6f6ce755f11a32defb1ba6070f805
plan_head_after: e3dea230aa5acd6a584118c0077eaff2a2a56829

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "Leak figures are computed from the sample at run time; no statistic or chi-squared value is typed into the copy"
    - "A sample belongs to the key it was made from: the component stores the computed sample with its key and shows the pending line for any other key, so no state is reset inside an effect"
    - "Charts are SVG with d3-scale maths only; React owns every element"

key-files:
  created:
    - app/algorithms/aes/analysis/leak.ts
    - app/algorithms/aes/ui/WhatItLeaks.tsx
    - tests/engine/aes/leak.test.ts
    - tests/ui/aes/leak.test.tsx
  modified: []

key-decisions:
  - "The component prop is keyBytes, not key: React reserves the key prop and never passes it to a component (see Deviations)"
  - "The sample is computed on the main thread in a zero-delay timer, because the measured time is about 33 ms in the browser, well under the 100 ms limit in Choices C7. No worker was created"
  - "The output and input summaries are computed: the output summary names a flat distribution only when the largest count is under twice the smallest; the input summary names the most common value from the histogram"
  - "chiSquared refuses an empty histogram and a histogram that is not 256 values, so an empty sample cannot be reported as flat"
  - "The phone layout (200px charts, one column) is chosen in an effect from a media query, so pre-rendering reads no browser state"

patterns-established:
  - "Histogram chart: one SVG per histogram, title as figcaption, visually hidden summary linked by aria-describedby, and the Y scale named inside the SVG"

requirements-completed: [BLCK-05]

# Coverage metadata (#1602)
coverage:
  - id: D1
    description: "leakSample returns 65536 bytes in each histogram from 4096 counter blocks, with the counter big-endian"
    requirement: "BLCK-05"
    verification:
      - kind: unit
        ref: "tests/engine/aes/leak.test.ts#leakSample"
        status: pass
    human_judgment: false
  - id: D2
    description: "The output histogram equals node:crypto AES-128 ECB output over the same 4096 counters"
    requirement: "BLCK-05"
    verification:
      - kind: unit
        ref: "tests/engine/aes/leak.test.ts#the output histogram equals node:crypto ECB output over the same counters"
        status: pass
    human_judgment: false
  - id: D3
    description: "The What it leaks section shows the summary, two titled charts with named Y scales, the computed reading and the statement of limits"
    requirement: "BLCK-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/leak.test.tsx#summary text and limits text are shown"
        status: pass
      - kind: automated_ui
        ref: "tests/ui/aes/leak.test.tsx#chart titles match the UI spec"
        status: pass
    human_judgment: false
  - id: D4
    description: "Pending line Computing the sample is shown in pre-rendered markup and no chart is drawn while pending"
    requirement: "BLCK-05"
    verification:
      - kind: automated_ui
        ref: "tests/ui/aes/leak.test.tsx#status line while pending: pre-rendered markup shows Computing the sample and no chart"
        status: pass
    human_judgment: false

# Metrics
duration: not recorded
completed: 2026-12-23
status: complete
---

# Phase 2 Plan 14: What it leaks, the AES counter sample and the chi-squared reading Summary

**Counter-mode sample of 4096 AES blocks computed on the page: flat output bytes against a peaked counter input, with a chi-squared reading and limits computed from the sample, measured at about 33 ms in the browser so no worker was needed.**

## Performance

- **Duration:** not recorded
- **Completed:** 2026-12-23
- **Tasks:** 2 of 2 complete (three commits, the second task split into a component commit and a test-title commit)
- **Files created:** 4, files modified: 0

## Accomplishments

- `leakSample(key, blocks)` encrypts the 4096 big-endian counter blocks through `encryptStates` and returns both 256-count histograms, each over 65536 bytes.
- `chiSquared(counts)` returns the statistic against a uniform expectation of total divided by 256 per value. It is checked against a flat histogram (0), a peaked one, and refused for empty or non-256 input.
- The output histogram equals node:crypto `aes-128-ecb` over the same 4096 counters, so the sample is not only self-consistent.
- `WhatItLeaks` renders the heading, the summary, two SVG histograms with D3 scales (React owns the DOM), the reference line labelled from `UNIFORM_PERCENT`, the computed chi-squared reading, and the statement of limits in full.
- Each chart names its own Y scale: "Scale 0 to 1.2% of bytes" for output and "Scale 0 to 100% of bytes" for input.
- Hidden summaries are computed: the output summary says no value is much more common only when the largest count is under twice the smallest; the input summary names the most common value from the histogram, which is 0 for this sample.
- No statistic or chi-squared value is typed into the copy. The reading inserts `chiSquared(outputCounts).toFixed(1)`.

## Exported names later plans need

- `app/algorithms/aes/analysis/leak.ts`: `leakSample(key: Uint8Array, blocks: number): LeakSample`, `chiSquared(counts: readonly number[]): number`, `LeakSample` (`outputCounts`, `inputCounts`, `blocks`, `bytes`), `UNIFORM_PERCENT` (0.39), `CHI_SQUARED_DF` (255).
- `app/algorithms/aes/ui/WhatItLeaks.tsx`: `WhatItLeaks` with props `keyBytes: Uint8Array` and `keySize: 128 | 192 | 256`, and type `WhatItLeaksProps`. Plan 27 must pass `keyBytes`, not `key` (see Deviations).
- The section root is `<section class="aes-leak" aria-labelledby="aes-leak-heading">` with `data-key-size`. The heading is an `h2` with the text "What it leaks". The section is not yet mounted on the AES page.

## Task Commits

1. **Task 1: Counter sample, histograms and chi-squared** - `a2eeba7` (feat)
2. **Task 2: What it leaks section with the two byte histograms and text** - `2af5fb2` (feat)
3. **Test titles aligned with the mount audit** - `e3dea23` (test)

Plan metadata commit: this SUMMARY is committed separately after the self-check.

## Files Created/Modified

- `app/algorithms/aes/analysis/leak.ts` - pure sample, histogram and chi-squared code. Imports only `encryptStates` from the engine.
- `app/algorithms/aes/ui/WhatItLeaks.tsx` - the section component, with a private `Histogram` for each chart and the two summary helpers.
- `tests/engine/aes/leak.test.ts` - 11 engine tests: totals, big-endian counting, node:crypto oracle, chi-squared edge cases, `UNIFORM_PERCENT`.
- `tests/ui/aes/leak.test.tsx` - 8 browser tests: pre-render status line, pending line removed after mount, summary and limits text, scale and reference labels, chart titles, computed reading, hidden summaries, and a seven-run timing record.

## Timing record (Computation, Choices C7)

The sample was timed in headless Chromium at `/usr/bin/chromium` with `performance.now()` around `leakSample(key, 4096)`. Each test session makes seven runs. Other builders share the machine, so the runs were spread over four sessions.

| Session | Median (ms) | Range (ms) |
|---------|-------------|------------|
| 1 | 34.9 | 33.9 to 38.1 |
| 2 | 33.4 | 32.9 to 34.1 |
| 3 | 35.7 | 34.2 to 37.3 |
| 4 | 33.1 | 32.8 to 34.8 |

Over all 28 runs: median 34.0 ms, range 32.8 to 38.1 ms. The limit in Choices C7 is 100 ms, so the sample stays on the main thread, and `app/workers/leak.worker.ts` was not created. These numbers come from headless Chromium on this machine only, not from a phone or a slower laptop; a slower device could exceed 100 ms, so the time should be measured again on a target device before release.

## Decisions Made

- The prop is `keyBytes`, not `key`, because React reserves `key` and drops it before the component receives props.
- The sample runs in a zero-delay timer after mount, so the pending line paints first. A stored sample counts only for the key and key size it was made from, so a new key shows the pending line until its sample arrives.
- Pre-rendering shows "Computing the sample" and no chart, because effects do not run in Node. The page reads no `window` or canvas during render.
- The phone layout (200px charts, one column) is set from a `(max-width: 640px)` media query, read in an effect.
- `chiSquared` refuses an empty histogram rather than returning 0, so an empty sample cannot be reported as flat.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Component prop renamed from `key` to `keyBytes`**
- **Found during:** Task 2, first browser test run
- **Issue:** The plan names the prop `key`. React reserves `key` for list identity and never passes it to a component, so `props.key` is always undefined. The sample would never be computed.
- **Fix:** The prop is `keyBytes: Uint8Array`. The page and plan 27 must pass `keyBytes`.
- **Files modified:** `app/algorithms/aes/ui/WhatItLeaks.tsx`, `tests/ui/aes/leak.test.tsx`
- **Commits:** `2af5fb2`

**2. [Plan conflict resolved by measurement] Worker path not needed**
- **Found during:** Task 2, timing record
- **Issue:** The plan's must-have says a sample over 100 ms returns a blocker and does not move to a worker on its own. Task 2's action says to move it to `leak.worker.ts` when over 100 ms. The measured time is far under 100 ms, so neither branch applies.
- **Fix:** Measured first. The sample stays on the main thread, and the worker file is not created. The planned `files_modified` entry for `app/workers/leak.worker.ts` is therefore unused.
- **Commits:** `2af5fb2`

**3. [Rule 2 - Missing] Summary sentences computed rather than fixed**
- **Found during:** Task 2
- **Issue:** The plan asks that the input summary say 0 is the most common value only when the histogram says so, and that the output summary claim flatness only when computed. A fixed sentence would not hold for other samples.
- **Fix:** `inputSummary` and `outputSummary` derive the wording from the counts.
- **Commits:** `2af5fb2`

### Other notes

- Test titles were renamed in `e3dea23` to the phrases the mount audit maps to this file (AES-115 to AES-123), so plan 27's verification can find them.
- `data-key-size` is set on the section root for the page and tests. It is an addition to the plan's props, not a behaviour change.

## Test Results

- `npx vitest run --project engine`: 22 files, 323 tests passed. This includes the 11 leak tests.
- `CHROME_EXE=/usr/bin/chromium npx vitest run --project ui`: 17 files, 154 tests passed. This includes the 8 leak tests. This was the full ui project, run once at the end of the work, before the test-title commit. The title commit was then rerun on its own file: 8 of 8 passed.
- `npm run typecheck`: exit 0 (both `tsconfig.json` and `tsconfig.engine.json`).
- `npx oxlint --type-aware --config .oxlintrc.json` on the four files: exit 0, no warnings after the timer change.
- `npx prettier --check` on the four files: clean.
- Dash check (en or em dash) on the four files: none.
- Not run: Playwright end-to-end, and the Vigenère tests, because no shared file was touched.

## Known Stubs

None. The section does not appear on the AES page yet; that is a mount gap for plan 27, not a stub inside this plan's files.

## Threat Flags

None. The sample uses the page key only inside the browser, does not store or send it, and adds no network or storage surface.

## Open Issues

- **Not mounted.** `app/algorithms/aes/page.tsx` does not render `WhatItLeaks`. The plan's `files_modified` does not include it. Plan 27 mounts it and must pass `keyBytes` and `keySize`.
- **Engine tsconfig scope.** `tsconfig.engine.json` does not include `app/algorithms/*/analysis/**`, so `leak.ts` is compiled only by the main `tsconfig.json` (which does include `app`), not under the no-DOM engine lib setting. A scratch check with the engine options found no errors in `leak.ts` itself. The engine config should include the analysis folder, but that file was outside this plan's `files_modified`, so it was not changed.
- **Timing on target devices.** The 34 ms median is from this machine. Measure on a slower target device before release; if it goes over 100 ms, the worker path in Choices C7 applies.
- **Pending state in the browser.** The pending line is tested in pre-rendered markup and during mount, but the browser test does not catch the brief pending frame, because the timer runs quickly after mount.

## Self-Check: PASSED

- Created files exist: `app/algorithms/aes/analysis/leak.ts`, `app/algorithms/aes/ui/WhatItLeaks.tsx`, `tests/engine/aes/leak.test.ts`, `tests/ui/aes/leak.test.tsx`.
- Commits exist in the branch history: `a2eeba7`, `2af5fb2`, `e3dea23`.
- No en or em dashes and no home paths in this file.
