# Roadmap: Crypts

## Overview

The first two phases build one complete page each, Vigenère and then AES. They are very different, so together they test the page template, step player and attack tools. The shared trace format is frozen at the end of Phase 2, after trials with SHA-256, ECC, RC4 and a streaming attack. The other algorithm families then follow as complete, usable pages. The last phase adds practice and navigation features and checks quality across the whole site. Every phase ends with a site that can be deployed, with unfinished algorithms shown as planned.

**Order and parallel work:**
- Phase 1, then Phase 2, must finish first.
- Phases 3, 5, 6, 8 and 9 depend only on Phase 2, so they can run in parallel.
- Phase 4 follows 3, Phase 7 follows 5, and Phase 10 follows both 8 and 9. These three can also run in parallel.
- Phase 11 comes last.
- Working in numeric order also satisfies every dependency.

**Why 11 phases:** modes need AES and the two-time pad tool from the stream phase. RSA padding and signatures need both hashes and public-key maths. The final checks need every page to exist.

## Rules for Every Phase

- **Complete pages only.** An algorithm requirement is done when its page meets the Definition of a Complete Page in REQUIREMENTS.md. Until then the page stays marked as planned.
- **Quality from the start.** Keyboard use, contrast in both themes, reduced motion, phone readability and the no-third-party rule (QUAL-01 to QUAL-04) apply to every page from Phase 1, with automated checks where possible. Phase 11 verifies them across the site.
- **Learning hooks from the start.** Traces carry stable step ids, input-to-output links, prediction questions, component variants, seeded randomness and shareable state from the first page, even where the finished feature comes later.
- **Honest attacks.** Every attack records its cause and feasibility separately. Every toy or reduced demo shows what it stands in for.
- **One implementation per algorithm.** The code that passes the test vectors is the code that drives the visuals.
- **Shared visuals.** The first phase that needs a new visual type builds it for everyone. Before running phases in parallel, agree which phase owns each new type.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): planned milestone work
- Decimal phases (2.1, 2.2): urgent insertions (marked with INSERTED)

- [x] **Phase 1: Live Site and First Cipher** - Public site with a complete Vigenère page, from mechanism to break (completed 2026-12-23)
- [ ] **Phase 2: AES and Trace Format Freeze** - Complete AES page, shareable links, and a trace format proven on unlike algorithms
- [ ] **Phase 3: Monoalphabetic Ciphers and Analysis Lab** - Caesar, Atbash, affine, substitution, the text analysis lab and the attack index
- [ ] **Phase 4: Remaining Classical Ciphers** - Autokey, Enigma, Playfair, Hill, rail fence, columnar and cipher identification
- [ ] **Phase 5: Stream Ciphers** - One-time pad, LFSR, RC4 and ChaCha20
- [ ] **Phase 6: Block Ciphers** - Feistel, toy substitution-permutation cipher, DES, 3DES, weakened components and brute-force cost
- [ ] **Phase 7: Modes of Operation** - ECB, CBC, CTR, GCM and side-by-side comparison
- [ ] **Phase 8: Hashes, MACs and Passwords** - Hash constructions, MD5, SHA-1, SHA-256, SHA-3, HMAC and password hashing
- [ ] **Phase 9: Public-Key Cryptography** - Diffie-Hellman, primality testing, RSA, ElGamal and elliptic curves
- [ ] **Phase 10: Padding, Signatures and Post-Quantum** - RSA padding, RSA, DSA and ECDSA signatures, toy LWE and ML-KEM
- [ ] **Phase 11: Learning Features and Release** - Prediction, challenges, guided paths, search, glossary, export and site-wide quality checks

## Phase Details

