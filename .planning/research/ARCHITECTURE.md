# Architecture Research

**Domain:** Browser-based cryptography visualisation and cryptanalysis education tool (static site, about 35 algorithms)
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall. Platform facts come from official docs. The trace design is this research's own synthesis: type-checked and tested on four sample steps, not yet proven by building real pages.

## Verdict on the riskiest decision

**One trace envelope works for all algorithms. One state shape does not.**

- Every step shares the same envelope: stable id, pseudocode line, formula, explanation, highlighted cells, dependency links, optional prediction question.
- The visible state is a list of **panes**, each a typed variant (tape, grid, words, bits, math, curve, flow, lattice, custom). This is a small vocabulary of views, not 35 views and not one generic matrix.
- A trace is **an indexable object, not an array**. It expands lazily, one segment (round, block, letter group) at a time.
- **Attacks are not forced into the trace format.** Only deterministic attacks reuse the step player.

PROJECT.md describes the format as "state, highlighted cells, formula, explanation, pseudocode line". Keep that, but make four additions before the first algorithm is written, because each is expensive to retrofit: stable step ids, typed panes, dependency links, and deterministic (seeded) generation.

## Standard Architecture

Established systems use two approaches. Python Tutor records the whole execution as a list of full snapshots and lets the front end step both ways, with a cap of about 1,000 steps. Algorithm Visualizer has tracer libraries emit drawing commands that a separate React app interprets into typed visualisations. The recommendation here combines them: typed views (as in Algorithm Visualizer), full snapshots at the view boundary (as in Python Tutor, so scrubbing backwards is trivial), and lazy segment expansion to remove the step cap.

### System Overview

```
┌──────────────────────────────────────────────────────────────────────┐
│ App shell: router, theme, section nav, URL-state codec               │
│ Registry-driven pages: home, attack index, lab, paths, glossary      │
├──────────────────────────────────────────────────────────────────────┤
│ Algorithm modules (one folder each)                                  │
│  manifest (eager)  page  listing  tracer  variants  attacks  views?  │
├───────────────────────────────┬──────────────────────────────────────┤
│ Learning engine               │ Analysis                             │
│  player controller            │  freq, n-grams, IoC, entropy,        │
│  pane views (typed)           │  Kasiski, autocorrelation, chi2      │
│  predict, dependency, diff    │  charts (SVG, canvas heatmap)        │
├───────────────────────────────┴──────────────────────────────────────┤
│ Trace library (pure TS): types, segmented trace, links, diff         │
├──────────────────────────────────────────────────────────────────────┤
│ Crypto core (pure TS, no DOM): ciphers, hashes, bigint math,         │
│ encodings, seeded RNG                                                │
└──────────────────────────────────────────────────────────────────────┘
        ▲                                           ▲
        │ imports core (and trace)                  │ messages only
┌───────┴───────────────────────────────────────────┴──────────────────┐
│ Worker layer: one harness, attack kernels loaded on demand           │
└──────────────────────────────────────────────────────────────────────┘
```

**Dependency rule:** `core` imports nothing. `trace` imports `core` types only. `analysis` imports `core`. UI imports all three. Nothing in `core`, `trace` or `analysis` imports React or touches the DOM, so all of it runs in Vitest and in workers. Enforce with a lint rule (`no-restricted-imports`) from the first phase.

### Component Responsibilities

| Component | Owns | Talks to | Must not |
|-----------|------|----------|----------|
| Crypto core | Primitives and round functions, variant switches, seeded RNG | Nothing | Format strings for the UI, call `Math.random` |
| Tracer (per algorithm) | Turning a core run into segments and steps | Core, trace types | Return JSX or colours (roles only) |
| Trace library | `Trace`, segment cache, link composition, step diff | Tracers, player | Know any specific algorithm |
| Player controller | Index, play state, speed, detail level, mask (pure reducer) | Trace, URL state | Hold algorithm state |
| Pane views | Drawing one pane kind, hover and focus events | Player (props down, events up) | Keep their own copy of state |
| Algorithm page | Input form, four sections, wiring tracer to player and attacks to panels | Registry, engine, worker client | Reimplement player controls |
| Registry | Manifest collection, lazy page components | Shell, home, attack index | Be edited by hand per algorithm |
| Analysis | Statistics on text or bytes | Lab, "What it leaks", attacks | Depend on a particular cipher |
| Worker harness | Running attack generators, progress, pause, errors | Attack client hook | Touch the DOM |
| URL-state codec | Versioned encode, decode, validation | Router, page state | Trust decoded input |

