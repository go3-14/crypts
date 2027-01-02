---
phase: 05-stream-ciphers
plan: 06
completed: 2027-01-02
status: complete
requirements-completed: [STRM-03]
---

# Phase 5 Plan 06: RC4 page Summary

**The page is open at `/ciphers/rc4`. Its keystream matches every RFC 6229 vector.**

## What was built

- `app/engine/rc4.ts`: one cipher that takes the state size (D-24). 256 values is RC4, and 16 is the teaching size. It also counts second bytes over many keys.
- `app/algorithms/rc4/`: the steps, input rules, share link, attack rows and page. One step per swap of the key schedule, and one per output value.
- `app/algorithms/rc4/attacks/`: one worker attack for both demos. A message of zeros gives the keystream bias, and a real message gives the broadcast attack.

## Decisions

- The count takes well under a second, so a live chart would be over before anyone could watch it. The worker runs at full speed and keeps up to 32 counts as it goes. The page replays them, with a slider (D-12, D-22).
- The success rates on the page are the measured ones in 05-06-PLAN.md.
- Switching the size in Decrypt makes the ciphertext again, because the two sizes encrypt differently.
- Key reuse is a text row that links to the one-time pad page's demo.
- Only key recovery in WEP and the TLS cookie attack carry figures from papers. They were checked against search summaries of the papers and of reports about them, not the full texts.

## Still to check

No screen reader, Firefox, Safari or real phone has been used on the page.
