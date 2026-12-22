# Pitfalls Research

**Domain:** Interactive, browser-based cryptography visualisation and cryptanalysis education tool
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall (measurements and vector lists HIGH, learning-research and per-algorithm teaching claims MEDIUM)

## How to read this file

Evidence tags used below:

| Tag | Meaning | Treat as |
|-----|---------|----------|
| [Measured] | Run during this research on Node 26.12 (scripts were throwaway) | HIGH for the direction, re-measure in the target browser |
| [Official] | Checked against an official listing or standard page | HIGH |
| [Web] | From web search results, mostly summaries rather than full texts | LOW to MEDIUM |
| [Domain] | Established cryptography or engineering knowledge, not re-checked this session | MEDIUM, confirm in phase research |

Phase names used below are proposals for the roadmapper to renumber: **Foundations**, **Template** (Vigenère and AES), **Classical** (monoalphabetic, polyalphabetic, polygraphic, transposition), **Stream**, **Block**, **Modes**, **Hashes**, **Public key**, **Signatures**, **Post-quantum**, **Learning features**, **Release polish**.

The catalogue in PROJECT.md has 37 entries (RSA appears twice, as encryption and as signature), so four sections each means about 148 section instances, not counting attack demos.

## Critical Pitfalls

### Pitfall 1: Classical attack demos that fail on the learner's own text

**What goes wrong:**
The learner pastes a sentence, presses "break", and gets nonsense. They conclude the tool is wrong or that the cipher is secure.

**Why it happens:**
Statistical attacks need enough ordinary text. Developers test with long prefilled examples only.

Measured success rates (frequency table from Moby Dick, samples from Pride and Prejudice, spaces and punctuation removed) [Measured]:

Caesar (4000 trials per length):

| Letters | 5 | 10 | 15 | 20 | 30 | 50 | 100 |
|---------|---|----|----|----|----|----|-----|
| Chi-squared picks the right shift (%) | 46 | 77 | 87 | 91 | 98 | 99.5 | 99.9 |
| "Most common letter is E" picks it (%) | 17 | 24 | 30 | 34 | 40 | 52 | 70 |

Substitution, quadgram hill climbing (40 trials per cell, solved means at least 95% of letters right):

| Letters | 40 | 80 | 120 | 200 | 400 | 800 |
|---------|----|----|-----|-----|-----|-----|
| 1 random start (% solved) | 0 | 3 | 8 | 8 | 38 | 60 |
| 20 random starts (% solved) | 0 | 15 | 48 | 93 | 100 | 100 |

At 40 letters, 15% of the 20-start runs found a wrong key that scored higher than the true plaintext, so more search cannot help there. The textbook unicity distance for simple substitution (about 28 letters, computed from 88 key bits and roughly 3.2 bits of redundancy per letter [Domain]) is a theoretical floor, not a working length.

Vigenère (1000 trials per cell): picking the key length with the highest mean column index of coincidence, searching 1 to 20:

| Key length, text length | Exact length (%) | A multiple of it (%) | Full key recovered when length is given (%) |
|---|---|---|---|
| 5, 200 letters | 16 | 83 | 96 |
| 5, 1000 letters | 19 | 81 | 100 |
| 8, 200 letters | 50 | 46 | 63 |
| 12, 100 letters | 58 | 0 (none in range) | 0.1 |
| 12, 400 letters | 99.9 | 0 | 79 |

**How to avoid:**
- Every attack returns ranked candidates with scores, never a single answer. Show the top 5 and let the user override.
- Compute and display a reliability hint from length (for example "30 letters: usually works", "80 letters: hill climbing usually fails").
- Caesar: rank by chi-squared over all 26 shifts. Show "top letter = E" only as a heuristic that often fails.
- Substitution: at least 20 restarts, streamed from a worker, with a user-editable key table and locked letters.
- Vigenère: do not take the argmax. Show the whole bar chart, prefer the smallest length whose score is close to the peak (or reduce a repeated key such as LEMONLEMON to LEMON), and let the user pick. A fixed threshold of 0.060 did better than argmax for key lengths 5 and 8 but worse for 12, so it is not a fix on its own.
- Autokey is not Vigenère. Kasiski and index of coincidence by key length do not give its primer length, so it needs its own attack (try primer lengths and score each chain, or drag cribs).
- Playfair and Hill 3x3 ciphertext-only attacks need much more care. Scope Playfair to long ciphertext with simulated annealing, and Hill to known plaintext [Domain].
- Ship a prefilled example that succeeds and a second "too short" example that fails and explains why. This turns the limit into a lesson.

**Warning signs:**
Attack tests use one fixed paragraph. No test asserts success rate by length. The UI says "cracked" or "the key is".

**Phase to address:** Foundations (shared scoring module with a success-rate test over random samples), then Template (Vigenère) and Classical.

---

### Pitfall 2: Visuals that teach the wrong reason for security