## The Trace Format

### Types

```typescript
export type Role = 'plain' | 'key' | 'cipher' | 'state' | 'recovered';
export type CellId = number | string;            // index, or a name such as 'a', 'R', 'lambda'
export interface CellRef { pane: string; cell: CellId; bit?: number }
export type Format = 'char' | 'hex' | 'dec' | 'bin';
export type Value = number | bigint | string;

interface PaneBase { id: string; label: string; role: Role }

export interface TapePane extends PaneBase {
  kind: 'tape'; format: Format; cells: ArrayLike<Value>;
  filled?: number;                               // output produced so far
}
export interface GridPane extends PaneBase {
  kind: 'grid'; format: Format; rows: number; cols: number;
  order: 'row' | 'column';                       // AES state is column-major
  cells: ArrayLike<Value | null>;                // null = empty (rail fence)
  rowLabels?: string[]; colLabels?: string[];
}
export interface WordsPane extends PaneBase {
  kind: 'words'; bits: 8 | 32 | 64;
  words: { name: string; value: number | bigint; role?: Role }[];
}
export interface BitsPane extends PaneBase {
  kind: 'bits'; bits: ArrayLike<0 | 1>; groupSize?: number; taps?: number[];
}
export interface MathPane extends PaneBase {
  kind: 'math';
  rows: { name: string; expr?: string; value: bigint | null; role?: Role; lane?: string }[];
}                                                // lane = Alice, Bob, Eve
export type Point = readonly [bigint, bigint] | null;   // null = point at infinity
export type CurvePane = PaneBase & {
  kind: 'curve'; a: bigint; b: bigint;
  guides?: { from: string; to: string; style: 'chord' | 'tangent' | 'reflect' }[];
} & (
  | { field: 'fp'; p: bigint; points: { name: string; at: Point; role: Role }[] }
  | { field: 'real'; points: { name: string; at: readonly [number, number] | null; role: Role }[] }
);
export interface FlowPane extends PaneBase {     // Feistel, modes, HMAC, sponge
  kind: 'flow';
  nodes: { id: string; label: string; value?: string; role?: Role; col: number; row: number }[];
  edges: { from: string; to: string }[];
}
export interface LatticePane extends PaneBase {
  kind: 'lattice'; basis: [[number, number], [number, number]];
  points: { name: string; at: [number, number]; role: Role }[];
}
export interface CustomViews {                   // escape hatch, typed per view
  enigma: { rotors: { name: string; position: number; wiring: string }[]; path: number[] };
}
export type CustomPane = {
  [K in keyof CustomViews]: PaneBase & { kind: 'custom'; view: K; data: CustomViews[K] }
}[keyof CustomViews];

export type Pane = TapePane | GridPane | WordsPane | BitsPane | MathPane
  | CurvePane | FlowPane | LatticePane | CustomPane;

/** `to` is a cell in this step, `from` are cells in the previous step. */
export interface Link { to: CellRef; from: CellRef[]; worked?: string }

export type Ask =
  | { kind: 'cells'; prompt: string; targets: CellRef[] }   // answer = those cells' values
  | { kind: 'choice'; prompt: string; options: string[]; answer: number };

export interface Step {
  id: string;                                    // stable: 'b0/r3/shiftRows'
  line: { listing: string; id: string };         // line id, never a line number
  panes: Pane[];                                 // full snapshot of what is visible
  marks: { ref: CellRef; mark: 'read' | 'write' | 'focus' }[];
  links: Link[];
  formula?: { general: string; worked?: string };// worked values hidden while predicting
  note: string;
  ask?: Ask;
  skipped?: boolean;                             // component removed by a variant
}

export interface SegmentPlan { id: string; title: string; length: number; expand(): Step[] }

export interface Trace {
  length: number;
  segments: readonly { id: string; title: string; start: number; length: number }[];
  at(index: number): Step;
  find(stepId: string): number;
}

/** One per pane kind. Lets diff, predict and tests work without knowing the algorithm. */
export type PaneAdapter<P extends Pane> = {
  cells(pane: P): CellId[];
  read(pane: P, cell: CellId): Value | null | undefined;
};
export type Adapters = { [K in Pane['kind']]: PaneAdapter<Extract<Pane, { kind: K }>> };
```