### Phase 1: Live Site and First Cipher
**Goal:** As a learner, I want to work through Vigenère on a public site, so that I can explain why a repeating key fails.
**Mode:** mvp
**Depends on**: Nothing
**Requirements**: SITE-01, SITE-05, SITE-07, PAGE-01, PAGE-02, PAGE-03, PAGE-04, PAGE-06, PAGE-07, PAGE-08, PLAY-01, PLAY-02, PLAY-03, ATTK-01, ATTK-02, ATTK-04, ATTK-05, ATTK-06, POLY-01
**Success Criteria** (what must be TRUE):
  1. User can open the site at a public address, browse all 42 pages by family and security status with unfinished ones marked as planned, open the Vigenère page directly from its own URL, and switch between light and dark themes.
  2. User can move between the four sections, read the formula, key details and dated security status, edit the text and key with live updates, reset to the example, and see why an invalid key is rejected. A notice says the code is for teaching only.
  3. User can play, pause, step both ways, scrub and change speed for encryption and decryption, by mouse or keyboard. The pseudocode line, worked formula and explanation stay in sync, and each data role has a colour and a non-colour cue.
  4. User can see Kasiski distances, index of coincidence by key length and per-column histograms for the current ciphertext, with a statement of what they can and cannot show and a short expandable note on index of coincidence.
  5. User can read the attack map, run a live key recovery and a known-plaintext attack, watch progress, cancel, and compare ranked keys with a reliability estimate. A too-short example fails and explains why.
**Plans**: 12/12 plans complete, in six waves

Plans:
**Wave 1**
- [x] 01-01-PLAN.md: Walking skeleton and toolchain (tracer; install, engine key rules, test and lint setup). Wave 1

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md: Trace contract and Vigenère trace, one step per character with the lines each step ran. Wave 2
- [x] 01-03-PLAN.md: Catalogue of 42 entries, colour tokens and contrast, theme, home, planned and not-found pages. Wave 2
- [x] 01-04-PLAN.md: Analysis library (index of coincidence, Kasiski, columns, candidate lengths) and example texts. Wave 2
- [x] 01-05-PLAN.md: Attack harness, protocol, module worker and attack hook. Wave 2

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-06-PLAN.md: Vigenère attacks (ciphertext only, known plaintext, brute force up to five letters) and reliability bands. Wave 3
- [x] 01-07-PLAN.md: Step player: reducer, store, transport, tape, pseudocode with ran marks, worked step. Wave 3
- [x] 01-08-PLAN.md: Leak components: Kasiski table, index of coincidence chart, column histograms. Wave 3
- [x] 01-10-PLAN.md: Page frame: header with teaching notice, sticky section navigation, input panel and input rules. Wave 3

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-09-PLAN.md: Attack components: attack map, reliability hint, ranked table, known plaintext view, runner. Wave 4

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01-11-PLAN.md: Vigenère page assembly: player layout, tabula recta and shift views, manifest, registry, cipher route. Wave 5

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 01-12-PLAN.md: Post-build CSP and flattening, smoke test, Pages workflow, and the end-to-end suite. Wave 6

**UI hint**: yes
**Notes**: Verify the toolchain in the first scaffold (TypeScript 7 with Oxlint and React Router, colour token script, content security policy on the built site). The trace format stays provisional here.

### Phase 2: AES and Trace Format Freeze
**Goal:** As a learner, I want to follow AES round by round and attack a reduced version, so that I can explain what each operation contributes.
**Mode:** mvp
**Depends on**: Phase 1
**Requirements**: BLCK-05, PAGE-05, PLAY-04, PLAY-05, PLAY-06, ATTK-03, SITE-04
**Success Criteria** (what must be TRUE):
  1. User can step through AES encryption, decryption and the key schedule, entering and viewing data as text, hex, binary or Base64, with results that match the published test vectors.
  2. User can jump by round or block, hover or focus an output byte to see which inputs affected it, and flip one input bit to compare how the change spreads by round.
  3. User can run the reduced-round square attack with its demo parameters shown beside real AES, and can read a side-channel overview that is clearly separate from breaks of the algorithm.
  4. User can share a link from the Vigenère or AES page that restores the exact input, settings and step, without that data being sent to the server.
  5. Throwaway trials of SHA-256, ECC, RC4 and a streaming attack all work with the shared trace format, step player and attack runner, and long traces stay responsive. Only then is the format frozen.
