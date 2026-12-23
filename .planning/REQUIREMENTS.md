# Requirements: Crypts (working title)

**Defined:** 2026-12-22
**Core Value:** For every algorithm, a learner can see the link between how it works, what it leaks, and how that leak breaks it, and can explain that link afterwards.

## Definition of a Complete Page

Every algorithm requirement below (MONO to PQC) is complete only when its page meets this standard. The bracketed text in each requirement names what is specific to that algorithm.

1. **Engine:** passes published test vectors where they exist, otherwise hand-checked or differential tests
2. **Overview:** short technical summary, formula, key and block size, dated security status
3. **How it works:** encrypt and decrypt (or the equivalent operations) in the step player with synced pseudocode
4. **What it leaks:** the signature visual, with a statement of what it can and cannot show
5. **How it breaks:** the attack map covers the major known attack classes, each with cause, feasibility and complexity, with live demos where feasible

Topic pages (block cipher structure, hash constructions, primality testing, RSA padding, password hashing) use the same four sections, adapted where a section does not apply.

## v1 Requirements

### Algorithm Page Template (PAGE)

- [x] **PAGE-01**: User can move between Overview, How it works, What it leaks and How it breaks using sticky section navigation
- [x] **PAGE-02**: User can see each algorithm's formula, key and block size, and security status (secure, legacy, broken, plus a quantum-vulnerable marker) with an "as of" date
- [x] **PAGE-03**: User can edit input and key and see every visual update live, starting from a prefilled working example that can be reset
- [x] **PAGE-04**: User sees an explanation of why a key or input is invalid (such as an affine multiplier not coprime with 26)
- [ ] **PAGE-05**: User can enter and view data as text, hex, binary or Base64 where the algorithm works on bytes
- [x] **PAGE-06**: User can expand derivations and short notes on less familiar concepts (such as finite fields and modular inverses)
- [x] **PAGE-07**: User can recognise plaintext, key, ciphertext, intermediate state and recovered data by the same colour and a non-colour cue on every page
- [x] **PAGE-08**: User sees a notice that implementations are for teaching and not for real use

### Step Player (PLAY)

- [x] **PLAY-01**: User can play, pause, step forward, step back, scrub and change speed, by mouse or keyboard
- [x] **PLAY-02**: User can see the current pseudocode line highlighted in sync with the state
- [x] **PLAY-03**: User can read a formula with the current values and a plain explanation for each step
- [ ] **PLAY-04**: User can hover or focus an output unit and see which inputs affected it
- [ ] **PLAY-05**: User can jump by round or block, and long traces (such as SHA-256 and RC4) stay responsive
- [ ] **PLAY-06**: User can flip one input bit and compare how the change spreads by round (avalanche view)
- [ ] **PLAY-07**: User with CS basics can follow a cipher step by step without help, and can then explain what each step did

### Attack Map and Demos (ATTK)

- [x] **ATTK-01**: User can read an attack map with the same columns on every page: what the attacker needs, what it exploits, result, complexity
- [x] **ATTK-02**: User can see each attack's cause (algorithm, parameters, misuse, implementation) separately from its demo feasibility (practical, toy parameters only, no practical attack known)
- [ ] **ATTK-03**: User can see what a reduced or toy demo stands in for, with demo parameters beside real ones
- [x] **ATTK-04**: User can run a live attack, watch progress and cancel it without the page freezing
- [x] **ATTK-05**: User can see ranked candidates with scores, not only a single answer, in statistical and search attacks
- [x] **ATTK-06**: User is told how reliable a statistical attack is for the current text length, and can load an example that is too short to succeed

### Text Analysis Lab (ANLZ)

- [ ] **ANLZ-01**: User can paste any text and see letter frequencies against an English reference
- [ ] **ANLZ-02**: User can see a 26x26 digram heatmap with exact counts on hover and focus
- [ ] **ANLZ-03**: User can see the most common digrams and trigrams
- [ ] **ANLZ-04**: User can see index of coincidence and entropy with reference values for English and random text
- [ ] **ANLZ-05**: User can see repeated sequences with Kasiski distances and their factors
- [ ] **ANLZ-06**: User can see autocorrelation and index of coincidence by candidate key length

### Monoalphabetic Ciphers (MONO)

- [ ] **MONO-01**: User can explore Caesar [shift wheel, sliding frequency overlay, all 26 shifts ranked by chi-squared]
- [ ] **MONO-02**: User can explore Atbash [as a keyless, fixed substitution and an affine special case]
- [ ] **MONO-03**: User can explore affine [invertibility of the multiplier, brute force over 312 keys, solving from two known letter pairs]
- [ ] **MONO-04**: User can explore simple substitution [frequency and n-gram analysis, hill climbing with restarts and a live score curve]