**What goes wrong:**
A flat ciphertext histogram next to a spiky plaintext histogram teaches "flat means secure". A 50% avalanche grid teaches "diffusion means secure". Both are false: an LFSR produces flat output and falls to Berlekamp-Massey, AES-ECB output bytes look uniform while repeating blocks leak, and MD5 has good avalanche while being collision-broken. A long key space also looks like security: substitution has about 2^88 keys and is solved by hand.

**Why it happens:**
The same charts are reused on every page because they are cheap once built.

**How to avoid:**
- Each "What it leaks" section states what its chart can and cannot show. Where the chart shows nothing (AES, ChaCha20), say so explicitly: "no statistic here is expected to reveal anything, and that is not a proof of security".
- Pair at least one "looks random but is broken" example (LFSR, ECB on structured data) with the histograms.
- Security status comes from the best known attack, never from a chart.
- Label frequency and digram charts with sample size and reference corpus. Short samples are mostly noise.

**Warning signs:**
The same leak component appears unchanged on Vigenère, AES and SHA-256 pages. Copy says "random, therefore secure".

**Phase to address:** Template (decide the leak-section contract on Vigenère and AES together).

---

### Pitfall 3: Attack demos that show something other than the real attack

**What goes wrong:**
The demo works, but the learner leaves believing it is how the algorithm was broken, or that the algorithm (not its use) is broken.

**Why it happens:**
The real attack is infeasible in a browser, so a feasible stand-in is substituted and the label is dropped.

**How to avoid:**
Keep the four labels already in PROJECT.md (practical, toy parameters only, misuse only, no practical attack known) and add a second field, "what this demo stands in for". Use the per-group list below as review input.

**Per-group misconceptions to block** [Domain unless tagged]:

| Group | Wrong lesson commonly taught | Correct statement to build into the page |
|-------|------------------------------|------------------------------------------|
| Monoalphabetic | Frequency analysis means matching ranks to E, T, A | Ranking is a weak start (see Pitfall 1). Affine solving from two letter guesses can have no solution or several, because a difference may not be invertible mod 26, and `a` must be coprime with 26 |
| Polyalphabetic | Kasiski and index of coincidence "find the key length" | They give evidence, often for multiples. Kasiski has false repeats. Neither solves Autokey |
| Enigma | Crib dragging breaks Enigma | A letter never encrypts to itself, so dragging only rules positions out. Recovery needs a settings search. A rotor-position and rotor-order search without plugboard is feasible, plugboard recovery is a separate step. Say which the demo does |
| Polygraphic and transposition | Transposition hides letter statistics | Single-letter frequencies are unchanged, which identifies the family. Digrams are what break. Playfair conventions (I/J merge, filler letter, doubled and odd letters) and Hill vector convention (column or row) differ between textbooks, so state them |
| One-time pad | Any XOR with a key is a one-time pad | The key must be uniformly random, as long as the message and used once. A typed passphrase or a PRNG output is not. It gives no integrity: flipping a ciphertext bit flips the plaintext bit [Web] |
| LFSR | A long period means strong | Berlekamp-Massey needs only about 2L known consecutive keystream bits for linear complexity L. Tap numbering and Fibonacci or Galois form differ between sources |
| RC4 | The bias is visible in one keystream | The second-byte-zero bias is 2/256 instead of 1/256 [Web] and needs very many random keys to see (about 2^16 keys gives an unmistakable bar, 2^12 is marginal). It recovers a plaintext byte only when the same plaintext is sent under many keys |
| ChaCha20 | Nonce reuse breaks ChaCha20 | It breaks that use of it (two-time pad). No practical attack on full rounds. RFC 8439 uses a 96-bit nonce and 32-bit counter, the original design uses 64 and 64 |
| Feistel, DES | DES was broken by differential or linear cryptanalysis in practice | Practical breaks are exhaustive search of the 56-bit key. Differential and linear attacks need about 2^47 chosen and 2^43 known plaintexts. Reduced-round demos must say how many rounds |
| 3DES | Three keys give 168-bit security | Meet in the middle limits it to about 112 bits, the 64-bit block is a separate weakness (Sweet32), and NIST disallows encryption with it after 2023 [Web]. A meet-in-the-middle demo on 2DES needs a tiny artificial key space, so label it |
| AES | Reduced-round or related-key results mean AES is broken. Avalanche is complete in one round | No practical attack on full AES. One round spreads a byte only within a column, full diffusion takes two. The final round omits MixColumns. A 4-round square attack is feasible in a browser and is a good honest demo |
| ECB | ECB is only a problem for images | The penguin needs raw uncompressed pixels (encrypting PNG bytes shows nothing). Also show repeated blocks in structured records and block cut-and-paste |
| CBC | Bit flipping and padding oracle break AES | They exploit missing integrity and a server that leaks padding validity. Flipping in block i garbles block i and changes block i+1 predictably, flipping the IV garbles nothing. The oracle in a static site is simulated, so say so. Handle the false positive where the last byte already forms longer valid padding |
| CTR, GCM | GCM nonce reuse just leaks plaintext XOR | It also exposes the authentication key H and allows forgery. For two one-block messages of equal length with no associated data, H^2 = (T1 xor T2) / (C1 xor C2) in GF(2^128) and the square root is unique, which makes a clean demo. General lengths need polynomial root finding |
| MD5, SHA-1 | Birthday search on truncated output is how they broke | The real breaks are structural (differential) attacks. Truncated birthday search teaches only the generic bound. Also show the published colliding pairs, including SHAttered and the chosen-prefix result [Web] |
| SHA-2, SHA-3, HMAC | All hashes allow length extension. MD5 collisions break HMAC-MD5 | Plain MD5, SHA-1 and SHA-256 allow it. SHA-3, HMAC and truncated variants such as SHA-384 resist it. Collision attacks do not directly break HMAC |
| Diffie-Hellman, ElGamal | The problem is factoring, or DH authenticates | It is discrete log, and unauthenticated DH falls to a man in the middle. Small-subgroup generators leak. Reusing the ElGamal ephemeral key reveals a second message from a first |
| RSA | Textbook RSA is RSA. Small `e` is always fatal. Signing is "encrypting with the private key" | Textbook RSA is deterministic and malleable, real use needs OAEP or PSS [Web]. The cube root attack needs m^3 < n, Håstad needs three recipients. Signing is a separate operation with its own padding |
| ECC | The smooth real-number curve is what the computer uses | Show the finite-field point scatter as the real object, the real curve only as intuition. Handle the point at infinity, P + (-P) and doubling with y = 0 |
| DSA, ECDSA | Nonce reuse recovery is one formula | Equal `r` reveals reuse, but libraries that normalise `s` to the low half require trying both signs. FIPS 186-5 no longer approves DSA for signing [Web] |
| Toy LWE, ML-KEM | A 2D lattice picture is how ML-KEM works. ML-KEM encrypts messages | 2D is trivially solvable and is intuition only. ML-KEM is a key encapsulation mechanism over module lattices (FIPS 203) with a Fujisaki-Okamoto style transform [Web]. It differs from round-3 Kyber, so do not mix sources |
| Quantum (site-wide) | Quantum computers break all cryptography | Shor affects RSA, DH and ECC. Grover only speeds up key search quadratically |

