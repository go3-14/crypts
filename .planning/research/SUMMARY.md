# Project Research Summary

**Project:** Crypts (working title)
**Domain:** Interactive, browser-based cryptography visualisation and cryptanalysis education (public static site, no backend, about 35 algorithms in 10 groups)
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall (versions and compatibility HIGH, design judgement and per-algorithm teaching claims MEDIUM, several attack parameters LOW or unmeasured)

## Executive Summary

This is a teaching tool in the style of good developer documentation with live demos. Existing tools already offer breadth: CrypTool-Online, CrypTool 2, dCode, CyberChef, CryptoHack, and single-algorithm visualisers such as sha256algorithm.com. None of them joins, for each algorithm, the mechanism, the leak and the break on one page with the same structure everywhere. That join is the product's core value and should drive every structural decision.

The recommended approach is a static Vite, React and TypeScript site with React Router 8 pre-rendering, so every algorithm page is real HTML. The cryptography runs in a pure TypeScript engine with no DOM dependency. Each algorithm emits one shared trace envelope (stable step ids, typed "panes" such as tape, grid, words, bits, math, curve, flow and lattice, dependency links, pseudocode line ids, and optional prediction questions). A single step player renders every trace. Attacks run in Web Workers that stream progress and can be cancelled by termination. Charts use d3 maths with SVG for the 26x26 digram grid and canvas only for very large grids and images. Interface styling is a neutral Material 3 token set, built at build time, on top of unstyled accessible primitives (Base UI). State that users share lives in the URL fragment, never the query string, so inputs never reach a server.

The main risks are not technical. They are pedagogical and correctness risks. Attack demos fail on short learner text and must show success rates by length and ranked candidates, not a single answer. Charts teach the wrong lesson ("flat means secure") unless each page states what its visual cannot show. Reduced-round or toy demos can be mistaken for real breaks unless every attack carries a label and a "what this stands in for" field. Bit and byte order conventions in DES, SHA, SHA-3, GCM and Enigma stepping are easy to get subtly wrong and must be pinned by published vectors and intermediate-state tests. The trace format is expensive to change once about 35 algorithms depend on it, so it must be validated on unlike cases (AES, SHA-256, ECC, RC4, one streaming attack) before it is frozen. Scope across 37 catalogue entries is the largest delivery risk.

## Key Findings

### Recommended Stack

The decided direction (Vite, React, TypeScript, static, no backend, pure TypeScript engine, workers, D3 maths with SVG) is sound. Four corrections are required: use React Router 8 framework mode with pre-rendering rather than a bare SPA; narrow canvas to byte-level grids and images; avoid pairing TypeScript 7 with typescript-eslint (its latest release requires TypeScript below 6.1), so use Oxlint; and do not generate colour tokens with `themeFromSourceColor()`, which lacks the surface container roles. Exportable diagrams must be SVG, not HTML grids.

**Core technologies:**
- **Vite 8.4.5 with `worker.format: 'es'`:** build and dev server. The default worker format is IIFE, which breaks on-demand attack chunks.
- **React 19.3.1 and React Router 8.5.5 (three packages kept identical):** UI, routing and pre-rendering. `ssr: false` plus a prerender list writes real HTML per algorithm, so deep links work and pages are indexable.
- **TypeScript 7.1.2 (MEDIUM):** fall back to TypeScript 6 if the first scaffold fails with Oxlint type-aware linting or React Router type generation.
- **Base UI 1.10.0:** accessible headless primitives (tabs, slider, popover, dialog, select, toggle group and so on), styled with our tokens.
- **d3-scale, d3-array, d3-shape (maths only):** React owns the DOM.
- **Zustand 5.1.1 (MEDIUM):** one store per player, so side-by-side ECB and CBC players work and hover does not re-render the page.
- **KaTeX 0.19.1 behind one `<Tex>` component:** no raw user text in TeX, trust off.
- **fflate and Valibot:** deflate and schema validation for shared links, which are untrusted input.
- **Self-hosted fonts (Inter, JetBrains Mono) and Material Symbols SVGs:** no third-party requests, which supports the privacy claim.
- **Vitest 5.1.2 (two projects: Node engine tests and browser-mode UI tests), fast-check, Playwright, axe-core:** test layers, with differential oracles from `@noble/*` and `node:crypto` in devDependencies only.
- **Cloudflare Workers static assets (wrangler):** hosting, with a `_headers` file for CSP. GitHub Pages is a fallback, but it cannot set custom headers and project sites need a base path.

**Rules to enforce from day one:**
- Route components render safely in Node at build time. No `window`, `localStorage`, `Worker` or canvas during render.
- Engine folder has its own tsconfig with no UI imports.
- Use `>>> 0` and `Math.imul` for 32-bit words, and `bigint` for public-key maths.
- Do not use `SharedArrayBuffer`. It needs cross-origin isolation headers, which these attacks do not need.
- Do not use `Math.random` for keys. Seeded PRNG for challenges, `crypto.getRandomValues` for key generation.