The mapped type `Adapters` (and the matching component map) makes the compiler reject a new pane kind that has no view or adapter.

**Invariants** (enforced by one generic test run against every registered algorithm):

1. Any cell whose value differs from the previous step appears in `links.to` (constants use `from: []`). Unlisted cells carry over unchanged. This catches missing dependency data automatically.
2. Every `line.id` exists in its listing, every `CellRef` resolves, step ids are unique.
3. `expand()` returns exactly `length` steps, and expanding twice gives equal results.
4. The last step's output equals the core's output, which equals the published vector.

### Paper check

The types above compile under `strict`. The values below were computed by a throwaway script and match FIPS 197 Appendix B (ShiftRows), the SHA-256 `"abc"` round 0 example, and the textbook curve `y^2 = x^3 + 2x + 2 mod 17`.

| Case | Panes | Links and formula | What the check forced into the design |
|------|-------|-------------------|----------------------------------------|
| **Vigenère**, step 2 of `ATTACKATDAWN` with key `LEMON` | `tape` P, `tape` K (length 5), `tape` C with `filled: 2`; optional 26x26 `grid` | `C[1]` from `P[1]`, `K[1]`; `(19 + 4) mod 26 = 23 = X` | Key is shorter than the text, so highlights must be per-pane refs, not one shared cursor. Output needs `filled`. Fits cleanly. |
| **AES**, round 1 ShiftRows (`d4 27 11 ae ...` to `d4 bf 5d 30 ...`) | `grid` state 4x4 column-major; `grid` round key; `grid` S-box 16x16; `words` key schedule | 16 links, `to = r + 4c`, `from = r + 4((c + r) mod 4)` | Grid needs `order`. SubBytes and MixColumns do 16 parallel operations, so one `formula` per step is not enough: `Link.worked` carries the per-cell working, shown on hover. Needs detail levels. |
| **SHA-256**, block 0 round 0 (`a = 5d6aebcd`, `e = fa2a4622`) | `words` a to h; `words` schedule W; `words` T1, T2; `tape` for padding | `a` from a, b, c, e, f, g, h, W0; `e` from d, e, f, g, h, W0; b to a etc. are copy links | Links must refer to the previous step, or the register shift is ambiguous. Pane set changes between padding and rounds. Bit-level rotations are a view toggle on `words`, not trace data. |
| **EC point addition**, `G + 2G = 3G = (10, 6)`, lambda 2 | `curve` over F_p; `math` rows lambda, xR, yR | `R` from lambda, P, Q | `bigint` values, named cells, `null` for infinity. Over F_p the "line" wraps and is not visibly straight, so the geometric intuition needs a separate `field: 'real'` pane labelled as illustration. Modular inverse is a shared sub-tracer with its own listing. |

**Result:** all four fit one envelope. None fits a single state shape.

### Pane coverage for the full catalogue

| Pane | Algorithms |
|------|-----------|
| `tape` | Caesar, affine, substitution, Atbash, Vigenère, Autokey, one-time pad, stream outputs, padding |
| `grid` | Vigenère table, Playfair, Hill, rail fence, columnar, RC4 S array, ChaCha20 4x4, AES, DES tables |
| `bits` | LFSR, DES permutations |
| `words` | ChaCha20, MD5, SHA-1, SHA-256, AES key schedule |
| `flow` | Feistel, DES, 3DES, ECB, CBC, CTR, GCM, HMAC, ML-KEM walkthrough |
| `math` | Diffie-Hellman, RSA, ElGamal, DSA, ECDSA, Hill inverse, affine inverse |
| `curve` | ECC, ECDSA |
| `lattice` | Toy LWE, ML-KEM intuition |
| `custom` | Enigma wiring. SHA-3 state (5x5 lanes of 64 bits) is probably a `grid` of words, confirm during that phase |

