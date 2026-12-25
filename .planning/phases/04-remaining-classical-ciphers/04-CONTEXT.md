# Phase 4: Remaining Classical Ciphers - Context

**Gathered:** 2026-12-25
**Status:** Ready for planning

<domain>
## Phase Boundary

Six complete cipher pages (Autokey, Enigma, Playfair, Hill, rail fence, columnar transposition) and a tool in the text analysis lab that says which classical cipher family a pasted text most resembles, with the statistical reasons. A crib-based Bombe, other Enigma models, neural identification, and challenges, search and glossary (Phase 11) are out of scope.

</domain>

<decisions>
## Implementation Decisions

### Enigma
- **D-01:** The main step picture is a flat signal path: plugboard, three rotors and reflector side by side, with one line tracing the letter in and back out. The rotors visibly step before the letter is enciphered. There is no realistic keyboard-and-lamps view
- **D-02:** The machine is a full Enigma I: three rotors chosen from I to V, reflector B, start positions, ring settings and up to 10 plugboard pairs. Rings and plugboard start at neutral values inside a closed "More settings" part
- **D-03:** The crib view is hands-on first. The learner slides the crib along the ciphertext and clashing letters light up. A button then marks every position as possible or ruled out. The page says that this narrows positions and does not find the key
- **D-04:** The ciphertext-only search assumes the rings are at AAA and says so. It recovers rotors and start positions, then plugboard pairs. Each stage is shown separately with its own result. The page explains why unknown rings make the search much less reliable. Rings can still be set for encryption (D-02)
  - Amended 2026-12-25 by the user after research. The first version also recovered the rings. Measured success with random rings was too low (9 of 30 at 500 letters and 4 pairs, with 3 restarts)
- **D-05:** The search demo handles up to 4 plugboard pairs. The page states the cap, the text length needed and the measured success rate, and says that this search never recovered a 10-pair message in testing
  - Set 2026-12-25 by the user after research (18 of 20 at 500 letters and 15 of 20 at 300, with 4 pairs, rings at AAA and 20 restarts)
- **D-06:** Double stepping has a ready-made example that jumps to it. The page loads a short message that works straight away

### Cipher identification
- **D-07:** It is a "Which cipher is this?" section at the top of `/lab`, using the lab's text. Each reason links to the lab chart that shows it. **Reversibility:** costly. Its section address becomes a public link
- **D-08:** The result is a ranked list of families, best match first. Each family shows which measurements fit it and which do not, in plain sentences
- **D-09:** The measurements show first, with an optional family guess and a "Show the ranking" button. Guessing can be skipped
- **D-10:** Families that cannot be separated from the text are shown as a tie, with the reason. The tool shows measured accuracy for the text length and never an invented percentage
- **D-11:** Text under 200 letters gets "too short to say", with the measurements still visible and no ranking. From 200 to 400 letters, Autokey and Enigma are shown as a tie
  - Set 2026-12-25 by the user after research
- **D-12:** The reasons come from statistics only. The tool does not run attacks to separate close matches

### Playfair and Hill
The user did not select this area. They approved the defaults in D-13 to D-16 when asking for this write-up.
- **D-13:** Playfair uses a 5x5 square with I and J sharing a cell and X as the filler letter. The rule used for each pair (rectangle, row or column) is shown on the square. The page states these conventions
- **D-14:** The Playfair attack states the text length it needs, from measurement. If testing shows it is not reliable, the page says so plainly
- **D-15:** Hill opens with a 2x2 key, with 3x3 available. It uses column vectors, stated on the page. The attack solves the key from known plaintext
- **D-16:** A Hill key that cannot be inverted is explained and cannot be used to encrypt. It is never silently changed. The known-plaintext solve also explains plaintext that cannot be inverted

### Autokey and transposition
The user did not select this area. They approved the defaults in D-17 to D-19 when asking for this write-up.
- **D-17:** The Autokey page runs the same Kasiski test on Vigenère and Autokey ciphertext side by side, so the failure is visible. The attacks that work follow it
- **D-18:** The rail fence and columnar pages show the letter chart unchanged between plaintext and ciphertext
- **D-19:** Learners try rail counts, and drag columns by hand, before the automatic search runs. Dragging also needs a keyboard way to do it

### Carried forward from earlier phases
- **D-20:** Learners act before they see the answer. Searches run at full speed and can be replayed afterwards. Short text is never blocked from an attack, and the expected success rate is shown before the run
- **D-21:** New pages follow the four standard sections, `/ciphers/<slug>` addresses, share links, "Open in the lab" and the attack index, which picks up new attack maps by itself

