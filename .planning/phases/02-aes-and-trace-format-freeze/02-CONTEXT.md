# Phase 2: AES and Trace Format Freeze - Context

**Gathered:** 2026-12-23
**Status:** Ready for planning

<domain>
## Phase Boundary

A complete AES page built around easy step-by-step visuals, shareable links for the Vigenère and AES pages, and a shared trace format that is frozen only after throwaway trials of SHA-256, ECC, RC4 and a streaming attack pass. Modes of operation (Phase 7), weakened components (LERN-02, Phase 6), prediction (Phase 11) and all other algorithm pages are out of scope.

</domain>

<decisions>
## Implementation Decisions

The user set the direction: step-by-step visuals in an easy format, not a copy of CrypTool. The decisions below were selected automatically (auto mode) and can be changed by the user.

### Step-by-step visuals
- **D-01:** The player opens at one step per operation (SubBytes, ShiftRows, MixColumns, AddRoundKey), about 41 steps for AES-128. A "Show each byte" control switches to one step per byte or column. Switching keeps the learner at the same operation
- **D-02:** Each operation shows the 4x4 state before and after, side by side, with one picture of its own: S-box lookup for SubBytes, row movement for ShiftRows, one column's matrix product for MixColumns, and state XOR round key for AddRoundKey
- **D-03:** Each step has one plain sentence saying what happens and one saying what it is for. Finite field arithmetic sits in a short expandable note, never in the main sentence
- **D-04:** A round strip above the player shows every round and the current operation, and is the control for jumping by round
- **D-05:** The key schedule is its own view with its own steps, linked from AddRoundKey
- **D-06:** Decryption uses the straightforward inverse cipher, so learners see the same operations undone in reverse order

### Input and formats
- **D-07:** The default example is the FIPS 197 Appendix B block and key, so every value on screen can be checked against the standard
- **D-08:** The page handles one 16-byte block. Shorter text is filled with zero bytes, shown as filler. Longer input is rejected with a reason and a pointer to modes of operation
- **D-09:** AES-128 is the default. AES-192 and AES-256 are selectable
- **D-10:** Text, hex, binary and Base64 are a format choice on each field. Changing format re-displays the same bytes and never changes them. Text means UTF-8

### Dependency highlighting and avalanche
- **D-11:** Hover or focus on an output byte highlights the bytes it came from in the previous step, with an option to trace back to the start of the round and to the input. The label says "could affect", because it shows structure, not measured influence
  - Amended 2026-12-24 (gap W-1, orchestrator decision). The hover and focus line keeps its plain wording, "Byte N after <operation> came from bytes ... before it". That sentence names the bytes the formula reads, so it is true without any claim about influence. The "could affect" count line and the structure note ("This shows which bytes the operation reads. It does not measure how strongly any of them matters to this byte.") appear on the pinned card only. So the label says "came from" on hover and focus, and "could affect" once a byte is pinned. The pinned card carries the caveat, as the built page does.
- **D-12:** The avalanche view flips one chosen input or key bit and shows a grid per round with the count of changed bits out of 128. It says that good diffusion is not proof of security

### Leaks and attacks
- **D-13:** The leak section says plainly that no statistic here is expected to reveal anything, that this is not a proof, and that real leaks come from misuse and implementation
- **D-14:** The live attack is the 4-round square attack on AES-128, run in the worker, showing the balanced-sum property, key byte candidates being eliminated, and recovery of the full key. A 3-round view shows why the property holds
- **D-15:** A demo box beside the attack compares the demo with real AES (rounds, data, work) and says full AES is not broken
- **D-16:** The side-channel overview is a separate block labelled as attacks on implementations. It may use a simulated model of table lookups and must say it is simulated. It never claims to measure real timing

### Shareable links
- **D-17:** State goes in the URL fragment as a versioned, compressed payload, capped in length before inflating and validated before use. Failure falls back to the example with a short message. — **Reversibility:** costly — published links must keep opening, so later versions have to read version 1
- **D-18:** A "Copy link" button creates the link. It says that anyone with the link can see the input and key. Links store step ids, not step numbers. Section links keep working alongside shared state

### Trace format freeze
- **D-19:** Trials of SHA-256, ECC, RC4 and a streaming attack live outside the shipped site and are removed or kept as test fixtures only. Findings are written down with every format change they caused
- **D-20:** The format is frozen after all four trials pass, with a version number and a written contract. — **Reversibility:** costly — all later algorithm pages depend on it
- **D-21:** AES code that passes the vectors is the code that drives the visuals. Round states are tested against FIPS 197, not only the final output

### Carried from Phase 1
- **D-22:** Load the attack worker in advance so the first attack does not wait on a slow connection
- **D-23:** Move InputPanel, RankedTable and ReliabilityHint back to shared components where AES needs them, with wording passed in
- **D-24:** Fix the flaky section navigation test and the "nearest measured length" wording for key lengths 9 and 11

### Resolved after research
- **D-25:** Write the 4x4 grid keyboard behaviour by hand as one tab stop with arrow keys inside. No new component library. Player step keys must not fire while focus is inside the grid
- **D-26:** One AES trace builder with a detail argument. An operation's step id is the prefix of its byte step ids, so switching detail keeps the place
- **D-27:** The curve pane starts as a trial-only kind. It joins the frozen format only if the ECC trial passes with it
- **D-28:** A share link restores the exact input or is not created. If the text does not fit the length cap, the button says so and creates nothing. It never shares part of the text silently. This replaces the 400-letter recommendation in 02-RESEARCH.md
- **D-29:** Building each trace in full up front is acceptable at the sizes measured. The written contract describes what the code does
- **D-30:** The user approved adding fflate 0.8.4 and valibot 1.6.0 as direct dependencies on 2026-12-23, for share links. Pin these exact versions. Any other new package or version needs its own approval
- **D-31:** Work figures for real AES attacks need a cited source, or the number is left out. AES-192 test values must be checked against the NIST document before use