Budget at most two or three custom views. If a fourth appears, the vocabulary is missing a kind.

## Recommended Project Structure

```
src/
├── core/               # pure TS: encoding, bytes, bigint math, seeded rng
│   └── ciphers/        # aes.ts, sha256.ts, vigenere.ts ... (reused by modes, HMAC, signatures)
├── trace/              # types, segmented trace, link resolver, diff, contract tests
├── analysis/           # statistics, no UI
├── workers/            # protocol.ts, harness.ts, attack.worker.ts, useAttack.ts
├── player/             # reducer, Player, PseudocodePanel, FormulaPanel, PredictPrompt
├── views/              # one folder per pane kind: component + adapter
├── charts/             # bar, overlay, heatmap (canvas)
├── algorithms/
│   └── aes/            # manifest.ts, page.tsx, trace.ts, listing.ts,
│                       # variants.ts, attacks/, views/, aes.test.ts
├── app/                # router, shell, registry.ts, url-state.ts, theme
└── pages/              # home, attack index, lab, paths, glossary
```

- **Implementations live in `core/`, teaching layers in `algorithms/`.** Modes need AES, HMAC needs SHA-256, ECDSA needs both curve math and a hash.
- **One folder per algorithm, discovered by glob.** No shared list to edit, which matters because plans run in parallel and a central registry file would conflict.

## Architectural Patterns

### Pattern 1: One implementation, two consumers

**What:** The tracer and the fast path call the same round functions. Never write a second "visualisation version" of a cipher.
**Why:** A teaching tool that shows steps which disagree with its own output is worse than none.
**Trade-off:** Core code must expose internals (round functions, compression function, arbitrary initial state). That is also what length extension, reduced-round attacks and break-it-yourself need.

```typescript
export function aesRound(s: State, rk: State, ops: AesOps): State {
  return addRoundKey(ops.mixColumns(ops.shiftRows(subBytes(s))), rk);
}
// Encrypt composes aesRound. The tracer composes the same four functions and records
// between them. A variant replaces ops.shiftRows with identity.
```

### Pattern 2: Segmented, lazily expanded traces

**What:** A cheap first pass runs the cipher and keeps only the **entry state of each segment**. Steps for a segment are built when first viewed and held in a small LRU cache (about 3 segments).

```typescript
const trace = segmented(blocks.map((block, b) => ({
  id: `b${b}`, title: `Block ${b + 1}`, length: STEPS_PER_BLOCK,
  expand: () => expandBlock(entryH[b]!, block),   // plain loop with steps.push(...)
})));
```

**Why not the alternatives:**

| Approach | Problem |
|----------|---------|
| Eager array of full steps | Fine for AES, grows without bound with pasted input |
| Deltas or drawing commands only | Scrubbing backwards needs replay or inverse operations in every view |
| Generator paused and resumed per step | JavaScript generators cannot be cloned or rewound, so no random access |
| Checkpoint every K steps with a generic state machine | Forces every algorithm to be written as an explicit state machine |

Segments give random access with ordinary loop code inside each one, and they are also the natural scrubber hierarchy (block, round, operation).

**Where the memory actually goes:** not cipher state but the view objects and formula strings. Rough sizes (estimates, not measured):

| Algorithm | Steps | Cipher state | Segment |
|-----------|-------|--------------|---------|
| AES-128, one block | about 41 by operation, about 370 by cell | 16 bytes | round |
| SHA-256 | about 130 per 64-byte block, about 8,400 for 4 KiB | 32 bytes plus 64 words | block schedule, block rounds |
| RC4 | 256 key schedule, then 1 to 3 per byte | 256 bytes | 64 steps, entry = copy of S |
| Enigma | about 9 per letter | 3 rotor positions | letter group, entry = positions |