**Warning signs:**
An attack card has no "needs" entry. A reduced-round or small-key demo whose title names the full algorithm. Text such as "AES can be broken by".

**Phase to address:** Template defines the attack-map schema with mandatory label and stand-in fields (make them required TypeScript fields). Every group phase reviews against the table.

---

### Pitfall 4: Dated facts hard-coded into prose

**What goes wrong:**
Records and standards statuses go stale or were already stale when written. For example, the RSA factoring record most sources remember (RSA-250, 829 bits, 2020) has reportedly been passed: news reports from September 2026 describe RSA-260 and then RSA-896 (896 bits) being factored [Web, verify against the primary write-up before publishing]. NIST transition guidance (SP 800-131A Rev. 3) was a draft in the sources found, and I could not confirm whether it is now final [Web].

**Why it happens:**
Authors and coding agents write from memory.

**How to avoid:**
Keep records, attack complexities and standards statuses in one typed data file, each with `source`, `asOf` date and URL. Pages render from it and show "as of". Add a release checklist item to re-check it.

**Warning signs:**
Numbers typed directly into JSX. "Currently the record is" with no date.

**Phase to address:** Foundations (data file), Release polish (re-check).

---

### Pitfall 5: JavaScript 32-bit and number coercion silently corrupting results

**What goes wrong:**
Output is wrong only for some inputs (high bit set, rotation by 0, large products).

**Why it happens** [Measured, matching MDN]:

| Expression | Result | Consequence |
|---|---|---|
| `0xFFFFFFFF \| 0` | `-1` | Negative words, `toString(16)` prints a minus sign |
| `0x80 << 24` | `-2147483648` | Byte-to-word packing goes negative |
| `1 << 32` | `1` | Shift counts are taken mod 32 |
| `x >>> 32` | `x` | Naive rotate by 0 works by accident with OR, fails in other formulas |
| `(a * b) >>> 0` vs `Math.imul(a, b) >>> 0` | 3238976512 vs 3238976083 | Float product loses low bits |
| `(-3) % 26`, `-3n % 11n` | `-3`, `-3n` | Wrong decryption and wrong modular inverses |
| `'é'.charCodeAt(0)` | 233, but UTF-8 is `[195, 169]` | Hash and cipher output differ from every other tool |
| `'ß'.toUpperCase()` | `'SS'` | Text length changes, highlight indices drift |

Also: Number-based modular multiplication is exact only while the product stays at or below 2^53, so a "toy" modulus of 30 bits already gives wrong answers [Domain].

**How to avoid:**
- One `bits` module (`rotl32`, `rotr32`, `add32`, `toU32`, hex formatting) ending in `>>> 0`. Ban ad hoc shifts in cipher code by review rule.
- One `mod(a, n)` that always returns a non-negative result, for Number and BigInt.
- Use BigInt for all public-key arithmetic, even toy sizes.
- Bytes are `Uint8Array`, text goes through `TextEncoder`. Classical ciphers use an explicit A-Z normaliser that records the original index of each kept letter.

