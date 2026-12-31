---
phase: 05-stream-ciphers
plan: 03
completed: 2026-12-31
status: complete
requirements-completed: []
---

# Phase 5 Plan 03: Picture demo and bit flipping Summary

**Two demos: pictures that show through a reused pad, and a message changed by flipping one ciphertext bit. No page uses them yet.**

## What was built

- `app/attacks/reusedPadPictures.ts`: a house and a key, 64 by 64 pixels, drawn by code, and their encryption.
- `app/ui/reused-pad/PictureDemo.tsx`: two encrypted pictures, a button that combines them, then a button for a new pad.
- `app/ui/reused-pad/BitFlipper.tsx`: the ciphertext as bytes, the chosen byte as eight bits, the decrypted message and the goal. The page passes the decrypt function, so the key is never shown.

## Deviations from the plan

- The pictures are SVG, not canvas. At this size one path is enough, and it follows the theme without being drawn again.
- The pictures are in `app/attacks`, not `app/ui`, because they are pure data.
- The house is solid. As an outline it was hard to tell apart from the key where they cross.
- A new pad button was added. It shows that the noise changes and the combined picture does not.

## Still to check

Accessibility checks with axe run when the first page uses the components (05-04).