**Do not use:** `@material/web` (maintenance mode), MUI, Recharts, Chart.js, Plotly, Observable Plot, the `d3` meta package, Redux or XState, comlink, lz-string, WebCrypto or noble in product code (they hide intermediate states), Google Fonts or other CDNs, Jest with jsdom, WebAssembly.

### Expected Features

**Must have (table stakes), per FEATURES.md:**
- Working encrypt and decrypt with editable inputs and keys, updating live, including the decrypt direction.
- Prefilled working examples (with a long English sample for statistics) and a reset control.
- Clear validation errors that explain why a key is invalid (affine `a` not coprime with 26, non-invertible Hill matrix, bad block size). The explanation is itself teaching content.
- Text, hex, binary and Base64 input and output, with copy. A documented policy for case, spaces and punctuation.
- Letter and n-gram frequency charts with a language reference overlay, in sliding-window and block modes.
- Index of coincidence and entropy.
- A visible automatic solver for classical ciphers that shows the search, not only the answer.
- Key length estimation for Vigenère (Kasiski and IoC by key length).
- Step-through of modern ciphers with internal state visible (forward, back, autoplay, jump, first and last).
- Shareable URL restoring input and settings, with deterministic runs (seeded randomness).
- Everything client side, with a home index by family and search.
- A plain explanation beside each visual.
- Progress, cancel and worker count for long attacks.

**Should have (differentiators):**
- The same four sections on every algorithm page. This is the core value and template quality decides the product.
- One shared step player with synced pseudocode.
- An attack map with fixed columns, plus an attack index that works backwards from each attack.
- Honest labels showing demo parameters against real parameters and work factor.
- Misuse attacks run live at real strength (ECB, CBC bit flipping, nonce reuse, length extension, textbook RSA). These are the headline of modern pages.
- Visible attack internals: ranked candidates, score curves, Kasiski tables, bytes filling in.
- Linked highlighting from output unit to inputs (HIGH complexity; works only if provenance is in the trace from day one).
- Break it yourself: remove or weaken a component, paired with a failing metric or working attack.
- Predict the next step (active recall, not seen in surveyed tools).
- Challenge mode with graded hints, client-side only (answers readable in source, which is accepted for self-study).
- Per-round avalanche view, side-by-side comparison (ECB against CBC, MD5 against SHA-256), attack cost slider with a quantum-vulnerable marker.
- "Which cipher is this?" with rule-based reasons shown (restricted to the classical catalogue).
- Guided paths, glossary, export of worked solutions and diagrams.

**Defer or avoid (anti-features):**
- General drag-and-drop pipeline builder, hundreds of encoders, neural cipher identification, one-click black-box solver (use a solver that shows every stage with a "skip to result" control).
- Attacks against arbitrary user-supplied hashes or remote endpoints. Use self-contained oracles in the page.
- Real-use encryption or key generation (show a "not for real use" notice).
- In-browser scripting, accounts, leaderboards, AI tutor.
- Decorative animation. Motion only for actual data movement, always skippable.
- Random data presented as a leak on secure ciphers. Show "no leak visible" instead.

**Catalogue additions flagged by FEATURES.md (OPEN QUESTIONS for the user, not decided scope):**
- High priority: toy SPN (Heys) or S-AES/S-DES (needed to show linear and differential attacks), CFB and OFB modes, CBC-MAC and CMAC, Merkle-Damgård and sponge concept page, password hashing (salt, PBKDF2, Argon2 or bcrypt, rainbow tables), Miller-Rabin, RSA-OAEP, PSS and PKCS#1 v1.5 with the Bleichenbacher oracle.
- Medium: Poly1305 and ChaCha20-Poly1305, correlation attack on a Geffe generator, Schnorr and EdDSA, weak PRNG state recovery (LCG, Mersenne Twister), Shamir secret sharing, PKI and TLS walkthrough (v2), ML-DSA, SLH-DSA and Lamport (v2).
- Low: Scytale, Beaufort, ADFGVX, Bifid, Four-square, Blowfish, IDEA, RC5, and mixed items (Rabin, Paillier, zero knowledge, BB84, Kerberos).

Note that these are separate from the 37-entry catalogue in PROJECT.md. Attacks on catalogue algorithms (Håstad, Wiener, DH man in the middle) are already in scope under "all the major ways it breaks".

### Architecture Approach

The architecture is one trace envelope for all algorithms, with a typed set of pane kinds, and no single state shape. Attacks are not forced into the trace format. Only deterministic, instructive attacks reuse the step player. The layers, from the bottom up:

