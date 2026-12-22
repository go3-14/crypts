# Feature Research

**Domain:** Browser-based cryptography visualisation and cryptanalysis education
**Researched:** 2026-12-22
**Confidence:** MEDIUM overall

## How to read the confidence marks

| Mark | Meaning |
|------|---------|
| [F] | Read from the tool's or author's own page during this research (MEDIUM) |
| [S] | From a web search summary only (LOW) |
| [M] | Measured here with a throwaway JavaScript benchmark, Node 26, single thread, a mid-range laptop CPU (MEDIUM, student laptops may be 2 to 4 times slower) |
| [T] | Textbook or training knowledge, not re-verified (LOW to MEDIUM, verify during the phase that uses it) |

Complexity is LOW (days or less on top of the shared parts), MEDIUM (a focused plan of its own) or HIGH (likely needs its own phase or phase research).

## Feature Landscape

### Table Stakes (Users Expect These)

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| Working encrypt and decrypt with editable input and key, updating live | Every tool surveyed does this | LOW per algorithm once engines exist | Decrypt direction is easy to forget in a trace-based design. Plan it in the trace format |
| Prefilled working examples and a reset control | Blank forms make users leave | LOW | Include a long English sample so statistics are meaningful |
| Clear validation errors (key not invertible, wrong block size, non-letters) | Affine, Hill and RSA have invalid keys | LOW | Say why it is invalid, this is itself teaching content |
| Text, hex, binary and Base64 input and output, with copy | Standard in CyberChef [F] | LOW | Classical ciphers also need a policy for case, spaces and punctuation |
| Letter and n-gram frequency charts with language reference overlay | dCode, Boxentriq and CrypTool all offer n-gram analysis [F] | MEDIUM | Sliding-window and block modes both matter (dCode offers both [F]). Block mode is needed for Playfair and Hill |
| Index of coincidence, entropy | CyberChef has both as operations [F] | LOW | |
| Automatic solver for classical ciphers | dCode and CrypTool set this expectation | MEDIUM | Must show the search working, not only the answer |
| Key length estimation for Vigenère | CrypTool-Online has a Vigenère analysis app [F], CT2 has key-length detection [F] | MEDIUM | |
| Step-through of modern ciphers with the internal state visible | CrypTool AES step-by-step [F], sha256algorithm.com [F] | MEDIUM per algorithm | sha256algorithm.com has forward, back, autoplay, jump by 10, first and last [F]. That is the baseline for the player |
| Shareable URL restoring input and settings | CyberChef puts recipe and input in the URL [F] | MEDIUM | Needs deterministic runs, so random attacks must use a seed stored in the URL |
| Everything runs client side | CyberChef and Boxentriq state this [F] | LOW | |
| Home index by family, plus search | Expected in any catalogue of about 35 pages | LOW | |
| Plain explanation beside the visual | CT2 has built-in help with theory [F] | MEDIUM (writing effort is large) | About 35 pages of correct prose is a real cost. Budget it explicitly |
| Progress, cancel and worker count for long attacks | Otherwise a search looks like a hang | LOW to MEDIUM | |