**Plans**: 27/27 plans executed in 10 waves
Plans:
- [x] 02-01-PLAN.md - Wave 1: tracer, FIPS 197 Appendix B encrypted on the AES page (tracer first)
- [x] 02-02-PLAN.md - Wave 1: share link codec, with fflate 0.8.4 and valibot 1.6.0 (approved 2026-12-23)
- [x] 02-03-PLAN.md - Wave 1: Phase 1 carry-overs (section navigation test, reliability wording, worker preload)
- [x] 02-04-PLAN.md - Wave 1: text, hex, binary and Base64 codec and the 16-byte block fit
- [x] 02-05-PLAN.md - Wave 1: trace envelope gains words and bits panes, from-reference check, segment helpers
- [x] 02-06-PLAN.md - Wave 2: complete AES engine (decrypt, AES-192, AES-256) with vector and node:crypto tests
- [x] 02-07-PLAN.md - Wave 2: four trace-format trials (SHA-256, RC4, ECC, streaming), outside the shipped site
- [x] 02-08-PLAN.md - Wave 2: shared roving grid hook, StateGrid, Vigenere tabula recta migration
- [x] 02-09-PLAN.md - Wave 2: input shell and ranked table moved to shared folders with wording passed in
- [x] 02-10-PLAN.md - Wave 2: fragment hook and Copy link control
- [x] 02-11-PLAN.md - Wave 3: complete AES trace (both directions, byte steps, composed links, key schedule trace)
- [x] 02-12-PLAN.md - Wave 3: AES input panel with per-field formats, filler, key size rules, source line and examples C.1, C.2 and C.3
- [x] 02-13-PLAN.md - Wave 3: flip one bit avalanche view
- [x] 02-14-PLAN.md - Wave 3: What it leaks section with computed statistic, limits and the sample status line
- [x] 02-15-PLAN.md - Wave 4: 4-round square attack in the worker with 513 chosen plaintexts and candidate counts
- [x] 02-16-PLAN.md - Wave 4: round strip with segment jumps and decrypt order, words view, player selector
- [x] 02-17-PLAN.md - Wave 4: operation names, explanations and formulas, round operation list, pictures, S-box collapsible, field and round structure notes, shared icon and role additions
- [x] 02-18-PLAN.md - Wave 6: dependency card, trace back control, Show each byte toggle
- [x] 02-19-PLAN.md - Wave 5: How it breaks content (attack map, live runner with candidate grid, sums, demo box, simulated side channel)
- [x] 02-20-PLAN.md - Wave 6: AES page part 1: header, Overview with formulas and facts, input panel, cipher player header and explanation, decrypt listing, manifest
- [x] 02-21-PLAN.md - Wave 9: share link wiring on AES and Vigenere pages, bad-link banners, privacy e2e check
- [x] 02-22-PLAN.md - Wave 6: trace format freeze after all gates pass (version 1, written contract; curve pane only on an ECC pass)
- [x] 02-23-PLAN.md - Wave 10: public AES route, end-to-end and 320 pixel checks, mount audit check, end-of-phase manual list
- [x] 02-24-PLAN.md - Wave 5: key schedule trace with arithmetic panes and round key segments, key schedule player
- [x] 02-25-PLAN.md - Wave 7: How it works mounts: cipher visuals, key schedule, flip one bit panel
- [x] 02-26-PLAN.md - Wave 5: state grid cues, before and after pair, AddRoundKey three-grid layout and bit picture
- [x] 02-27-PLAN.md - Wave 8: What it leaks and How it breaks mounts, type-size correction to four sizes
**UI hint**: yes
**Notes**: No other algorithm family starts before criterion 5 passes. Record the effort per page so the later phases can be re-estimated.