### Polyalphabetic Ciphers (POLY)

- [x] **POLY-01**: User can explore Vigenère [Kasiski, index of coincidence by key length, per-column histograms, known plaintext]
- [ ] **POLY-02**: User can explore Autokey [why Kasiski fails, and the attacks that work instead]
- [ ] **POLY-03**: User can explore Enigma [rotor wiring and double stepping, no letter maps to itself, crib dragging, staged ciphertext-only search with its limits stated]

### Polygraphic and Transposition Ciphers (TRAN)

- [ ] **TRAN-01**: User can explore Playfair [key square, digram heatmap, digram-based attack with its text length needs stated]
- [ ] **TRAN-02**: User can explore Hill [matrix encryption and invertibility, known-plaintext matrix solve]
- [ ] **TRAN-03**: User can explore rail fence [zigzag view, brute force over rails, unchanged letter frequencies]
- [ ] **TRAN-04**: User can explore columnar transposition [column reordering, anagramming, digram scoring]

### Stream Ciphers (STRM)

- [ ] **STRM-01**: User can explore the one-time pad [perfect secrecy, two-time pad with crib dragging, bit flipping]
- [ ] **STRM-02**: User can explore LFSRs [register and taps, period, Berlekamp-Massey recovery]
- [ ] **STRM-03**: User can explore RC4 [state permutation, second-byte bias measured live, broadcast attack]
- [ ] **STRM-04**: User can explore ChaCha20 [4x4 state and quarter rounds, nonce reuse]

### Block Ciphers (BLCK)

- [ ] **BLCK-01**: User can explore the Feistel structure [why decryption reuses the same rounds with reversed keys]
- [ ] **BLCK-02**: User can explore a toy substitution-permutation cipher [S-box difference and linear approximation tables, live differential and linear key recovery]
- [ ] **BLCK-03**: User can explore DES [permutations, S-boxes and key schedule, weak keys, reduced-key brute force, the cost of 56-bit keys]
- [ ] **BLCK-04**: User can explore 3DES [meet in the middle on double encryption to show why three passes, and the 64-bit block weakness (Sweet32)]
- [ ] **BLCK-05**: User can explore AES [all four round operations and key schedule, avalanche, reduced-round square attack, side-channel overview]

### Modes of Operation (MODE)

- [ ] **MODE-01**: User can explore ECB [penguin image, repeated blocks, cut and paste, byte-at-a-time decryption]
- [ ] **MODE-02**: User can explore CBC [chaining, bit flipping, padding oracle, predictable IV]
- [ ] **MODE-03**: User can explore CTR [keystream generation, nonce reuse, bit flipping]
- [ ] **MODE-04**: User can explore GCM [CTR plus GHASH, authentication, nonce reuse and forgery]

### Hashes, MACs and Passwords (HASH)

- [ ] **HASH-01**: User can explore hash constructions [Merkle-Damgård against sponge, and why length extension works on one and not the other]
- [ ] **HASH-02**: User can explore MD5 [step function, a real precomputed colliding pair, length extension]
- [ ] **HASH-03**: User can explore SHA-1 [step function, a real precomputed colliding pair, length extension]
- [ ] **HASH-04**: User can explore SHA-256 [message schedule and compression, live birthday collision on truncated output, length extension]
- [ ] **HASH-05**: User can explore SHA-3 [Keccak state and round steps, resistance to length extension]
- [ ] **HASH-06**: User can explore HMAC [nested structure, why simple keyed hashes fail, timing leak in comparison]
- [ ] **HASH-07**: User can explore password hashing [salts, work factors, a rainbow table built and defeated by salting, PBKDF2 and memory-hard functions compared]

### Public Key (PUBK)

