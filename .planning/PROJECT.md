# Crypts (working title)

## What This Is

A public, web-based tool that visualises the algorithms commonly studied in a cryptography course. For each one it shows how it works step by step, what structure it leaks, and all the major ways it breaks, using live graphs and interactive attacks. The step-by-step visuals aim to be as informative as CrypTool's and easier to follow. It is for people who already know CS basics: technical, but easy to use.

## Core Value

For every algorithm, a learner can see the link between how it works, what it leaks, and how that leak breaks it, and can explain that link afterwards.

## Requirements

### Validated

(None yet. Ship to validate.)

### Active

**Algorithm pages**
- [ ] Every algorithm in the catalogue below has its own page with four sections: Overview, How it works, What it leaks, How it breaks
- [ ] Overview: two or three sentence technical summary, formula, key and block size, security status (secure, legacy, broken, plus a quantum-vulnerable marker)
- [ ] How it works: step player (play, pause, step, scrub, speed, keyboard control) with synced pseudocode that highlights the current line
- [ ] What it leaks: the signature visual suited to that algorithm, compared with plaintext and random data where useful
- [ ] How it breaks: attack map with the same columns everywhere (what the attacker needs, what it exploits, result, complexity), with live demos where feasible
- [ ] Every attack records its cause (algorithm, parameters, misuse, implementation) separately from its demo feasibility (practical, toy parameters only, no practical attack known)
- [ ] Statistical and search attacks show ranked candidates and how reliable they are at the current text length
- [ ] Inputs and keys are editable, prefilled with working examples, and update visuals live
- [ ] Derivations expand on demand; less familiar concepts get short expandable notes

**Analysis**
- [ ] Text analysis lab for any pasted text: letter frequencies, 26x26 digram heatmap, top trigrams, index of coincidence, entropy, Kasiski distances, autocorrelation
- [ ] Digram, trigram and frequency graphs on every classical cipher page where they are useful
- [ ] Avalanche view: flip one bit and watch it spread by round
- [ ] Linked highlighting: hover an output unit to see which inputs affected it
- [ ] Text, hex, binary and Base64 input

**Site-wide**
- [ ] Home page listing every algorithm by family, marked secure, legacy or broken
- [ ] Attack index: start from an attack and see which algorithms it affects
- [ ] Shareable links that restore the exact input and settings
- [ ] Light and dark themes

**Learning features**
- [ ] Challenge mode: break a given ciphertext with the tools, with graded hints
- [ ] Predict the next step: the player pauses and asks before revealing
- [ ] Break it yourself: remove or weaken a component (such as AES ShiftRows, or a reused nonce) and see what fails
- [ ] "Which cipher is this?" identification from statistics
- [ ] Attack cost slider: key size against brute-force time
- [ ] Side-by-side comparison, such as ECB against CBC
- [ ] Guided paths that follow a typical course order
- [ ] Glossary
- [ ] Export of worked solutions and diagrams

### Algorithm Catalogue (all in v1)

| Group | Algorithms | Signature break or weakness visuals |
|---|---|---|
| Monoalphabetic | Caesar, affine, substitution, Atbash | Frequency overlay, chi-squared scores, hill climbing |
| Polyalphabetic | Vigenère, Autokey, Enigma | Kasiski, index of coincidence by key length, per-column histograms, Enigma crib dragging |
| Polygraphic and transposition | Playfair, Hill, rail fence, columnar | Digram heatmap, known-plaintext matrix solve, anagramming |
| Stream | One-time pad, LFSR, RC4, ChaCha20 | Two-time pad, Berlekamp-Massey, RC4 byte bias, nonce reuse |
| Block | Feistel network, toy substitution-permutation cipher, DES, 3DES, AES | Avalanche grid, S-box difference and linear tables, reduced-round attacks, meet in the middle on double encryption, 64-bit block collisions (Sweet32) for 3DES |
| Modes | ECB, CBC, CTR, GCM | ECB penguin, bit flipping, padding oracle, nonce reuse |
| Hashes, MACs and passwords | Hash constructions, MD5, SHA-1, SHA-256, SHA-3, HMAC, password hashing | Real precomputed MD5 and SHA-1 collisions, birthday collisions on truncated hashes, length extension, rainbow tables |
| Public key | Diffie-Hellman, primality testing, RSA, RSA padding, ElGamal, ECC | Man in the middle, Bleichenbacher oracle, factoring small moduli, small-exponent RSA, baby-step giant-step, Pollard's rho |
| Signatures | RSA, DSA, ECDSA | Private key recovery from a reused nonce |
| Post-quantum | Toy LWE, ML-KEM | 2D lattice with noise; ML-KEM is a higher-level walkthrough |

### Out of Scope

