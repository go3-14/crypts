---
phase: 04-remaining-classical-ciphers
plan: 08
subsystem: engine
tags: [autokey, manifest, examples, practice, share-codec, attack-rows, polyalphabetic]

requires:
  - phase: 04-remaining-classical-ciphers
    provides: Autokey engine, listing and trace from plan 01
provides:
  - AUTOKEY_MANIFEST and AUTOKEY_SECTIONS, the page's summary, facts and notes
  - AUTOKEY_EXAMPLE (chapter 1, 302 letters, primer LEMON) and AUTOKEY_TOO_SHORT_EXAMPLE (50 letters, 12-letter primer)
  - AUTOKEY_PRACTICE with the 200-letter passage, its stored ciphertext and the hidden primer SISTER
  - autokeyPracticeView(), the default view with no primer and no passage
  - buildAutokeyPayload(), the share payload with the ciphertext in i and the primer in k
  - AUTOKEY_ATTACK_ROWS, the three attack-map rows with the UI-SPEC ids
affects: [autokey page visuals (04-26), breaks (04-27), attacks (04-09), page (04-39), repository-wide anchor tests (04-50)]

key-files:
  created:
    - app/algorithms/autokey/manifest.ts
    - app/algorithms/autokey/examples.ts
    - app/algorithms/autokey/practice.ts
    - app/algorithms/autokey/share.ts
    - app/algorithms/autokey/attack-rows.ts
    - tests/engine/autokey-foundation.test.ts
  modified: []

key-decisions:
  - "The practice ciphertext is a literal computed by autokeyEncrypt, and the foundation test checks that the two still agree."
  - "The default practice view is built field by field, so the primer and the passage cannot come in through a spread."
  - "The too-short example is exactly 50 letters and ends inside a word ('questio'), because a word boundary gives 51."
  - "The too-short example primer is ELIZABETHBEN, 12 letters. UI-SPEC asks for a 12-letter primer but does not name it."
  - "The share builder takes the mode and writes m from it. Field i carries the ciphertext, as the plan says, whatever the mode."

patterns-established:
  - "Practice data: the hidden key sits in a field of the practice object, and the page reads a view function that cannot carry it."

requirements-completed: []
---

# Phase 4: Remaining Classical Ciphers, Plan 08 Summary

**Autokey page data: the manifest, the working and too-short examples, a 200-letter practice ciphertext with its primer SISTER kept out of every default view and share payload, and the three attack rows.**

## Built

- **AUTOKEY_MANIFEST** (slug `autokey`, three summary sentences, the facts table, two notes) and **AUTOKEY_SECTIONS** (Overview, How it works, What it leaks, How it breaks). The manifest type has no sections field, so the sections are a separate export.
- **AUTOKEY_EXAMPLE**: chapter 1, 302 letters, primer LEMON. **AUTOKEY_TOO_SHORT_EXAMPLE**: the first 50 letters of the practice passage, primer ELIZABETHBEN. **AUTOKEY_EXAMPLES** lists both.
- **AUTOKEY_PRACTICE**: `passage` (chapter 59, 200 letters), `ciphertext` (literal), `hiddenPrimer` (SISTER), `letters` (200), `source`. **autokeyPracticeView()** returns `{ciphertext, letters, source}` only.
- **buildAutokeyPayload({mode, stepId, ciphertext, primer, sectionId})** returns a v1 payload with `a: "autokey"`, `i` = ciphertext, `k` = primer, and no `sec` when the section is null.
- **AUTOKEY_ATTACK_ROWS**: rows `primer-hill-climb` (technique `primer-hill-climb`), `probable-word` (`probable-word`) and `per-chain` (`per-chain-chi`), with the demo kinds and feasibility from the UI-SPEC table.

## Checks

- `npx vitest run --project engine tests/engine/autokey-foundation.test.ts`: 15 of 15 passed. Covers the 200-letter count, the stored ciphertext against `autokeyEncrypt`, the view with no primer, the trace of the working example through `traceViolations`, the share round trip with no `?`, and the catalogue entry (Polyalphabetic, not available).
- `npx tsc -p tsconfig.engine.json --noEmit`: exit 0.

## Deviations from Plan

- **Attack row notes.** UI-SPEC gives the row ids, techniques, causes, feasibility and demo kinds, but no per-row cause, feasibility or demo notes for Autokey. Those notes are short restatements of the Autokey section text. The page plan must check them against UI-SPEC copy.
- **Input rule.** UI-SPEC's facts say other characters "pass through unchanged". The engine removes them (plan 01), and the manifest follows the code: "Other characters are removed before encryption and do not move the key".
- **Sections.** The plan says the manifest declares the four sections. The manifest type has no such field, so `AUTOKEY_SECTIONS` is a separate export.
- **Too-short example length.** The plan asks for 50 letters. A word-boundary cut gives 51, so the text ends mid-word.

## Gaps and Flags for the Page Plans

- **The too-short example shows the start of the hidden practice passage.** UI-SPEC says it is the first 50 letters of the practice passage and adds no new text, so its first 50 letters are visible before any reveal. If the no-three-words-of-hidden-plaintext check in plan 04-39 covers example text, it will fail. Plan 04-39 should decide which rule wins.
- The primer for the too-short example is my choice (ELIZABETHBEN), since UI-SPEC does not name one.
- `attacks` in the manifest is `[]`, as on the affine page. The page plan wires `AUTOKEY_ATTACK_ROWS` in.

## Self-Check: PASSED
