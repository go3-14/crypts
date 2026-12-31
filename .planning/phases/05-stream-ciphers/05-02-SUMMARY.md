---
phase: 05-stream-ciphers
plan: 02
completed: 2026-12-31
status: complete
requirements-completed: []
---

# Phase 5 Plan 02: Crib workbench Summary

**`CribWorkbench` takes two ciphertexts and lets the learner recover both messages. No page uses it yet.**

## What was built

- `app/ui/reused-pad/CribWorkbench.tsx`: crib field, position slider with previous and next buttons, two lock buttons, the locked pieces with Swap and Remove, and one status line.
- `ByteStrip.tsx`, `RecoveredMessages.tsx`, `RankedPositions.tsx` and `byteText.ts`: the three aligned rows, both messages so far, the five best positions, and how a byte is written.
- `app/attacks/reusedPadReliability.ts`: the measured figure for a message length and a crib length.
- `types.ts`: the wording a page passes in.

A page passes `first`, `second`, `copy`, and optionally `onNewPair` and `onSolved`. The component never gets the hidden messages.

## Deviations from the plan

- The component reads the measured figures itself instead of getting them as a prop. They are shared data and do not depend on the page.
- On a narrow screen, each move scrolls the byte rows to the start of the crib. The plan did not ask for this. A screenshot at 320 pixels showed the crib out of view.

## Still to check

Accessibility checks with axe run when the first page uses the component (05-04). No screen reader has been used on it.