**Warning signs:**
A `-` inside a hex string. Tests pass for "abc" and fail for random bytes. `parseInt` on long hex.

**Phase to address:** Foundations.

---

### Pitfall 6: Bit and byte order conventions (DES, SHA, SHA-3, AES, GCM)

**What goes wrong:**
The algorithm is nearly right and fails all vectors, or worse, the cells shown do not correspond to the bits named in the standard.

**How to avoid**, per algorithm:

| Algorithm | Trap | Rule |
|---|---|---|
| DES | Tables are 1-indexed with bit 1 as the most significant [Web]. S-box row is bits 1 and 6, column bits 2 to 5. Final swap before the inverse permutation. Every 8th key bit is parity | Represent state as arrays of bits and copy the FIPS tables literally. This maps one to one onto grid cells |
| AES | State is filled column by column | One index helper, check against FIPS 197 Appendix B round values |
| MD5 | Little-endian words and length | Use `DataView` with the endianness argument written out every time |
| SHA-1, SHA-256 | Big-endian words and 64-bit length. Padding boundaries at 55, 56, 64 bytes | Test every length from 0 to 130 bytes against `node:crypto`. Never read words through `Uint32Array` views, which use the platform's little-endian order [Measured] |
| SHA-3 | Domain suffix byte is `0x06`, original Keccak is `0x01`, SHAKE is `0x1F` [Web]. Bits and lanes are little-endian. Rate is 136 bytes for SHA3-256 | Test the empty string: `a7ffc6f8...f8434a` [Measured]. Test lengths around 135, 136, 137 |
| GCM | GHASH is bit-reflected: the leftmost bit of byte 0 is the coefficient of x^0, and the reduction constant is `0xE1` followed by 120 zero bits, not `0x87` [Web]. Only the low 32 counter bits increment. 96-bit IVs and other lengths build J0 differently | Implement `gfMul` exactly as SP 800-38D writes it. In the UI, label which end of the displayed block is x^0 |
| ChaCha20, RC4 | Little-endian keystream serialisation, RC4 index wrap | RFC vectors |

**Warning signs:**
Someone "fixes" a failing vector by reversing arrays until it passes. Vectors pass only for one-block messages.

**Phase to address:** Block (DES, 3DES), Template (AES), Hashes, Modes (GCM). Each needs its conventions written in the phase plan before code.

---

### Pitfall 7: Enigma stepping and ring settings

**What goes wrong:**
An odometer-style stepper encrypts short messages correctly and diverges from real machines later.

**How to avoid:**
Step before enciphering. The middle rotor steps if it is at its own notch (and takes the left rotor with it) or if the right rotor is at its notch [Web]. Ring setting offsets the wiring, while turnover stays tied to the window letter. Plugboard applies on both passes.

Tests [Measured with a reference implementation, verify once against an established emulator]:
- Rotors I-II-III, reflector B, rings AAA, start AAA: `AAAAA` gives `BDZGO`. With rings BBB it gives `EWTYX`.
- Start ADU: window sequence ADV, AEW, BFX (the double step).

**Warning signs:**
No test longer than 26 characters. Period of 17,576 instead of 16,900.

**Phase to address:** Classical (polyalphabetic).

---

### Pitfall 8: Two implementations of each cipher, one tested

**What goes wrong:**
A clean tested function exists beside a separate "trace" version that drives the visuals. The visuals are wrong while tests are green. Pseudocode line highlights drift from the code.

**Why it happens:**
Instrumentation is added after the cipher, or a fast path is written for attacks.

**How to avoid:**
- One implementation per algorithm, emitting trace events through an optional sink. Where a second fast path is unavoidable (brute force), differential-test it against the traced one.
- Test three things: final output against published vectors, random inputs against `node:crypto` in the test runner (AES modes, SHA family, HMAC, ChaCha20, RSA primitives, DH, ECDH), and intermediate trace states against published round values (NIST example values, FIPS 197 appendices).
- Pseudocode lines have named IDs. A test asserts every emitted ID exists and every line that should run is hit.

**Warning signs:**
Files named `aes.ts` and `aesTrace.ts`. Step explanations built from recomputed values instead of the traced state.

**Phase to address:** Foundations.

---

### Pitfall 9: A trace format shaped only by Vigenère and AES

**What goes wrong:**
The shared step list fits grid-of-bytes ciphers and then cannot express modes (block cipher nested inside a chain), hashes with arbitrary message length, two-party protocols (DH), big-number arithmetic (RSA), geometry (ECC, lattice), or attacks whose step count is unknown and streams from a worker. Retrofitting touches every finished page.

Three planned features also cannot be added from state snapshots later:
- Linked highlighting needs provenance (which inputs affected each output).
- "Predict the next step" needs each step to declare what is hidden and what a valid prediction is.
- "Break it yourself" and reduced rounds need the engine to take component switches and round counts from the start.