### Differentiators (Competitive Advantage)

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| Same four sections on every algorithm page (mechanism, leak, break) | Existing tools mostly split encryption apps from analysis apps (CrypTool-Online has separate Ciphers and Cryptanalysis categories [F]). This is the core value | MEDIUM | Template quality decides the product |
| One shared step player with synced pseudocode | Single-algorithm visualisers each have their own controls | HIGH | Foundation for most later features |
| Attack map with fixed columns, plus attack index across algorithms | Not seen in any tool surveyed (absence not exhaustively checked) | MEDIUM | Needs one structured data record per attack |
| Honest labels: what the demo shows against what real parameters allow | Prevents the "AES is broken" misreading from reduced-round demos | LOW | Show demo parameters and real parameters side by side with the work factor |
| Misuse attacks run live at real strength | Full AES-128, 2048-bit RSA and real curves fall to padding oracles, nonce reuse and bad parameters, all cheap in a browser [T]. This is far more memorable than toy breaks | MEDIUM | Make this the headline of the modern pages |
| Visible attack internals (candidate ranking, hill-climb score curve, Kasiski table, recovered bytes filling in) | dCode style solvers return a result list. Seeing the search is the lesson | MEDIUM | Reusable "candidate ranking" and "score over time" components |
| Linked highlighting from output unit to inputs | CrypTool AES step-by-step already shows byte dependencies [F], so this is a differentiator only if it works on every algorithm | HIGH | Trace steps must carry provenance from day one |
| Break it yourself: remove or weaken a component | CrypTool AES allows changing rounds, S-box and permutation [F], but users must judge the effect themselves. Pair each change with a failing metric or a working attack | HIGH | Engines must accept component overrides from the start |
| Predict the next step | Active recall, not found in surveyed tools | MEDIUM | Trace steps need a "hideable answer" field |
| Challenge mode with graded hints | CryptoHack is the reference but expects Python scripting [F]. Challenges solvable with on-site tools fill a gap | MEDIUM | Client-side only, so answers can be read from the source. Accept this |
| Avalanche view, per round | Common course concept, rarely interactive | MEDIUM | One component for DES, AES, SHA-2 and SHA-3 |
| "Which cipher is this?" with the reasoning shown | dCode uses a neural network [F] and CrypTool-Online has a neural identifier [F]. A transparent decision path from IoC, frequency shape, digram and length rules teaches more | MEDIUM | Restrict to the classical catalogue and say so |
| Side-by-side comparison (ECB against CBC, MD5 against SHA-256) | Direct contrast | LOW to MEDIUM | Needs pages built from embeddable components |
| Attack cost slider | Connects toy to real | LOW | State the assumed guess rate. Show a quantum-vulnerable marker for RSA, DH and ECC |
| Guided course paths, glossary, export of worked solutions and diagrams | Study support | LOW to MEDIUM | SVG charts export cheaply. Canvas heatmaps need separate handling |

### Anti-Features (Commonly Requested, Often Problematic)

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| General drag-and-drop pipeline builder | CyberChef and CT2 are popular | A second product. CT2 is a Windows .NET program with over 200 templates [F]. It does not serve mechanism to break | Fixed, curated pages. Allow "send this ciphertext to the lab" |
| Hundreds of encoders and ciphers | dCode breadth | Dilutes depth, each page needs a leak and a break | Keep the catalogue, add only by demand |
| One-click black-box solver | Fast answers | Contradicts the core value | Solver that shows every stage, with a "skip to result" control |
| Neural network cipher identification | Two existing tools have it [F] | Large asset, unexplainable | Rule-based identification with visible reasons |
| Cracking arbitrary user-supplied hashes, or attacks against remote endpoints | "Real" hacking | Invites misuse, not possible or appropriate in a static teaching site | Self-contained oracles simulated in the page |
| "Encrypt my secrets" or key generation for real use | Convenience | Implementations are teaching code with no side-channel hardening | Visible "not for real use" notice |
| In-browser scripting environment | CryptoHack-style practice | Heavy, duplicates CryptoHack | Link to CryptoHack and similar for coding practice |
| Accounts, leaderboards, points, AI tutor | Engagement | Already out of scope in PROJECT.md | Local progress only, if any |
| Decorative animation (flying letters, rotor theatrics) | Looks impressive | Slows repeated study and hides state | Motion only for actual data movement, always skippable |
| Random data presented as a leak on secure ciphers | Every page "needs a graph" | Misleads students into seeing patterns in noise | Show the uniform result with a plaintext comparison and say "no leak visible" |

## Algorithm Groups: Visuals, Attacks and Browser Feasibility

Attack labels use the PROJECT.md set: practical, toy (toy parameters only), misuse (misuse only), none (no practical attack known).

### 1. Monoalphabetic (Caesar, affine, substitution, Atbash)

**Visualisations:** alphabet mapping strip or wheel, affine `ax+b mod 26` table showing non-invertible `a`, frequency overlay against English, draggable shift alignment, digram heatmap (a substitution permutes rows and columns together), manual substitution board with partial plaintext.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Brute force, chi-squared ranking | Yes, instant | 25 shifts, 312 affine keys [T] | practical | LOW |
| Frequency analysis, manual and assisted | Yes | Needs a few hundred letters to be convincing [T] | practical | MEDIUM |
| Hill climbing with quadgram score | Yes, under a few seconds | About 435,000 key evaluations per second on 500 letters [M] | practical | MEDIUM |
| Known-plaintext (affine: two letter pairs) | Yes, instant | Show the modular equations [T] | practical | LOW |