Rules that follow:

- Build strings inside `expand()`, never in the first pass.
- Share unchanged arrays between consecutive steps.
- Long tapes need windowing around the cursor. DOM size will be the first bottleneck, before memory.
- Cap step-player input per algorithm (the analysis lab and attacks can take far more) and say so in the UI.
- Byte-bias style attacks use the core fast path and never build steps.

**Detail levels:** `trace(input, { detail: 'op' | 'cell' })`. Cell ids extend operation ids (`r1/subBytes/7`), so switching level keeps the position by id prefix.

### Pattern 3: Attacks as generators in one worker harness

**What:** An attack is a pure generator that yields progress. A single harness drives it.

```typescript
export type Attack<P, Progress, Result> = (params: P) => Generator<Progress, Result>;

type ToWorker =
  | { type: 'start'; jobId: number; attack: string; params: unknown }
  | { type: 'pause' | 'resume'; jobId: number };
type FromWorker =
  | { type: 'progress'; jobId: number; done: number; total?: number; snapshot: unknown }
  | { type: 'done'; jobId: number; result: unknown }
  | { type: 'error'; jobId: number; message: string };
```

- **Time slicing:** call `next()` until about 40 ms have passed, post the latest progress, yield to the event loop (a `MessageChannel` post, not nested `setTimeout`), then read messages. This also caps progress messages at about 25 per second.
- **Cancel:** `terminate()` the worker and create a fresh one for the next run. It stops immediately, even inside a tight loop. Also call it on unmount and on input change.
- **Pause and step:** cooperative, between slices.
- **Do not use `SharedArrayBuffer`** for a stop flag. It needs COOP and COEP headers, which GitHub Pages cannot set.
- **Bounded snapshots:** send the top 10 candidates and a histogram, not the history. For large typed arrays, transfer a copy's `ArrayBuffer`.
- **Stale messages:** the client ignores any `jobId` that is not current.
- **Testing:** generators run in Vitest with no worker at all.
- **Vite:** create the worker with a literal `new Worker(new URL('./attack.worker.ts', import.meta.url), { type: 'module' })` and set `worker: { format: 'es' }`. The default is `'iife'`, which is unsuited to loading attack chunks on demand.

Start with one worker per running job. A pool sized by `navigator.hardwareConcurrency` is a later optimisation for searches that split cleanly.

**Three kinds of attack, three UIs:**

| Kind | Examples | UI |
|------|----------|----|
| `stepped` (deterministic, instructive) | Berlekamp-Massey, nonce reuse recovery, toy baby-step giant-step, small-exponent RSA | The same step player, a tracer |
| `search` (long running) | Brute force, hill climbing, Pollard's rho, RC4 bias, birthday collisions | Worker, live candidate table and charts |
| `workbench` (learner drives) | Two-time pad crib dragging, Enigma cribs, padding oracle by hand, anagramming | Custom panel over core and analysis |

### Pattern 4: Manifest-driven registration

**What:** Each algorithm exports a tiny data-only manifest (loaded eagerly) and a page (loaded lazily).

```typescript
export interface AlgorithmManifest {
  id: string; name: string; family: Family; order: number;
  status: 'secure' | 'legacy' | 'broken';
  summary: string;
  attacks: {
    id: AttackId;                                // shared vocabulary across algorithms
    practicality: 'practical' | 'toy-only' | 'misuse-only' | 'none-known';
    failure: 'algorithm' | 'parameters' | 'misuse' | 'implementation';
    needs: string; exploits: string; result: string; complexity: string;
    demo?: 'stepped' | 'search' | 'workbench';
  }[];
}

// app/registry.ts
const manifests = import.meta.glob<AlgorithmManifest>(
  '../algorithms/*/manifest.ts', { eager: true, import: 'default' });
const pages = import.meta.glob<{ default: ComponentType }>('../algorithms/*/page.tsx');

export const registry = Object.entries(manifests).map(([path, manifest]) => ({
  manifest,
  Page: lazy(pages[path.replace('manifest.ts', 'page.tsx')]!),  // module level, once
}));
```