1. **Crypto core (pure TypeScript, no DOM):** ciphers, hashes, BigInt maths, encodings, seeded RNG. Imports nothing.
2. **Trace library:** types, segmented lazily expanded traces, link resolution, step diff. Knows no specific algorithm.
3. **Analysis:** frequency, n-grams, IoC, entropy, Kasiski, autocorrelation, chi-squared. Does not depend on a particular cipher.
4. **Learning engine:** player reducer (index, play, speed, detail, mask), typed pane views, prediction, dependency highlighting, diff.
5. **Algorithm modules:** one folder per algorithm (manifest, page, listing, tracer, variants, attacks, views), discovered by glob so parallel plans do not edit a shared file.
6. **Worker layer:** one harness, attack generators loaded on demand, typed messages.
7. **App shell:** router, theme, section navigation, URL-state codec, registry-driven pages (home, attack index, lab, paths, glossary).

Dependency rule, enforced by a lint rule from the first phase: core imports nothing; trace imports only core types; analysis imports core; UI imports all of them. Nothing below the UI touches React or the DOM, so it all runs in Vitest and workers.

**Trace format (decided shape):**
- Each step is a full snapshot of visible panes with a stable id (for example `b0/r3/shiftRows`), a line id (never a line number), marks, links from output cells to input cells, optional formula (general and worked), note, optional `ask` for prediction, and `skipped` for removed components.
- Trace is an indexable object that expands lazily one segment at a time (block, round, letter group), with a small LRU cache.
- Four additions must exist before the first algorithm: stable step ids, typed panes, dependency links, and seeded determinism.
- Invariants enforced by one generic test over every registered algorithm: changed cells appear in links; line ids and cell refs resolve; step ids are unique; expansion is deterministic and has the stated length; the last step equals the core output, which equals the published vector.
- Pane kinds in v1: `tape`, `grid`, `words`, `bits`, `math`, `curve`, `flow`, `lattice`, and `custom` (budget at most two or three custom views, currently only Enigma wiring). Add a pane kind only when the first algorithm needs it.

**Attack kinds (three UIs):**
- `stepped` (deterministic, instructive): Berlekamp-Massey, nonce recovery, toy BSGS, small-exponent RSA. Same step player.
- `search` (long running): brute force, hill climbing, Pollard rho, RC4 bias, birthday. Worker, live candidate table and charts.
- `workbench` (learner drives): crib dragging, Enigma cribs, padding oracle by hand, anagramming. Custom panel over core and analysis.

**Other architectural rules:**
- Implementations live in `core`. Teaching layers in `algorithms/`. Modes need AES, HMAC needs SHA-256, and ECDSA needs curve maths and a hash.
- Manifests import types only, so the eager glob does not pull ciphers into the shell. Derived pages (home, attack index, attack map) are generated from manifests, not hand-maintained.
- URL state lives in the fragment: `#v=1&s=<base64url(deflate-raw(JSON))>`, with a versioned payload, stored step id (not index), validated against a schema, size capped near 2,000 characters.
- Views are pure functions of the step. Animation uses CSS transitions on stable keys, not view-local animation state.

**Major components:**
1. Crypto core: primitives, round functions, variant switches, seeded RNG.
2. Tracer per algorithm: converts a core run into segments and steps. Emits roles, not colours or JSX.
3. Trace library and player: the only parts the UI knows about an algorithm.
4. Pane views: one folder per pane kind, component plus adapter.
5. Worker harness and `useAttack` hook: generators, time slicing (about 40 ms per slice), throttled progress (about 10 to 25 messages per second), terminate-to-cancel.
6. Registry and derived pages: manifests, lazy pages, attack index.
7. URL-state codec: versioned encode, decode and validation.

**Suggested code-splitting:** shell (React, router, manifests) loads first. Shared engine, per-algorithm pages and tracers load on route. Attack chunks load when an attack starts. Large data (n-gram tables) is fetched by the worker when needed.

### Critical Pitfalls

1. **Attack demos that fail on the learner's own text.** Measured: Caesar chi-squared needs about 15 letters for 87% success and 30 for 98%, while "most common letter is E" is much weaker. Substitution quadgram hill climbing with one random start solves 0% at 40 letters, while 20 random starts solve 93% at 200 letters. Vigenère picking the key length by argmax is unreliable (exact length is found only 16% of the time at 200 letters for key length 5). **Prevention:** every attack returns ranked candidates with scores, shows a length-based reliability hint, uses restarts, and shows the whole score chart rather than an argmax. Ship a prefilled example that succeeds and a "too short" example that fails and explains why. Build a shared scoring module with a success-rate-by-length test.

2. **Visuals that teach the wrong reason for security.** A flat histogram does not mean secure: LFSR output is flat and falls to Berlekamp-Massey, and ECB output bytes look uniform while repeating blocks leak. **Prevention:** each "What it leaks" section states what its chart can and cannot show. Where a chart shows nothing (AES, ChaCha20), say "no statistic here is expected to reveal anything, and that is not a proof of security". Pair histograms with a "looks random but is broken" example. Security status comes from best known attacks, never from a chart.