Atbash has no key, so its "break" is recognition. Keep its page short.

### 2. Polyalphabetic (Vigenère, Autokey, Enigma)

**Visualisations:** tabula recta with highlighted row and column, repeating key strip, column split, per-column histograms with draggable shift, Kasiski repeat table with factor histogram, IoC by key length, autocorrelation bars. Enigma: rotor and reflector signal path, stepping animation including the middle-rotor double step, plugboard.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Kasiski and IoC key length, per-column chi-squared | Yes, instant | Needs roughly 20 or more letters per key letter [T] | practical | MEDIUM |
| Autokey: probable word, or hill climbing over the primer | Yes | Kasiski fails on Autokey, show that it fails | practical | MEDIUM |
| Enigma self-encryption crib positioning | Yes, instant | A letter never encrypts to itself. Best first Enigma visual | practical | LOW |
| Enigma crib-based Bombe (menu, loops, stops) | Yes | CyberChef ships Bombe and Multiple Bombe [F], so it is feasible in JavaScript | practical | HIGH |
| Enigma IoC search, ciphertext only | Yes, with limits | 1,054,560 rotor order and start settings at about 130,000 per second on 200 letters is about 8 s single thread [M]. Full search with ring settings and plugboard must be staged (Gillogly method, hill climbing on plugs [S]) and needs long messages. Cap plugboard pairs in the demo | practical for the machine, simplified in demo | HIGH |

### 3. Polygraphic and transposition (Playfair, Hill, rail fence, columnar)

**Visualisations:** 5x5 key square with rectangle, row and column rules, digram heatmap comparing plaintext and ciphertext (Playfair keeps reversed-pair symmetry), Hill matrix multiply and modular inverse, rail zigzag, column reorder animation. Transposition pages should show that single-letter frequencies are unchanged while digrams are destroyed.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Hill known-plaintext matrix solve | Yes, instant | 2x2 and 3x3, handle non-invertible plaintext matrices | practical | MEDIUM |
| Rail fence brute force | Yes, instant | All rail counts | practical | LOW |
| Columnar: manual anagramming, then automated search | Yes | Exhaustive to about 8 or 9 columns, hill climbing beyond [T]. CrypTool-Online has a hill-climbing columnar analyser [F] | practical | MEDIUM |
| Playfair crib analysis and digram statistics | Yes | | practical | MEDIUM |
| Playfair simulated annealing | Likely yes | Needs several hundred letters and tuning. Success length not verified [T]. Spike this early | practical | HIGH |

### 4. Stream (one-time pad, LFSR, RC4, ChaCha20)

**Visualisations:** XOR strips and bit images, pad reuse image demo, LFSR register and tap diagram with state cycle and period, RC4 S-box permutation with i and j pointers, keystream byte histogram, ChaCha 4x4 state with quarter-round highlighting and avalanche.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Perfect secrecy demo (any plaintext of the same length fits) | Yes | A non-attack worth showing | none | LOW |
| Two-time pad with crib dragging | Yes, instant | | misuse | MEDIUM |
| Berlekamp-Massey | Yes, instant | 2L output bits recover a length L register. Show the threshold | practical | MEDIUM |
| RC4 second-byte bias (Mantin-Shamir) | Yes | 2^20 random keys in 0.7 s, zero byte measured at 2.02/256 against 1/256 [M]. Effect is clear from about 2^16 keys | practical | LOW |
| RC4 broadcast plaintext recovery of byte 2 | Yes | Same plaintext under thousands of keys | practical | LOW |
| Bit flipping on unauthenticated stream ciphertext | Yes, instant | | misuse | LOW |
| ChaCha20 nonce reuse | Yes, instant | Real 256-bit key, keystream XOR cancels | misuse | LOW |