Home page, attack index, attack map table, routes, guided paths and glossary links are all **derived** from manifests. The attack index is never maintained by hand. `page.tsx` renders a shared `AlgorithmPage` shell and fills four slots (Overview, How it works, What it leaks, How it breaks), so structure cannot drift.

### Pattern 5: Code splitting per algorithm

| Chunk | Contents | Loaded |
|-------|----------|--------|
| Shell | React, router, theme, manifests, home | First visit |
| Shared engine | Player, common pane views, charts, analysis | First algorithm page or lab (split automatically) |
| Per algorithm | Page, tracer, listing, custom views, its core code | On route, through the lazy glob |
| Worker and attacks | Harness, then one chunk per attack | When an attack starts |
| Data assets | n-gram tables, word lists | Fetched when an attack or lab needs them |

Manifests must import types only, otherwise the eager glob pulls whole ciphers into the shell. Add a bundle size check in CI.

### Pattern 6: Cross-cutting learning features

These are cheap if the contracts above exist, and very expensive if added after 20 algorithms.

**Dependency highlighting.** Hovering a cell walks `links` backwards from the current step to the inputs, collecting refs (cells with no link map to themselves). Compose once per segment and memoise. This shows **structural** dependency ("could affect"), which in AES saturates after two rounds. That is itself the diffusion lesson. Label it as distinct from the avalanche view, which shows **actual** change.

**Avalanche and side-by-side.** Run two traces (one bit flipped, or ECB against CBC, or original against weakened), align steps by **id**, and diff panes with the adapters. Avalanche per round is then a generic chart, not an AES feature.

**Predict the next step.** The player reads `ask`, adds `targets` to a mask, and views draw masked cells as blanks. While masked, also hide `formula.worked`, `Link.worked` and `note`, all of which would give the answer away. The answer is read from the step itself, so no separate answer key can go stale. Every pane view must support the mask from its first version.

**Break it yourself.** Tracers and core accept a typed `variants` object declared by the module (`{ shiftRows: false }`, `{ reuseNonce: true }`, `{ rounds: 2 }`). A removed component still emits its step with `skipped: true`, so ids stay aligned for comparison. Any non-default variant shows a "this is not the real algorithm" banner.

**Determinism.** Random values (RSA primes, nonces, LWE noise) come from a seeded generator, and the seed is part of the state. Segment re-expansion, shared links, challenges and tests all depend on this.

**Shareable URLs.**

```
/a/aes#v=1&s=<base64url(deflate-raw(JSON))>
JSON = { in, enc, key, variants, seed, detail, step: 'b0/r3/shiftRows', section: 'how' }
```

- Keep state **in the fragment**. Fragments are not sent to the server, which preserves "inputs never leave the browser". Query strings are sent and logged.
- Because the fragment holds state, section anchors cannot also use it. Make the section a field of the state.
- Store the step **id**, not the index. Indices shift when a tracer changes.
- Version the payload and keep migrations. Old links persist, which Python Tutor's author reports as a lasting constraint.
- Treat decoded data as hostile: validate against a schema, cap decompressed size, never inject as HTML.
- Use `CompressionStream` (widely available since 2023, asynchronous). Generate the link from an explicit Share button and warn that it contains the key and input. Set a length limit (about 2,000 characters is a sensible product choice) and offer file export beyond it.
- Path routes need the host to serve `index.html` for unknown paths (or prerendered files). If the host cannot, use hash routing with the same payload. The codec does not change.

## Data Flow

### Visualisation

```
URL fragment ──decode, validate──▶ page state {input, key, variants, seed}
                                          │  (edit in form updates it)
                                          ▼
                               tracer.trace(state) ──▶ Trace (segment plans)
                                          │
              player reducer {index, detail, mask} ──▶ trace.at(index) ──▶ Step
                                          │
                 ┌────────────────────────┼─────────────────────┐
                 ▼                        ▼                     ▼
            pane views             pseudocode panel      formula and note
                 │
                 └── hover/answer events ──▶ player reducer
Share button: page state + step id ──encode──▶ URL
```