- [ ] **PUBK-01**: User can explore Diffie-Hellman [exchange, man in the middle, small-group discrete log with baby-step giant-step]
- [ ] **PUBK-02**: User can explore primality testing [Miller-Rabin witnesses, false positives by round, how RSA primes are found]
- [ ] **PUBK-03**: User can explore RSA [key generation, factoring small moduli, small exponent, shared primes, Wiener, common modulus]
- [ ] **PUBK-04**: User can explore RSA padding [OAEP, PSS and PKCS#1 v1.5, why textbook RSA is unsafe, Bleichenbacher oracle]
- [ ] **PUBK-05**: User can explore ElGamal [encryption, malleability, ephemeral key reuse]
- [ ] **PUBK-06**: User can explore elliptic curve cryptography [point addition over real numbers and finite fields, scalar multiplication, Pollard's rho on small curves, invalid parameters]

### Signatures (SIGN)

- [ ] **SIGN-01**: User can explore RSA signatures [sign and verify, forgery of textbook signatures]
- [ ] **SIGN-02**: User can explore DSA [sign and verify, private key recovery from a reused nonce, legacy status]
- [ ] **SIGN-03**: User can explore ECDSA [sign and verify, private key recovery from a reused nonce]

### Post-Quantum (PQC)

- [ ] **PQC-01**: User can explore toy LWE [2D lattice, adjustable noise, solving without noise, decryption failure]
- [ ] **PQC-02**: User can follow a higher-level walkthrough of ML-KEM [key generation, encapsulation, decapsulation, real sizes, why it replaces RSA and ECC key exchange]

### Site-Wide (SITE)

- [x] **SITE-01**: User can browse every algorithm by family on the home page, marked secure, legacy or broken, with unfinished pages marked as planned
- [ ] **SITE-02**: User can search for an algorithm, attack or term
- [ ] **SITE-03**: User can start from an attack in the attack index and see which algorithms it affects
- [ ] **SITE-04**: User can share a link that restores the exact input, settings and step, without that data being sent to the server
- [x] **SITE-05**: User can switch between light and dark themes, following the system setting by default
- [ ] **SITE-06**: User can look up terms in a glossary linked from the pages
- [x] **SITE-07**: User can open the site at a public address, with every page loading directly from its own URL

### Learning Features (LERN)

- [ ] **LERN-01**: User can turn on prediction, so the player pauses and asks for the next value before revealing it
- [ ] **LERN-02**: User can remove or weaken a component (such as AES ShiftRows) and see which property or attack result changes
- [ ] **LERN-03**: User can solve challenges by breaking a given ciphertext with the site's tools, with graded hints
- [ ] **LERN-04**: User can paste ciphertext and see which classical cipher family it most resembles, with the statistical reasons
- [ ] **LERN-05**: User can change key size and attacker speed and see the brute-force time
- [ ] **LERN-06**: User can compare two algorithms or modes side by side on the same input (such as ECB against CBC)
- [ ] **LERN-07**: User can follow a guided path that orders pages like a typical course
- [ ] **LERN-08**: User can export a worked solution as a document and a diagram as SVG or PNG

### Quality (QUAL)

- [ ] **QUAL-01**: User can operate every page by keyboard, with dense grids usable without hundreds of tab stops
- [ ] **QUAL-02**: User can read all text and graphics at WCAG 2.2 AA contrast in both themes, with reduced motion respected
- [ ] **QUAL-03**: User on a phone can read every page, with dense visuals simplified where needed
- [ ] **QUAL-04**: User's input never leaves the browser, and pages load no third-party resources

## v2 Requirements

- **MODE-05**: User can explore CFB and OFB modes
- **HASH-08**: User can explore CBC-MAC and CMAC, including CBC-MAC forgery on variable-length messages
- **STRM-05**: User can explore Poly1305 and ChaCha20-Poly1305
- **STRM-06**: User can explore correlation attacks on combined LFSRs (Geffe generator)
- **STRM-07**: User can explore state recovery in weak random number generators
- **SIGN-04**: User can explore Schnorr and EdDSA signatures
- **PQC-03**: User can explore ML-DSA, SLH-DSA and Lamport signatures
- **PROT-01**: User can explore Shamir secret sharing
- **PROT-02**: User can follow a TLS and certificate walkthrough
- **TOOL-01**: User can open a small workbench, enter their own text, and pass the result of one tool to the next

## Out of Scope

| Feature | Reason |
|---------|--------|
| Accounts, leaderboards, AI tutor | Add work without addressing the core learning problem |
| Backend or server-side processing | Everything runs in the browser, which keeps input private |
| Encryption for real use | Implementations expose internal state and are not hardened |
| Attacks on real systems or arbitrary user-supplied hashes | Demos use only instances the page generates, or classical ciphertext |
| Every CrypTool feature | Breadth competes with clarity, and CrypTool already runs in the browser |
| Drag-and-drop pipeline builder | CyberChef and CrypTool already do this well |
| Every published attack on modern ciphers | The literature is vast; v1 covers the major attack classes |
| Full phone parity | Dense grids and heatmaps suit larger screens |
| User-selectable theme colours | Would clash with the fixed colour roles |
| Primers on binary, XOR, modulo, big-O | The audience already knows these |

## Traceability

Each v1 requirement maps to exactly one phase in ROADMAP.md.

| Requirement | Phase | Status |
|-------------|-------|--------|
| PAGE-01 | Phase 1 | Complete |
| PAGE-02 | Phase 1 | Complete |
| PAGE-03 | Phase 1 | Complete |
| PAGE-04 | Phase 1 | Complete |
| PAGE-05 | Phase 2 | Pending |
| PAGE-06 | Phase 1 | Complete |
| PAGE-07 | Phase 1 | Complete |
| PAGE-08 | Phase 1 | Complete |
| PLAY-01 | Phase 1 | Complete |
| PLAY-02 | Phase 1 | Complete |
| PLAY-03 | Phase 1 | Complete |
| PLAY-04 | Phase 2 | Pending |
| PLAY-05 | Phase 2 | Pending |
| PLAY-06 | Phase 2 | Pending |
| PLAY-07 | Phase 1.1 | Pending |
| ATTK-01 | Phase 1 | Complete |
| ATTK-02 | Phase 1 | Complete |
| ATTK-03 | Phase 2 | Pending |
| ATTK-04 | Phase 1 | Complete |
| ATTK-05 | Phase 1 | Complete |
| ATTK-06 | Phase 1 | Complete |
| ANLZ-01 | Phase 3 | Pending |
| ANLZ-02 | Phase 3 | Pending |
| ANLZ-03 | Phase 3 | Pending |
| ANLZ-04 | Phase 3 | Pending |
| ANLZ-05 | Phase 3 | Pending |
| ANLZ-06 | Phase 3 | Pending |
| MONO-01 | Phase 3 | Pending |
| MONO-02 | Phase 3 | Pending |
| MONO-03 | Phase 3 | Pending |
| MONO-04 | Phase 3 | Pending |
| POLY-01 | Phase 1 | Complete |
| POLY-02 | Phase 4 | Pending |
| POLY-03 | Phase 4 | Pending |
| TRAN-01 | Phase 4 | Pending |
| TRAN-02 | Phase 4 | Pending |
| TRAN-03 | Phase 4 | Pending |
| TRAN-04 | Phase 4 | Pending |
| STRM-01 | Phase 5 | Pending |
| STRM-02 | Phase 5 | Pending |
| STRM-03 | Phase 5 | Pending |
| STRM-04 | Phase 5 | Pending |
| BLCK-01 | Phase 6 | Pending |
| BLCK-02 | Phase 6 | Pending |
| BLCK-03 | Phase 6 | Pending |
| BLCK-04 | Phase 6 | Pending |
| BLCK-05 | Phase 2 | Pending |
| MODE-01 | Phase 7 | Pending |
| MODE-02 | Phase 7 | Pending |
| MODE-03 | Phase 7 | Pending |
| MODE-04 | Phase 7 | Pending |
| HASH-01 | Phase 8 | Pending |
| HASH-02 | Phase 8 | Pending |
| HASH-03 | Phase 8 | Pending |
| HASH-04 | Phase 8 | Pending |
| HASH-05 | Phase 8 | Pending |
| HASH-06 | Phase 8 | Pending |
| HASH-07 | Phase 8 | Pending |
| PUBK-01 | Phase 9 | Pending |
| PUBK-02 | Phase 9 | Pending |
| PUBK-03 | Phase 9 | Pending |
| PUBK-04 | Phase 10 | Pending |
| PUBK-05 | Phase 9 | Pending |
| PUBK-06 | Phase 9 | Pending |
| SIGN-01 | Phase 10 | Pending |
| SIGN-02 | Phase 10 | Pending |
| SIGN-03 | Phase 10 | Pending |
| PQC-01 | Phase 10 | Pending |
| PQC-02 | Phase 10 | Pending |
| SITE-01 | Phase 1 | Complete |
| SITE-02 | Phase 11 | Pending |
| SITE-03 | Phase 3 | Pending |
| SITE-04 | Phase 2 | Pending |
| SITE-05 | Phase 1 | Complete |
| SITE-06 | Phase 11 | Pending |
| SITE-07 | Phase 1 | Complete |
| LERN-01 | Phase 11 | Pending |
| LERN-02 | Phase 6 | Pending |
| LERN-03 | Phase 11 | Pending |
| LERN-04 | Phase 4 | Pending |
| LERN-05 | Phase 6 | Pending |
| LERN-06 | Phase 7 | Pending |
| LERN-07 | Phase 11 | Pending |
| LERN-08 | Phase 11 | Pending |
| QUAL-01 | Phase 11 | Pending |
| QUAL-02 | Phase 11 | Pending |
| QUAL-03 | Phase 11 | Pending |
| QUAL-04 | Phase 11 | Pending |

**Coverage:**
- v1 requirements: 88 total
- Mapped to phases: 88
- Unmapped: 0

QUAL-01 to QUAL-04 apply to every page from Phase 1. They are mapped to Phase 11 because that is the first point where they can be verified across the whole site.

---
*Requirements defined: 2026-12-22*
*Last updated: 2026-12-23 after setting the learning-first goal*