LFSR alone being linear is the lesson. A correlation attack on a combination generator is the usual follow-on and is flagged under missing items.

### 5. Block (Feistel, DES, 3DES, AES)

**Visualisations:** Feistel ladder with decryption by reversed subkeys, DES permutations and expansion as wiring diagrams, S-box lookup, difference distribution table and linear approximation table heatmaps, key schedule, AES 4x4 state per operation, MixColumns in GF(2^8), avalanche grid by round, meet-in-the-middle two-sided table.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Brute force with shrunken key | Yes | About 2.4 million byte-wise AES-shaped blocks per second [M], so keys up to about 24 bits take seconds. DES will differ, measure it | toy | LOW |
| DES weak and semi-weak keys, complementation property | Yes, instant | | practical (narrow) | LOW |
| Meet in the middle on double encryption | Yes | Two 20 to 24 bit toy keys, table of 1 to 16 million entries. Stay well under the V8 Map limit of 2^24 entries [M] | toy | MEDIUM |
| Differential cryptanalysis, reduced-round DES (3 rounds, then 6) | 3 rounds yes, 6 harder | Textbook material [T]. Full DES needs about 2^47 chosen plaintexts [S] | toy | HIGH |
| Linear cryptanalysis | On a toy cipher yes, on full DES no | Full DES needs about 2^43 known plaintexts [T]. Heys' 16-bit teaching SPN is simulated with 10,000 known plaintexts (linear) and 5,000 chosen pairs (differential) [F] | toy | HIGH |
| AES Square (integral) attack | 4 rounds only | 4 rounds needs a few sets of 256 plaintexts and per-byte key guesses, instant. 5 rounds is about 2^40 work [T] and 6 rounds about 2^72 [S], so neither runs live | toy | HIGH |
| Cache or timing leak on table-based AES | Simulated only | Use a model of which table lines are touched. Do not claim real timing measurement in a browser | implementation | MEDIUM |
| Full AES | No | Best known key recovery is only marginally below brute force (biclique) [T] | none | LOW |

Two accuracy points for requirements. Meet in the middle is why Double DES was rejected. It does not practically break 3DES. The practical 3DES weakness is its 64-bit block (birthday collisions after about 2^32 blocks, Sweet32) [T]. Show that with a toy block size.

### 6. Modes (ECB, CBC, CTR, GCM)

**Visualisations:** block wiring diagrams with live values, ECB image (draw your own image, or credit the Tux author), repeated-block colouring, error propagation when a ciphertext byte changes, counter blocks, GCM with GHASH and tag.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| ECB pattern leak | Yes | Full AES | misuse | LOW |
| ECB cut-and-paste and byte-at-a-time decryption | Yes | Simulated oracle, at most 256 queries per byte | misuse | MEDIUM |
| CBC bit flipping | Yes, instant | | misuse | LOW |
| CBC padding oracle | Yes, instant | At most about 4,096 queries per block. Existing browser demos exist [S]. CT2 has padding oracle components [F] | implementation | MEDIUM |
| CBC predictable IV (chosen plaintext) | Yes | Good CPA-security teaching demo | misuse | LOW |
| CTR nonce reuse | Yes, instant | Reuses the two-time pad component | misuse | LOW |
| GCM nonce reuse, authentication key recovery and forgery | Yes | Needs polynomial root finding over GF(2^128). Fast for short messages, but the maths and visual are demanding [T] | misuse | HIGH |

### 7. Hashes and MACs (MD5, SHA-1, SHA-256, SHA-3, HMAC)

**Visualisations:** padding and message schedule bit grid, Merkle-Damgård chain, compression round state, Keccak 5x5 lane state with theta, rho, pi, chi, iota, avalanche, HMAC inner and outer nesting.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Birthday collision on truncated hash | Yes | 3.5 million SHA-256 per second and a 32-bit collision in 22 ms [M]. 40 bits takes under about a second. 48 bits exceeds the 2^24 Map limit, so use distinguished points or rho [M]. 64 bits (about 5 billion hashes) is not a live demo | toy | MEDIUM |
| Preimage brute force on truncated hash | Yes | Up to about 24 bits, contrasts 2^n with 2^(n/2) | toy | LOW |
| Length extension on MD5, SHA-1, SHA-256 | Yes, instant | Full strength. Show it failing on SHA-3 and HMAC | misuse | MEDIUM |
| Real MD5 and SHA-1 collisions | Show precomputed pairs, do not compute | Load two published colliding inputs, confirm equal digests, plot the internal state difference per step. SHA-1 chosen-prefix collision costs about 2^63.4 [S] | practical | MEDIUM |

