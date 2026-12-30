# Phase 5: Stream Ciphers - Context

**Gathered:** 2026-12-30
**Status:** Ready for planning

<domain>
## Phase Boundary

Four complete pages: one-time pad, LFSR, RC4 and ChaCha20. The phase also builds one shared reused-pad tool, used by the one-time pad and ChaCha20 pages now and by CTR mode in Phase 7. Poly1305, combined LFSRs (Geffe), weak random number generators, and challenges, search and glossary (Phase 11) are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Reused-pad tool
- **D-01:** Recovery is hands-on first. The learner slides a guessed word (a crib) along the two ciphertexts XORed together, sees what the other message would read there, and locks in a good fit. A button then ranks the positions by how English they look. There is no automatic solver
- **D-02:** The tool opens on two hidden messages to break, with new pairs on request. Learners can also enter their own two messages
- **D-03:** A picture demo comes before the text work. Two simple images made for the site are encrypted with the same pad, and combining the results shows both outlines. There is no image upload
- **D-04:** Bit flipping starts with a goal, such as changing PAY 100 to PAY 900 without knowing the pad. After that, learners can flip any ciphertext bit and watch the plaintext change
- **D-05:** The tool is a shared component with its wording passed in, not part of one algorithm's folder. **Reversibility:** costly. Two pages here and CTR mode in Phase 7 depend on it

### LFSR
- **D-06:** The register is a row of bit cells. Clicking a cell flips its starting bit, and clicking below it adds or removes a tap. The matching polynomial updates beside it
- **D-07:** The register can be up to 16 bits and opens at 4 bits
- **D-08:** For registers of up to 5 bits, every state is drawn as a ring with the current one lit, so poor taps visibly give several short loops. Larger registers show the period as a count beside the maximum
- **D-09:** The Berlekamp-Massey break feeds in known keystream bits until the recovered register predicts the rest. The learner can then step through how each wrong prediction corrected the guess. The algebra sits in an expandable note
- **D-10:** The page uses the Fibonacci form only, where the tapped bits are XORed into one new bit, and states its tap numbering. A short note explains the Galois form and why other sources number taps differently

### RC4
- **D-11:** The player opens on a 16-value version of RC4, clearly labelled as a teaching size. A switch shows the real 256-byte state as a 16x16 grid with both pointers and the swap highlighted
- **D-12:** The bias measurement is a chart that grows while it runs. It counts all 256 values of the second keystream byte over random keys and shows the number of keys so far
- **D-13:** Before the chart appears, the learner is asked which value they expect to be most common, or none. The question can be skipped
- **D-14:** The broadcast attack encrypts one hidden message under many random keys, and the most common second ciphertext byte reveals its second plaintext byte. Learners can also use their own message
- **D-15:** Other weaknesses are attack map rows only: the key recovery that broke WEP, and the later-byte biases used against TLS. Each row says what the attack needs. There is no live demo for them

### One-time pad
- **D-16:** Perfect secrecy is shown by letting the learner type any message of the same length and showing the pad that would produce it from the ciphertext on screen. Every guess fits equally well
- **D-17:** The page generates a random pad as long as the message. Learners can type their own, and the page then says that it is no longer a true one-time pad and why

### ChaCha20
- **D-18:** The player opens at one step per quarter round (80 per block), highlighting the four words used. A control expands each into its add, XOR and rotate operations, like "Show each byte" on the AES page. Switching keeps the learner's place
- **D-19:** Nonce reuse has an on and off switch. With reuse, the two keystreams match and the reused-pad tool opens on that pair. With different nonces, the same attack fails

### Shared across the four pages
- **D-20:** Messages on the one-time pad, RC4 and ChaCha20 pages can be up to 256 bytes, which is four ChaCha20 blocks
- **D-21:** The LFSR and ChaCha20 leak sections show the same kind of flat byte chart and link to each other. Each says that the other looks just as flat, that one is broken and the other is not, and so a flat chart proves nothing

### Carried forward from earlier phases
- **D-22:** Learners act before they see the answer. Attacks run in the worker at full speed, and an attack that finishes too fast to watch can be stepped through afterwards. Any success rate shown is measured
- **D-23:** Pages follow the four standard sections, `/ciphers/<slug>` addresses, share links and the attack index. Byte fields accept text, hex, binary or Base64
- **D-24:** The code that passes the published vectors is the code that drives the visuals. For RC4 this means one engine that takes the state size, not a separate copy for the 16-value version

### Process
- **D-25 [informational]:** Research measures how many random keys the RC4 bias chart and the broadcast attack need in a browser, before planning promises a number. Earlier research measured the effect as clear from about 2^16 keys