3. **Demos mistaken for real breaks, and convention misconceptions.** Reduced-round or toy demos can read as "AES is broken". **Prevention:** a required `label` (practical, toy, misuse-only, none-known) plus a required `failure` category (algorithm, parameters, misuse, implementation) plus a required "what this demo stands in for" field, all as mandatory TypeScript fields. Review every group against the misconception table in PITFALLS.md (for example: Enigma crib dragging rules positions out but does not break Enigma alone; 3DES's practical weakness is its 64-bit block, not meet in the middle; ChaCha20 nonce reuse breaks only that use).

4. **Bit and byte order conventions.** DES tables are 1-indexed with bit 1 as most significant. SHA-1 and SHA-256 are big-endian and must be tested at padding boundaries (0 to 130 bytes). SHA-3 domain suffix is `0x06`. GCM GHASH is bit-reflected with reduction constant `0xE1`, not `0x87`. `Uint32Array` views are platform-endian and must not be used to read words. **Prevention:** write each algorithm's conventions into its phase plan before code, copy FIPS tables literally, and test intermediate states against FIPS, NIST and `node:crypto`.

5. **JavaScript number coercion.** `0xFFFFFFFF | 0` is -1. `(-3) % 26` is negative. `Math.imul` must replace naive multiplication for 32-bit products. Number-based modular multiplication is exact only up to 2^53. **Prevention:** a single `bits` module ending in `>>> 0`, a single non-negative `mod`, BigInt for all public-key maths, `TextEncoder` for text, and differential random tests against `node:crypto`.

6. **Enigma stepping errors.** Odometer-style steppers diverge from real machines after short messages. **Prevention:** step before enciphering, handle the middle-rotor double step, keep turnover tied to the window letter while ring setting offsets wiring, and test the double-step sequence and a period of 16,900 (not 17,576) with a reference implementation.

7. **Two implementations of each cipher, one tested.** Visuals can diverge from tested code. **Prevention:** one implementation per algorithm, emitting trace events through an optional sink. Brute-force fast paths are differential-tested against the traced version. Pseudocode line ids are asserted.

8. **Trace format shaped only by Vigenère and AES.** RSA, hashes, ECC and streaming attacks may not fit. **Prevention:** validate the format with throwaway traces for at least SHA-256 (words view over a long input), ECC (curve with math), RC4 (long trace) and one streaming attack before the format is frozen.

9. **Passive animation teaches little.** Reviews that discuss easing curves rather than learning outcomes signal this. **Prevention:** player paused by default, discrete steps, step-back always available, prediction built into the page template, a static all-rounds overview beside the player, two or three "explain the link" questions per page, and testing with real students after the Template phase, asking them to explain.

10. **Scope failure across 37 entries.** Attack demos each cost as much as a cipher page. **Prevention:** five completion tiers per algorithm (engine passes vectors; overview and trace; leak visual; attack table with labels; live attack demo). Bring a whole group to tier 4 before tier 5 work. Track a 37-row status matrix from phase one. Every phase ends deployable, with unfinished algorithms marked "planned".

11. **Dense visuals excluding users.** Colour-only heatmaps, 676 tab stops, drag-only controls. **Prevention:** role colours must pass measured contrast. Amber `#FFC107` (1.63:1 on white) and green `#4CAF50` (2.78:1) fail the 3:1 requirement for graphics. Use `#1976D2`, `#C2185B` or `#8A5000` instead. Never colour alone: pair roles with labels, borders or shapes. Grids are one tab stop with arrow keys. Scrubbing and crib dragging need non-drag alternatives. Targets at least 24x24 CSS pixels. Respect reduced motion. Test light and dark token sets in CI.

12. **Stale dated facts.** Record counts and standards status go stale. **Prevention:** keep records, complexities and standards statuses in one typed data file with `source`, `asOf` and URL, shown on the page. Re-check at release.

**Platform and privacy traps (from STACK and PITFALLS):**
- Strict CSP (`script-src 'self'`) breaks React Router's inline hydration scripts and KaTeX's inline styles. Allow inline styles, and either hash scripts at build time or accept `'unsafe-inline'` for scripts. Verify against the built site.
- Share links in the query string are sent to the host and logged. Use the fragment only.
- `JSON.stringify` throws on BigInt. Encode big numbers as strings.
- Canvas ignores device pixel ratio unless the backing store is scaled.
- Attacks accept only instances the page generates or classical ciphertext. Never real-world targets.
- Banner on every page and file header: "teaching code, not for real use".

## Implications for Roadmap

Research supports a staged build in which shared infrastructure and two deliberately different template-proving algorithms come first. This matches all four research files, with one reconciliation: ARCHITECTURE.md places a format gate after the Vigenère and AES slices, PITFALLS.md places it at the end of the Template phase, and FEATURES.md's MVP stages say the same in effect. We recommend folding the gate into the end of the Template phase, with the throwaway spikes (SHA-256, ECC, RC4, one streaming attack) as the phase's final tasks, and a hard rule that the format is frozen only after those pass.

### Phase 1: Foundations
**Rationale:** Everything depends on the crypto core rules, the trace contract, the attack record schema, the worker protocol and the URL codec. These are expensive to retrofit across 35 algorithms. The bit-level and number-coercion rules must exist before any cipher code.
**Delivers:** Scaffold (Vite, React Router 8 prerender, TypeScript, Oxlint, Vitest, Playwright, CSP), import-boundary lint rule, `bits` and `mod` modules, seeded RNG, registry with manifest glob, page shell with four sections and sticky section navigation, URL codec v1 (fragment), typed attack record schema (label, failure category, stand-in field, asOf dates in a data file), Material 3 token generation script (`tsx`), colour role palette with contrast test, worker harness skeleton with time slicing and terminate-to-cancel, light theme, the first generic trace-contract test.
**Addresses:** Shareable links (foundation), home index derived from manifests, attack index scaffolding, accessibility tokens.
**Avoids:** Pitfall 5 (number coercion), Pitfall 8 (two implementations), Pitfall 4 (stale facts), Pitfall 12 (accessibility retrofit), Pitfall 3 (labels as required fields).
**Verify during this phase:** TypeScript 7.1 with Oxlint type-aware and React Router type generation (fall back to TypeScript 6 if it fails). Token script under `tsx`. Built-site CSP.

### Phase 2: Template (Vigenère and AES) with format gate
**Rationale:** Vigenère and AES are very different and dense. Together they test whether one page template, one trace envelope and one player can handle everything. Vigenère exercises tape and grid panes, key-length analysis and a search attack. AES exercises column-major grids, segmented traces, dependency links, avalanche, predict mask and a ShiftRows variant.
**Delivers:** Trace types and segmented traces, player and pseudocode panel with synced line ids, `tape` and `grid` views, the analysis library (frequency, digrams, trigrams, IoC, entropy, Kasiski, autocorrelation), the 26x26 digram SVG chart, a hill-climbing Vigenère or substitution search in a worker, AES with `words` and `grid` panes, detail levels, avalanche, predict mask, one reduced-round or misuse attack, the "too short" example, the leak-section contract, and the format gate spikes (SHA-256, ECC, RC4, streaming attack).
**Uses:** d3-scale and d3-shape, Zustand per player, KaTeX, Base UI, workers with typed messages.
**Avoids:** Pitfall 1 (short text failures), Pitfall 2 (wrong security lesson), Pitfall 9 (narrow format), Pitfall 10 (passive animation), Pitfall 6 (AES state order).
**Exit criteria:** Format gate passed and frozen. Per-algorithm effort recorded (hours and files) to re-estimate the rest. A user test with a few students asking them to explain the link.

### Phase 3: Classical families
**Rationale:** Reuses the statistics library and solvers built in phase 2. Enigma is last because it needs a custom view and has the hardest stepping rules.
**Delivers:** Affine, substitution, Atbash, Caesar (chi-squared ranking, all 26 shifts), Autokey (its own attack, not Kasiski), Enigma (stepping, self-encryption crib positioning, IoC search staged and scope stated), Playfair (I/J convention and filler rules stated, digram statistics, crib analysis), Hill (known-plaintext solve, convention stated), rail fence and columnar (brute force and anagramming). Text analysis lab in full.
**Avoids:** Pitfall 7 (Enigma double step and ring tests), Pitfall 3 (convention and misconception table), Pitfall 1 (success-rate tests by length).

### Phase 4: Stream
**Rationale:** Introduces the `bits` view and the two-time pad component, which is shared with CTR and ChaCha20 nonce reuse.
**Delivers:** One-time pad (perfect secrecy demo, key-uniformity caveat), LFSR (Berlekamp-Massey with the 2L threshold, tap convention stated), RC4 (second-byte bias with sample size stated, broadcast plaintext recovery), ChaCha20 (4x4 state with quarter-round highlighting), two-time pad with crib dragging as a workbench, bit flipping demo.
**Avoids:** Pitfall 2 (flat output does not mean secure), Pitfall 1 (bias needs about 2^16 keys).

### Phase 5: Block ciphers (Feistel, DES, 3DES)
**Rationale:** Modes depend on block cores. DES is the hardest bit-convention case and benefits from the grid and bit tooling already in place.
**Delivers:** Feistel ladder with reversed subkeys, DES with literal FIPS tables, 3DES (equal-key check, 64-bit block demo with toy block size), weak keys, shrunken-key brute force, meet in the middle on toy double encryption, reduced-round differential and linear demos (Heys-style teaching SPN if adopted).
**Uses:** `flow` view, differential and linear difference tables (canvas for 256x256).
**Avoids:** Pitfall 6 (DES bit order), Pitfall 3 (differential demos are reduced-round, not DES breaks).
**Verify during this phase:** DES, differential and linear parameters (not benchmarked). Reduced-round DES feasibility in the browser.

### Phase 6: Modes (ECB, CBC, CTR, GCM)
**Rationale:** Modes need AES from phase 2. They are cheap and high impact, and they carry many of the most-taught misuse demos.
**Delivers:** ECB penguin demo (raw uncompressed pixels, the image is user-supplied or credited), ECB cut-and-paste and byte-at-a-time decryption against a simulated oracle, CBC bit flipping, CBC padding oracle (simulated, false-positive case handled), CBC predictable IV, CTR nonce reuse (shared two-time pad component), side-by-side ECB against CBC, GCM with GHASH bit order stated and nonce-reuse authentication key recovery for the one-block case.
**Avoids:** Pitfall 6 (GCM bit reflection and `0xE1`), Pitfall 3 (padding oracle and bit flipping are not breaks of AES), Pitfall 2 (ECB penguin shows a leak, uniform bytes do not).
**Verify during this phase:** GCM forgery beyond the one-block case (research flag).

### Phase 7: Hashes and MACs
**Rationale:** Signatures and HMAC depend on hashes. Real collision pairs are high value and cheap to embed.
**Delivers:** MD5 and SHA-1 (precomputed colliding pairs confirmed equal, internal difference per step), SHA-256 `words` view (carries forward the spike), SHA-3 Keccak 5x5 lane view (32-bit halves in the hot path), birthday search on truncated hashes up to about 40 bits, preimage brute force up to about 24 bits, length extension on MD5, SHA-1 and SHA-256 (shown failing on SHA-3 and HMAC), HMAC nesting.
**Avoids:** Pitfall 3 (truncated birthday search does not show why MD5 is broken), Pitfall 5 (BigInt slowness in SHA-3), Pitfall 6 (SHA-3 suffix `0x06`, little-endian lanes, padding boundaries).
**Verify during this phase:** Source and licence for the colliding files (shattered.io was unreachable). Confirm the chosen-prefix cost quoted in the sources.

### Phase 8: Public key, then signatures
**Rationale:** Public-key arithmetic is independent of hashes. Signatures need hashes from phase 7.
**Delivers:** Diffie-Hellman (man in the middle, toy groups with BSGS), RSA (textbook malleability and determinism, small exponent, common modulus, Fermat and shared-prime GCD, Wiener continued fraction table), ElGamal ephemeral key reuse, factoring demos calibrated by measurement, ECC (point-scatter over F_p as the real object, real-curve picture as intuition, point at infinity cases), then RSA, DSA and ECDSA signatures (nonce reuse recovery, textbook RSA forgery, small-nonce BSGS). DSA marked legacy for signing.
**Uses:** BigInt maths in workers for searches, `curve` and `math` panes.
**Avoids:** Pitfall 3 (DH is not broken by factoring, RSA signing is not "encryption with the private key"), Pitfall 5 (BigInt only for public-key maths), Pitfall 4 (quantum and DSA status dated).
**Verify during this phase:** Parameter sizes per demo, standards status (NIST IR 8547 and FIPS 186-5 cited from secondary sources).

### Phase 9: Post-quantum
**Rationale:** Last, because it needs the lattice view and the most careful framing. Its key points (noise removal, toy brute force) are simple. ML-KEM is a walkthrough.
**Delivers:** Toy LWE with noise slider and decryption failure, 2D lattice with good and bad basis, Gauss-Lagrange and small LLL, ML-KEM key generation, encapsulation and decapsulation flow with real byte sizes (only if the implementation is verified against ACVP vectors), clear statement that ML-KEM is a KEM and not a message cipher.
**Avoids:** Pitfall 3 (2D lattice is intuition only; do not mix round-3 Kyber sources with FIPS 203).
**Verify during this phase:** How to present ML-KEM honestly, NTT and compression depth (research flag).

### Phase 10: Learning features and cross-algorithm tools
**Rationale:** Predict and break-it hooks already exist in the template (mask, variants), so this phase is mostly UI and content. Challenge mode, cipher identification and the cost slider depend on enough pages to be useful.
**Delivers:** Predict-the-next-step UI across pages, break-it-yourself variants with banners, challenge mode with graded hints (seeded puzzles), "which cipher is this" (rule-based, classical catalogue only, reasons shown), attack cost slider, side-by-side comparison pages, guided paths, glossary, export of worked solutions (Markdown from trace, print stylesheet) and SVG or PNG diagrams (own utility, inlined styles and font).
**Avoids:** Pitfall 10 (learning features built into the template, not added as decoration).

### Phase 11: Release polish
**Rationale:** Quality and correctness gates that cut across all pages.
**Delivers:** Full accessibility audit in light and dark (axe, keyboard-only, greyscale), CI contrast test, bundle-size budget per chunk, production build tests for workers and pre-rendering, CSP verified on the built site, dated facts re-checked and "as of" shown, status matrix at tier 4 or 5 for every algorithm, "not for real use" banners, privacy check (no third-party requests).
**Avoids:** Pitfall 4 (stale facts), Pitfall 12 (accessibility), Pitfall 11 (scope overrun shown as planned rather than hidden).

### Phase Ordering Rationale

- Foundations first because the trace contract, the bit rules and the URL codec are shared by every later algorithm.
- Vigenère and AES together, because they test the template from two directions and the format gate depends on them.
- Classical next because it reuses the statistics library and the worker harness with little new maths, and gives early visible progress across a family.
- Stream and block before modes, since modes need block cores; stream before block because the two-time pad component is reused in modes.
- Hashes before signatures, since signatures need hashes; public key before signatures for the same reason.
- Post-quantum last, because its presentation needs the most care and it depends on nothing else.
- Learning features after enough pages exist to be useful, but their hooks are built in phase 2 so they do not need a rewrite.
- Parallel work: after phase 2, families are largely independent. New pane views are the only shared touch points, so each view should be created in the first phase that needs it, and each family phase can run as parallel plans if the shared views are agreed first.

### Research Flags

Phases likely needing deeper research during planning (`/gsd-plan-phase --research-phase <N>`):
- **Phase 2 (Template):** attack-map schema details, the AES square attack parameters, the format gate spikes and their pass criteria, the user test design for learning effectiveness.
- **Phase 3 (Classical):** Playfair simulated annealing success length (unverified, spike early), Enigma IoC search feasibility with plugboard (staged, scope stated), Enigma Bombe (HIGH complexity, optional at P2), corpus and licence for n-gram and quadgram data.
- **Phase 4 (Stream):** RC4 bias sample sizes and run time in a browser.
- **Phase 5 (Block):** reduced-round DES and AES attack parameters that run in a browser, differential and linear table cost (canvas or SVG).
- **Phase 6 (Modes):** GCM forgery beyond the one-block case (needs polynomial root finding over GF(2^128)).
- **Phase 7 (Hashes):** which collision pairs to embed and their licence, length extension UI.
- **Phase 8 (Public key, signatures):** demo parameter sizes, standards status checks.
- **Phase 9 (Post-quantum):** ML-KEM presentation depth, NTT view.

Phases with standard, well-documented patterns (research can be skipped):
- **Phase 1 (Foundations):** Vite, React Router prerendering, Vitest, Playwright and Base UI are well documented. The main unknowns are the TypeScript 7 and Oxlint combination and the token script, both checked in the first scaffold.
- **Phase 3 (Classical, most of it):** Caesar, affine, substitution, Atbash, rail fence and columnar are textbook with published or hand-checkable vectors.
- **Phase 10 (Learning features):** built on the template contracts, mostly UI and content.
- **Phase 11 (Release polish):** standard audit tooling.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH for versions, compatibility and hosting; MEDIUM for TypeScript 7 with Oxlint, the token script and Base UI and Zustand choices | Versions and peer ranges checked against the npm registry on 2026-12-22. Four decided-direction corrections are well supported. TypeScript 7 with Oxlint and the token script under `tsx` have not been run. |
| Features | MEDIUM | Competitor features and some parameters fetched directly. Many attack parameters are textbook knowledge (T) or search summaries (S). Benchmarks on one machine (M). Teaching-effect claims rest on abstracts. |
| Architecture | MEDIUM | Platform facts from official documentation (LOW tier by the project's classifier, but accurate). The trace design is this research's own synthesis: type-checked and tested on four paper examples, not yet proven by building real pages. |
| Pitfalls | MEDIUM overall | Measured success rates and vectors HIGH for the direction (Node 26, one machine). Per-algorithm misconceptions are domain knowledge (MEDIUM). Learning-research claims are from abstracts (MEDIUM or LOW). Dated facts LOW (see gaps). |

**Overall confidence:** MEDIUM. The stack and architecture direction is well founded. The main uncertainty is whether the trace format holds for hashes, ECC and streaming attacks, which the format gate exists to test. Scope and delivery risk is high rather than technical risk.

### Gaps to Address

- **Trace format is unproven for hashes, ECC, RC4 and streaming attacks:** run the phase 2 format gate spikes before freezing. Do not write more than one template-proving algorithm page before the gate.
- **TypeScript 7.1 with Oxlint type-aware linting and React Router type generation:** untested together. Run in the first scaffold. Fall back to TypeScript 6 if it fails.
- **Token generation script under `tsx`:** the colour package's extensionless imports were not run. Confirm when setting up.
- **Strict CSP with React Router inline hydration scripts and KaTeX inline styles:** verify against the built site. Decide between script hashes and `'unsafe-inline'` for scripts.
- **Playfair ciphertext-only success length and annealing settings:** unverified. Spike before promising the attack. Label it as needing long ciphertext if it works only there.
- **Enigma ciphertext-only search with plugboard:** staged approach and cap on plugboard pairs need confirmation. Bombe is HIGH complexity and P2.
- **Benchmarks not made:** DES, six-round DES differential, ECC rho and GCM root finding. Measure during the relevant phase, label browser speed as "this browser", and expect student laptops 2 to 4 times slower than the measuring machine.
- **Colliding file pairs (SHA-1 and MD5):** shattered.io was unreachable. Obtain files and check reuse terms in the hashes phase.
- **Unverified dated claims in PITFALLS.md:** the RSA-896 factoring report is from one secondary source (LOW) and must be checked against the primary write-up before publishing. The status of NIST SP 800-131A Rev. 3 (draft in the sources found) and whether 3DES encryption is disallowed after 2023 are both unconfirmed. Store these in the dated data file with `asOf` and re-check at release.
- **Hill cipher vector convention (column or row) and Playfair conventions:** textbooks differ. State the chosen convention on each page and check against the vectors listed in PITFALLS.md.
- **Learning effectiveness:** no full texts of the studies were read. The only real evidence is from the phase 2 user test with students. Plan that test in the Template phase.
- **Catalogue additions:** the missing-items list (Heys SPN, CFB and OFB, CBC-MAC, password hashing, OAEP and PSS and so on) needs a scope decision from the user before the roadmap is finalised. None is assumed in scope.
- **Vigenère key length reliability:** argmax by IoC is unreliable at short lengths. The demo design (full score chart, length hints, duplicate-key reduction) must be validated with the success-rate test before it ships.
- **Repository state:** the project directory was not a git repository when this research was written, so the commit step may fail. Check before relying on it.

## Sources

### Primary (HIGH confidence)
- npm registry, queried 2026-12-22: versions, publish dates, peer ranges, engines (STACK.md)
- Published tarball of `@material/material-color-utilities@0.4.0`: API and import behaviour (STACK.md)
- Local Node 26.12 `node:crypto` support for DES, 3DES, RC4 and ChaCha20 (STACK.md)
- React Router pre-rendering and SPA guides; TypeScript 7.0 and 7.1 announcements; typescript-eslint issue on TypeScript 7 support; Vite features and worker options; Vitest migration guide; Base UI component list; material-web maintenance status; Cloudflare static assets and limits; npm `min-release-age` config (STACK.md)
- CryptoHack, CyberChef category config, dCode, CrypTool pages (fetched directly, FEATURES.md)
- FIPS 202 and Keccak specification summary; NIST example values; ACVP and Wycheproof repositories (directory names, listed 2026-12-22); WCAG 2.2; MDN unsigned right shift and Worker terminate (PITFALLS.md, ARCHITECTURE.md)
- Measured throwaway scripts on Node 26.12 (success rates, benchmarks, vector checks). Results are as recorded in FEATURES.md and PITFALLS.md.

### Secondary (MEDIUM confidence)
- Hundhausen, Douglas and Stasko, algorithm visualisation meta-study (abstract only)
- Naps and others, engagement taxonomy (abstract only)
- Byrne, Catrambone and Stasko, prediction in algorithm animation (paper)
- Tversky, Morrison and Betrancourt, animation effectiveness (paper)
- Python Tutor step limit (llms.txt), Guo UIST 2021 paper on stateless traces (ARCHITECTURE.md)
- Mantin and Shamir (RC4 second-byte bias), RHUL TLS RC4 page, NIST SHA-1 collision research, Stanford and Cambridge course materials (FEATURES.md, PITFALLS.md)
- Cryptomuseum Enigma working description (PITFALLS.md)
- Heys linear and differential tutorial (FEATURES.md)
- Web summaries for HCT contrast, GitHub Pages limits and headers (STACK.md)

### Tertiary (LOW confidence, needs validation)
- Secondary report of RSA-896 factoring (PITFALLS.md)
- arXiv misconception survey of master's students (39% and 29% figures, PITFALLS.md)
- NIST IR 8547 and FIPS 186-5 status, reached via search results (FEATURES.md)
- Search summaries for Enigma emulators, curves.xargs.org, cryptii, the padding oracle demo repository, and the SHA-1 chosen-prefix paper (FEATURES.md)
- Syllabus sample for course coverage rankings (FEATURES.md)

Items tagged [Domain] or [T] in the research files (textbook knowledge such as Playfair conventions, unicity distance, Wiener and Håstad parameters) were not re-verified and need checking in each phase's research.

---
*Research completed: 2026-12-22*
*Ready for roadmap: yes (subject to the catalogue scope decision and the phase 2 format gate)*