**How to avoid:**
- Before freezing the format, write throwaway traces for four unlike cases: Vigenère, AES in CBC, RSA key generation and encryption, and one streaming attack.
- Steps carry a typed `view` union (grid, bits, text, number, curve, parties), dependencies, a group or depth for nesting, and a pseudocode line ID.
- Engine signatures accept `rounds` and component options from day one.
- Generate steps lazily or store deltas only where measurement calls for it. Full snapshots are cheap for single blocks: AES under 0.1 MB, SHA-3 one block about 0.2 MB, 4 KB of SHA-3 about 7 MB [Measured]. Cap traced input length and run the rest untraced.

**Warning signs:**
`any` payloads, per-algorithm `if` branches inside the player, a second player component.

**Phase to address:** Foundations, validated in Template. Add RSA or an attack trace as an explicit third check in the Template phase exit criteria.

---

### Pitfall 10: Assuming animation teaches by itself

**What goes wrong:**
Large effort goes into smooth transitions. Learners watch, feel they understood, and cannot explain the link between mechanism, leak and break, which is the project's core value.

**Evidence** [Web, MEDIUM, mostly abstracts]:
- Hundhausen, Douglas and Stasko (meta-study of 24 experiments): how learners use a visualisation matters more than what it shows.
- Naps and others: engagement taxonomy (viewing, responding, changing, constructing, presenting), with the more active levels expected to help more.
- Byrne, Catrambone and Stasko: prompting learners to predict may be the key factor, and it also helped with static diagrams.
- Tversky, Morrison and Betrancourt: animations often do no better than static graphics. They suggest stepping and interactivity, because learners perceive processes as discrete steps.

**How to avoid:**
- Step player is paused by default, discrete steps, step back and scrub always available.
- Build "predict the next step" and editable inputs into the page template, not as a late learning-features phase.
- Offer a static overview (all rounds at once) beside the player.
- Each page ends with two or three "explain the link" questions.
- Test with a few real students after the Template phase, asking them to explain, not to rate.

**Warning signs:**
Reviews discuss easing curves. No page requires the learner to commit to an answer.

**Phase to address:** Template.

---

### Pitfall 11: Scope failure across 37 entries

**What goes wrong:**
The first two or three algorithms are superb, the rest are stubs, and the public site looks abandoned. Attack demos (hill climbing, padding oracle, differential tables, Pollard rho, lattice) each cost as much as a cipher page.

**Why it happens:**
"Custom visuals for each" turns every page into a new design problem, and unevenness is invisible until late.

**How to avoid:**
- Define completion tiers per algorithm: (1) engine passes vectors, (2) Overview and step trace, (3) leak visual, (4) attack map table with labels, (5) live attack demo. Bring a whole group to tier 4 before adding tier 5 extras.
- "Live demos where feasible": decide feasibility per attack in that phase's planning and record the decision.
- Limit visual primitives to a small set (byte or bit grid, bar chart, heatmap, bit flow, number stepper, curve and lattice plot). A new primitive needs a stated reason.
- Every phase ends deployable, with unfinished algorithms marked "planned".
- Track a status matrix (37 rows, 5 tiers) from the first phase.
- Order by reuse: classical and AES first, modes after block ciphers, signatures after public key and hashes, post-quantum last.

**Warning signs:**
The third algorithm takes as long as the first. Template changes while group phases run. One algorithm phase spans several milestones.

**Phase to address:** Roadmap structure. The Template phase should record hours and files per algorithm to re-estimate the rest.

---

### Pitfall 12: Dense visuals that exclude users

**What goes wrong:**
Heatmaps and bit grids are colour-only, unreachable by keyboard and silent to screen readers. Canvas has no accessible content at all.

**How to avoid:**
- Pick role colours by measured contrast. Against white: amber `#FFC107` 1.63:1, `#FF8F00` 2.29:1, green `#4CAF50` 2.78:1 all fail the 3:1 needed for required graphics, while `#1976D2` (4.60), `#C2185B` (5.87) and `#8A5000` (6.51) pass [Measured]. Text in cells needs 4.5:1. Define separate light and dark token sets and test them in CI.
- Never colour alone (WCAG 1.4.1) [Official]: letters, borders, patterns or icons for the five roles, especially amber against green for colour-blind users.
- Heatmaps: single-hue luminance ramp, value on hover and focus, and a sortable table or "top 20 digrams" list as the text equivalent.
- Grids are one tab stop with arrow-key movement, not 676 tab stops.
- Scrubbing, crib dragging and column reordering need non-drag alternatives (WCAG 2.5.7) [Official].
- Pointer targets at least 24 by 24 CSS pixels unless spacing or "essential" applies (2.5.8) [Official]. For 1600-bit SHA-3 state, provide lane zoom.
- Anything that plays needs pause (2.2.2). Respect `prefers-reduced-motion`. Announce step text politely only when the user steps, not at playback speed.

**Warning signs:**
The page cannot be used with the mouse unplugged. A greyscale screenshot loses information.

