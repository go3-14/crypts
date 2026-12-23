# Phase 2: AES and Trace Format Freeze - Discussion Log

> For human reference only. Decisions live in 02-CONTEXT.md.

**Date:** 2026-12-23
**Mode:** auto

The user gave the direction (easy step-by-step visuals, not a CrypTool copy) and asked to start the phase. No questions were put to the user.

| Area | Auto-selected | Alternatives |
|------|---------------|--------------|
| Step size | One step per operation, with a per-byte option | Per byte only |
| Input | One 16-byte block | Several blocks, which needs a mode |
| Key sizes | 128 by default, 192 and 256 selectable | 128 only |
| Highlighting | Previous step first, further back on request | Always back to the input |
| Attack | 4-round square attack | 3 rounds only, or no live attack |
| Share link | Copy button with a visibility warning | Always-updating address |
| Trials | Outside the shipped site | Hidden pages on the site |