The catalogue row currently lists only truncated birthday collisions and length extension. Without precomputed real collisions the MD5 and SHA-1 pages do not show why they are marked broken. Treat this as required content.

### 8. Public key (Diffie-Hellman, RSA, ElGamal, ECC)

**Visualisations:** modular exponentiation as square-and-multiply steps, powers of a generator on a clock, DH message exchange, RSA key generation flow, elliptic curve chord-and-tangent over the reals beside the scatter plot over a finite field, scalar multiplication hops, rho walk drawing.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Factoring: trial division, Pollard rho | Yes | BigInt rho median 9 ms at 64-bit modulus, 0.3 s at 80-bit, 6.8 s at 96-bit [M] | toy | LOW |
| Fermat factoring of close primes | Yes, instant at 2048-bit | | practical against bad parameters | LOW |
| Shared-prime GCD | Yes, instant | | bad parameters | LOW |
| Common modulus, textbook RSA malleability and determinism | Yes, instant | | misuse | LOW |
| Small exponent: cube root, Håstad broadcast | Yes, instant at 2048-bit | | misuse | LOW |
| Wiener small private exponent | Yes, instant at 2048-bit [T] | Continued fraction table is a strong visual | bad parameters | MEDIUM |
| Diffie-Hellman man in the middle | Yes | Probably the most commonly taught DH attack and absent from the catalogue row | misuse (no authentication) | LOW |
| Baby-step giant-step | Yes | 40-bit group in 0.6 s with about 900,000 table entries [M] | toy | LOW |
| Pollard rho for discrete log, including ECC | Yes | ECC in BigInt is much slower than modular arithmetic. Expect curves of about 32 to 40 bits, to be measured | toy | MEDIUM |
| Pohlig-Hellman and small subgroup | Yes, instant | Smooth group order | bad parameters | MEDIUM |
| ElGamal ephemeral key reuse and malleability | Yes, instant | | misuse | LOW |
| Invalid curve point | Yes on toy curves | Good but optional | implementation | MEDIUM |

A 2048-bit modular exponentiation takes about 11 ms in BigInt [M], so real-size RSA and DH examples are fine.

### 9. Signatures (RSA, DSA, ECDSA)

**Visualisations:** sign and verify data flow with each intermediate value, hash then sign, nonce highlighted in the nonce colour role, algebra of key recovery expanded line by line, ECDSA verification as point addition on a toy curve.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Nonce reuse private key recovery (DSA, ECDSA) | Yes, instant on real curves | Detect by equal r values | misuse | MEDIUM |
| Textbook RSA existential forgery and blinding forgery | Yes, instant | | misuse (no padding) | LOW |
| Small nonce brute force or BSGS | Yes | | misuse | LOW |
| Biased nonce lattice attack (LLL) | Possible | Needs a lattice reduction implementation, advanced | implementation | HIGH |
| Low public exponent signature forgery against lax padding checks | Yes | Bleichenbacher style, optional | implementation | MEDIUM |

RSA signatures with no attack beyond misuse should be labelled as such. FIPS 186-5 no longer approves DSA for generating signatures [S, NIST source], so DSA's status should read legacy.

### 10. Post-quantum (toy LWE, ML-KEM)

**Visualisations:** 2D lattice with a good and a bad basis, noisy point and closest vector, LWE samples as a scatter with an error slider, decryption failure as noise grows, ML-KEM key generation, encapsulation and decapsulation flow with real byte sizes, polynomial multiplication (NTT) as an optional expansion.

