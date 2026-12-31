---
phase: 05-stream-ciphers
plan: 01
completed: 2026-12-30
status: complete
requirements-completed: []
---

# Phase 5 Plan 01: Reused-pad logic Summary

**The pure logic behind the reused-pad tool: combine two ciphertexts, place and rank a crib, lock pieces of both messages, and flip bits. No page uses it yet.**

## What was built

- `app/attacks/reusedPad.ts`: `xorOverlap`, `placeCrib`, `rankPositions`, `addLock`, `swapLock`, `applyLocks` and `flipBit`. They take ciphertexts and what the learner typed, never a pad or a hidden message.
- `app/analysis/byteScore.ts`: how English a run of bytes looks, spaces and punctuation included.
- `app/engine/limits.ts`: `PAD_BYTE_LIMIT`, 256 bytes.
- `scripts/measure-reused-pad.mjs` and `app/analysis/data/reused-pad-reliability.json`: how often the ranking finds the true position.

## Measured results

True position in the top five, out of 1,000 trials:

| Crib length | 60-byte messages | 120 | 240 |
|---|---|---|---|
| 3 | 837 | 665 | 463 |
| 4 | 936 | 803 | 650 |
| 5 | 969 | 922 | 823 |
| 6 | 991 | 962 | 900 |
| 8 | 998 | 993 | 976 |
| 10 | 1000 | 993 | 988 |
| 12 | 999 | 998 | 994 |

The crib was always really in one of the messages, and the text is prose. A wrong guess, or text that is not prose, does worse.

## Deviations from the plan

- **Message lengths:** the plan did not fix one. Three were measured because the tool allows 256 bytes and longer messages are harder. Plan 05-02 now says which row to show.
- **Reproducing the file:** the plan asked for a test that recomputes the counts. That needs the book, which is not in the repository, so the test does it only when `CORPUS_FILE` names a local copy and is skipped otherwise. Its other checks always run. This follows the other measured figures in the project.

## Reproduce the figures

`node scripts/measure-reused-pad.mjs --corpus PATH --date 2026-12-30 --seed 2026`, with the plain text file of Project Gutenberg eBook 2701. The script refuses a copy with a different SHA-256.
