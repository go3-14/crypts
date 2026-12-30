# Phase 5: Stream Ciphers - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md. This log preserves the alternatives considered.

**Date:** 2026-12-30
**Phase:** 5-Stream Ciphers
**Areas discussed:** Reused-pad tool, LFSR and its break, RC4 bias and broadcast, One-time pad and ChaCha20, Further points

The user picked the recommended option for every question.

---

## Reused-pad tool

**How should learners recover the two messages?**

| Option | Selected |
|--------|----------|
| By hand, then hints | ✓ |
| By hand only |  |
| By hand, hints, then auto-solve |  |

**Which messages does it work on?**

| Option | Selected |
|--------|----------|
| Hidden pair, plus your own | ✓ |
| Hidden pairs only |  |
| Your own messages only |  |

**Picture demo?**

| Option | Selected |
|--------|----------|
| Yes, small built-in images | ✓ |
| No, text only |  |

**Bit flipping?**

| Option | Selected |
|--------|----------|
| Goal first, then free play | ✓ |
| Free play only |  |

## LFSR and its break

**Register setup?**

| Option | Selected |
|--------|----------|
| Click cells and taps | ✓ |
| Type a polynomial |  |
| Presets only |  |

**Register size?**

| Option | Selected |
|--------|----------|
| Up to 16 bits, opens at 4 | ✓ |
| Up to 8 bits |  |
| Up to 32 bits |  |

**Period display?**

| Option | Selected |
|--------|----------|
| Loop of states, small registers | ✓ |
| Count only |  |

**Berlekamp-Massey display?**

| Option | Selected |
|--------|----------|
| Predict, then step through | ✓ |
| Result only |  |
| Full algebra steps |  |

## RC4 bias and broadcast

**State stepping?**

| Option | Selected |
|--------|----------|
| Small RC4 first, then real | ✓ |
| Real RC4 only |  |

**Bias measurement?**

| Option | Selected |
|--------|----------|
| Chart that grows with samples | ✓ |
| Pick a sample size, then run |  |

**Guess first?**

| Option | Selected |
|--------|----------|
| Yes, guess first | ✓ |
| No, run straight away |  |

**Broadcast message?**

| Option | Selected |
|--------|----------|
| Hidden byte, plus your own | ✓ |
| Your own message only |  |

## One-time pad and ChaCha20

**How should perfect secrecy be shown?**

| Option | Selected |
|--------|----------|
| Any message fits | ✓ |
| Probability table |  |
| Both |  |

**Where does the pad come from?**

| Option | Selected |
|--------|----------|
| Random, editable with a warning | ✓ |
| Random only |  |

**How detailed should ChaCha20 steps be?**

| Option | Selected |
|--------|----------|
| Quarter round, expandable | ✓ |
| Every operation |  |
| Whole rounds |  |

**How should nonce reuse be shown?**

| Option | Selected |
|--------|----------|
| Switch reuse on and off | ✓ |
| Reused case only |  |

## Further points

**How should RC4's other weaknesses be covered?**

| Option | Selected |
|--------|----------|
| Attack map entries only | ✓ |
| Add a live WEP-style demo |  |

**Which LFSR form and tap numbering?**

| Option | Selected |
|--------|----------|
| One style, clearly stated | ✓ |
| Switch between both styles |  |

**How long can a message be?**

| Option | Selected |
|--------|----------|
| Short, up to 256 bytes | ✓ |
| One block, 64 bytes |  |
| Longer, up to 1,024 bytes |  |

**What should the leak section show on LFSR and ChaCha20?**

| Option | Selected |
|--------|----------|
| Same chart on both, linked | ✓ |
| A different visual for each |  |
| Both |  |

## Claude's Discretion

Listed in CONTEXT.md. The user was not asked about them.

## Deferred Ideas

- Live WEP-style RC4 key recovery
- Automatic solver for the reused-pad tool
- Galois form drawing on the LFSR page