### Process
- **D-22 [informational]:** Research measures two things before planning promises them: the text length for a Playfair attack, and how far the staged Enigma search gets in a browser. If either misses the aim above, report it to the user before planning around it

### Claude's Discretion
- Which attacks the Autokey page runs, such as trying primer lengths with scoring, or a probable word
- How the crib and digram analysis on the Playfair page is laid out
- Column limits for the columnar search, and when it switches from trying every order to a guided search
- Which measurements the identification uses and how families are scored, as long as D-08 to D-12 hold
- Example messages, keys and texts
- Exact wording, spacing, icons, component structure and animation within the design direction in PROJECT.md

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Scope and design
- `.planning/ROADMAP.md`: Phase 4 goal, success criteria, notes and rules for every phase
- `.planning/REQUIREMENTS.md`: POLY-02, POLY-03, TRAN-01 to TRAN-04, LERN-04 and the definition of a complete page
- `.planning/PROJECT.md`: design direction, colour roles and constraints

### Earlier phases
- `.planning/phases/01-live-site-and-first-cipher/01-CONTEXT.md`: addresses, base path, letter handling and seeded randomness
- `.planning/phases/02-aes-and-trace-format-freeze/02-CONTEXT.md`: share links and trace format decisions
- `.planning/phases/03-monoalphabetic-ciphers-and-analysis-lab/03-CONTEXT.md`: hands-on-first attacks, search display and replay, lab and attack index
- `.planning/phases/03-monoalphabetic-ciphers-and-analysis-lab/03-UI-SPEC.md`: visual contract to extend
- `.planning/phases/03-monoalphabetic-ciphers-and-analysis-lab/03-REVIEW.md`: mistakes not to repeat
- `app/trace/FORMAT.md`: the frozen trace format that new pages must follow

### Research
- `.planning/research/PITFALLS.md`: Pitfall 7 (Enigma stepping and ring settings), the misconception table, and worked test values for all six ciphers
- `.planning/research/FEATURES.md`: visuals and attack feasibility for polyalphabetic, polygraphic and transposition ciphers, and identification with visible reasons
- `.planning/research/ARCHITECTURE.md`: pane kinds, attack styles and the custom Enigma view
- `.planning/research/SUMMARY.md`: open questions on Playfair and Enigma

</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `app/analysis/`: letter counts, index of coincidence, chi-squared, Kasiski, columns, and letter-pair and four-letter scoring
- `app/ui/analysis/`: `KasiskiTable`, `Heatmap26`, `LetterBars`, `IocChart` and `ColumnHistograms`, already shared
- `app/engine/substitution-search.ts` and `app/algorithms/substitution/`: search with restarts, score curve, replay and results, as the pattern for Playfair and columnar searches
- `app/workers/`: attacks as generators with progress and cancel
- `app/ui/attacks/`, `app/ui/input/InputPanel.tsx`, `app/ui/views/`: shared page parts, tape and grid views
- `scripts/measure-*.mjs`: success-rate measuring scripts behind the reliability notes

### Established Patterns
- Each algorithm folder has its own manifest, listing, attack map, trace, examples, share and page files. `app/algorithms/registry.ts` finds pages by folder name
- The attack index is derived from attack maps through each row's `technique`
- Engine code imports nothing from the UI, enforced by lint

### Integration Points
- `app/catalogue/catalogue.json` already lists all six ciphers as unavailable, with slugs `autokey`, `enigma`, `playfair`, `hill`, `rail-fence` and `columnar-transposition`
- `app/share/codec.ts` and `app/share/cipherPages.ts` need an entry for each new page
- `app/lab/LabPage.tsx` has seven sections, starting with letter frequencies. Identification goes before them, and `LabSectionNav.tsx` needs its link
- The frozen trace format has tape, grid, words, bits and curve panes. It has no custom pane, although earlier research expected one for Enigma wiring. Planning must either draw the signal path from existing panes or propose a versioned format addition

</code_context>

<specifics>
## Specific Ideas

- The aim stays easy step-by-step visuals, not matching CrypTool's coverage
- The Enigma picture should make two things obvious: why the output changes with every key press, and why no letter maps to itself

</specifics>

<deferred>
## Deferred Ideas

- Crib-based Bombe for Enigma: offered and not chosen
- Enigma M4 and other models or reflectors: offered and not chosen

</deferred>

---

*Phase: 4-Remaining Classical Ciphers*
*Context gathered: 2026-12-25*
