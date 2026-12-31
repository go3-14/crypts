# Phase 5: Stream Ciphers - Research

**Written:** 2026-12-30
**Status:** Partial. Covers the reused-pad tool. LFSR, RC4 and ChaCha20 are still to be researched, including the RC4 sample size that D-25 asks for.

## Reused-pad tool

### Facts the design must respect

1. **The XOR of two ciphertexts does not say which message is which.** If C1 = A xor P and C2 = B xor P, then C1 xor C2 = A xor B. A crib that fits at a position may belong to either message, and the revealed bytes belong to the other. The tool cannot decide this, so the learner assigns the crib to a message and can swap a locked piece.
2. **Only the overlap can be recovered.** Bytes past the end of the shorter message have no second ciphertext to compare with.
3. **Positions are bytes, not letters.** A character outside ASCII takes more than one byte in UTF-8, so a crib can start in the middle of a character of the other message. Revealed bytes are shown one cell per byte, and a byte that is not printable ASCII is shown in hex.
4. **Two locked pieces can disagree.** Locks that overlap must give the same bytes for both messages. If they do not, the second lock is refused and the clash is named.
5. **A space gives itself away.** A space xor a letter is the same letter in the other case, so a letter in the XOR often marks a space in one message. This suits an expandable note.
6. **Changing PAY 100 to PAY 900 flips one bit.** The digit 1 is 0x31 and the digit 9 is 0x39, so the difference is 0x08 in the fifth byte (index 4). D-04 can therefore be done with a single flip.

### Ranking crib positions (open point under Claude's Discretion in 05-CONTEXT.md)

A throwaway prototype compared three ways to rank every position. Each trial took two 60-byte windows from the public-domain passages in `app/algorithms/*/examples.ts` and `practice.ts` (43 passages, 17,670 characters), took a crib from one window, and checked where the true position ranked. Up to 1,500 trials per cell.

| Crib length | Printable only, first | Letter frequency ignoring case, first | same, top 5 | Case-aware, first | same, top 5 |
|---|---|---|---|---|---|
| 3 | 0% | 36% | 74% | 38% | 73% |
| 4 | 0% | 49% | 84% | 50% | 81% |
| 5 | 0% | 62% | 90% | 61% | 85% |
| 6 | 0% | 70% | 92% | 69% | 86% |
| 8 | 0% | 79% | 94% | 76% | 89% |
| 10 | 1% | 86% | 97% | 82% | 92% |
| 12 | 2% | 90% | 99% | 85% | 95% |

Printable-only leaves about 38 of 55 positions for a 6-letter crib, so it is a filter and not a ranking.

**Decision:** rank by letter frequency ignoring case, with fixed rates for spaces, common punctuation and digits, and rule out any position that reveals a byte outside printable ASCII. Show the top five, because the true position is there far more often than it is first.

**Limits of this measurement:** few passages, and prose only. The crib was always really in the message. The space, punctuation and digit rates were chosen by hand. Plan 05-01 repeats it with a committed script, and the page shows only those committed figures.

**Repeated in plan 05-01** on Moby-Dick, a book not used to choose the method, with 1,000 trials per cell (`app/analysis/data/reused-pad-reliability.json`). At 60 bytes the results are better than the prototype's: a 6-letter crib was first in 79% of trials and in the top five in 99%. The method and rates were not changed after seeing this, apart from scaling the rates to add up to 1 before the run. Longer messages are harder: at 240 bytes the same crib was first in 53% and in the top five in 90%. The page must use the row that fits the message length.

### Placement

| Part | Location | Reason |
|---|---|---|
| XOR, crib, lock and flip logic | `app/attacks/reusedPad.ts` | Pure code. Lint stops it importing the UI |
| Byte scoring | `app/analysis/byteScore.ts` | Pure and reusable for the padding and mode attacks of Phase 7 |
| Components | `app/ui/reused-pad/` | Lint stops shared UI importing from `app/algorithms`, so all wording is passed in (D-05) |
| Length limit | `app/engine/limits.ts` | The only place for limits (D-20) |