| Attack | Live? | Parameters and notes | Label | Complexity |
|--------|-------|----------------------|-------|------------|
| Remove the noise, solve by Gaussian elimination | Yes, instant | The single clearest lesson on this page | toy | LOW |
| Brute force the small secret | Yes | For example n=4, q=97 [T] | toy | LOW |
| 2D Gauss-Lagrange and small LLL | Yes | Dimension 2 visually, tens of dimensions numerically | toy | MEDIUM |
| ML-KEM | No | Mention timing leaks as implementation failures (KyberSlash) [T] | none | LOW |

ML-KEM is a walkthrough, not a full trace. It still needs a correct implementation if real byte values are shown.

## Commonly Taught Items Missing From the PROJECT.md Catalogue

Flagged for a scope decision. None is assumed in scope. Note that the attacks in the tables above that concern catalogue algorithms (Håstad, Wiener, DH man in the middle and so on) fall under "all the major ways it breaks" and do not add catalogue entries. How often each appears in courses is judged from a few syllabi [S] and general knowledge [T].

| Item | Kind | Why it matters | Cost if added | Suggested priority |
|------|------|----------------|---------------|--------------------|
| Toy SPN (Heys), or S-AES and S-DES | Algorithm | Standard vehicle for teaching linear and differential cryptanalysis. Without it those attacks are very hard to show | MEDIUM | High |
| CFB and OFB modes | Algorithm | Taught with ECB, CBC, CTR in almost every course | LOW | High |
| CBC-MAC and CMAC | Algorithm | Classic variable-length forgery, core MAC material | LOW | High |
| Merkle-Damgård and sponge constructions | Concept page | Explains length extension | LOW | High |
| Password hashing: salt, PBKDF2, Argon2 or bcrypt, rainbow tables | Algorithms and attack | Practical and widely taught | MEDIUM | High |
| Miller-Rabin primality test | Algorithm | RSA key generation step | LOW | High |
| RSA-OAEP, PSS, PKCS#1 v1.5 with Bleichenbacher oracle | Algorithm and attack | Explains why textbook RSA attacks fail in practice | MEDIUM to HIGH | High |
| Poly1305 and ChaCha20-Poly1305 | Algorithm | ChaCha20 is normally deployed this way | MEDIUM | Medium |
| Correlation attack on a Geffe generator | Attack and construction | Standard follow-on to LFSR | LOW | Medium |
| Schnorr signatures, EdDSA | Algorithm | Common in newer courses (appears in university syllabi [S]) | MEDIUM | Medium |
| Weak PRNGs: LCG, Mersenne Twister state recovery | Algorithm and attack | Cheap, vivid break | LOW to MEDIUM | Medium |
| Shamir secret sharing | Algorithm | Very visual (polynomial through points), in some syllabi [S] | LOW | Medium |
| PKI, certificates, TLS handshake | Protocol walkthrough | Shows how primitives combine | HIGH | Medium, v2 |
| ML-DSA, SLH-DSA, Lamport signatures | Algorithms | FIPS 204 and 205 signature standards [T] | MEDIUM to HIGH | Medium, v2 |
| Scytale, Beaufort, homophonic, ADFGVX, Bifid, Four-square | Classical ciphers | CrypTool-Online lists Scytale, Beaufort, ADFGVX [F] | LOW to MEDIUM each | Low |
| Blowfish, IDEA, RC5 | Block ciphers | Older courses | MEDIUM each | Low |
| Rabin, Paillier, Merkle trees, commitments, zero knowledge, BB84, Kerberos | Mixed | Course dependent | Varies | Low, v2 |

## Feature Dependencies

```
Trace format (state, highlights, provenance, hideable values, pseudocode line)
    └──> Step player
             ├──> Synced pseudocode, keyboard control
             ├──> Predict the next step
             ├──> Linked highlighting        (needs provenance in the trace)
             ├──> Avalanche view             (needs two traces and a diff)
             └──> Export of worked solutions

Crypto engines (pure TypeScript, component overrides allowed)
    ├──> Break it yourself
    ├──> Block ciphers ──> Modes ──> Padding oracle, ECB and nonce reuse demos
    ├──> Hashes ──> HMAC, length extension, signatures
    ├──> BigInt modular maths ──> DH, RSA, ElGamal ──> RSA and DSA signatures
    ├──> Curve arithmetic ──> ECC ──> ECDSA
    ├──> GF(2^8) ──> AES          GF(2^128) ──> GCM
    └──> Toy LWE ──> ML-KEM walkthrough

N-gram statistics library
    └──> Analysis lab
             ├──> Classical page graphs ──> Classical solvers
             ├──> Which cipher is this?
             └──> Challenge mode

Worker attack runner (progress, cancel, seeded randomness)
    └──> Hill climbing, Enigma search, rho, BSGS, birthday, MITM, RC4 bias

URL state serialisation ──> Shareable links ──> Challenge links, guided paths

Attack record schema (needs, exploits, result, complexity, label, category)
    └──> Attack map ──> Attack index

Component-based pages ──> Side-by-side comparison
```