- Accounts, leaderboards and an AI tutor: they add work without addressing the core learning problem
- Backend or server-side processing: everything runs in the browser and inputs never leave it
- Production-grade cryptography library: implementations exist to expose internal states and must be marked as not for real use
- Every published attack on modern ciphers: the literature is vast and ongoing, so v1 covers the major attack classes
- Real-strength breaks of modern ciphers: demos use reduced rounds, small keys or deliberate misuse, and say so
- Primers on binary, hex, XOR, modulo, big-O and basic probability: the audience already knows these
- Full mobile parity: pages must be readable on phones, but dense grids and heatmaps are simplified
- Every CrypTool feature: breadth competes with clarity, and CrypTool already runs in the browser
- User-selectable theme colours: they would clash with the fixed colour roles

## Context

**Audience.** Knows CS basics. Still needs explained: finite fields, modular inverses, index of coincidence, elliptic curve groups, and security notions such as chosen-plaintext attacks.

**Alternatives.** CrypTool (CrypTool-Online, CrypTool 2 and the browser edition of CrypTool 1), dCode and CyberChef already offer breadth, and CrypTool also has step-by-step visuals. The intended difference is easier step-by-step visuals and the tight link between mechanism, leak and break. This is a goal to test with learners, not a proven advantage. Matching every CrypTool feature is not a goal.

**Different algorithms need different visuals.** Frequency graphs are decisive against Caesar and useless against AES, whose output looks uniform. Each algorithm gets the visual that matches its own weakness.

**Design direction.** Neutral Material 3 at medium density, with code and visuals side by side. Closer to good developer documentation with live demos than to a course or a dashboard.
- Colour belongs to the data. The interface stays near neutral with one accent
- Fixed colour roles on every page: plaintext blue, key amber, ciphertext magenta, intermediate state neutral grey, recovered by attack green
- Role shades must meet 3:1 contrast against their background; default amber and mid-green on white do not
- Every colour role is paired with a label or shape so it works for colour-blind users
- Interface type: Inter or Roboto Flex. Letters, bytes and keys: JetBrains Mono
- Corners: 12-16px on panels and controls, 2-4px on byte cells and matrices
- Thin borders and slight tonal shifts, almost no shadows
- Motion only when something moves or changes, around 200-300ms, respecting reduced-motion settings
- Light theme designed first, with a proper dark theme
- Sticky section navigation on each algorithm page
- Avoid: neon-on-black hacker styling, glassmorphism, dashboards of equal-sized cards
- References: Distill.pub, Linear, Observable

**Failure categories.** For modern algorithms, attack maps separate breaks in the algorithm from bad parameters, misuse and implementation leaks.

## Constraints

- **Tech stack**: Vite, React and TypeScript, built as a static site. No backend is needed
- **Crypto engine**: Pure TypeScript, separate from the UI. WebCrypto hides the intermediate states that need to be shown
- **Correctness**: Every implementation is tested against published vectors where they exist. A teaching tool that is wrong is worse than none
- **Trace format**: Each algorithm emits steps in one shared envelope with typed panes (letters, grid, words, bits, curve, lattice and so on) that one player renders. This keeps 42 pages affordable. Test it against SHA-256, ECC, RC4 and a streaming attack before freezing it
- **Performance**: Attacks run in Web Workers and stream progress, so the page never freezes
- **Rendering**: SVG with D3 scales for charts, the 26x26 digram heatmap and anything exportable. Canvas only for 256x256 grids and images
- **Components**: Custom components using Material 3 colour tokens. Google's Material Web library is in maintenance mode
- **Privacy**: User input stays in the browser. Shared state goes in the URL fragment, never the query string
- **Devices**: Desktop first

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Public tool for students with CS basics | Sets the technical level and polish | Pending |
| Add toy block cipher, hash constructions, password hashing, RSA padding and primality testing to v1 | Commonly taught topics the original list missed; brings v1 to 42 pages | Pending |
| Vertical slices, not horizontal layers | Each phase ships complete, usable pages | Pending |
| All 10 algorithm groups in v1, delivered in stages | The user wants full coverage; stages only set the order | Pending |
| Build Vigenère and AES first | They are very different and dense, so they test whether one page template handles everything | Pending |
| Four sections per algorithm page | Same structure everywhere, easy to jump between | Pending |
| Pseudocode beside the visual by default | Suits an audience that can already read code | Pending |
| Attack map with fixed columns | Teaches learners to think like an attacker | Pending |
| Shared trace format and single player | Avoids building a separate player for every algorithm | Pending |
| Neutral Material 3 with fixed colour roles | Pure Material You surfaces and colours compete with dense data | Pending |
| Static site with no backend | Private, cheap to host, and sufficient | Pending |
| Learning first, not a CrypTool clone | Easy step-by-step visuals are the point; copying every tool would dilute them | Pending |
| Test with learners before building AES | Every later page copies the Vigenère design, so confusion there is cheapest to fix now | Pending |
| Desktop first | AES grids and digram heatmaps are poor on phones | Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `/gsd-transition`):
1. Requirements invalidated? Move to Out of Scope with reason
2. Requirements validated? Move to Validated with phase reference
3. New requirements emerged? Add to Active
4. Decisions to log? Add to Key Decisions
5. "What This Is" still accurate? Update if drifted

**After each milestone** (via `/gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check: still the right priority?
3. Audit Out of Scope: reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-22 after requirements definition*