### Phase 3: Monoalphabetic Ciphers and Analysis Lab
**Goal:** As a learner, I want to analyse text and break monoalphabetic ciphers, so that I can explain how letter statistics reveal a key.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: MONO-01, MONO-02, MONO-03, MONO-04, ANLZ-01, ANLZ-02, ANLZ-03, ANLZ-04, ANLZ-05, ANLZ-06, SITE-03
**Success Criteria** (what must be TRUE):
  1. User can paste any text into the lab and see letter frequencies against English, a 26x26 digram heatmap with exact counts on hover and focus, and the most common digrams and trigrams.
  2. User can see index of coincidence and entropy beside English and random reference values, repeated sequences with Kasiski distances and factors, autocorrelation, and index of coincidence by candidate key length.
  3. User can turn the Caesar shift wheel, slide the frequency overlay, see all 26 shifts ranked by chi-squared, and see Atbash explained as a keyless special case of affine.
  4. User can break affine by trying all 312 keys or solving from two known letter pairs, and can watch hill climbing with restarts recover a substitution key with a live score curve.
  5. User can start from an attack in the attack index and see which algorithms it affects. New algorithm pages appear there automatically.
**Plans**: 32/32 plans executed
Plans:
**Wave 1**
- [x] 03-01-PLAN.md: Shared slots: InputPanel key and actions, RankedTable props, lock icon (wave 1)
- [x] 03-02-PLAN.md: n-gram data generators, quadgram table, English reference, digram and trigram counting (wave 1)
- [x] 03-03-PLAN.md: Share payload widened to four algorithms, cipher page map, lab hand-off validator, Atbash key value (wave 1)
- [x] 03-04-PLAN.md: Leak charts moved to shared UI with wording props, LetterBars (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 03-05-PLAN.md: Caesar tracer: engine, trace, shift wheel, page frame (wave 2)
- [x] 03-06-PLAN.md: Attack rows get technique ids and public anchors, Vigenere and AES hash readers (wave 2)
- [x] 03-17-PLAN.md: Lab engine model: counts, IoC, entropy, autocorrelation, key length, repeats, tie order (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 03-07-PLAN.md: Affine engine, trace, example, mapping lines with collisions, typed refusal of non-integer keys (wave 3)
- [x] 03-08-PLAN.md: Caesar break: sliding frequency comparison, 26-shift chi-squared ranking with timing check, attack rows (wave 3)
- [x] 03-18-PLAN.md: Lab route, pre-render, router-state hand-off, working example default, limit and clear rules (wave 3)
- [x] 03-21-PLAN.md: Substitution tracer: key check, cipher, 26-letter key entry, frequency leak (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 03-09-PLAN.md: Caesar measured success rates from a committed script, shared corpus helper, reliability lookup, note (wave 4)
- [x] 03-12-PLAN.md: Affine 312 key list and two-pair solver with brute-force property test (wave 4)
- [x] 03-19-PLAN.md: Lab sections: heatmap, measures, repeats, autocorrelation, text alternatives, timing check (wave 4)
- [x] 03-22-PLAN.md: Hand board with locks, conflicts and hints (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 03-10-PLAN.md: Caesar seeded practice text, break source, hidden key rules (wave 5)
- [x] 03-13-PLAN.md: Affine page: mapping picture, invalid multiplier, 312-key search in the attack worker, solve panel (wave 5)
- [x] 03-23-PLAN.md: Hill climb engine: locks, restart bounds, ties, length cap (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 03-11-PLAN.md: Caesar completion: Copy link, catalogue flag, test expectations (wave 6)
- [x] 03-14-PLAN.md: Affine leak, attack rows, seeded practice text (wave 6)
- [x] 03-24-PLAN.md: Search worker, quadgram loader, Run and Stop, preload and error states (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 03-15-PLAN.md: Affine measured rates from the corpus helper, note, Copy link, catalogue flag (wave 7)
- [x] 03-25-PLAN.md: Score curve, ranked restarts, results, substitution attack rows (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 03-16-PLAN.md: Atbash as affine 25 and 25: engine, short page, rows, Copy link, catalogue flag (wave 8)
- [x] 03-26-PLAN.md: Substitution measured success rates from the corpus helper, restart study, note (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 03-20-PLAN.md: Open in the lab on Caesar, affine, Atbash and Vigenere (wave 9)
- [x] 03-27-PLAN.md: Too-short example run in the search worker, tested first, with comparison block (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 03-28-PLAN.md: Replay of the best restart, one accepted swap per step (wave 10)

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 03-29-PLAN.md: Substitution completion, catalogue flag, shared wrong-cipher banner (wave 11)

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 03-30-PLAN.md: Header and home links, phone second row, computed open count (wave 12)

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 03-31-PLAN.md: Attack index derived from attack maps, filters, route and alias (wave 13)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 03-32-PLAN.md: Final verification: e2e, aliases, lab buttons, privacy, trial, phase gate, human-check list (wave 14)

**Cross-cutting constraints:** <!-- gsd:generated -->
- The page is not public until the phase merges. The site deploys only from master, and this branch merges once after the whole phase, so the page and its links reach the live site only at that merge.

**UI hint**: yes
**Notes**: Confirm the source and licence of the n-gram data used for scoring.

### Phase 4: Remaining Classical Ciphers
**Goal:** As a learner, I want to break stronger classical ciphers and identify unknown ones, so that I can explain which statistics each design leaves behind.
**Mode:** mvp
**Depends on**: Phase 3
**Requirements**: POLY-02, POLY-03, TRAN-01, TRAN-02, TRAN-03, TRAN-04, LERN-04
**Success Criteria** (what must be TRUE):
  1. User can see Kasiski analysis fail on Autokey and then run attacks that do work.
  2. User can follow Enigma's rotor wiring and double stepping, use the fact that no letter maps to itself to rule out crib positions, and run a staged ciphertext-only search with its limits stated.
  3. User can encrypt with Playfair and Hill, attack Playfair using digram statistics with the text length needed stated, and solve a Hill key from known plaintext.
  4. User can see that rail fence and columnar transposition leave letter frequencies unchanged, then recover the text by trying rail counts and by anagramming columns with digram scores.
  5. User can paste ciphertext and see which classical cipher family it most resembles, with the statistical reasons.
**Plans:** 51/51 plans executed in 10 waves

Plans:
- [x] 04-01-PLAN.md: Autokey engine, tracer, share codec and cipher page entries (wave 1)
- [x] 04-02-PLAN.md: StateGrid default and AES regression (wave 1)
- [x] 04-03-PLAN.md: Hill engine (wave 1)
- [x] 04-04-PLAN.md: Rail fence and columnar engines (wave 1)
- [x] 04-05-PLAN.md: Playfair engine (wave 1)
- [x] 04-06-PLAN.md: Enigma core engine (wave 1)
- [x] 04-07-PLAN.md: Identification statistics and ranking (wave 1)
- [x] 04-08-PLAN.md: Autokey foundation (wave 2)
- [x] 04-09-PLAN.md: Autokey attacks (wave 2)
- [x] 04-10-PLAN.md: Playfair foundation (wave 2)
- [x] 04-11-PLAN.md: Playfair search and budget job (wave 2)
- [x] 04-12-PLAN.md: Hill foundation and attacks (wave 2)
- [x] 04-13-PLAN.md: Rail fence foundation and ranking (wave 2)
- [x] 04-14-PLAN.md: Columnar foundation (wave 2)
- [x] 04-15-PLAN.md: Columnar search (wave 3)
- [x] 04-16-PLAN.md: Enigma staged search and crib dragging (wave 2)
- [x] 04-17-PLAN.md: Enigma foundation (wave 2)
- [x] 04-18-PLAN.md: Autokey measurement (wave 3)
- [x] 04-19-PLAN.md: Playfair budget measurement (wave 3)
- [x] 04-20-PLAN.md: Enigma measurement and check values (wave 3)
- [x] 04-21-PLAN.md: Rail fence measurement (wave 4)
- [x] 04-22-PLAN.md: Columnar measurement (wave 4)
- [x] 04-23-PLAN.md: Identification measurement and tie rule (wave 4)
- [x] 04-24-PLAN.md: Browser timing harness and timing files (wave 5)
- [x] 04-25-PLAN.md: Lab digram, letter and measure views (wave 2)
- [x] 04-26-PLAN.md: Autokey visuals and Kasiski leak (wave 3)
- [x] 04-27-PLAN.md: Autokey breaks (wave 4)
- [x] 04-28-PLAN.md: Hill visuals (wave 3)
- [x] 04-29-PLAN.md: Hill breaks (wave 3)
- [x] 04-30-PLAN.md: Rail fence visuals (wave 3)
- [x] 04-31-PLAN.md: Rail fence breaks (wave 6)
- [x] 04-32-PLAN.md: Columnar visuals and column board (wave 3)
- [x] 04-33-PLAN.md: Columnar search panel (wave 6)
- [x] 04-34-PLAN.md: Playfair visuals (wave 3)
- [x] 04-35-PLAN.md: Playfair breaks (wave 6)
- [x] 04-36-PLAN.md: Enigma visuals (wave 4)
- [x] 04-37-PLAN.md: Enigma crib strip and marks (wave 3)
- [x] 04-38-PLAN.md: Enigma staged search panel (wave 6)
- [x] 04-39-PLAN.md: Autokey page (wave 6)
- [x] 04-40-PLAN.md: Hill page (wave 6)
- [x] 04-41-PLAN.md: Playfair page (wave 7)
- [x] 04-42-PLAN.md: Enigma page and published-vector check (wave 7)
- [x] 04-43-PLAN.md: Rail fence page (wave 7)
- [x] 04-44-PLAN.md: Columnar transposition page (wave 7)
- [x] 04-45-PLAN.md: Which cipher is this? lab section (wave 6)
- [x] 04-46-PLAN.md: Publish 1: Autokey and Hill (wave 7)
- [x] 04-47-PLAN.md: Publish 2: Playfair and Enigma (wave 8)
- [x] 04-48-PLAN.md: Publish 3: Rail fence and columnar (wave 9)
- [x] 04-49-PLAN.md: Lab join and section nav (wave 7)
- [x] 04-50-PLAN.md: Final verification and human UAT (wave 10)
- [x] 04-51-PLAN.md: Shared search component moves (wave 1)

**UI hint**: yes
**Notes**: Needs research on the text length for a Playfair attack and on how far an Enigma search can go in a browser. Test both early. State the chosen Playfair and Hill conventions on the page.

### Phase 5: Stream Ciphers
**Goal:** As a learner, I want to generate keystreams and exploit their weaknesses, so that I can explain why random-looking output does not prove security.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: STRM-01, STRM-02, STRM-03, STRM-04
**Success Criteria** (what must be TRUE):
  1. User can see why a correctly used one-time pad reveals nothing but length, then recover two messages from a reused pad by crib dragging and change a message by flipping ciphertext bits.
  2. User can set an LFSR's register and taps, see its period, and recover the register from known keystream with Berlekamp-Massey even though the output looks random.
  3. User can step through RC4's state permutation, measure its second-byte bias live with the sample size stated, and recover a plaintext byte in a broadcast attack.
  4. User can step through ChaCha20's quarter rounds on the 4x4 state, with results that match published vectors, and see nonce reuse lead to the same break as a reused pad.
**Plans**: 6 written, the rest to be planned

Plans:
- [x] 05-01-PLAN.md: Reused-pad logic: XOR, crib ranking, locks and bit flips (wave 1)
- [x] 05-02-PLAN.md: Crib workbench component (wave 2)
- [x] 05-03-PLAN.md: Picture demo and bit flipping (wave 2)
- [x] 05-04-PLAN.md: One-time pad page (wave 3)
- [x] 05-05-PLAN.md: ChaCha20 page (wave 4)
- [x] 05-06-PLAN.md: RC4 page (wave 5)

Still to plan: LFSR. RC4 needs its sample size measured first (D-25).

**UI hint**: yes
**Notes**: Build the reused-pad tool as a shared component, since the modes phase uses it for CTR. Measure how many samples RC4 bias needs in a browser.

### Phase 6: Block Ciphers
**Goal:** As a learner, I want to take block ciphers apart and weaken them, so that I can explain what rounds, S-boxes and key size protect against.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: BLCK-01, BLCK-02, BLCK-03, BLCK-04, LERN-02, LERN-05
**Success Criteria** (what must be TRUE):
  1. User can step through a Feistel network and DES in both directions and see decryption reuse the same rounds with reversed keys, with DES results that match published vectors.
  2. User can inspect the toy cipher's S-box difference and linear approximation tables, then run live differential and linear attacks that recover key bits.
  3. User can try DES weak keys and a reduced-key brute force, run a meet-in-the-middle attack on toy double encryption, and see a small-block collision beside the real Sweet32 figures for 3DES.
  4. User can remove or weaken a component, such as AES ShiftRows or a toy cipher S-box, and see which property or attack result changes.
  5. User can change key size and attacker speed and see the brute-force time, including for 56-bit DES.
**Plans**: TBD
**UI hint**: yes
**Notes**: DES bit order is easy to get wrong, so test intermediate states. Measure differential and linear attack sizes in a browser. Later phases add their own weakened components where they teach something.

### Phase 7: Modes of Operation
**Goal:** As a learner, I want to compare block cipher modes and exploit their misuse, so that I can explain how a secure cipher can still leak.
**Mode:** mvp
**Depends on**: Phase 2, Phase 5
**Requirements**: MODE-01, MODE-02, MODE-03, MODE-04, LERN-06
**Success Criteria** (what must be TRUE):
  1. User can encrypt an image with ECB and still see its outline, spot repeated blocks, rearrange blocks to forge a message, and decrypt a secret one byte at a time.
  2. User can step through CBC chaining, change plaintext by flipping ciphertext bits, run a padding oracle attack that reveals each byte, and exploit a predictable IV.
  3. User can see how CTR generates a keystream, recover plaintext when a nonce is reused, and flip plaintext bits without detection.
  4. User can see GCM reject altered ciphertext, then see how a reused nonce exposes the authentication key and allows a forgery, with the demo's limits stated.
  5. User can compare two algorithms or modes side by side on the same input, such as ECB against CBC.
**Plans**: TBD
**UI hint**: yes
**Notes**: Padding and decryption oracles are simulated inside the page. Needs research on GCM forgery beyond the one-block case.

### Phase 8: Hashes, MACs and Passwords
**Goal:** As a learner, I want to trace hash functions and attack how they are used, so that I can explain which guarantee fails in each attack.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: HASH-01, HASH-02, HASH-03, HASH-04, HASH-05, HASH-06, HASH-07
**Success Criteria** (what must be TRUE):
  1. User can compare Merkle-Damgård with the sponge construction and see length extension succeed on MD5, SHA-1 and SHA-256 but fail on SHA-3.
  2. User can step through MD5 and SHA-1, and confirm for each that a real precomputed pair of different inputs gives the same digest.
  3. User can step through SHA-256 and SHA-3 with results that match published vectors, and find a birthday collision live on truncated SHA-256 output.
  4. User can forge a tag on a simple keyed hash, see HMAC's nested structure prevent it, and see how a naive comparison leaks timing.
  5. User can build a rainbow table, use it on unsalted hashes the page generates, see salting defeat it, and compare the cost of PBKDF2 with a memory-hard function.
**Plans**: TBD
**UI hint**: yes
**Notes**: Obtain the MD5 and SHA-1 collision pairs early and check their reuse terms. HMAC comes before password hashing because PBKDF2 uses it.

### Phase 9: Public-Key Cryptography
**Goal:** As a learner, I want to build public-key systems with small numbers and break them, so that I can explain which hard problem protects each one.
**Mode:** mvp
**Depends on**: Phase 2
**Requirements**: PUBK-01, PUBK-02, PUBK-03, PUBK-05, PUBK-06
**Success Criteria** (what must be TRUE):
  1. User can run a Diffie-Hellman exchange, intercept it as a man in the middle, and recover a secret in a small group with baby-step giant-step.
  2. User can run Miller-Rabin, see witnesses and false positives by round, and follow how RSA primes are found.
  3. User can generate RSA keys, encrypt and decrypt, and break weak setups by factoring, small exponent, shared primes, Wiener's attack and common modulus.
  4. User can encrypt with ElGamal, alter a ciphertext predictably, and recover a message when an ephemeral key is reused.
  5. User can add points on a curve over real numbers and finite fields, step through scalar multiplication, solve a small curve with Pollard's rho, and see why invalid parameters are unsafe.
**Plans**: TBD
**UI hint**: yes
**Notes**: Primality testing comes before RSA key generation. Share the discrete log tools across Diffie-Hellman, ElGamal and curves. Set demo sizes by measurement, allowing for slower student laptops.

### Phase 10: Padding, Signatures and Post-Quantum
**Goal:** As a learner, I want to attack padding, signatures and toy lattices, so that I can explain what public-key systems need to stay secure.
**Mode:** mvp
**Depends on**: Phase 8, Phase 9
**Requirements**: PUBK-04, SIGN-01, SIGN-02, SIGN-03, PQC-01, PQC-02
**Success Criteria** (what must be TRUE):
  1. User can see why textbook RSA is unsafe, step through OAEP, PSS and PKCS#1 v1.5 padding, and recover a message with a Bleichenbacher oracle inside the page.
  2. User can sign and verify with RSA, and forge a textbook RSA signature that proper padding would prevent.
  3. User can sign and verify with DSA and ECDSA, and recover the private key from two signatures that reuse a nonce. DSA is marked as legacy.
  4. User can solve toy LWE without noise, add noise in a 2D lattice, and see recovery become harder and decryption eventually fail.
  5. User can follow ML-KEM key generation, encapsulation and decapsulation with real sizes, and see why it replaces RSA and elliptic curve key exchange.
**Plans**: TBD
**UI hint**: yes
**Notes**: Post-quantum sits here because ML-KEM uses SHA-3 and is compared with RSA and elliptic curves. Needs research on how deep the ML-KEM walkthrough should go. Recheck standards status and dates.

### Phase 11: Learning Features and Release
**Goal:** As a learner, I want to practise along a guided path on any page or device, so that I can check that I really understand each break.
**Mode:** mvp
**Depends on**: Phase 3, Phase 4, Phase 5, Phase 6, Phase 7, Phase 8, Phase 9, Phase 10
**Requirements**: LERN-01, LERN-03, LERN-07, LERN-08, SITE-02, SITE-06, QUAL-01, QUAL-02, QUAL-03, QUAL-04
**Success Criteria** (what must be TRUE):
  1. User can turn on prediction so the player asks for the next value before revealing it, and can solve challenges with the site's tools and graded hints.
  2. User can follow a guided path in course order, search for any algorithm, attack or term, and open glossary entries linked from the pages.
  3. User can export a worked solution as a document and a diagram as SVG or PNG.
  4. User can operate every page by keyboard, read it in both themes at WCAG 2.2 AA contrast with reduced motion respected, and read it on a phone.
  5. User can use every page without input leaving the browser or any third-party resource loading, and none of the 42 pages is still marked as planned.
**Plans**: TBD
**UI hint**: yes
**Notes**: Build the features first and run the site-wide checks last, so the checks cover the new features too. Recheck dated facts and security statuses before release.

## Progress

**Execution Order:**
Numeric order, with the parallel options listed in the Overview.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Live Site and First Cipher | 12/12 | Complete    | 2026-12-23 |
| 2. AES and Trace Format Freeze | 27/27 | In Progress | - |
| 3. Monoalphabetic Ciphers and Analysis Lab | 32/32 | In Progress | - |
| 4. Remaining Classical Ciphers | 51/51 | In Progress | - |
| 5. Stream Ciphers | 0/TBD | Not started | - |
| 6. Block Ciphers | 0/TBD | Not started | - |
| 7. Modes of Operation | 0/TBD | Not started | - |
| 8. Hashes, MACs and Passwords | 0/TBD | Not started | - |
| 9. Public-Key Cryptography | 0/TBD | Not started | - |
| 10. Padding, Signatures and Post-Quantum | 0/TBD | Not started | - |
| 11. Learning Features and Release | 0/TBD | Not started | - |
