---
phase: 05-stream-ciphers
plan: 04
completed: 2026-12-31
status: complete
requirements-completed: [STRM-01]
---

# Phase 5 Plan 04: One-time pad page Summary

**The page is open at `/ciphers/one-time-pad`, and it is the first to use the reused-pad tool.**

## What was built

- `app/engine/onetimepad.ts`: `applyPad`, which refuses a short pad instead of repeating it.
- `app/algorithms/one-time-pad/`: the steps, input rules, share link, attack rows, example data and page.
- `ui/AnyMessageFits.tsx`: the learner types any message of the right length and sees the pad that gives it.
- `ui/ReusedPadDemos.tsx`: the picture demo, three hidden pairs, and the learner's own two messages.
- `app/ui/input/ByteField.tsx`, `PickerSelect.tsx`, `useSettled.ts` and `byteIssue.ts`: byte fields for the RC4 and ChaCha20 pages to share. `PickerSelect` and `useSettled` moved out of the AES panel, which now imports them.
- `AttackMap` takes an optional legend, because these demos do not use the learner's message.

## Deviations from the plan

- D-17 says the page makes a random pad. The first pad is a fixed example instead, and the page says it is not secret, because the page is pre-rendered. Every later pad is random.
- In Encrypt, changing the message replaces the pad, unless the learner typed it. Keeping it would use a pad twice.
- Bytes in the reused-pad tool are now in lowercase hex, like the rest of the site.

## Still to check

No screen reader, Firefox, Safari or real phone has been used on the page.