Data flows one way. Views are pure functions of the step, so scrubbing backwards is correct by construction and animation is derived from the previous and current step, keyed by cell id.

### Attack and analysis

```
attack panel ──start(params)──▶ useAttack ──postMessage──▶ worker harness ──▶ generator ──▶ core
attack panel ◀── React state ── useAttack ◀──progress / done──┘
text input ──▶ analysis functions ──▶ charts      (move to a worker above a size threshold)
```

No global state library is needed: URL-derived page state, a player reducer and per-attack hook state cover it.

## Suggested Build Order

| # | Stage | Delivers | Depends on |
|---|-------|----------|------------|
| 1 | Foundations | Scaffold, import boundaries, core utilities (bytes, bigint math, seeded RNG), registry, page shell with four slots, URL codec v1, test setup | none |
| 2 | Vertical slice A: **Vigenère** | Trace types, player, pseudocode sync, `tape` and `grid` views, analysis library and charts, worker harness with one search attack | 1 |
| 3 | Vertical slice B: **AES** | Column-major grid, detail levels, segmented trace, dependency resolver, diff and avalanche, predict mask, ShiftRows variant | 2 |
| 4 | **Format gate** | Throwaway spikes for a SHA-256 `words` view over a long input, ECC `curve` with `math`, and an RC4 long trace. Then fix types v1 and write the generic contract test | 3 |
| 5 | Classical families | Monoalphabetic, remaining polyalphabetic (Enigma last, custom view), Playfair, Hill, transposition; text analysis lab | 4 (lab only needs 2) |
| 6 | Stream | OTP, LFSR, ChaCha20, RC4; `bits` view | 4 |
| 7 | Block, then modes | Feistel, DES, 3DES; `flow` view; ECB, CBC, CTR, GCM | 4; modes need block cores |
| 8 | Hashes and MACs | MD5, SHA-1, SHA-256, SHA-3, HMAC, length extension | 4; `flow` from 7 for HMAC and sponge |
| 9 | Public key, then signatures | DH, RSA, ElGamal, ECC; then RSA, DSA, ECDSA signatures | 4; signatures need 8 |
| 10 | Post-quantum | Toy LWE, ML-KEM walkthrough; `lattice` view | 4 |
| 11 | Cross-algorithm features | Challenges, "which cipher", guided paths, glossary, export, cost slider | Enough pages to be useful |

Build-order implications:

- **Do not freeze the format after Vigenère.** It is too simple to expose the problems. Freeze after AES plus the spikes.
- **Predict, variants, dependency links, determinism and URL state belong in the slice stages**, even if their UI is polished later, because they are part of the contract every later algorithm implements.
- After stage 4, families are largely independent and suit parallel plans. New pane views are the only shared touch points, so create each view in the first stage that needs it.
- The attack index is derived from manifests, so it can ship early and fill itself.
- Stages likely to need their own research: Enigma view and stepping rules, SHA-3 view, quadgram scoring data and hill-climbing speed, RC4 bias computation cost, padding oracle interaction, GCM field arithmetic display, ML-KEM walkthrough depth.

## Scaling Considerations

The site is static, so user count is a hosting matter only. What grows is algorithms, input size and bundle size.

| Scale | Adjustment |
|-------|------------|
| 2 to 5 algorithms | Nothing beyond the patterns above |
| About 35 algorithms | Generic contract test over the registry, bundle budgets per chunk, shared sub-tracers (modular inverse, square-and-multiply) |
| Large pasted text (100k characters) | Analysis in a worker, canvas heatmaps, windowed tapes, step player limited to a chosen range |

### Scaling Priorities

1. **First bottleneck:** DOM and SVG node count on long tapes and large tables (windowing, canvas).
2. **Second bottleneck:** initial bundle, if manifests or shared modules pull in algorithm code (enforce type-only imports in manifests).

## Anti-Patterns

### Anti-Pattern 1: A universal cell matrix

**What people do:** Model all state as one 2D array with highlights.
**Why it's wrong:** Curves, bigint equations and mode diagrams become hacks, and every algorithm bends the player.
**Do this instead:** Typed panes under one envelope.