### Dependency Notes

- **Design the trace format for later features now.** Provenance (linked highlighting), hideable values (predict the next step) and two-trace diffing (avalanche) are expensive to retrofit across about 35 algorithms. Vigenère and AES should both exercise all three.
- **Engines need override hooks from the start.** Break it yourself depends on swapping or removing components and changing round counts. Reduced-round attacks need the same hook.
- **Attacks do not all fit the step player.** Search attacks produce a stream of candidates and scores, not a fixed step list. Plan a second view type (ranking table and progress chart) beside the player. Vigenère will not fully test this unless its page includes a search, so include hill climbing early.
- **Two-time pad, CTR nonce reuse and ChaCha nonce reuse are one component.** So are BSGS and rho across DH, ElGamal and ECC.
- **Attack labels need definitions before content is written.** The four labels mix scale (toy) with cause (misuse). PROJECT.md also lists four failure categories (algorithm, parameters, misuse, implementation). Recommendation: store category and feasibility as two separate fields.
- **Security status needs a quantum marker.** RSA, DH and ECC are secure today but NIST plans to deprecate quantum-vulnerable public-key algorithms after 2030 and disallow them after 2035 (IR 8547) [S].

## MVP Definition

PROJECT.md puts all 10 groups in v1, delivered in stages. The split below is about order, not cutting scope.

### Stage 1: prove the template

- [ ] Trace format, step player, pseudocode sync
- [ ] Page template with four sections and the attack record schema
- [ ] N-gram statistics library and basic analysis lab
- [ ] Worker attack runner
- [ ] Vigenère and AES pages, including one search-style attack and one reduced-round or misuse attack
- [ ] URL state, light theme

### Stage 2: fill the catalogue by shared dependency

- [ ] Classical groups (reuse statistics and solvers)
- [ ] Block, then modes (modes need AES, cheap and high impact)
- [ ] Stream and hashes
- [ ] Public key, then signatures, then post-quantum
- [ ] Attack index, once enough attack records exist

### Stage 3: learning layer

- [ ] Predict the next step, break it yourself (hooks already in place)
- [ ] Challenge mode, cipher identifier, comparison, cost slider
- [ ] Guided paths, glossary, export

### Future Consideration (v2+)

- [ ] Items from the missing list that are not pulled into v1
- [ ] Protocol walkthroughs (TLS, PKI)

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Trace format and player | HIGH | HIGH | P1 |
| Classical analysis and solvers | HIGH | MEDIUM | P1 |
| Full-strength misuse demos | HIGH | MEDIUM | P1 |
| Attack map and labels | HIGH | LOW | P1 |
| Shareable links | MEDIUM | MEDIUM | P1 |
| Real MD5 and SHA-1 collision pairs | HIGH | LOW | P1 |
| Attack index | MEDIUM | LOW | P2 |
| Linked highlighting on all algorithms | MEDIUM | HIGH | P2 |
| Break it yourself | HIGH | HIGH | P2 |
| Predict the next step, challenge mode | MEDIUM | MEDIUM | P2 |
| Differential and linear cryptanalysis | MEDIUM | HIGH | P2 |
| Enigma Bombe | MEDIUM | HIGH | P2 |
| Cipher identifier, glossary, export, guided paths | LOW to MEDIUM | LOW to MEDIUM | P3 |
| GCM forgery, lattice attacks on biased nonces | LOW | HIGH | P3 |