### Claude's Discretion
- Example messages, keys, hidden message pairs and the built-in images
- How positions are ranked for D-01. Existing scoring covers letters only, so spaces and punctuation in byte text need handling
- Where the bit flipping task appears, and which pages reuse it
- Default taps, the number of keystream bits offered in D-09, and the sample size options for D-12
- Exact wording, spacing, icons, component structure and animation within the design direction in PROJECT.md

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and design
- `.planning/ROADMAP.md`: Phase 5 goal, success criteria, notes and rules for every phase
- `.planning/REQUIREMENTS.md`: STRM-01 to STRM-04 and the definition of a complete page
- `.planning/PROJECT.md`: design direction, colour roles and constraints

### Earlier phases
- `.planning/phases/02-aes-and-trace-format-freeze/02-CONTEXT.md`: byte input, detail switch, share links, trace rules and picture rules (D-01, D-10, D-17, D-18, D-26, D-28, D-36 to D-45)
- `.planning/phases/02-aes-and-trace-format-freeze/02-TRIAL-FINDINGS.md`: what the RC4 trial showed about long traces
- `.planning/phases/02-aes-and-trace-format-freeze/02-UI-SPEC.md`: visual contract for byte pages
- `.planning/phases/03-monoalphabetic-ciphers-and-analysis-lab/03-CONTEXT.md`: hands-on-first attacks, replay and the attack index
- `.planning/phases/04-remaining-classical-ciphers/04-CONTEXT.md`: Enigma crib view (D-03) and skippable guess (D-09)
- `.planning/phases/04-remaining-classical-ciphers/04-UI-SPEC.md`: latest visual contract to extend
- `app/trace/FORMAT.md`: the frozen trace format

### Research
- `.planning/research/PITFALLS.md`: Pitfall on flat charts, the misconception table rows for all four ciphers, and byte order risks
- `.planning/research/FEATURES.md`: section 4, stream cipher visuals, attack feasibility and measured RC4 figures
- `.planning/research/ARCHITECTURE.md`: pane kinds and attack styles (stepped, search, workbench)

### External standards
- RFC 8439: ChaCha20 test vectors, 96-bit nonce and 32-bit counter
- RFC 6229: RC4 keystream test vectors
- RFC 7465: prohibits RC4 in TLS

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/engine/format.ts`: `parseBytes` and `formatBytes` for text, hex, binary and Base64
- `app/engine/rng.ts`: `seededRandom` for repeatable puzzles. Keys and pads use `crypto.getRandomValues`
- `app/ui/views/`: `BitsView`, `WordsView`, `StateGrid` and the tape views, with `useRovingGrid` for keyboard movement
- `app/algorithms/enigma/ui/breaks/CribPanel.tsx` and `CribStrip.tsx`: sliding a crib, as a pattern for the reused-pad tool
- `app/algorithms/aes/ui/ByteToggle.tsx`: the detail switch pattern for D-18
- `app/ui/attacks/BreakSource.tsx`: switching between practice text and the learner's own input
- `app/workers/`: attacks as generators with progress and cancel
- `tests/trials/traces/rc4Trace.ts`: trial RC4 trace, as a reference only

### Established Patterns
- Each algorithm folder has its own manifest, listing, attack map, trace, examples, share and page files. `app/algorithms/registry.ts` finds pages by folder name
- The attack index is derived from attack maps through each row's `technique`
- Engine code imports nothing from the UI, enforced by lint

### Integration Points
- `app/catalogue/catalogue.json` already lists `one-time-pad`, `lfsr`, `rc4` and `chacha20` as unavailable
- `app/share/codec.ts` and `app/share/cipherPages.ts` need an entry for each new page. Links are capped at 2,000 characters
- `app/engine/limits.ts` is the only place for length limits, so D-20 goes there

### Watch for
- The site is now public. `app/trace/FORMAT.md` says that any change to the trace format from release on needs a new version, so do not amend version 1 in place
- The LFSR page opens at 4 bits (D-07), whose output repeats every 15 bits at most and would not give a flat byte chart. The D-21 chart needs a long-period register, with its size stated
- The ring of states (D-08) and the growing chart (D-12) are views outside the trace panes. They should not need a format change

</code_context>

<specifics>
## Specific Ideas

- The LFSR and ChaCha20 pages together should make one point: random-looking output does not prove security
- The PAY 100 to PAY 900 example shows that encryption alone does not protect a message from being changed

</specifics>

<deferred>
## Deferred Ideas

- Live WEP-style RC4 key recovery: offered and not chosen
- Automatic solver for the reused-pad tool: offered and not chosen
- Galois form drawing on the LFSR page: offered and not chosen

</deferred>

---

*Phase: 5-Stream Ciphers*
*Context gathered: 2026-12-30*