### Anti-Pattern 2: JSX, colours or closures over UI in the trace

**What people do:** Put rendered fragments in step objects because it is quick.
**Why it's wrong:** Traces become untestable, theming and masking break, and views and ciphers are coupled.
**Do this instead:** Plain data with semantic roles.

### Anti-Pattern 3: Every attack squeezed into steps

**Why it's wrong:** A million-iteration search is not a step list, and crib dragging is interactive.
**Do this instead:** The three attack kinds.

### Anti-Pattern 4: Line numbers and step indices as identifiers

**Why it's wrong:** Editing pseudocode or adding a sub-step silently breaks highlighting and shared links.
**Do this instead:** Line ids and step ids.

### Anti-Pattern 5: Views with their own animation state

**Why it's wrong:** Fast scrubbing leaves the picture out of sync with the step.
**Do this instead:** Render from the step; animate with CSS transitions on stable keys, and respect reduced motion.

### Anti-Pattern 6: Designing 35 view components up front

**Why it's wrong:** Guessed abstractions for algorithms not yet studied.
**Do this instead:** Add a pane kind only when the first algorithm needs it. The union above is the expected direction, not a list to build in stage 2.

## Integration Points

### External Services

None. Static hosting only. No analytics that could capture the URL fragment.

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| UI and core | Direct function calls | One direction, core is unaware of UI |
| Tracer and player | `Trace` interface | The only thing the player knows about an algorithm |
| Player and views | Props (pane, marks, mask); events (hover, answer) | Views are stateless apart from display toggles |
| UI and worker | Typed messages | Structured clone, `bigint` is fine, functions are not |
| Router and page | Codec returning validated state | Per-algorithm input schema with defaults |

## Open Questions

- Real step object sizes and expansion time are unmeasured. Measure at the format gate.
- Whether SHA-3 and the DES round function read well with generic `grid` and `flow` panes is untested.
- `flow` uses manual `col`/`row` placement. That should suffice for about ten diagrams, but check before adding a layout library.
- Formula typesetting (plain text against KaTeX) is a stack decision. The format carries strings either way, but pick before content volume grows.

## Sources

Confidence tiers are those returned by the project's `classify-confidence` seam. It rates a single fetched page LOW even when the page is official documentation.

| Claim | Source | Tier |
|-------|--------|------|
| Python Tutor step limit (about 1,000; about 300 for C/C++) | https://pythontutor.com/llms.txt, consistent with a step cap seen in a search summary of its Ruby backend | MEDIUM |
| Full-snapshot trace, stateless design, URL encodes code, options and step, old links constrain changes | Guo, UIST 2021, https://par.nsf.gov/servlets/purl/10309256 | LOW (primary paper) |
| Tracer libraries plus separate React renderer | https://github.com/algorithm-visualizer/tracers.js (search summary) | LOW |
| `terminate()` stops a worker immediately | https://developer.mozilla.org/en-US/docs/Web/API/Worker/terminate | MEDIUM |
| GitHub Pages cannot set COOP/COEP | https://github.com/orgs/community/discussions/13309, https://web.dev/articles/coop-coep | MEDIUM |
| `import.meta.glob` is lazy by default; `eager` and `import` options; worker construction | https://vite.dev/guide/features.html | LOW (official docs) |
| `worker.format` defaults to `'iife'` | https://vite.dev/config/worker-options.html | LOW (official docs) |
| Fragment is not sent to the server | https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment | LOW (official docs) |
| `CompressionStream` availability | https://developer.mozilla.org/en-US/docs/Web/API/CompressionStream | LOW (official docs) |
| Transferable `ArrayBuffer` | https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Transferable_objects | LOW (official docs) |
| Declare `lazy` components at module level | https://react.dev/reference/react/lazy | LOW (official docs) |

Versions on npm at research date: Vite 8.4.5, React 19.3.1, TypeScript 7.1.2. Claims about JavaScript generators, module worker support and the estimated step counts rest on general knowledge and were not separately verified.

---
*Architecture research for: cryptography visualisation and cryptanalysis education tool*
*Researched: 2026-12-22*