### Copy and example decisions made after planning
These are the recorded orchestrator decisions that the plans refer to. They win over the UI-SPEC where the two differ.
- **D-32:** Wrong-cipher banner: "This link is for the {linked page name} page, so this page shows its example instead." It is followed by a link, "Open it on the {linked page name} page", which keeps the shared state
- **D-33:** The Example list includes FIPS 197 (2001) Appendix C.1, C.2 and C.3 from the start of plan 12, because plan 06 tests those vectors first. If a vector test fails, plan 06 stops and nothing is listed
- **D-34:** Round key 0 sentence in the key schedule: "Round key 0 is the first four words of the cipher key, copied without change."
- **D-35:** Bytes are named by index everywhere, 0 to 15, to match the numbers in the grid. A counter adds the position: "Byte 0, 1 of 16". Columns follow the same rule: "Column 0, 1 of 4"
- **D-36:** Commits carry no co-author lines

### Trace format decisions made after the trials
The evidence is in 02-TRIAL-FINDINGS.md. Plan 22 writes these into the frozen format.
- **D-37:** `from` names only cells of the previous step. The extra steps this costs are accepted
- **D-38:** Constants are shown as panes that share one array across steps. A step that assigns a constant may have an empty `from`
- **D-39:** `filled` marks a shared backing array whose later cells are not produced yet. `null` marks one missing cell. Both stay
- **D-40:** The ECC trial passed under D-27, so plan 22 adds the curve pane kind: points as { x, y } in bigint, a distinct infinity value, null for not computed yet, and an adapter that reads a point as a label such as "(6,3)" or "O"
- **D-41:** An attack yields every few milliseconds of work. The runner posts progress at the first yield after each interval. The 100 ms limit between updates stays

### Claude's Discretion
- Exact wording, spacing, icons, component structure and animation within the design direction in PROJECT.md

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and design
- `.planning/ROADMAP.md`: Phase 2 goal, success criteria and rules for every phase
- `.planning/REQUIREMENTS.md`: BLCK-05, PAGE-05, PLAY-04, PLAY-05, PLAY-06, ATTK-03, SITE-04 and the definition of a complete page
- `.planning/PROJECT.md`: design direction, colour roles and constraints
- `.planning/phases/01-live-site-and-first-cipher/01-CONTEXT.md`: hosting, addresses, versions and accent decisions
- `.planning/phases/01-live-site-and-first-cipher/01-UI-SPEC.md`: existing visual contract to extend
- `.planning/phases/01-live-site-and-first-cipher/01-REVIEW.md`: mistakes not to repeat

### Research
- `.planning/research/ARCHITECTURE.md`: trace format, AES steps, link composition, avalanche, share links and freeze order
- `.planning/research/PITFALLS.md`: AES misconceptions, byte order, test vectors and trace format risks
- `.planning/research/FEATURES.md`: AES visuals and attack feasibility

### External standards
- FIPS 197 (NIST): AES, with worked round states in its appendices

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/trace/types.ts`: the step envelope already has segments, links, asks and column-major grid panes. It has no words, bits or curve panes yet
- `app/player/reducer.ts` and `app/ui/player/`: step, play, scrub, speed and pseudocode. There is no jump by segment
- `app/workers/` and `app/ui/attacks/AttackRunner.tsx`: generator-based attacks with progress and cancel
- `app/ui/algorithm/` and `app/ui/attacks/AttackMap.tsx`: page frame and attack map

### Established Patterns
- Traces are arrays of full snapshots built up front, read through `at(index)`. Step ids are stable
- Engine code imports nothing from the UI, enforced by lint
- Visual views exist only for tape panes and the Vigenère views. A grid view has to be built

### Integration Points
- `app/algorithms/registry.ts` and `app/catalogue/catalogue.json` turn the planned AES entry into a live page
- `app/algorithms/vigenere/page.tsx` gains the share link

</code_context>

<specifics>
## Specific Ideas

- The user likes CrypTool's step-by-step visuals but wants them easier to follow
- A first-time learner should understand a round from the pictures before reading the pseudocode

</specifics>

<deferred>
## Deferred Ideas

- Workbench for running tools on the learner's own text: v2 (TOOL-01)
- Removing or weakening AES components: Phase 6 (LERN-02)

</deferred>

---

*Phase: 2-AES and Trace Format Freeze*
*Context gathered: 2026-12-23*

### Decisions from building wave 4 (2026-12-23)

- **D-42:** Every operation picture shows Before, what happens, and After, in that order, with visible labels and values from the engine. This applies to the AddRoundKey picture too. It overrides the UI-SPEC where they differ.
- **D-43:** Nothing in a picture or strip scrolls the page by itself. A strip or table that hides content to one side shows a visible cue that there is more.
- **D-44:** An attack that finishes too fast to watch lets the learner step through its recorded stages.
- **D-45:** Dashed boxes name the missing operation, for example "No MixColumns in round 10".