**Phase to address:** Foundations (tokens, grid component, chart text alternative), Template, Release polish (audit). Retrofitting keyboard grids is expensive.

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Hand-authored pseudocode matched to code by line number | Fast | Highlights drift on any edit | Never, use named line IDs |
| Separate traced and untraced implementations | Clean core code | Silent divergence | Only for brute-force fast paths with differential tests |
| Vectors pasted from a blog or from memory | Fast green tests | Wrong reference, wrong teaching | Never, cite the source file or RFC section |
| Attack run on the main thread "for now" | No worker plumbing | Rewrite of state and cancellation | Only for provably bounded work (26 shifts) |
| Per-algorithm custom player | Matches that cipher perfectly | 37 players | Never |
| One-off chart code per page | Quick | Inconsistent colour roles and no accessibility | Never for the shared chart types |
| Skipping URL state until later | Simpler components | State scattered, share links need refactor | Never, define serialisable page state in Foundations |
| Frequency tables copied without provenance | Quick | Inconsistent chi-squared and quadgram results | Never, record corpus and licence |

## Integration Gotchas

The site has no backend, so these concern tooling and the browser platform.

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| Web Workers with Vite | Worker path works in dev and breaks in the build | `new Worker(new URL('./x.worker.ts', import.meta.url), { type: 'module' })`, and test the production build [Domain] |
| Worker cancellation | A busy loop never receives the "stop" message | Chunk work and yield, or `terminate()` and recreate |
| Worker progress | A message per iteration floods the main thread | Throttle to about 10 to 20 updates per second |
| Static hosting | Deep links return 404 | Hash routing or a configured fallback |
| Share links | Input put in the query string is sent to the host and logged, contradicting "inputs never leave the browser" | Put state in the URL fragment, version the schema, base64url over UTF-8, cap size and offer file export |
| Serialisation | `JSON.stringify` throws on BigInt | Encode as strings in share state |
| Web fonts and analytics | Third-party requests weaken the privacy claim | Self-host Inter or Roboto Flex and JetBrains Mono |
| Formula rendering | User text passed into a formula or HTML renderer | Never interpolate raw input into markup, keep renderer trust options off |
| n-gram data | A large quadgram table in the main bundle | Lazy-load inside the worker |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| BigInt at real key sizes inside loops | Frozen page | Measured full-exponent `modPow`: about 0.5 ms at 512 bits, 11 ms at 2048, 75 ms at 4096 [Measured]. Single operations are fine, key generation and searches go in workers | Loops at 2048 bits or above |
| Tracing square-and-multiply at real sizes | Thousands of steps with 600-digit numbers | Trace with small numbers, show real sizes as results only | Above about 32-bit teaching examples |
| Factoring demos sized wrongly | Instant or never | Naive BigInt Pollard rho factored a 64-bit semiprime in about 6 ms [Measured]. Calibrate slider ranges by measurement, and label brute-force rates as "this browser", far slower than dedicated hardware | Any fixed time estimate |
| Baby-step giant-step memory | Tab crashes | Cap the group size, show the square-root table size | A 2^40 group needs about 10^6 entries, which is workable. A 2^50 group needs about 3 x 10^7, likely hundreds of MB or more [Domain] |
| SVG for large matrices | Slow hover and scroll | SVG for 26x26 (676 cells), canvas for AES difference tables (256x256 = 65,536) | Several thousand nodes |
| Linked highlighting through React state | Lag on hover | Toggle classes or memoise cells, redraw a canvas overlay only | SHA-3 1600-bit grid |
| SHA-3 lanes as BigInt | Slow avalanche and attack loops | Two 32-bit halves in the hot path, or accept BigInt for single traces after measuring | Thousands of hashes |
| Birthday demo storing every digest | Memory grows without limit | Truncate to 16 to 40 bits, expected work about 1.25 x 2^(n/2), or use cycle finding | 48 bits and above |
| Canvas ignoring device pixel ratio | Blurry cells and wrong hit testing | Scale backing store | High-DPI screens |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Code reads as production crypto (variable-time, unpadded, small keys) | Someone copies it | Banner on every page and file header, no published package |
| `Math.random` for keys and nonces | Teaches bad practice | `crypto.getRandomValues` by default. Seeded randomness only for reproducible challenges, labelled |
| Encouraging real secrets in inputs | Leak through shared links or screenshots | State "do not enter real secrets", fragment-only sharing |
| Attack tooling that accepts real-world targets | Misuse and a muddled purpose | Attacks run only against instances the page generates or classical ciphertext |

