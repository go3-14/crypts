---
phase: 05-stream-ciphers
plan: 05
completed: 2027-01-02
status: complete
requirements-completed: [STRM-04]
---

# Phase 5 Plan 05: ChaCha20 page Summary

**The page is open at `/ciphers/chacha20`. Its states match RFC 8439 at every stage the standard prints.**

## What was built

- `app/engine/chacha20.ts`: the block function, built from single operations that the step player also uses. It refuses a counter that would pass 32 bits. Tested against RFC 8439 and, on random inputs, against the system's own ChaCha20.
- `app/algorithms/chacha20/`: the steps, input rules, share link, attack rows, example data and page. One step per quarter round, or one per add, XOR and rotate.
- `app/ui/reused-pad/PairBench.tsx`: the pair picker and own-message form, moved out of the one-time pad page. CTR mode can use it in Phase 7.
- `app/ui/analysis/ByteHistogram.tsx` and `app/analysis/byteCounts.ts`: the byte chart and its figures, moved out of the AES page. The LFSR page needs the same chart (D-21).
- `app/ui/input/byteFields.ts`: the byte field rules the one-time pad and ChaCha20 pages share.

## Decisions

- A trace covers one block, and a picker chooses the block. All four blocks in detail would be 3,856 steps.
- Changing the message keeps the nonce, so a learner can compare results. The page says that a real message needs a new one.
- The page quotes no cost for attacks on fewer rounds, because published figures differ. It says that they reach 7.5 of 20 rounds and that none is practical.
- The link to the LFSR page says that it is planned. Remove that word when the page opens.

## Still to check

No screen reader, Firefox, Safari or real phone has been used on the page.