P1 means needed for the first release stage that contains the relevant algorithm. All items remain v1 candidates per PROJECT.md except those in the missing list.

## Competitor Feature Analysis

| Tool | What it does well | Gap relative to this project | Our approach |
|------|-------------------|------------------------------|--------------|
| CrypTool-Online | Legacy portal lists 47 apps: 26 ciphers, 7 cryptanalysis apps including n-gram, autocorrelation and Vigenère analysis, plus AES animation and step-by-step Enigma [F]. The newer portal shows a smaller set, including LFSR and Kyber apps [F] | Separate apps with differing interfaces, encryption and breaking largely apart | One template, leak and break on the same page |
| CrypTool 2 | Visual programming, over 200 templates, Enigma, padding oracle and differential cryptanalysis components, internal-step visualisation [F] | Windows desktop install, steep to learn | Zero install, curated paths |
| dCode | Very broad. Deep n-gram options and CSV export. Neural cipher identifier [F] | Tool pages give results more than mechanism. Frequency page itself describes no chart [F] | Visual, explained search |
| CyberChef | Recipes, stepping, auto bake, deep links, client side [F]. Includes Enigma, Bombe, frequency distribution, entropy, IoC [F] | Data transformation tool, no teaching of internals | Borrow URL state and live update. Do not build a recipe engine |
| CryptoHack | Free puzzles on breaking flawed modern crypto. Five courses and 14 challenge categories. Mostly Python scripting [F] | Assumes you write code, little visualisation | Prepare learners for it: visual understanding and no-code challenges |
| sha256algorithm.com, AES animations, Enigma emulators, curves.xargs.org | Excellent depth on one algorithm ([F] for the first, [S] for the rest) | No breaking, no consistency across algorithms | Match their step clarity, add leak and break |
| cryptii, quipqiup, Boxentriq | Conversion with many Enigma models [S], cryptogram solving [S], n-gram analysis with IoC [F] | Single-purpose | Covered by the analysis lab and solvers |

## Gaps and Open Questions

- Playfair ciphertext-only length and annealing settings are unverified. Spike before promising it.
- DES, 6-round DES differential, ECC rho and GCM root finding were not benchmarked.
- dCode's Vigenère solver page could not be reached, so its auto-solve behaviour is not described here.
- shattered.io could not be reached. Obtain the colliding files and check their reuse terms during the hashes phase.
- Course coverage rankings for missing items rest on a small syllabus sample.
- Research digests were not written to the GSD research cache, because this task permits only one output file.

## Sources

Fetched directly:
- https://www.cryptool.org/en/cto/ and https://legacy.cryptool.org/en/cto/
- https://legacy.cryptool.org/en/cto/aes-step-by-step
- https://www.cryptool.org/en/ct2/
- https://www.dcode.fr/frequency-analysis and https://www.dcode.fr/cipher-identifier
- https://github.com/gchq/CyberChef
- https://raw.githubusercontent.com/gchq/CyberChef/master/src/core/config/Categories.json
- https://cryptohack.org/challenges/, https://cryptohack.org/courses/, https://cryptohack.org/faq/
- https://sha256algorithm.com/
- https://www.boxentriq.com/code-breaking/frequency-analysis
- https://www.engr.mun.ca/~howard/PAPERS/ldc_tutorial.pdf (Heys tutorial)

Search results only (LOW):
- https://github.com/cryptii/cryptii
- https://github.com/systemslibrarian/crypto-lab-padding-oracle
- https://curves.xargs.org/
- https://www.cs.rochester.edu/u/brown/Crypto/studprojs/Enigma.html and https://cryptocellar.org/bgac/hillclimb-enigma.pdf
- https://eprint.iacr.org/2020/014.pdf (SHA-1 chosen-prefix collision)
- https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.186-5.pdf
- https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-131Ar3.ipd.pdf
- https://nvlpubs.nist.gov/nistpubs/ir/2026/NIST.IR.8547.pdf
- https://crypto.stanford.edu/~dabo/courses/OnlineCrypto/ and https://www.cl.cam.ac.uk/teaching/1920/Crypto/

---
*Feature research for: cryptography visualisation and cryptanalysis education*
*Researched: 2026-12-22*