## UX Pitfalls

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| Hidden conventions (I/J merge, filler letters, spaces stripped, digrams across word breaks, PKCS#7) | Output differs from the course textbook and the tool looks wrong | Show the conventions on the page and allow the common alternatives |
| Invalid key silently adjusted (affine `a`, Hill matrix, non-prime `p`) | Learner misses the requirement | Explain why it is invalid, this is a teaching moment |
| Recomputing expensive visuals on each keystroke | Stutter | Debounce, or compute in a worker |
| Every byte of every round shown at once | Overwhelm | Round overview first, expand to sub-operation |
| Colour roles drift on attack pages | "Recovered" looks like ciphertext | Role tokens only, no raw hex in components |
| Intermediate bytes forced into text | Mojibake | Hex by default for non-printable data |
| Challenge answers trivially visible in the bundle | Mild | Accept and say challenges are for self-study |

## "Looks Done But Isn't" Checklist

- [ ] **Hashes:** often only "abc" tested. Verify empty, 55, 56, 63, 64, 65 bytes, rate boundaries and random lengths.
- [ ] **Block ciphers:** often only encryption tested. Verify decryption and all key sizes.
- [ ] **Modes:** verify empty input, exact multiple of block size (full padding block added), partial final CTR block.
- [ ] **GCM:** verify non-96-bit IV, non-empty associated data, tag rejection.
- [ ] **RSA and ECC:** verify m = 0, 1, n-1, point at infinity, P + (-P).
- [ ] **Attacks:** verify success rate over many random instances, and the failure message.
- [ ] **Player:** verify keyboard control, step back from the last step, input changed during playback.
- [ ] **Share links:** verify non-ASCII text and a link from a previous schema version.
- [ ] **Workers:** verify cancel, navigate away mid-attack, and the production build.
- [ ] **Text input:** verify emoji, accents, text with no letters (division by zero in IoC and chi-squared).
- [ ] **Dark theme:** verify role contrast separately.

## Test Vector Sources by Algorithm

ACVP directory names are from the live listing of `usnistgov/ACVP-Server` under `gen-val/json-files`, and Wycheproof names from `C2SP/wycheproof` under `testvectors_v1` (both listed 2026-12-22) [Official]. Pin a commit when vendoring.

| Algorithm | Official or authoritative vectors | Notes |
|-----------|-----------------------------------|-------|
| Caesar, affine, substitution, Atbash | None | Hand-checked examples plus round-trip property tests |
| Vigenère | None | `ATTACKATDAWN` / `LEMON` gives `LXFOPVEFRNHR` [Measured] |
| Autokey | None | `ATTACKATDAWN` / `QUEENLY` gives `QNXEPVYTWTWP` [Measured] |
| Enigma | None official | See Pitfall 7, cross-check an established emulator |
| Playfair | None | `hide the gold in the tree stump` / `playfair example` gives `BMODZBXDNABEKUDMUIXMMOUVIF` [Measured] |
| Hill | None | `ACT` with key `GYBNQKURP` (column vectors) gives `POH` [Measured] |
| Rail fence, columnar | None | 3 rails, `WEAREDISCOVEREDFLEEATONCE` gives `WECRLTEERDSOEEFEAOCAIVDEN` [Measured] |
| One-time pad, LFSR, Feistel | None | Property tests. For LFSR check the period of primitive polynomials |
| RC4 | RFC 6229 | |
| ChaCha20 | RFC 8439. Wycheproof `chacha20_counter` | |
| DES | NIST SP 800-20 and SP 800-17 tables. ACVP `ACVP-TDES-ECB` with equal keys | Worked example: key `133457799BBCDFF1`, plaintext `0123456789ABCDEF` gives `85E813540F0AB405` [Measured] |
| 3DES | ACVP `ACVP-TDES-*`, SP 800-20 | No Wycheproof set |
| AES | FIPS 197 appendices B and C, SP 800-38A, ACVP `ACVP-AES-ECB-1.0` | App. B: ciphertext `3925841d02dc09fbdc118597196a0b32` [Measured] |
| ECB, CBC, CTR | SP 800-38A Appendix F, ACVP `ACVP-AES-CBC/CTR/ECB`, Wycheproof `aes_cbc_pkcs5` | |
| GCM | McGrew and Viega GCM specification test cases, ACVP `ACVP-AES-GCM-1.0`, Wycheproof `aes_gcm` | Wycheproof covers edge cases |
| MD5 | RFC 1321 appendix A.5 | Not in ACVP |
| SHA-1 | FIPS 180-4 examples, RFC 3174, Wycheproof `hmac_sha1` for HMAC | No plain SHA-1 set seen in the ACVP listing |
| SHA-256 | ACVP `SHA2-256-1.0`, NIST example values | |
| SHA-3 | ACVP `SHA3-256-2.0`, NIST example values | |
| HMAC | RFC 2202 (MD5, SHA-1), RFC 4231 (SHA-2), Wycheproof `hmac_*`, ACVP `HMAC-*` | |
| Diffie-Hellman | Groups from RFC 3526 and RFC 7919, ACVP `safePrimes-*`, `KAS-FFC-*` | Toy parameters need own tests |
| RSA | Wycheproof `rsa_*`, ACVP `RSA-*` | Textbook RSA: compare with `node:crypto` no-padding primitive |
| ElGamal | None | Round-trip property tests |
| ECC | Parameters from SEC 2 and SP 800-186, RFC 5903 (ECDH), RFC 7748 (X25519), Wycheproof `ecdh_*` | Toy curves: verify by exhaustive point enumeration |
| RSA signatures | Wycheproof `rsa_signature_*`, `rsa_pss_*`, ACVP `RSA-SigGen/SigVer` | |
| DSA | RFC 6979 appendix A, Wycheproof `dsa_*`, ACVP `DSA-*` | |
| ECDSA | RFC 6979 appendix A, Wycheproof `ecdsa_*`, ACVP `ECDSA-*` | |
| Toy LWE | None | Seeded property tests, include decryption failure cases |
| ML-KEM | ACVP `ML-KEM-keyGen-FIPS203`, `ML-KEM-encapDecap-FIPS203`, Wycheproof `mlkem_*` | Do not use round-3 Kyber vectors |
| NIST intermediate values | https://csrc.nist.gov/projects/cryptographic-standards-and-guidelines/example-values | Best source for checking trace states |

## Recovery Strategies

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Wrong implementation published | MEDIUM | Add the missing vector first, fix, state the correction on the page |
| Misleading attack claim | LOW | Fix the label and the data file |
| Trace format too narrow | HIGH | Add a view type behind the union, migrate page by page. Prevent instead |
| Accessibility retrofit | HIGH | Replace shared grid and chart components, then audit each page |
| Attack unreliable on user input | MEDIUM | Switch to ranked candidates, add length hints and restarts |
| Scope overrun | MEDIUM | Ship to tier 4 everywhere, move demos to a later milestone |

## Pitfall-to-Phase Mapping

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1 Short-text attack failure | Foundations, Template, Classical | Success-rate tests by length, "too short" example on page |
| 2 Wrong reason for security | Template | Each leak section states its limits |
| 3 Misleading demos | Template, every group | Required label and stand-in fields, review against table |
| 4 Stale facts | Foundations, Release polish | Every dated claim has source and `asOf` |
| 5 Coercion traps | Foundations | Random differential tests |
| 6 Bit and byte order | Template, Block, Modes, Hashes | Vectors and intermediate values pass |
| 7 Enigma stepping | Classical | Double-step and ring-setting tests |
| 8 Two implementations | Foundations | Trace output equals vector output |
| 9 Narrow trace format | Foundations, Template | Four throwaway traces before freeze |
| 10 Passive animation | Template | Students can explain the link, prediction works |
| 11 Scope failure | Roadmap, every phase | Status matrix, each phase deployable |
| 12 Accessibility | Foundations, Template, Release polish | Keyboard-only and greyscale pass, contrast test in CI |

## Phase-Specific Research Flags

| Phase | Needs deeper research? | Topic |
|-------|------------------------|-------|
| Foundations | Yes | Trace schema, worker protocol, share-state format |
| Template | Yes | Attack-map schema, AES square attack, user check on learning |
| Classical | Yes | Playfair annealing and Enigma search feasibility, corpus and licence |
| Stream | Some | RC4 bias sample sizes and run time |
| Block | Yes | Reduced-round DES and AES attack parameters that run in a browser |
| Modes | Some | GCM forgery beyond the one-block case |
| Hashes | Some | Which collision pairs to embed, length-extension UI |
| Public key, Signatures | Some | Parameter sizes per demo, standards status |
| Post-quantum | Yes | How to present ML-KEM honestly, NTT and compression depth |

## Gaps

- No full texts of the learning studies were read, only abstracts and search summaries.
- Little direct evidence on cryptography misconceptions. One survey of master's students reports that 39% did not know symmetric ciphers use one key for both directions and 29% thought public-key cryptography is symmetric [Web, LOW], which suggests key roles need explicit labelling.
- Performance numbers are from Node on one machine, not from browsers or phones.
- Hill-climbing figures use 40 trials per cell and literary English. Technical or modern text will behave differently.
- Playfair, Hill 3x3 and Enigma ciphertext-only success rates were not measured.

## Sources

Learning and visualisation:
- https://typeset.io/papers/a-meta-study-of-algorithm-visualization-effectiveness-2rfogtzhbq (Hundhausen and others, doi 10.1006/jvlc.2002.0237)
- https://typeset.io/pdf/exploring-the-role-of-visualization-and-engagement-in-bhelf2687d.pdf (Naps and others)
- https://courses.cs.washington.edu/courses/cse591e/02sp/readings/evaluating_animations.pdf (Byrne and others)
- https://hci.stanford.edu/courses/cs448b/papers/Tversky_AnimationFacilitate_IJHCS02.pdf
- https://arxiv.org/pdf/2411.17926 (student misconception survey)

Cryptography and standards:
- https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.202.pdf
- https://keccak.team/keccak_specs_summary.html
- https://cryptomuseum.com/crypto/enigma/working.htm
- https://rd.springer.com/content/pdf/10.1007/3-540-45473-X_13.pdf (Mantin and Shamir)
- https://isg.rhul.ac.uk/tls/ (RC4 in TLS)
- https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar3.ipd.pdf
- https://csrc.nist.gov/news/2017/research-results-on-sha-1-collisions
- https://eprint.iacr.org/2020/014.pdf (SHA-1 chosen-prefix collision)
- https://postquantum.com/security-pqc/rsa-896-factored-claude-gpus/ (secondary report of RSA-896)

Platform, accessibility and vectors:
- https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Unsigned_right_shift
- https://www.w3.org/TR/WCAG22/
- https://github.com/usnistgov/ACVP-Server
- https://github.com/C2SP/wycheproof

---
*Pitfalls research for: interactive cryptography visualisation and cryptanalysis education*
*Researched: 2026-12-22*
