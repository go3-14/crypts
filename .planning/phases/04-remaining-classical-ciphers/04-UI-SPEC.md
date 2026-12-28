---
phase: "04"
slug: "remaining-classical-ciphers"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-25"
extends: "02-UI-SPEC.md, 03-UI-SPEC.md (approved 2026-12-24)"
---

# Phase 04: Remaining Classical Ciphers, UI Design Contract

> Visual and interaction contract for six cipher pages (Autokey, Enigma, Playfair, Hill, rail fence and columnar transposition) and the "Which cipher is this?" section at the top of `/lab`. This file extends `02-UI-SPEC.md` and `03-UI-SPEC.md`. Every token, colour role, type size, spacing rule and copy rule from those files stays in force unless a section here names a change. Every rate and time below comes from `04-RESEARCH.md` (measurements M1 to M6) and is stored in a committed file before it appears on a page. Written by gsd-ui-researcher for gsd-ui-checker, gsd-planner and gsd-executor.

---

## Scope of This Contract

**New in this phase:**
- Autokey page: the key stream picture, Kasiski run on Vigenère and Autokey ciphertext side by side (the Autokey example fails), then the attacks that work: primer hill climb, probable word and per-chain chi-squared.
- Enigma page: a flat signal path (plugboard, three rotors, reflector, one line in and back out), rotor windows with visible stepping and the double step example, "More settings" for rings and plugboard, crib dragging by hand, then the staged ciphertext-only search with rings assumed at AAA and up to 4 plugboard pairs.
- Playfair page: 5x5 square with the rule for each pair, the I/J and X conventions, the digram view, and the quadgram attack with its text length and time budget. The digram-only scorer is offered as a weaker comparison.
- Hill page: 2x2 and 3x3 encryption steps with column vectors, an invalid key explained and refused, known-plaintext solve including plaintext that cannot be inverted.
- Rail fence page: zigzag, the letter chart unchanged between plaintext and ciphertext, rail counts tried by hand, then the ranking.
- Columnar page: grid, the letter chart unchanged, columns moved by hand (pointer and keyboard), then the search.
- Lab section "Which cipher is this?" as the first section of `/lab`, with measurements, an optional guess, "Show the ranking", evidence per family, ties, and "too short to say" below 200 letters.
- Shared parts generalised: share links for the six pages, "Open in the lab" on the six pages, attack map rows and public anchors, the attack index entries, and the lab section links.

**Changed in this phase:** the lab section links (eight entries, the identification entry first), the home page open count (12), the share codec and `CIPHER_PAGES` (six values added, additive, so existing links still decode), the catalogue (six entries set available), and the attack index (picks up the six attack maps without an edit to the index).

**Out of scope:** the Enigma Bombe, other Enigma models and reflectors (offered and not chosen, CONTEXT deferred list), neural identification, challenges, search and glossary (Phase 11), any new trace pane kind, any new npm package, and any new colour or type token.

**Design test for every choice:** a learner with CS basics should understand each page from its pictures before reading the pseudocode. Each screen shows one idea. Each break is something the learner does before the answer appears.

**Honesty about testing:** no learner has used these screens. The choices are design judgements. Learner testing is not a gate in this contract (Phase 2 Open Item 1).

### Decision Sources

| Decision | Source | Status |
|----------|--------|--------|
| D-01 flat signal path, rotors step before the letter, no keyboard-and-lamps view | 04-CONTEXT.md | Locked |
| D-02 full Enigma I: rotors I to V (three), reflector B, start, rings, up to 10 plugboard pairs; rings and plugboard neutral inside "More settings" | 04-CONTEXT.md | Locked |
| D-03 hands-on crib view, then "possible or ruled out" marking; the page says it does not find the key | 04-CONTEXT.md | Locked |
| D-04 (amended 2026-12-25): rings assumed at AAA and said so; the search recovers rotors and start positions, then plugboard pairs; rings still settable for encryption | 04-CONTEXT.md, amended | Locked |
| D-05 (set 2026-12-25): search handles up to 4 plugboard pairs; the cap, the text length and the measured rate are stated; 10 pairs never recovered in testing | 04-CONTEXT.md | Locked |
| D-06 double stepping example loads and runs straight away | 04-CONTEXT.md | Locked |
| D-07 "Which cipher is this?" first on `/lab`; each reason links to the chart that shows it; its section address is public | 04-CONTEXT.md | Locked |
| D-08 ranked families, best first, with fit and non-fit measurements in plain sentences | 04-CONTEXT.md | Locked |
| D-09 measurements first; optional guess; "Show the ranking" | 04-CONTEXT.md | Locked |
| D-10 ties shown with the reason; measured accuracy for the length, never an invented percentage | 04-CONTEXT.md | Locked. Ties beyond the Autokey and Enigma band use a closeness rule the planner measures (Open Item 6); C94 is the fallback |
| D-11 (set 2026-12-25): under 200 letters "too short to say", measurements still shown, no ranking; 200 to 400 letters Autokey and Enigma tie | 04-CONTEXT.md | Locked |
| D-12 reasons from statistics only; no attacks to separate close matches | 04-CONTEXT.md | Locked |
| D-13 Playfair 5x5, I and J share a cell, X filler, rule shown on the square, conventions stated | 04-CONTEXT.md | Locked |
| D-14 Playfair attack states the text length needed from measurement | 04-CONTEXT.md, 04-RESEARCH.md M1 | Answered by measurement at the 15 second checkpoint budget: 100 letters Often fails (9 of 20); 200 letters Usually works (18 of 20); 300 letters Usually works (19 of 20). Section "Reliability" |
| D-15 Hill opens 2x2, 3x3 available, column vectors stated, known-plaintext solve | 04-CONTEXT.md | Locked |
| D-16 non-invertible Hill key explained, refused for encryption, never silently changed; known-plaintext solve explains non-invertible plaintext | 04-CONTEXT.md | Locked |
| D-17 Kasiski on Vigenère and Autokey side by side, the failure visible, then the attacks that work | 04-CONTEXT.md | Locked |
| D-18 rail fence and columnar show the letter chart unchanged | 04-CONTEXT.md | Locked |
| D-19 learners try rail counts and drag columns by hand before the search; a keyboard method for dragging | 04-CONTEXT.md | Locked |
| D-20 learners act first; searches run at full speed and replay; short text never blocked; expected rate shown before the run | 04-CONTEXT.md | Locked |
| D-21 four standard sections, `/ciphers/<slug>`, share links, "Open in the lab", attack index picks up new maps | 04-CONTEXT.md | Locked |
| D-22 measure Playfair text length and browser Enigma reach before planning | 04-CONTEXT.md, 04-RESEARCH.md | Measured. Enigma reach missed ten pairs and was resolved by the amended D-04 and D-05. Playfair length stated in D-14. Browser time measured for Enigma stage 1 and for the Playfair budget (M6) |
| Research row 7: tie rule for families other than Autokey and Enigma | 04-RESEARCH.md Decision 7 | Not measured. The planner measures a closeness rule (Open Item 6) |
| Research row 9: no published full-machine Enigma vector found | 04-RESEARCH.md Decision 9 | The planner finds one and tests the engine against it (Open Item 21) |
| Research: stage 1 uses 1,054,560 candidates (60 rotor orders times 26 cubed start positions) | 04-RESEARCH.md M2 | Measured. Shown on the page |
| Colour roles, tokens, four type sizes, two weights, motion, reduced motion, contrast method | 01-UI-SPEC.md, 02-UI-SPEC.md, 03-UI-SPEC.md | Locked by Phases 1 to 3 |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (no `components.json` in the repository; shadcn is not initialised) |
| Preset | not applicable |
| Component library | Base UI, `@base-ui/react` 1.9.0, as installed and as locked in `package-lock.json`. CLAUDE.md lists 1.10.0, which does not match this repository. This phase uses the installed version, as Phase 3 did. |
| Icon library | Material Symbols SVG, weight 400, `@material-symbols/svg-400` 0.51.0, imported as `?raw`. Phase 4 adds no icon. The Phase 3 `lock` icon is reused for locked hand guesses only. Rotor, plugboard and column controls use words and shapes. |
| Font | Inter Variable 5.3.2 for interface text. JetBrains Mono Variable 5.3.1 for letters, keys, matrix entries, grid letters and rotor windows. `font-variant-ligatures: none` on all mono text. |
| Maths | KaTeX 0.19.1 through `<Tex>`, trust off. Formulas use only trace values, the fixed letters A to Z and the numbers of the key. Never raw user text. |
| Charts | SVG. D3 maths modules only (d3-scale, d3-array, d3-shape). React owns the DOM. |
| New packages and tokens | None. No colour, type size or icon token is added. The grid and the path are built from existing tokens. |

### Component Inventory (Base UI)

Enumerated by `grep -rhoE "from ['\"]@base-ui/react[^'\"]*['\"]" app --include=*.tsx --include=*.ts | sort | uniq -c`, 9 modules, 57 import statements, @base-ui/react@1.9.0, 2026-12-25.
(The provenance line follows the template's order with commas in place of its dashes, because this document uses no dashes.)
Mismatch: none. The grep reads the source files directly. No design-system component directory exists in the repository.

| Module | Imports today | Phase 4 use |
|--------|---------------|-------------|
| Collapsible | 14 | "More settings" (Enigma), method notes, limits blocks, the values tables |
| CSP provider | 1 | Unchanged |
| Dialog | 2 | Confirmation before a practice key is shown (give up), clearing the lab text (unchanged) |
| NumberField | 5 | Hill matrix entries, rail count, Autokey primer length, columnar width, Enigma "Plugboard pairs to try" (0 to 4) |
| Select | 4 | Enigma rotors (three) and rings (three), identification guess |
| Slider | 4 | Enigma crib position only |
| Toggle | 14 | None added in Phase 4 |
| ToggleGroup | 12 | Break source (unchanged), Playfair scorer, Hill key size, Autokey primer length, and the lab toggles "Read pairs as", "Read trigrams as" and the letter order |
| Tooltip | 1 | None added in Phase 4 |

The Enigma plugboard is one text field, not a NumberField or a Select. The Playfair and rail fence pages have no Slider. The Hill size control is a ToggleGroup labelled "Key size".

The module list is the set of Base UI modules in use in this repository, with the number of import statements that use each one. It is not a catalogue of what Base UI offers.

The list is closed for this phase. Every Phase 4 control uses one of the nine modules above. A tenth module needs a new provenance line in this file before a page uses it.

---

## Spacing Scale

The Phase 1 scale applies (multiples of 4: 4, 8, 16, 24, 32, 48, 64). Phase 4 component sizes:

| Element | Desktop (1024px and up) | Tablet (640 to 1023px) | Phone (0 to 639px) | Notes |
|---------|-------------------------|------------------------|--------------------|-------|
| Playfair square cell | 52px square, 4px gap (pitch 56px), 5 cells and 4 gaps = 276px | Same | 48px square, 4px gap (pitch 52px), 5 cells and 4 gaps = 256px, which fits the 288px content width at 320px. The 48px box is the pointer target | Mono 20px letters |
| Hill matrix cell (NumberField) | 72px wide, 40px high | Same | 72px wide, 44px high | Mono 16px entries, 0 to 25 |
| Hill matrix frame | 3 cells of 72px and 2 gaps of 8px, so 232px of cells and gaps | Same | Same, 248px outer width | The 8px padding on each side is included in the 248px outer width, not in the 232px |
| Rail zigzag cell | 32px wide, 40px high | Same | 32px wide, 44px high | Box scrolls inside its border when the zigzag is wider |
| Columnar grid cell | 40px wide, 40px high | Same | 40px wide, 44px high; the grid scrolls inside its box | Column header button 44px high on phone |
| Enigma rotor window cell | 44px wide, 56px high | Same | 44px wide, 56px high | Mono 20px letter; "notch" label in Label size |
| Enigma signal path box | 120px wide, 56px high | 120px wide, 56px high | Full width, 44px high, stacked vertically | Box keeps its name as text |
| Crib strip cell | 28px wide, 32px high | Same | 28px wide, 32px high; the strip scrolls inside its box | Mono 16px letters |
| Identification measurement row | 40px high | 40px high | Stacked block, at least 44px for each control | |
| Identification guess Select | 40px high | 40px high | 44px high | |
| Lab section nav (eight entries) | 48px sticky | 48px sticky | 44px sticky, horizontal strip, active entry kept in view | Phase 1 rule |
| "Open in the lab" and "Copy link" buttons | 40px high | 40px high | 44px high | Secondary style, as Phase 3 |
| Column header move buttons (Move left, Move right) | 40px high | 40px high | 44px high | |

Exceptions: 1px hairlines, 2px emphasis borders and focus ring width, the 2px dashed border on key cells (Phase 3 key role), the 3px double border on ciphertext cells (Phase 2), the 1px `ctrl` outline on empty null cells. Radii as Phase 1 to 3: 4px on byte, matrix, grid and heatmap cells, 12px on buttons, chips and fields, 16px on panels.

---

## Typography

Four sizes and two weights, unchanged from Phase 1. Phase 4 uses no other size.

| Role | Size | Weight | Line Height | Font | Usage |
|------|------|--------|-------------|------|-------|
| Display | 28px | 600 | 1.2 | Inter | Page titles: "Autokey cipher", "Enigma machine", "Playfair cipher", "Hill cipher", "Rail fence cipher", "Columnar transposition" |
| Heading | 20px | 600 | 1.2 | Inter | Section titles, "Worked step", "What happens", the lab section title "Which cipher is this?", the stage titles on the Enigma search |
| Body | 16px | 400 | 1.5 | Inter | Summaries, explanations, button labels, error text, copy, the ranking sentences |
| Label | 13px | 400 (600 for role and status words) | 1.4 | Inter | Counts, the "Fits" and "Does not fit" words, table headers, chart labels, the rule words under the Playfair square, the "notch" word, measurement names in the identification table |
| Mono 20px | 20px | 400 (600 for the current letter) | 1 | JetBrains Mono | Tape cells (Phase 1), Playfair square letters, Hill matrix values in state cells, zigzag letters, columnar grid letters, rotor window letters, the Enigma path letters |
| Mono 16px | 16px | 400 | 1.5 | JetBrains Mono | Keyword and primer fields, the plugboard field, Hill entries in fields, crib letters, the ranking preview, identification pairs in tables, pseudocode, worked values |
| Mono 13px | 13px | 400 | 1.4 | JetBrains Mono | Square row and column labels, zigzag rail numbers, grid index numbers, heatmap labels |

Code drift check for this phase: each new component uses only these sizes. The executor checks new CSS against this table.

---

## Layout and Breakpoints

Phase 1 breakpoints apply: phone 0 to 639px, tablet 640 to 1023px, desktop 1024px and up (designed at 1280px). Gutters 16, 24 and 32px. Content maximum width 1200px. Prose maximum 68 characters per line.

| Area | Desktop (1024px and up) | Tablet (640 to 1023px) | Phone (0 to 639px) |
|------|------------------------|------------------------|--------------------|
| Autokey: key stream picture | Three rows (Key, Plaintext, Ciphertext) full width of the visual column, links drawn above the Key row | Same | Three rows, each a horizontal strip in a box that scrolls inside its border |
| Autokey: Kasiski side by side | Two columns, each a panel with its table and its key length chart | Same | Stacked: Vigenère panel, then Autokey panel |
| Enigma: signal path | One row: Letter in, Plugboard, Right rotor, Middle rotor, Left rotor, Reflector B, then the return line back to Letter out. Forward line above the boxes, return line below | Same as desktop | Vertical: Letter in, Plugboard, Right, Middle, Left, Reflector B, then the return path drawn up the left edge to Letter out |
| Enigma: "More settings" | Collapsible under the key area. Rotor and ring Selects in one row | Same | Stacked |
| Enigma: crib strip | Full width, scrolls inside its box when the message is longer than the strip | Same | Same, scrolls inside its box, Slider full width above it |
| Enigma: search stages | Stage 1 and stage 2 stacked, each a panel, results below each | Same | Same |
| Playfair: square and pair rules | Square 276px beside the rule list (1fr), stacked below 1024px | Stacked, the square first | Stacked, the square first, the rule words below it |
| Playfair: digram view | Heatmap 648px (Phase 3 size) beside the readout | Box scrolls horizontally when narrower | Box scrolls inside its border, the Label cue "Scroll to see all letters" |
| Hill: matrix and steps | Matrix beside the step text (1fr) | Stacked | Stacked, matrix frame 248px outer width (232px of cells and gaps) |
| Hill: determinant panel | Full width of the column | Same | Same |
| Rail fence: zigzag | Full width, up to the length of the text, scrolls inside its box | Same | Scrolls inside its box, rail numbers in a column at the left that stays visible |
| Columnar: grid and header row | Full width, column headers above the grid, scrolls inside its box when wider than the column | Same | Same, headers are buttons of 44px height |
| Columnar: hand reordering | The headers and the read-off preview below them | Same | Stacked, the read-off preview below |
| Identification: measurements table | Full width: measurement, your value, what it measures, lab view link | Same | Stacked rows, each one measurement with its value and link |
| Identification: ranking | Full width cards, one per family or tie, numbered 1 to 9 | Same | Same, stacked |

Phone rule (QUAL-03): every new page is readable without horizontal page scrolling. The only boxes that scroll inside themselves are those allowed by Phases 2 and 3, plus the Enigma crib strip, the Playfair heatmap box, the rail and columnar grids and the Autokey key stream strip.

---

## Site Header, Home and Lab Navigation

- The site header is unchanged from Phase 3.
- The lab section navigation gains one entry at the start. It has eight entries in this order: "Which cipher", "Letters", "Digrams", "Common pairs", "Index and entropy", "Repeats", "Autocorrelation", "Key length". The entry targets the section id `which-cipher`. On desktop the strip is 48px and fits eight entries. On phone the strip is 44px and scrolls horizontally, and the active entry is kept in view (Phase 1 rule).
- The home page summary reads "42 pages in 10 families. 12 open." after this phase (6 from Phase 3 and 6 from this phase). The count is computed from the catalogue.
- The home page links, the filled "Open Vigenère" button and the teaching notice are unchanged.

---

## Color

### Surface and text tokens

Unchanged from Phase 1 (`01-UI-SPEC.md`). No new hue, no new token.

### Colour split

The 60, 30 and 10 split is inherited from `01-UI-SPEC.md` without change: 60 percent page background (`bg`), 30 percent surfaces (`surface-1` and `surface-2`), and 10 percent accent (`ink`), used only for the accent list.

### Data roles on the new pages

Roles follow the data. Each role keeps its tint or graphic colour, its border style and its marker shape, so no role depends on colour alone. Ink is never a data role.

| Element | Role | Marker | Border or outline | Tint or graphic |
|---------|------|--------|-------------------|-----------------|
| Autokey primer cells and the Playfair square, the Hill matrix, the Enigma plugboard cables and rotor windows, the columnar key row, the rail count and the search settings | key (amber) | Filled diamond in the row label | 2px dashed on the key cells | `--key-graphic` lines; `--key-tint` cells |
| Autokey key cells that come from the plaintext | key (amber) | Filled diamond, with the words "from plaintext" | 2px dashed, with a link line to the plaintext cell | `--key-tint` cells |
| Plaintext letters: the Autokey plaintext row, the Enigma letter in, the Playfair pair being encrypted, the Hill block, the rail and columnar plaintext, the working text | plaintext (blue) | Filled circle in the row label | 1px solid | `--plain-tint` cells; `--plain-graphic` bars |
| Ciphertext letters: the Autokey ciphertext row, the Enigma letter out, the Playfair output pair, the Hill result, the rail and columnar ciphertext | ciphertext (magenta) | Filled triangle in the row label | 3px double on ciphertext cells | `--cipher-tint` cells; `--cipher-graphic` bars and lines |
| Intermediate values: the Enigma internal path, the Hill dot products, candidate keys and rail counts in the ranking, the search scores, the measurements in the identification table, the lab bars | intermediate (grey, role name `state`) | Hollow square | 2px dotted | `--state-graphic` lines and bars; `--state-tint` cells |
| Recovered by a verified comparison: a key or primer that matches the message, a solved Hill key that matches the other blocks, a guess that matches the top family | recovered (green) | Five-point star with the words "Matches" | 2px solid | `--recovered-tint` |
| Crib position ruled out | intermediate, with the words "Ruled out" and a strike mark | Cross | 2px dotted `state-graphic` | `--state-tint` |
| Crib position possible | intermediate, with the word "Possible" | Hollow square | 2px dotted | `--state-tint` |
| Invalid input (a key with no inverse, a plugboard pair used twice, a Hill block that cannot be solved, a primer with a digit) | danger text, not a data role | Error icon | 2px danger border on the field | none |
| Tie in the identification ranking | intermediate, with the word "Tie" | Two hollow squares side by side | 2px dotted | `--state-tint` |
| Reference lines (English letter frequencies, English and random index marks) | none (reference) | Dashed line for English, dotted line for random | 2px dashed `text-2` (English), 2px dotted `text-2` (random) | `text-2` |
| Heatmap cells (Playfair digram view) | none. The Phase 3 neutral text ramp is used unchanged | Square-root ramp; the readout names the count | 1px `ctrl` outline inside each 20px cell | `text-2` ramp from `surface-1` |

### Cues on the new grid and path elements

| State | Visual cue | Non-colour form |
|-------|-----------|-----------------|
| Current step on the Enigma path | The box in use has a 2px accent outline inside it, and the connecting line is drawn solid | The step header names the box, for example "Right rotor, forward" |
| Enigma rotor that steps on this press | The window letter changes, with the word "steps" in its label for the step | The word "steps" and the new letter |
| Notch of a rotor | A small triangle under the notch letter | The word "notch" beside the triangle |
| Playfair pair being encrypted | Two plaintext cells outlined, the pair's rule drawn as a dotted line between them | The rule word under the square ("Same row", "Same column" or "Rectangle") |
| Playfair output pair | Two ciphertext cells with the double border | The step text names the output pair |
| Hill block and result | The block as a column in plaintext cells, the result as a column in ciphertext cells | The row labels "Block" and "Result" |
| Hill key with no inverse | The matrix frame gets a 2px danger border | The error text and the determinant value |
| Rail zigzag null cell | Empty cell with a 1px `ctrl` outline | No accessible name, so the table reads only the letters |
| Columnar column being moved | The column header has a 2px accent outline and the word "Moving" | The header's text names its position, "Column 3 of 5" |
| Columnar column in its key position | The key number in the header | The number itself |
| Autokey repeat that the Kasiski test counts | The repeat is marked in the table with a repeat tag | The word "Repeat" in its row |
| Identification fit | The word "Fits" with a solid square marker | The word and the marker |
| Identification non-fit | The word "Does not fit" with a hollow square marker | The word and the marker |
| Identification guess that matches | The recovered star and the words "Matches your guess" | The words |

### Accent reservation

The Phase 1, 2 and 3 lists stay. Phase 4 adds two accent uses and no others, both as outlines: the current box on the Enigma signal path (2px accent outline, see Enigma) and the column being moved on the columnar grid (2px accent outline, see columnar). The accent is never used for a data role, a status, a mapping line, a path line, a reference line or a chart bar.

### Contrast results added in this phase

No new token. The pairs below are computed from the existing hex values in `app/ui/tokens.source.json` with the WCAG relative luminance method. The contrast test runs over that file. Required: text 4.5:1, graphics and component boundaries 3:1.

| Pair | Light ratio | Dark ratio | Needed | Used for |
|------|-------------|------------|--------|----------|
| `plain-cell-text` on `plain-tint` | 9.47:1 | 11.26:1 | 4.5:1 | Plaintext cells in the square, matrix, rail and columnar grids |
| `key-cell-text` on `key-tint` | 9.05:1 | 10.98:1 | 4.5:1 | Key cells, the Hill matrix, the primer cells |
| `cipher-cell-text` on `cipher-tint` | 9.11:1 | 11.77:1 | 4.5:1 | Ciphertext cells |
| `state-cell-text` on `state-tint` | 11.21:1 | 11.30:1 | 4.5:1 | Intermediate cells, ruled-out crib positions |
| `recovered-cell-text` on `recovered-tint` | 10.05:1 | 11.15:1 | 4.5:1 | Recovered keys |
| `text` on `plain-tint`, `key-tint`, `state-tint` | 15.29, 15.31, 14.88:1 | 12.79, 12.38, 12.57:1 | 4.5:1 | Cell labels that use the base text colour |
| `plain-graphic` on `bg` | 5.96:1 | 7.65:1 | 3:1 | Plaintext lines and bars |
| `key-graphic` on `bg` | 5.01:1 | 9.27:1 | 3:1 | Key lines and the Enigma plugboard cables |
| `cipher-graphic` on `bg` | 5.87:1 | 6.83:1 | 3:1 | Ciphertext lines and bars |
| `state-graphic` on `bg` | 5.36:1 | 8.11:1 | 3:1 | Intermediate lines and bars |
| `recovered-graphic` on `bg` | 5.13:1 | 9.37:1 | 3:1 | Recovered star and outline |
| `text-2` on `surface-1` | 8.71:1 | 10.84:1 | 3:1 | Reference lines, the Playfair ramp end |
| `text-3` on `surface-1` | 5.98:1 | 7.14:1 | 4.5:1 | Muted captions on panels |
| `ctrl` on `bg` | 3.47:1 | 4.50:1 | 3:1 | Null cell outlines, heatmap outlines |
| `ctrl` on `surface-1` | 3.18:1 | 4.21:1 | 3:1 | Null cell outlines inside panels |
| `ink` on `bg` | 18.10:1 | 17.10:1 | 3:1 | Focus rings |
| `danger` on `surface-1` | 6.02:1 | 7.84:1 | 4.5:1 | Error text |

The `ctrl` outline on `surface-1` is 3.18:1 in the light theme, above the 3:1 boundary requirement. Null cells have no accessible name. A screen reader hears the letters and their rails, not every empty cell

---

## Shared Pieces Generalised

### Share links (the six new pages)

The Phase 2 Copy link control is used unchanged on each new page (Phase 2 D-17, D-18, D-28; Phase 3 C61). The codec gains six values. The change is additive, so existing Vigenère, AES, Caesar, Atbash, affine and substitution links still decode.

| Page | Codec value (`a`) | Slug and route | Key field (`k`) format |
|------|-------------------|----------------|------------------------|
| Autokey | `autokey` | `autokey`, `/ciphers/autokey` | The primer, 1 to 12 letters, letters only, case folded |
| Enigma | `enigma` | `enigma`, `/ciphers/enigma` | One canonical text form: three rotors (I to V, left to right), three window letters, three ring letters and the plugboard pairs. The parser and writer live in one function. Example form: `I II III / ADU / AAA / AB CD` |
| Playfair | `playfair` | `playfair`, `/ciphers/playfair` | The keyword, letters only, repeated letters used once, J written as I |
| Hill | `hill` | `hill`, `/ciphers/hill` | The size (2 or 3) and the matrix entries in row order, one canonical text form |
| Rail fence | `rail` | `rail-fence`, `/ciphers/rail-fence` | The number of rails, 2 to 10 |
| Columnar | `columnar` | `columnar-transposition`, `/ciphers/columnar-transposition` | The keyword, letters only. The column order that the learner moved by hand is never part of the link |

The `CIPHER_PAGES` map gets an entry for each value. Its keys are the codec picklist values, and the tests check the keys against the picklist. The slug of each page is its folder name, which the registry reads.

The Enigma link carries rings and plugboard, because they are part of the key for encryption (D-02). The Enigma break state is never in a link.

Rules for every new link: the input is capped at 400 characters (the player limit), the link is capped at 2,000 characters, "Too long to share" follows Phase 2, and the wrong-cipher banner follows Phase 2 D-32 with the page names from `CIPHER_PAGES`.

### "Open in the lab" (the six new pages)

Each new page has "Open in the lab" in row 3 of its input panel, as the Phase 3 classical pages do. It navigates to `/lab` with the text in router state. The address is `/lab` with no fragment and no query string. The lab label reads "Ciphertext from the {page} page" for ciphertext and "Text from the {page} page" for plaintext. The helper text is the Phase 3 copy.

### Attack map rows and public anchors

The attack map columns and the stacked phone pattern are unchanged. Each new row has a row id, unique on its page. The rules of Phase 3 apply: the anchor on the row is `attack-<rowId>`, and a live demo container has the anchor `demo-<rowId>`. Row ids never change after release.

| Page | Row id | Technique id | Technique name | Cause | Feasibility | Demo kind | Demo anchor |
|------|--------|--------------|----------------|-------|-------------|-----------|-------------|
| Autokey | `primer-hill-climb` | `primer-hill-climb` | Primer hill climb | algorithm | practical | live-below | `demo-primer-hill-climb` |
| Autokey | `probable-word` | `probable-word` | Probable word | misuse | misuse-only | live-below-limited | `demo-probable-word` |
| Autokey | `per-chain` | `per-chain-chi` | Per-chain chi-squared | algorithm | toy-only | live-below-limited | `demo-per-chain` |
| Enigma | `crib-dragging` | `crib-dragging` | Crib dragging | misuse | misuse-only | live-below | `demo-crib-dragging` |
| Enigma | `staged-search` | `staged-search` | Staged ciphertext search | parameters | toy-only | live-below-limited | `demo-staged-search` |
| Playfair | `quadgram-anneal` | `quadgram-anneal` | Quadgram annealing | algorithm | practical | live-below | `demo-quadgram-anneal` |
| Playfair | `pair-scoring` | `letter-pair-scoring` | Letter-pair scoring | algorithm | practical | live-below | `demo-pair-scoring` |
| Hill | `known-plaintext` | `known-plaintext` (existing name "Known plaintext") | Known plaintext | algorithm | practical | live-below | `demo-known-plaintext` |
| Hill | `brute-force-2x2` | `brute-force-keys` (existing name "Brute force over keys") | Brute force over keys | parameters | practical | text-only | none |
| Rail fence | `brute-force-rails` | `brute-force-keys` | Brute force over keys | parameters | practical | live-below | `demo-brute-force-rails` |
| Columnar | `anagram-columns` | `column-anagramming` | Column anagramming | algorithm | practical | live-below-limited | `demo-anagram-columns` |

Rules for this table:
- The technique names of existing ids are copied exactly from the Phase 1 to 3 pages. Brute force is "Brute force over keys" and known plaintext is "Known plaintext". A technique id that appears on two pages has one name.
- The Autokey page's Kasiski test is not an attack row. It fails on Autokey, and the failure is shown in "What it leaks" (D-17). The Kasiski technique stays on the Vigenère page only.
- The Enigma "no letter maps to itself" rule is a property used inside the crib row. It is not a separate technique.
- Feasibility words follow the shared enumeration. Practical means the page runs it on a real text of the stated length.

Public anchors per page (each `attack-` anchor is on its row, each `demo-` anchor on a live demo container only):

| Page | Row anchors | Demo anchors (live rows only) |
|------|-------------|-------------------------------|
| Autokey | `attack-primer-hill-climb`, `attack-probable-word`, `attack-per-chain` | `demo-primer-hill-climb`, `demo-probable-word`, `demo-per-chain` |
| Enigma | `attack-crib-dragging`, `attack-staged-search` | `demo-crib-dragging`, `demo-staged-search` |
| Playfair | `attack-quadgram-anneal`, `attack-pair-scoring` | `demo-quadgram-anneal`, `demo-pair-scoring` |
| Hill | `attack-known-plaintext`, `attack-brute-force-2x2` | `demo-known-plaintext` |
| Rail fence | `attack-brute-force-rails` | `demo-brute-force-rails` |
| Columnar | `attack-anagram-columns` | `demo-anagram-columns` |

The attack index links to `#demo-<rowId>` for a live row and to `#attack-<rowId>` for every other row. A link that names an anchor scrolls to it after hydration, and the anchors are added to the list the page hash reader accepts (Phase 3, `sectionInHash`).

### Attack index (`/attacks`)

The index is built from the attack maps of the pages that exist. The six new maps add their entries without an edit to the index (Phase 3 Open Item 12). Phase 4 adds the technique names above. The summary line reads "{n} techniques on {m} pages" and is computed. Two rows gain entries on existing technique ids: "Brute force over keys" (rails and the 2 by 2 Hill row) and "Known plaintext" (Hill). The existing Caesar, affine and substitution rows keep their names.

### Shared component changes

| Component | Current location | Phase 4 change | Reason |
|-----------|------------------|----------------|--------|
| `StateGrid` | `app/ui/views/StateGrid.tsx` | Fixed at 4 by 4 (16 cells, `SIDE = 4`). Generalise it to `rows` and `cols` props, with 4 and 4 as defaults, so the AES output is unchanged. Add a regression test on the AES grid. The alternative is a new `MatrixGrid` on `useRovingGrid`. The generalisation is recommended | Playfair 5 by 5, Hill 2 by 2 and 3 by 3, the rail zigzag and the columnar grid all need other sizes |
| `Heatmap26` | `app/ui/analysis/Heatmap26.tsx` | Used unchanged for the Playfair digram view. The J row and column are empty by the rule and the page says so | The 26 by 26 grid is already accessible and tested |
| `ScoreCurve` | `app/algorithms/substitution/ui/ScoreCurve.tsx` | Move to `app/ui/analysis/ScoreCurve.tsx` with its copy as props. Phase 3 planned this move and did not make it | The Playfair annealing and the Enigma stage 2 climb both draw a score curve |
| `SearchRunner`, `ReplayPanel` | `app/algorithms/substitution/ui/` | Move to `app/ui/attacks/` with the copy and the unit name passed in (for example "swaps tried", "candidates tried") | Playfair, Enigma stage 2, Autokey primer climb and columnar climb all run a restarted search with replay |
| `RankedTable` | `app/ui/attacks/RankedTable.tsx` | Phase 3 props are used (`scoreNote`, `direction`, `limit`, `sourceColumn`, `practiceKeyRow`). `sourceColumn` gets the values "Primer", "Rails", "Width" and "Restart" | Ranking tables on five pages |
| `BreakSource` | `app/ui/attacks/BreakSource.tsx` | Used unchanged. Phase 3 wrote its location as `app/ui/analysis/`, which is wrong. The file is in `app/ui/attacks/` | Break source control on the four pages that use a practice text |
| `InputPanel` | `app/ui/input/InputPanel.tsx` | Key area slot (Phase 3). Used by all six pages | Key areas differ on each page |
| `TapeView` | `app/ui/views/TapeView.tsx` | Used for the Autokey key stream and for the Playfair pair tape | Phase 1 tape |
| `KasiskiTable`, `IocChart`, `LetterBars` | `app/ui/analysis/` | Used unchanged, with page copy as props. The Autokey side by side and the rail and columnar letter charts use them | Shared leak components |
| `SignalPath` | new, `app/algorithms/enigma/ui/SignalPath.tsx` | Flat signal path (Enigma only). Reads the tape and grid panes of the trace. No pane kind is added | D-01 |
| `RotorWindows` | new, `app/algorithms/enigma/ui/RotorWindows.tsx` | Rotor windows with notch marks and stepping words | D-01 and D-06 |
| `CribStrip` | new, `app/algorithms/enigma/ui/CribStrip.tsx` | Crib strip with the Slider and the possible or ruled-out marks | D-03 |
| `PairReverse` | new, `app/algorithms/playfair/ui/PairReverse.tsx` | The pair and its reverse, beside the digram heatmap. Its values are computed from the square | Playfair leak |
| `PlayfairSquare` | new, `app/algorithms/playfair/ui/PlayfairSquare.tsx` | Built on the generalised grid, with the pair rule overlay | D-13 |
| `MatrixSteps` | new, `app/algorithms/hill/ui/MatrixSteps.tsx` | Matrix, column vectors, dot product steps and the determinant panel | D-15 and D-16 |
| `RailZigzag` | new, `app/algorithms/rail-fence/ui/RailZigzag.tsx` | Zigzag grid with null cells and the read-off | TRAN-03 |
| `ColumnBoard` | new, `app/algorithms/columnar-transposition/ui/ColumnBoard.tsx` | Grid with pointer drag, the keyboard pick-up method and the Move buttons | D-19 |
| `IdentifyPanel` | new, `app/lab/identify/IdentifyPanel.tsx` | The identification section | D-07 to D-12 |
| `CopyLink`, `OpenInLab` | `app/share/` | Used unchanged on the six pages, with new codec values | D-17, D-18, D-21 |
| Icon map | `app/ui/Icon.tsx` | No new icon | No icon is needed |

### Trace fit

Phase 4 adds no pane kind and no format version. The shipped traces use the tape and grid panes that `app/trace/FORMAT.md` already defines, with `null` for empty grid cells, `order` set to `row` or `column`, and one link per changed cell. The Enigma flat signal path is a React view over the tape and grid panes. The planner checks each new trace with `traceViolations` before any page is built. If a trace needs a new pane kind, the planner stops and asks the user, because a new kind is a format version change (FORMAT.md rule).

## Surfaces

Focal point per screen: on Autokey, the key stream picture and the two Kasiski panels. On Enigma, the signal path and the rotor windows, and during a search the stage results. On Playfair, the square with its pair rule, then the digram view. On Hill, the matrix and the determinant panel. On the rail fence page, the zigzag. On the columnar page, the grid with its column headers. On the lab, the identification ranking once it is shown. Everything else on those screens is visually quieter.

### Shared page frame and input panel (the six new pages)

The algorithm header, teaching notice and section order are Phase 1 unchanged. Each new page has four sections in this order, with the Phase 1 section navigation: Overview, How it works, What it leaks, How it breaks. The header shows the breadcrumb "All pages / {family}", the Display title, the subtitle (Body, 68ch), and the status badge "Broken" with "as of 2026-12-23". No quantum marker, because no public-key component is on these pages.

The input panel keeps its Phase 1 shell and its Phase 3 slot (key area as a child). Row 1: the Mode toggle, the Example Select and "Reset to example". Row 2: the text field and the key area. Row 3: "Open in the lab" and "Copy link".

**Example Select (all six pages).** Each page offers its working example (default), a too-short example for each break, and the Phase 1 replace confirmation. The too-short example is named "Too-short example, {n} letters". It is the first {n} letters of the same page's working example, so it adds no new text and shows nothing of the practice passage, which stays hidden (D-20). The rail fence and columnar working examples have only 25 letters, so those two pages use the first 30 letters of chapter 1, the passage the other pages open with. Each example shows its source line under the text (book, chapter and public-domain note, with no key).

**Which passage is where (Phase 3 Decision A, applied to Phase 4).** Each page's practice ciphertext is a different passage from the same book. No practice passage overlaps the working example, the lab example, or another page's practice passage. The leak charts always use the working example, never the practice text, so the practice text is not shown before the break. The passages (chapter numbers are the page's source lines; the opening words are for the planner only, see Open Items 12) are:

| Passage | Chapter | Length | Used by |
|---------|---------|--------|---------|
| Opening of the book (the working example) | 1 | 302 letters | Autokey, Enigma, Playfair and Hill working examples |
| Lab analysis example (Phase 3, unchanged) | 1 | The first 300 letters of the opening, as Vigenère ciphertext with the key CIPHER | The lab's default (`ANALYSIS_EXAMPLE` in `app/algorithms/vigenere/examples.ts`, selected in `app/lab/LabPage.tsx`) |
| Caesar practice (Phase 3) | 1 | 200 letters | Caesar (Phase 3) |
| Affine practice (Phase 3) | 2 | 200 letters | Affine (Phase 3) |
| Substitution practice (Phase 3) | 3 | 400 letters | Substitution (Phase 3) |
| Autokey practice | 59 | 200 letters | Autokey break (primer hill climb, probable word, per-chain) |
| Enigma practice | 35 | 501 letters | Enigma break (crib dragging, staged search) |
| Playfair practice | 43 | 603 letters | Playfair break (quadgram square search) |
| Rail fence practice | 3 | 104 letters | Rail fence break (hand counts and ranking) |
| Columnar practice | 38 | 200 letters | Columnar break (hand board and search) |

The lengths are the letters the page uses, cut at the end of the word that reaches the target length, as Phase 3 does. The Phase 3 passages are shown at their stored lengths.

**Working example.** It opens in Encrypt mode, so the learner sees the cipher with its own key. The working text for the four keyed pages (Autokey, Enigma, Playfair, Hill 2 by 2) is the opening passage of Pride and Prejudice, chapter 1, the two paragraphs from "It is a truth universally acknowledged" to "daughters.". It is 302 letters once non-letters are removed (Project Gutenberg eBook 1342, public domain in the United States). The rail fence and columnar pages use the standard worked example WEAREDISCOVEREDFLEEATONCE, and the Hill 3 by 3 page uses its own worked example. The build test checks that the passage is the text in the committed corpus file.

**Practice ciphertext and the hidden key (the four pages with a break that needs a key).** Autokey, Enigma, Playfair and the columnar page use a practice ciphertext from the stored example data, with the key hidden in the interface. The rail fence page uses a practice ciphertext with its rail count hidden. The Hill page has no practice ciphertext, because the learner supplies known pairs.

- Break source control: the Phase 3 `BreakSource` component, labelled "Break this ciphertext", with "Practice ciphertext" (default on load) and "Ciphertext from the input".
- The practice key is shown only when the page's disclosure rule allows it. Autokey and Enigma and Playfair and the columnar page: after a matching check, or after the confirmed give-up control. The rail fence page: in the ranking, as Caesar does in Phase 3.
- The check control is a secondary button that compares the top result with the practice key. It reveals the key only on a match, and a check that does not match says so and keeps the key hidden. Per page: Autokey "Check the top primer"; Enigma "Check the top settings"; Playfair "Check the top square"; columnar "Check the top width". The rail fence and Hill pages have no check control: the learner judges the result, and the page does not mark it.
- "Give up and show the practice key" sits at the end of the break section, after the results, in a row of its own away from the Run button. It opens a Dialog: heading "Show the practice key?", body "This ends your try at this break. The practice key will be shown. You can run the break again afterwards.", buttons "Show the key" and "Keep trying". The buttons use the built ReplaceDialog styles: "Keep trying" in the default control-button style, and "Show the key" in the control-button--danger style that the built dialog gives its confirm button. The copy does not call the action destructive, and the style is kept as built, so the planner may change it only with a change to the shared dialog.
- A change to the break source, the input, the mode or the key clears any check, reveal, ranking and search result (Phase 1 CR-02).
- Copy link never restores the break source, the practice key, any check, reveal, ranking, search result or crib mark. On opening a link, the break returns to its initial state.

**Reliability note placement (C56 rule).** For a search run, the reliability note is above the Run button, so the expected rate is shown before the run (D-20). For a hand ranking (rail fence, columnar), the note sits under the ranking, after the ranking is pressed.

**Run and progress.** The Phase 1 runner applies. The progress bar is 4px, labelled "Attack progress". Start, finish, cancel and failure are announced politely. Progress ticks are not announced. Escape cancels a running search when focus is in the run area.

**Attack states shared by the four searches.** "No search run yet. Press Run to start." Before the run. "Starting the search." while the worker starts or loads its table. "Partial. Cancelled after {n} of {total} {unit}." after a cancel, with the ranked results so far. "The search stopped: {reason}. Your input is unchanged." after a stop. The unit is "restarts" for the climbs, "candidates" for both Enigma stages and "steps" for the Playfair climb.

---

### 1. Autokey page (`/ciphers/autokey`)

**Overview.** Summary (three sentences, Body, 68ch): "Autokey starts with a short primer. After the primer, the key is the plaintext itself, so the key does not repeat the way a Vigenère key does. This page shows why the repeat test fails on Autokey, and which attacks still work."

Facts list (Phase 1 definition list): Formula (KaTeX: `C_i = (P_i + K_i) \bmod 26`, then `K_i = \text{primer}_i` for i up to the primer length k, and `K_i = P_{i-k}` after it). Key (a primer of 1 to 12 letters). Block size (none, letter by letter). Alphabet (26 capital letters). Input rule (other characters pass through unchanged and do not move the key). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "Why the key stops repeating" (the key after the primer is the plaintext, so it repeats only where the plaintext repeats) and "Why the repeat test fails" (the repeat test needs repeats that share a distance factor, and Autokey gives few).

**How it works.** Visual column, in this order:

1. The key stream picture. One picture with three rows in the same columns: "Plaintext", "Key", "Ciphertext" (the plaintext sits above the key so each link line is short). It shows a window of up to 15 letters, or 8 at phone width, that follows the current step, and outlines the current column in every row. The key row has the primer cells first, drawn with a dashed outline and labelled "primer" in the legend, then the copied cells, drawn with a solid outline and a shaded fill and labelled "from plaintext". The two kinds differ by outline as well as colour. Each step draws one link line, from the plaintext letter i-k to key letter i, in the gap between the plaintext row and the key row, so it crosses no text. A link whose plaintext letter lies left of the window is not drawn, and the picture says so (Label, muted): "The plaintext letter for the current key letter is left of this window." Caption (Label, muted): "The key row is the primer, then the plaintext itself. Each line shows the plaintext letter that became the key letter." The player draws no tape window under the picture.
2. Header line of the player (Label): "Encrypt, step 7 of 300" or "Decrypt, step 7 of 300", then "Letter 8 of 12 in the listing".
3. The tape and the transport bar (Phase 1).

Decrypt mode adds one line under the key picture (Body, muted): "In decryption each recovered letter joins the key, so the key grows as you read."

Panel column: the pseudocode (step ids `init-primer`, `primer-part`, `from-text`, `shift`, `emit`, following C60), the worked step and the explanation.

Key area (in the input panel): one text field, labelled "Primer", default LEMON (the working example and the Kasiski panels use it). Helper (Label, muted): "1 to 12 letters. After the primer, the plaintext becomes the key." Error copy: "Enter 1 to 12 letters. Digits and symbols are not part of a primer." Empty copy: "Enter a primer to encrypt. The primer is the start of the key."

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Autokey's key comes from the message, so the key repeats only where the message repeats. The repeat test looks for those repeats, and on Autokey it finds very few."

Visual: "Kasiski on both ciphertexts", two panels side by side on desktop and stacked on phone, each with the shared `KasiskiTable` and the shared `IocChart` by key length:
- Left panel, heading "Vigenère, key LEMON": the repeat test on the Vigenère ciphertext of the working passage.
- Right panel, heading "Autokey, primer LEMON": the repeat test on the Autokey ciphertext of the same passage.

Both panels use the same keyword, LEMON, and the same 302 letters, so the cipher is the only difference.

Repeat distances are the gaps between consecutive occurrences of the same three-letter sequence. Each panel states its result in one sentence, computed from the distances, with the rules below (Choice C75):
- Fewer than 3 repeat distances: "Few repeats were found, so the test has little to count."
- Otherwise the factor k from 2 to 20 that divides the most distances is taken (the smaller k on a tie). If k divides at least half of the distances: "The repeats point to key length {k}."
- Otherwise: "The repeats do not point to one key length."

For the working passage the left panel has 9 repeat distances, 5 of them divisible by 5, and reads "The repeats point to key length 5." The right panel has 3 repeat distances, 1 of them divisible by 5, and reads "The repeats do not point to one key length." The build test asserts both sentences. (Values computed on the working passage.)

Caption (Body, above the panels): "Kasiski counts the distances between repeated letter sequences. For a repeating key, the distances share the key length as a factor. Autokey's key includes the plaintext, so its repeats are rare and their distances rarely share one factor."

Example note (Body, muted): "The same keyword and the same text are used on both sides. Only the cipher differs. In this text the Vigenère panel finds the key length, and the Autokey panel does not."

Limits (Body): "This test failed on one text. Kasiski can also fail on short Vigenère text. A test that finds nothing is not proof of a long key."

**How it breaks.** Heading "How it breaks". Intro (Body): "These attacks work on Autokey, with their limits stated. Each one searches the primer, not the whole key."

1. The attack map (Phase 1 columns). Rows: primer hill climb, probable word, per-chain chi-squared (see the attack map table in Shared Pieces).
2. Break source control ("Break this ciphertext") and the practice ciphertext of 200 letters with its primer hidden. The practice text is the first 200 letters of chapter 59 of the same book. It begins with a greeting, so the probable word below is that greeting. Its primer is SISTER (6 letters), hidden. Source line: "Pride and Prejudice, chapter 59, Project Gutenberg eBook 1342. The primer is not shown."

**Primer hill climb** (`demo-primer-hill-climb`, live, below):
- Primer length ToggleGroup, labelled "Primer length": "Try every length" (default) and "One length". With "One length" a NumberField appears, 1 to 12, default 5. Helper (Label): "Try every length runs one climb for each length from 1 to 12, and ranks all the results together. You do not need to know the length."
- Reliability note above the Run button (lead "Reliability", body from the file): with "One length", "At {n} letters with a primer of {k} letters, the search found the exact primer in {s} of {t} runs, with 20 restarts. {band}." With "Try every length", "At {n} letters, with every primer length from 1 to 12, the exact primer was ranked first in {s} of {t} runs. {band}." The band word is its own sentence: "Usually works.", "Marginal." or "Often fails.". For a length the file does not hold, the note names the nearest measured lengths as the per-chain test does. Otherwise the body reads "Not measured for {n} letters with {setting}. The search runs anyway." (The lookup rule is in Reliability.)
- Button "Run the primer search" (secondary style, 40px).
- Results: `RankedTable` with columns Rank, Length (the primer length, mono 16px), Primer (mono 16px, intermediate role), Score ("Higher is closer to English", quadgram sum), and Preview (first 32 letters, mono). Row 1 carries "Top". Limit 10 rows. Scores are comparable across lengths, because every candidate decrypts the same ciphertext.
- Result line (Body): "The best primer is {P}, length {L}. Its score is {x}. The next best is {Q}, with {y}." Shown without the practice key.
- Button "Check the top primer" (secondary). This is the check control for this attack: it compares the top primer with the practice primer. On a match: "Matches the practice key. The primer is {P}." and the key is revealed. Otherwise: "This is not the practice primer. The key stays hidden."
- Button "Replay the best restart" (secondary), shown after a climb run. It uses `ReplayPanel`. One step is one change to a primer letter. The hill climb accepts only a change that raises the score, so each step raised it (the planner confirms this in the climb code). Copy: "Each accepted letter change raised the score." The replay shows the steps of the best restart, with a log capped at 200 steps, and says so when the log is cut. Under "Try every length", the replay is for the length with the top result.

**Probable word** (`demo-probable-word`, live, limited):
- Field "Probable word at the start", mono 16px, letters only, 2 to 12 letters, default "MYDEARLIZZY" (11 letters, the greeting that opens the practice passage, which is the start of the practice text). Helper (Label): "A word the message probably starts with. The attack places it at the start of the ciphertext. The default word is chosen to work on this passage. For other text, type the word you expect there. The check below tells you whether it fits the primer length." The default word is the true start of the practice text, so the default run has a true answer to find. It is 11 letters, 6 more than the default primer of 5, so the check has six later key letters to test. With the default length the word does not fit, and the check says so.
- NumberField "Primer length", 1 to 12, default 5. Helper (Label): "The length to test. Where the word is longer than the primer, the page checks the length against the word."
- Rule text (Body, always shown): "The word gives a key letter at each of its positions. The first {k} key letters are the primer. When the word is longer than the primer, each later key letter must copy a letter of the word, and the page checks that. A primer longer than the word is not checked, and the letters the word does not reach are filled by a search."
- Result when the word fixes the whole primer (Body): "The word fixes all {k} primer letters: {P}. {c} later key letters agree with the word." When a later key letter disagrees: "{c} later key letters disagree with the word, so the word does not fit a primer of {k} letters." When the word does not reach the whole primer: "The word fixes {a} of {k} primer letters: {letters}. A search fills the other {k minus a}."
- Result when the word is exactly the primer length (no later letters): "The word fixes all {k} primer letters: {P}. It has no letters after the primer, so it does not test the length."
- Reliability note above Run: where the word is longer than the primer, "The word fixes the whole primer, so no search is needed. The check decides the length." Where the word is exactly the primer length: "The word fixes the whole primer, so no search is needed. It has no letters after the primer, so it does not test the length." Where it does not: "At {n} letters with the word {word} and a primer of {k} letters, the search filled the rest and found the exact primer in {s} of {t} runs. This is {band}." Not measured: "Not measured for this word and primer length. The search runs anyway." The partial-word rates are measured before release (Open Item 25).
- The shared give-up control sits at the end of the break section, after the probable word and per-chain attacks.
- Button "Run the word check" (secondary, 40px). Its width is its label's, not the card's, so it does not stretch across the card. It places the word at the start of the ciphertext, sets the key letters the word gives, tests the later key letters against the word, and, where the word does not reach the whole primer, fills the rest with the per-chain chi-squared test: each missing primer letter controls its own chain, so the page tries all 26 letters for that chain and keeps the best. This is one full pass and not a climb, so it has no replay. Result: the lines above and the preview. This button never reveals the key. The check against the practice key is "Check the top primer" in the primer attack above.

**Per-chain chi-squared** (`demo-per-chain`, live, limited):
- Primer length NumberField, 1 to 12, default 5.
- Explanation (Body, inside the card, before the field): "Each primer letter is found from one chain of letters, taken every k places, and each chain is scored alone. An error in an early letter carries into the later ones, so long primers fail."
- Reliability note above Run: "At {n} letters with a primer of {k} letters, the primer was exact in {s} of {t} runs. {band}." The band word is its own sentence: "Usually works.", "Marginal." or "Often fails.". For a length the file does not hold, the note names the nearest measured lengths with their counts from the file: "Not measured for a primer of {k} letters. At {n} letters, {a} letters worked in {s} of {t} runs and {b} letters in {s} of {t}." Where the file holds no row at that text length, the note reads "Not measured for {n} letters with a primer of {k} letters. The search runs anyway."
- Result: for each primer position, the best three letters with their chi-squared values in a small table, then the primer they give (Body). Then the preview of the first 32 letters, decrypted with that primer (mono 16px), and the sentence (Body): "Check the preview. A wrong letter spoils every {ordinal} letter after it.", where {ordinal} is the primer length in words (fifth for 5, sixth for 6). For a length of 1 the sentence reads "A wrong letter spoils every letter after it.", because one chain makes every later letter depend on the wrong letter.

**Limits of the three attacks (Body, under the rows).** "The primer hill climb is the first attack on this page. Its rates come from many random samples of the book, and each rate names its length. The word attack depends on the word. The per-chain test is the contrast for short primers: it is toy-only, and its reliability note says how far it works."

**States (Autokey).**
- Empty before any run: "No search run yet. Press Run to start."
- Text below {m} letters: the Run button stays enabled, and the reliability note reads "Not measured below {m} letters. The search runs anyway." (D-20: short text is never blocked.)
- Too-short example, 50 letters with a primer of 12 letters: its reliability note reads the band the file gives for that cell (Often fails when the file says so).
- Invalid primer: the field shows the error copy above, the search does not start, and the last valid primer stays in the results.

**Keyboard (Autokey).** The primer field and the NumberFields use their own keys. The tape uses the Phase 1 player keys. The ranking rows are not interactive. The break source and the Dialog follow Phase 1.

**Screen reader (Autokey).** The key stream picture is named "Key stream, {n} letters: primer {P}, then plaintext letters". Each derived key cell is named "key letter {i}, the plaintext letter {j}". The two Kasiski panels are headed by their keys, so a screen reader reads "Vigenère, key LEMON" and "Autokey, primer LEMON", then each result sentence.

**Motion (Autokey).** The current cell and its link line change without motion, or with 200ms when the step changes. Reduced motion: 0ms (see Motion).

---

### 2. Enigma page (`/ciphers/enigma`)

**Overview.** Summary (Body, 68ch): "The Enigma machine passed each letter through a plugboard, three rotors and a reflector. The rotors step before each letter, so the same letter usually gets a new output as the rotors move. A letter never encrypts to itself. This page shows the path, the stepping, and two attacks with their limits."

Facts list: Formula (no single formula; a sentence: "Each letter passes the plugboard, the right, middle and left rotors, the reflector, and then back through the same rotors and the plugboard."). Key (three rotors chosen from I to V in order, reflector B, three window positions, three ring settings, up to 10 plugboard pairs). Block size (none, letter by letter). Alphabet (26 capital letters). Input rule (spaces and punctuation are removed and do not step the rotors). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "Why no letter maps to itself" and "Why the rotors step".

**How it works.** Visual column, in this order:

1. The signal path (`SignalPath`), a flat picture. Desktop: one row of boxes, Letter in, Plugboard, Right rotor, Middle rotor, Left rotor, Reflector B, then the return path back through Left, Middle, Right and Plugboard to Letter out. The forward line runs above the boxes, the return line below them. Phone: the same order from top to bottom, with the return path drawn up the left edge.
   - Letter in and Letter out are plaintext and ciphertext role cells.
   - The plugboard box is key role (amber, dashed border). Its cables are drawn as key lines.
   - Each rotor box is key role for its window letter. The reflector box is intermediate grey with the label "Reflector B", since it is fixed.
   - The internal path is an intermediate dotted line. The current box has a 2px accent outline.
   - Caption (Label, muted): "One line goes in and comes back out. It passes through the same rotors twice, once forward and once back, The rotors turn before each letter, so the wiring changes with each press."
   - Step header (Label): "Letter 8 of 12. Right rotor, forward." (the box names in the header follow the step).
2. The rotor windows (`RotorWindows`): three windows, labelled "Left", "Middle", "Right", each with its window letter in mono 20px. The notch letter of each rotor has a small triangle and the word "notch". Caption (Body): "Before each letter the right rotor steps. The middle rotor steps when the right rotor passes its notch. The left rotor steps when the middle rotor passes its notch. The middle rotor can step twice in a row."
3. The double step example. Button "Show the double step" (secondary). Pressing it sets rotors I, II and III, window ADU, and the three-letter message "AAA" in Encrypt mode, and it moves the player to the start. A short table then shows each press:
   - "Press 1: ADU to ADV. The right rotor steps."
   - "Press 2: ADV to AEW. The right rotor passes its notch, so the middle rotor steps."
   - "Press 3: AEW to BFX. The middle rotor is at its notch, so it steps again, and the left rotor steps with it. The right rotor also steps."
   Body under the table: "The middle rotor moved on two presses in a row. A counter would not do that." The double step example works straight away (D-06). If the learner has changed the text or the key, the replace dialog asks first, with the same buttons as the example select: "Replace input" and "Keep my input" (review A-15).
4. Header line, the tape of letters, the transport (Phase 1), and two buttons: "Previous letter" and "Next letter" (secondary), in that order. They move by whole letters, so a learner can skip the sub-steps of one letter. The player keys still play, pause and step. The step player shows at most 400 letters. A longer text says "Only the first 400 letters are shown in the step player." The count is in letters, not characters, so spaces and punctuation do not count (review A-17).

Key area (in the input panel): three one-letter fields, labelled "Window, left", "Window, middle" and "Window, right". Helper (Label, muted): "The start positions of the rotors. Letters only."

Error copy: "Enter one letter for each window position." Empty: "Enter three window letters to encrypt."
While a field holds an invalid value, the output keeps the last valid key, and a line under the key fields says so: "The output uses the last valid key, {key}. Fix the field to update it." ({key} is the key form of the last valid settings.) Copy link and Open in the lab stop until the fields are valid: Copy link reads "Fix the key first. No link is made with this key." and Open in the lab reads "Fix the key first. No ciphertext is made with this key." (review A-05).

**More settings** (Collapsible, closed by default, below the key area; title "More settings"):
- Rotors: three Selects, labelled "Left rotor", "Middle rotor" and "Right rotor", options I to V. Error when two positions match: "Each rotor can be used once. Rotor {N} is used twice."
- Rings: three Selects, labelled "Left ring", "Middle ring" and "Right ring", options A to Z, default A (neutral).
- Plugboard: a text field labelled "Plugboard pairs", mono 16px. Helper (Label): "Up to 10 pairs, such as AB CD EF. A letter can be in one pair only." Errors: "Enter pairs of two different letters, such as AB CD." and "A letter is in two pairs: {L}." and "Up to 10 pairs. This plugboard has {n}."
- Note under the group (Body, muted): "Rings and plugboard are part of the key for encryption. The search below assumes the rings are AAA."

Working example: the Pride and Prejudice opening passage (302 letters), rotors I, II and III, reflector B, window AAA, rings AAA, plugboard "AB CD". The default is Encrypt mode.

**What it leaks.** Heading "What it leaks". Summary (Body, first): "No letter maps to itself. The reflector never wires a letter to itself, so the path never returns the letter it started from. The same letter pressed again usually gives a different output, because the rotors have moved. An output can repeat."

Visual: "Same letter, five presses". Row 1: five letters A in plaintext role. Row 2: the five outputs in ciphertext role. For the check settings (rotors I, II and III, reflector B, rings AAA, window AAA, no plugboard), the outputs are read from the committed check file, which holds the outputs of the check settings (B, D, Z, G, O at the time of writing). Each output names its press number. Below the picture (Body): "None of the outputs is A. In this run the five outputs differ. A repeat is possible in a longer run: with these settings, pressing A gives {letter} at press {p} and again at press {q}." Every value in that sentence is computed from the settings, not typed. At the time of writing, p is 1 and q is 13 for the letter B.

Limits (Body, muted): "This picture shows one message at one setting. It does not show the rotor order or the start position, and it does not show that the cipher is safe."

Collapsible "About the checks" (closed by default, Body). The rotor wirings and reflector B come from a cited table, and the machine is checked by round-trip, stepping and no-self-map tests. Two states of the last sentence, decided by the planner's test (Open Item 21):
- Until the engine passes a published worked message with known settings: "No published full-machine test vector is claimed for this page."
- If it passes: "The engine reproduces the worked message from {source}, with settings {settings}." The source title, its citation and the settings are template values from the committed test file.

**How it breaks.** Heading "How it breaks". Intro (Body): "Two attacks. Crib dragging is done by hand first, and then the search runs. The search assumes the rings are AAA and handles up to 4 plugboard pairs."

Attack map rows: crib dragging, staged ciphertext search.

**Break source first.** Both breaks start with the break source control ("Break this ciphertext"). The practice ciphertext is the first 501 letters of chapter 35 of the same book (Project Gutenberg eBook 1342), which begins "Elizabeth awoke the next morning". It is a different passage from the working example. Its settings are rotors II, IV and V, window KEY, rings AAA and four plugboard pairs (EZ, KP, LM, BD), all hidden. The message has four pairs, the count the measured rate uses (the 500-letter row with 4 pairs, 18 of 20). Source line: "Pride and Prejudice, chapter 35, Project Gutenberg eBook 1342. The settings are not shown." Crib dragging slides the crib along the ciphertext the control names. With "Ciphertext from the input", it slides along the input.

**Crib dragging, by hand** (`demo-crib-dragging`, live, below):
- Heading (Heading): "Crib dragging, by hand". Body (intro): "A crib is a word you think is in the message. Slide it along the ciphertext. At any position where a crib letter matches the ciphertext letter above it, that position is ruled out, because the message letter at that position can never be the letter the machine printed."
- Field "Crib", mono 16px, letters only, 2 to 26 letters, default "THE". Helper (Label): "A word or phrase you expect in the message. The default THE occurs in the practice text at {count} places, and one of them is the true position." The true position is never ruled out, because a letter never encrypts to itself. (The count is a template value computed from the practice text.)
- Slider "Crib position". Value text (Body): "Crib starts at letter {p}. It covers letters {p+1} to {p+len}." Range 0 to (ciphertext length minus crib length). Keyboard as Phase 1 sliders.
- CribStrip: row 1, the ciphertext letters (ciphertext role); row 2, the crib letters under them at the slider position (intermediate role). Clash cells have a cross, the word "Clash", and a 2px dotted outline. The strip shows the crib and up to 8 ciphertext letters on each side of it, not the whole message. The full list of positions is in the Mark table below.
- Position result (Label, under the strip): "{n} clashes here. This position is ruled out." or "No clashes here. This position is possible."
- Button "Mark every position" (secondary). When pressed, a table opens (Collapsible, open): columns Position, Result. Each row reads "Possible" or "Ruled out, clash at letter {i}". Summary line (Body): "{p} of {total} positions are possible. This narrows the positions. It does not find the key." Empty copy: when the crib field is empty, the table does not open, and the text reads "Enter a crib first. Nothing to mark." (Label). The table opens only when the crib has at least two letters.
- Button "Clear the marks" (secondary). It resets when the crib or the ciphertext changes.
- Caption (Body, muted, after the table): "Each possible position still needs the rotors to be checked. Crib dragging does not find the rotors or the plugboard."
- Empty states: crib empty: "Enter a crib of 2 to 26 letters." Crib longer than the ciphertext: "The crib is longer than the ciphertext. Shorten the crib."

**Staged ciphertext-only search** (`demo-staged-search`, live, limited):
- Heading "Staged ciphertext-only search". Intro (Body): "The search assumes the rings are AAA. It finds the rotors and start positions first. Then it looks for up to 4 plugboard pairs. Each stage shows its own result. Rings that are not AAA make the search less reliable: stage 1 scores every rotor order and start position with the rings at AAA, so when the real rings differ, the middle and left rotors step at other points, part of the message decrypts wrongly, and the score ranks the wrong settings."
- Break source control ("Break this ciphertext"), as set out above. Practice ciphertext: 501 letters from chapter 35, rings AAA, four plugboard pairs (EZ, KP, LM, BD), all hidden. Source line: "Pride and Prejudice, chapter 35, Project Gutenberg eBook 1342. The settings are not shown."
- Setting "Plugboard pairs to try" NumberField, 0 to 4, default 4. Fixed text (Label): "Rings assumed: AAA. This search does not change them."
- Reliability note above Run (lead "Reliability"): "At {n} letters, with 4 plugboard pairs, rings AAA, the top 20 stage 1 candidates and 20 restarts, the whole message was recovered in {s} of {t} runs. This is {band}." For a length below 100 (the shortest measured length, from the file), the body reads: "Not measured for {n} letters with 20 restarts. The shortest measured length is 100 letters. The search runs anyway."
- Button "Run the staged search" (secondary).
- Stage 1 panel (Heading "Stage 1: rotors and start positions"). Intro (Body): "Tries all 60 rotor orders and all 17,576 start positions. That is 1,054,560 candidates. Each is ranked by letter statistics." Result (after the run): "Stage 1 ranks {rotors} at {window} first. The next best scores {x} and is {rotors2} at {window2}." Table: `RankedTable`, Rank, Rotors, Window, Score, "Preview without plugboard" (stage 1 has no plugboard, so the preview is the decrypt with an empty board; review A-19), top 10 rows.
- Stage 2 panel (Heading "Stage 2: plugboard pairs"). Intro (Body): "Takes the 20 best stage 1 candidates in rank order. For each one it climbs the plugboard by swapping letters, with 20 restarts, and keeps the best result. The unit is a candidate: one of the 20 stage 1 settings. Restarts are not counted in progress." The planner confirms that this is the method the measured rates used (Open Item 27). Progress line (Label, polite): "Stage 2: {k} of 20 candidates tried." `ScoreCurve` with restart markers for the candidate being climbed. Result: "Stage 2 found {n} pairs from candidate {k}: {pairs}." or "Stage 2 found no pairs from the 20 candidates. The start setting stays."
- Result line after both stages (Body): "The decrypted text starts with: {preview}."
- Button "Replay the best restart" (secondary). Shows the accepted swaps one at a time (`ReplayPanel`). Copy: "Each accepted swap raised the score." The copy ships only if the climb code accepts no other move (Open Item 27).
- Limits (Collapsible, open after the run, always in the DOM): 
  - "The search tries at most 4 pairs. With 6, 8 or 10 pairs it recovered {s} of {t} messages each at {n} letters." Used when the longest rows of 6, 8 and 10 pairs in the file share a length and a result (today: 0 of 20 each at 500 letters). If they differ, the file's values are listed, one sentence for each pair count, for example "This search tries up to 4 pairs. In testing, a message with {p} pairs at {n} letters was recovered in {s} of {t} runs with 20 restarts." A pair count the file lacks reads "Not measured at {p} pairs."
  - "With rings other than AAA, the search found the message in {s} of {t} runs at {n} letters with 4 pairs and 20 restarts. The rings are assumed, so this search does not set them." (Today: 0 of 30 runs at 300 letters.)
  - "In testing, stage 1 took {b} seconds to build its table and {s} seconds to search {n} letters, in one browser worker on the machine it was measured on."
- Input cap line (Label): "This search tries up to 4 pairs. Your message uses {n} pairs. The search will not find a message with more than 4 pairs." (shown when the source is the input and the plugboard has more than 4 pairs)

**States (Enigma).**
- Before a run: "No search run yet. Press Run to start the staged search."
- Stage 1 running: "Stage 1: {n} of 60 rotor orders tried." The bar counts the same rotor orders. Before the first progress report the stage 1 wording is "Stage 1 is running. Stage 2 starts when stage 1 finishes."
- Stage 2 running: "Stage 2: {k} of 20 candidates tried." The progress bar counts candidates, not restarts.
- Partial after cancel: "Partial. Cancelled in stage {s} after {n} of {total} {unit}."
- Stopped: "The search stopped: {reason}. Your input is unchanged."
- Plugboard or window invalid: the errors above; the search does not start.
- Button "Check the top settings" (secondary), shown after a search. This is the check control on this page. It compares the top result's rotors, window and plugboard pairs with the practice settings. On a match: "Matches the practice settings." and the settings are revealed. Otherwise: "These settings are not the practice settings. The settings stay hidden."
- "Give up and show the practice key" (the shared give-up control, see Shared pieces), after the results. On this page it is shown for the practice text only, and its reveal too, because the practice key does not belong to the learner's own text (review A-14).
- Found: the stage 2 result names the pairs. The decrypted preview is shown only after a matching check or a confirmed give-up.

**Keyboard (Enigma).** The window fields, Selects, NumberField and text fields keep their own keys. The crib Slider follows Phase 1 (arrows, Home, End, Page Up and Page Down). Player keys do not fire inside these controls. The Next and Previous letter buttons are normal buttons. Escape cancels the search when focus is in the run area.

**Screen reader (Enigma).** The signal path has a visually hidden ordered list with the same steps in words: "Letter in, {L}. Plugboard. Right rotor, forward. Middle rotor, forward. Left rotor, forward. Reflector B. Left rotor, back. Middle rotor, back. Right rotor, back. Plugboard. Letter out, {M}." The rotor windows read "Left window {L}, middle window {M}, right window {R}", and the notch is named "notch". The crib strip is read as "Crib letter {i} of {len} at ciphertext letter {j}, clash" or "no clash". Each stage's result is announced politely when it finishes.

**Motion (Enigma).** The active box outline and the path line change in 200ms on each step. The window letter changes instantly. The crib position moves instantly. Reduced motion: 0ms for all (see Motion). Playback still advances at the chosen speed.

---

### 3. Playfair page (`/ciphers/playfair`)

**Overview.** Summary (Body, 68ch): "Playfair encrypts letters in pairs, using a 5 by 5 square made from a keyword. It changes single letters into pairs, but the counts of pairs still show patterns. This page shows the square rules, a digram view of the ciphertext, and a quadgram search with its text length and time budget."

Facts list: Formula (in words: "Each pair is replaced by a pair from the square. The rule depends on the position of the two letters: the same row, the same column or a rectangle."). Key (a keyword that fills the square, then the other letters in alphabet order, 25 letters with J written as I). Block size (pairs of letters). Alphabet (25 letters, with I and J sharing one cell). Input rule (letters only; a double letter inside a pair is split with X; an odd last letter gets X). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "How the square is filled" and "Why quadgrams score better than letter pairs".

**How it works.** Visual column, in this order:

1. The square (`PlayfairSquare`): 5 by 5 cells, key role (amber, dashed border), with the rows and columns numbered 1 to 5 in Label size. The pair being encrypted has its two plaintext letters outlined in plaintext blue; the output pair has its two letters in ciphertext role. A dotted line joins the two letters of the pair.
2. The rule words under the square (Label): "Same row", "Same column" or "Rectangle", one for the current pair. Their sentences (Body):
   - Same row: "Each letter moves one place to the right, and the square wraps at its edge."
   - Same column: "Each letter moves one place down, and the square wraps at its edge."
   - Rectangle: "Each letter takes the letter in its own row, in the other letter's column."
3. The conventions (Label list, always shown): "I and J share one cell, so J is written as I." "A double letter inside a pair is split with X. BALLOON becomes BA LX LO ON." "A pair of two X letters is split with Q." "If the text has an odd number of letters, X is added at the end."
4. The step player: one step per pair. The tape shows the plaintext pair in plaintext role and the output pair in ciphertext role. The step text names the rule (for example, "HI is a rectangle: H takes the letter in its row and in I's column").
5. Header line, tape, transport (Phase 1).

Key area (input panel): one text field, labelled "Keyword", mono 16px. Helper (Label, muted): "Letters only. Spaces are dropped. A letter used twice counts once. J is written as I." Error copy: "Use letters only." Empty copy: "Enter a keyword to encrypt. The square is made from it."

Working example: keyword PLAYFAIR, text: the Pride and Prejudice opening passage (302 letters, 155 pairs after the fillers are added).

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Playfair changes single letters into letter pairs. Counting the pairs of the ciphertext, as they are read from the start, shows which pairs occur and which never do. Two rules shape the counts: a pair never has two equal letters, and a pair and its reverse encrypt to a pair and its reverse."

Visual: the digram heatmap (`Heatmap26`) of the ciphertext pairs, with its readout and the Phase 3 cell names ("{P} then {Q}: {n} times, {pct} percent of {total} pairs."). Caption (Body): "Rows are the first letter of a pair, columns the second. The pairs are the non-overlapping pairs read from the start of the ciphertext of the working example: {pairs} pairs from {letters} letters of the working example. The leak view never uses the practice text. They are not every adjacent couple. J never appears in Playfair ciphertext, so its row and column stay empty."

Beside the heatmap, the pair and its reverse (`PairReverse`, Body in a small box): "{P}{Q} becomes {C}{D}. The reverse, {Q}{P}, becomes {D}{C}." For the working key the example is HI: "HI becomes EB. IH becomes BE." These values are computed from the square, and the build test checks the rule for every ordered pair of different letters. Below it (Label): "Pairs with two equal letters in the ciphertext: {k}. Two different letters always give two different letters, so this count is 0 by the rule."

Second visual: the ciphertext letter counts (`LetterBars`) with the English reference line.

Limits (Body): "The picture shows the ciphertext only. It does not show the key or the message. A pattern in pairs is a clue for the search below, not a result."

**How it breaks.** Heading "How it breaks". Intro (Body): "The search tries squares. It scores each guess by English quadgrams, which are groups of four letters in the text that the guess would decrypt the ciphertext to, and it keeps the best. The text length and the budget decide whether it finds the message."

Attack map rows: quadgram annealing and letter-pair scoring (both live, below, because the break panel offers both scorers).

- Break source control. Practice ciphertext of 603 plaintext letters (612 letters after the fillers), from the first 603 letters of chapter 43, which begins "Elizabeth, as they drove along". It is a different passage from the working example. Keyword BRIGHTEN hidden. Source line: "Pride and Prejudice, chapter 43, Project Gutenberg eBook 1342. The keyword is not shown."
- Score ToggleGroup (labelled "Score guesses with"): "Quadgrams (recommended)" and "Letter pairs only". Helper (Label): "Letter pairs only uses the same fixed iteration count as quadgrams, for the same text length. Its rate is shown above the run, and it is measured on that count (Open Item 22)."
- Budget line (Label, always shown): "The budget is one fixed number of iterations for each scorer, not a time. At 300 letters the page uses {iterations} iterations, which took {seconds} seconds in the measured browser on one worker. Cancel stops it at any point and keeps the best square so far." The iteration count and the seconds are template values from the committed file (Open Item 3).
- Length sentence (Body, always shown): "The search usually recovers the square from {n} letters, the shortest measured length at which the rate reads Usually works. Shorter text is less reliable, and the note below gives the measured rate." The value of {n} is the shortest length in the committed file with the band Usually works for the page budget.
- Reliability note above Run (lead "Reliability"), quadgrams: "At {n} letters, with quadgram scoring and the fixed budget, the square was recovered in {s} of {t} runs. This is {band}." Letter pairs: "At {n} letters, with letter-pair scoring on the same fixed iteration count, the square was recovered in {s} of {t} runs. This is {band}." Below {m} letters: "Not measured below {m} letters. The search runs anyway."- Button "Run the square search" (secondary).
- Results: `RankedTable` with Rank, Score, Preview (32 letters), row 1 "Top", and the `ScoreCurve`. Restart markers appear for each restart, as Phase 3.
- Best square (`PlayfairSquare`) shown as a 5 by 5 square of letters (intermediate role). The key is not revealed until the check below.
- Button "Check the top square" (secondary). A match is a square whose decrypt equals the practice plaintext. On a match: "Matches the practice key. Two squares that decrypt the same text both count." and the key is revealed. When the top square is the practice square with its rows or columns rotated, a second sentence follows: "This square is the practice square with its rows or columns rotated. It decrypts every pair the same way." (shown only when that is true). Otherwise: "This square does not decrypt the practice text. The key stays hidden."
- Button "Replay the best restart" (secondary), shown after a quadgram or letter-pair run. It uses `ReplayPanel`. One step is one swap of two letters in the square. The annealing search also accepts some swaps that lower the score, so the replay does not show every step. It shows each new best square, in order, with the score it reached. The log is capped at 200 new bests, and the page says so when the cap cuts it. Copy: "Each new best square raised the score. Steps that lowered the score are not shown."
- Give up: the shared give-up control, "Give up and show the practice key", after the results. It opens the shared Dialog, and the key is shown only when the learner confirms.

Explanation (Body, under the results): "A square can score well and still differ from the key in a few letters. The check compares decrypted text, not squares."

Too-short example: 100 letters. Its reliability note reads the band the file gives for 100 letters.

**States (Playfair).**
- Empty before a run: "No search run yet. Press Run to start."
- Starting: "Starting the search. The quadgram table loads first." (The table is loaded once by the worker.)
- Partial: "Partial. Cancelled after {n} of {total} steps. The best square so far is shown." Cancel can be pressed at any point, and the best square so far is kept, not discarded.
- Keyword invalid: the error above.

**Keyboard (Playfair).** The square is a grid with one tab stop and roving arrow keys, as the Phase 2 grid rules: arrows move between cells without wrapping, Home and End move to the row ends, and Ctrl+Home and Ctrl+End move to the corners. Each cell's accessible name: "row {r}, column {c}, letter {L}, {role}" (for example "row 2, column 3, letter M, key"). The score ToggleGroup and the Run button use the standard keys.

**Screen reader (Playfair).** The pair result is announced after each step: "Pair HI, rectangle. Output EB." (With the keyword PLAYFAIR, H is at row 3, column 3 and I is at row 2, column 1, so H takes row 3, column 1 (E) and I takes row 2, column 3 (B).) The digram cells follow the Phase 3 names. The rule words are read with the square.

**Motion (Playfair).** The pair outline moves in 200ms on a step change. The score curve draws with each progress tick, at 0ms. The heatmap changes colour instantly. Reduced motion: 0ms.

---

### 4. Hill page (`/ciphers/hill`)

**Overview.** Summary (Body, 68ch): "Hill encrypts a block of letters at once with a matrix. Each output letter is a key-weighted sum over the block, so one input letter can change one or more output letters, depending on the key. This page shows the steps with column vectors, refuses a key that cannot be inverted, and solves a key from known plaintext."

Facts list: Formula (KaTeX: `\mathbf{c} = K\,\mathbf{p} \bmod 26` and `\mathbf{p} = K^{-1}\,\mathbf{c} \bmod 26`, where p and c are column vectors of letters). Key (a 2 by 2 or 3 by 3 matrix of whole numbers 0 to 25, whose determinant has no common factor with 26). Block size (2 letters or 3 letters). Alphabet (26 capital letters). Input rule (only letters are encrypted, and the last block is padded with X). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "Why column vectors" (the matrix multiplies a column of letters on its right, so the row of the matrix gives one output letter) and "Why the key must be invertible" (the inverse undoes the matrix; a determinant that shares a factor with 26 has no inverse mod 26).

**How it works.** Visual column, in this order:

1. The size toggle (ToggleGroup "Key size": "2 by 2" and "3 by 3", default 2 by 2).
2. The matrix (`MatrixSteps`): the key in key role. In the key area the entries are NumberFields, so the matrix on the picture shows their values.
3. The matrix picture has three columns, each with a label above it and one frame around it: "Key" (the key matrix), "Block" (the plaintext block as a column in plaintext cells) and "Result" (a column in ciphertext cells). The tops of the three columns align. Cells are 40px, so a 3 by 3 key, its block and its result share one row at 320px. A key with no inverse gets the danger border on the Key frame.
4. Steps (Body, with Tex formulas): one line per output letter. For the example key `[[3, 3], [2, 5]]` and the first block of the working example, IT (I = 8, T = 19): "Row 1: 3 × 8 + 3 × 19 = 81, and 81 mod 26 = 3, which is D." "Row 2: 2 × 8 + 5 × 19 = 111, and 111 mod 26 = 7, which is H." Result: "IT becomes DH."
5. Determinant panel (always shown): "Determinant: 3 times 5 minus 3 times 2 = 9. The greatest common factor of 9 and 26 is 1, so the key has an inverse mod 26." When the signed expansion is negative or 26 or more, the expansion adds its residue: "Determinant: 1 times 2 minus 5 times 3 = -13, which is 13 mod 26. The greatest common factor of 13 and 26 is 13, so the key has no inverse mod 26." (review A-18)
   Invalid key (example: [[2, 3], [2, 4]]): "Determinant: 2 times 4 minus 3 times 2 = 2. The greatest common factor of 2 and 26 is 2, so the key has no inverse mod 26. It cannot encrypt or decrypt. The key is not changed."
6. The 3 by 3 example: a button "Load the 3 by 3 example" (secondary, its own width, not stretched across the page). If the learner has changed the text or the key, it asks first with the same replace dialog as the example select (review A-15). It sets the key `GYBNQKURP` in row order (G Y B / N Q K / U R P, the numbers 6, 24, 1 / 13, 16, 10 / 20, 17, 15) and the block "ACT", which gives "POH". Body: "ACT becomes POH."
7. Header line, the tape of blocks, transport (Phase 1).

Key area (input panel): a NumberField for each matrix entry, arranged as the matrix (2 by 2 or 3 by 3). Labels: "Row 1, column 1" and so on. Helper (Label, muted): "Whole numbers from 0 to 25." Error copy: "Enter a whole number from 0 to 25." No value is clamped. The invalid key message appears above the matrix (see states).

Working example: 2 by 2 key `[[3, 3], [2, 5]]`, the Pride and Prejudice opening passage (302 letters, an even count, so no X padding is needed).

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Hill has no single letters to count, because each output letter can depend on every letter of its block. Its leak is linear: a key is a matrix, so a few known pairs of blocks give the whole key."

Visual: "Change one letter" picture. A two-letter block and its two output letters. The working block is IT, which becomes DH. The learner changes the first letter with a button "Add 13 to the first letter" (I becomes V) or by typing. The block becomes VT and the output becomes QH. The output letters that change are marked with the Phase 2 changed-cell 3px ink bar and the word "changed". Caption (Body): "Change one letter of the block. An output letter moves only if its key entry for that letter, times the change, is not 0 mod 26. In this example the first output letter moves from D to Q, and the second stays H, because 2 times 13 is 26, which is 0 mod 26. This picture uses the 2 by 2 working key." The changed and unchanged letters are computed from the key for each change, not typed. The caption is computed from the key, and the picture uses only the 2 by 2 working key, so the caption names two output letters and says so.

Limits (Body, muted): "This picture uses one key. Entries that are 0 mod 26 leave some output letters unchanged. The picture shows the spread, not the key."

**How it breaks.** Heading "How it breaks". Intro (Body): "Known plaintext solves the key when you know its blocks and their ciphertext: two blocks for a 2 by 2 key, three for a 3 by 3 key. There is no search on this page, so no success rate is shown." (review A-08)

Attack map rows: known plaintext (live, below), brute force over 2 by 2 keys (text only).

**Known-plaintext solve** (`demo-known-plaintext`, live, below):
- Fields: for 2 by 2, two plaintext blocks of 2 letters and their two ciphertext blocks. For 3 by 3, three blocks of 3 letters. Labels: "Plaintext block 1", "Ciphertext block 1" and so on. They are prefilled with IT and RU and their ciphertexts DH and HE, which are blocks 1 and 4 of the working example. Blocks 1 and 2 (IT and IS) are not used, because their plaintext matrix has determinant 18, which shares the factor 2 with 26. A test checks that the prefilled pair gives an invertible matrix (determinant 19) and recovers the working key.
- Button "Solve the key" (secondary, the shared secondary attack button, the same style as Run and Check, with no pill shape).
- Result, on success (recovered style, star): "Key found: {matrix}." The matrix is written row by row, numbers separated by spaces and rows by semicolons, for example "Key found: 3 3; 2 5." Then "The key agrees with the working example on {n} of {m} blocks." This compares the solved key with the working example over the working text; it does not read the learner's blocks again (review A-13).
- Result, on failure (danger text, no output): "These plaintext blocks cannot be solved. Their matrix has no inverse mod 26, because its determinant {d} shares the factor {f} with 26. Choose other blocks."
- Result, when the ciphertext blocks give no key (for example all A): "These ciphertext blocks cannot give a key. The key they would need has determinant {d} mod 26, so it has no inverse. Choose other blocks." The solve never shows a key it cannot use (review A-07).
- Body (below the solve): "The solve needs a plaintext matrix with an inverse. It is exact when the matrix has one. It does not search, so it gives no success rate."

**Brute force over 2 by 2 keys** (`demo-brute-force-2x2`, text only, no demo anchor):
- Body: "There are 26 to the power 4, which is 456,976, matrices of size 2 by 2. Each could be tested against the text. This page does not run that test. Use the known-plaintext solve when you have two known blocks."
- Body: "A 3 by 3 key has 26 to the power 9 matrices, about 5.4 trillion. This page runs no search for 3 by 3 keys."

**States (Hill).**
- Empty solve: "Enter two blocks of 2 letters each to solve the key." (For 3 by 3: "Enter three blocks of 3 letters each.")
- Key with no inverse: the danger border on the matrix frame and the explanation above, with "No output: the key has no inverse mod 26."
- Key entry outside 0 to 25: "Enter a whole number from 0 to 25."
- Block with other characters: "Only letters are encrypted. Other characters are removed." (Label)
- Decrypt with a non-invertible key: the same explanation, and the decrypt output is absent.
- Known-plaintext blocks that cannot be solved: for example AA and AB give a plaintext matrix with determinant 0, which shares the factor 26 with 26. The failure sentence names that determinant and factor.

**Keyboard (Hill).** The matrix fields are NumberFields with their own keys. The size ToggleGroup and the Run and Solve buttons use the standard keys. Tab moves through the matrix in row order. The matrix is not a roving grid, because each entry is a form field.

**Screen reader (Hill).** The matrix frame is named "Key matrix, {size} by {size}". Each field is labelled. The invalid key message is announced politely when it appears (Phase 3 rule: after a short pause of no typing). The result line reads "Key found" or the failure sentence.

**Motion (Hill).** No motion. The dot product highlight changes without animation. Reduced motion: unchanged.

### 5. Rail fence page (`/ciphers/rail-fence`)

**Overview.** Summary (Body, 68ch): "The rail fence writes the letters down a zigzag of rails, then reads the rails one after another. It moves letters without changing them, so the letter counts stay the same. This page shows the zigzag, the unchanged letter chart, and the rail counts you try by hand before the ranking."

Facts list: Formula (Body, in words: "Write the letters down the rails in a zigzag. Read the rails one after another."). Key (the number of rails, 2 to 10). Block size (none). Alphabet (26 capital letters). Input rule (letters only; other characters are removed). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "Why the letters do not change" and "Why the zigzag has empty cells".

**How it works.** Visual column, in this order:

1. The zigzag (`RailZigzag`). One row per rail, one column per position along the zigzag. Each rail is named in Label size at the left ("Rail 1" to "Rail {n}"). The letters are in plaintext role. Empty cells are null cells, with a 1px `ctrl` outline and no accessible name, so the table reads only the letters. The cells are 22px square with 2px spacing at every width, so the 25 letters of the working example fit the zigzag column at 1280px. The box scrolls when the rails are wider than the box. The letter being written or read keeps half a cell clear of each edge when scrolled to, and the rail labels cover the box edge. The link line runs down from the cell being read, along the gap under the zigzag, and down to its read-off letter, so it crosses no letter.
2. The read-off. Body: "Read the rails one after another, from rail 1 to the last rail. The ciphertext is those letters in that order." The ciphertext letters are in ciphertext role, and each has a link line to its place on the zigzag.
3. Caption (Body, muted): "The letters go down and up the rails. Reading row by row gives the ciphertext."
4. Header line of the player, the tape and the transport (Phase 1).

Key area (input panel): one NumberField, labelled "Rails", range 2 to 10, default 3. Helper (Label, muted): "The number of rails. Each rail is one row of the zigzag." Error copy: "Enter a whole number from 2 to 10." Nothing is clamped.

Working example: "WEAREDISCOVEREDFLEEATONCE" with 3 rails. It is the standard worked example for the rail fence, not a passage from a book, and its source line says so. It encrypts to "WECRLTEERDSOEEFEAOCAIVDEN". The engine computes this value, and the page reads it from there.

Decrypt mode. The zigzag and its step player are not shown, because they describe encryption. The page shows only "Decrypted text: {text}". With no letters it reads "Enter some letters to decrypt."

Limit note (Body, when the text has more than 400 letters, in Encrypt only): "Only the first 400 letters are shown in the step player." The count is letters, because the trace cuts letters.

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Rail fence moves letters but does not change them. The letter counts are the same before and after, so a letter chart shows nothing about the rails."

Visual: two `LetterBars` charts, one above the other on phone and side by side on desktop, with the same y scale: "Plaintext letter counts" (plaintext blue) and "Ciphertext letter counts, same letters" (ciphertext magenta). The two charts are identical. A visually hidden summary, computed: "Plaintext and ciphertext have the same letter counts. {letter} is the most common letter, {n} times."

Caption (Body, muted): "The two charts are the same. Letter frequency analysis, which breaks substitution, finds nothing here."

Limits (Body): "Equal counts do not show the rail count. Trying every count does."

**How it breaks.** Heading "How it breaks". Attack map row: brute force over rail counts (live, below).

Heading (Heading): "Try the rail counts by hand". Intro (Body): "Set a rail count and read what comes out. Then rank the counts in the candidate set."

1. Break source control. Practice ciphertext of 104 letters (the first 104 letters of chapter 3, which begins "Miss Bingley, declined being introduced", at the Netherfield ball), with its rail count (4) hidden. It is a different passage from the working example. Source line: "Pride and Prejudice, chapter 3, Project Gutenberg eBook 1342. The rail count is not shown."
2. NumberField "Try a rail count", 2 to 10, default 2. Result (Body): "With {n} rails the text reads: {preview}." You judge the result. The page does not mark it.
3. Reliability note above the ranking button (lead "Reliability"): "At {n} letters, the rail count was exact in {s} of {t} runs. This is {band}." For a rail count with no measured rate, the line reads "Not measured for rail count {r} at {n} letters. The ranking runs anyway." For a text below {m} letters: "Not measured below {m} letters. The ranking runs anyway."
4. Button "Rank the rail counts" (secondary). Label (muted, under it): "The ranking is also where the practice count is shown."
5. Ranking (`RankedTable`): columns Rank, Rails, Score (quadgram sum, "Higher is closer to English"), Preview (32 letters, mono). Row 1 carries "Top". One row for each rail count from 2 to 10, or up to the text length when the text is shorter than 10 letters. Caption (Body): "The ranking uses only the ciphertext. It tries every rail count from 2 to 10, and the zigzag shows what each count does."
6. After the ranking, the pick result (Body): "Your count, {n}, was the practice count." or "Your count, {n}, was not the practice count. The practice count is {m}." The practice count is shown only after the ranking.

Too-short example: 30 letters. Its reliability note reads "Not measured below {m} letters. The ranking runs anyway."

**States (rail fence).** Before the ranking: "The ranking is hidden until you press the button." Invalid rail count: the error copy above. Text of one letter: "Enter at least 2 letters to read a rail count." The ranking shows fewer rows when the text is shorter than the rails. The hand reading always shows.

**Keyboard (rail fence).** The NumberField uses its own keys. The zigzag has no tab stops, because it is a picture and the read-off is read as text. The ranking rows are not interactive.

**Screen reader (rail fence).** The zigzag is named "Zigzag, {n} rails, {len} letters. Rows are rails." Each ciphertext letter is named "Ciphertext letter {i} is on rail {r}, position {c}." The ranking is announced as a table with its headings. The result line is read after the ranking and after the pick result.

**Motion (rail fence).** The link line for a read-off step changes in 200ms, with the step. Reduced motion: 0ms.

---

### 6. Columnar transposition page (`/ciphers/columnar-transposition`)

**Overview.** Summary (Body, 68ch): "Columnar transposition writes the message in rows of a fixed width, then reads the columns in the order of a keyword. Like the rail fence, it moves letters without changing them. This page shows the grid, the unchanged letter chart, a hand method for reordering columns, and the search."

Facts list: Formula (Body, in words: "Write the letters in rows of the keyword's length. Read the columns in the order of the keyword's letters."). Key (a keyword; its length is the width). Block size (the width). Alphabet (26 capital letters). Input rule (letters only; other characters are removed). Security status (Broken, as of 2026-12-23). Quantum marker (not applicable).

Two Collapsible notes, closed by default: "Why the width is the keyword length" and "Why a short last row has empty cells". The page has one mode, so no Encrypt or Decrypt control is drawn. Its sections sit in one column with the rail fence page's gaps (24px, 16px on a phone).

**How it works.** Visual column, in this order:

1. The grid (`ColumnBoard`). The plaintext is written across the rows of the width, in plaintext role. The last row can be short, with null cells. Above the columns, the keyword letters are in key role, and directly under each keyword letter its key number, 1 to the width, in Label size. The key number sets the reading order.
2. The reading. Body: "Read the columns in key order. Column 1 first, then column 2, and so on. The ciphertext is those letters in that order." The ciphertext letters are in ciphertext role, each with a link line to its place in the grid.
3. Caption (Body, muted): "The letters are the same before and after. Only their places change."
4. Header line, the tape (one column per step) and the transport (Phase 1).

Key area (input panel): one text field, labelled "Keyword", mono 16px. Helper (Label, muted): "Letters only. The keyword's length is the width of the grid, from 2 to 12. A letter that repeats is read from left to right." Error copy: "Use 2 to 12 letters, and letters only." Empty copy: "Enter a keyword to encrypt. Its length sets the width."

Length limits (input panel, columnar). The count under the input is "Letters analysed: {n}.", where {n} is the number of letters analysed, at most 4000. The step player shows the first 400 letters, with the note "Only the first 400 letters are shown in the step player." Above 4000 letters the note reads "Only the first 4000 letters are analysed.", followed by the player sentence. The hand board and the search read the same first 4000 letters, and the search job never receives more, so the count and the job use one limit.

Working example: keyword ZEBRAS on "WEAREDISCOVEREDFLEEATONCE". It encrypts to "EVLNACDTESEAROFODEECWIREE". Source line as for the rail fence: a standard worked example, not a passage from a book. Its 25 letters are not a multiple of the width 6, so its hand board uses the recut rule below.

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Columnar transposition keeps every letter, so the letter counts match before and after. The order of the columns is the key, and a letter chart cannot show it."

Visual: two `LetterBars` charts, "Plaintext letter counts" and "Ciphertext letter counts, same letters", identical, as the rail fence. The hidden summary reads "Plaintext and ciphertext have the same letter counts."

Limits (Body): "Equal counts do not show the width or the order. The hand method and the search below find them."

**How it breaks.** Heading "How it breaks". Attack map row: column anagramming (live, limited). Its Demo cell reads "Live, below", the legend's words.

Heading (Heading): "Move the columns by hand". Intro (Body): "Each column is a block of letters. Move the columns into an order that reads like English. Words that run across two columns are a sign that the order is right."

1. Break source control. Practice ciphertext of 200 letters, with its width and order hidden. The practice width is 8, so the text makes 8 columns of 25 letters each. The columns are whole, and every move keeps its letters. The text is the first 200 letters of chapter 38, which begins "On Saturday morning Elizabeth", a different passage from the working example. Source line: "Pride and Prejudice, chapter 38, Project Gutenberg eBook 1342. The keyword is not shown."
2. NumberField "Try a width", 2 to 12, default 5. Changing the width redraws the grid and resets the column order. The text is 200 letters, so widths 2, 4, 5, 8 and 10 give whole columns. For any other width the columns have different lengths, and the board says so in one sentence: "The text is not a multiple of this width, so the columns are cut again after each move." After each move the board then cuts the ciphertext again for the new column order.
3. The column board: one header per column. Each header is a button, named "Column {c} of {n}, letters {first} to {last} of this column". Under each header its letters are in ciphertext role, in a vertical strip.
   - Pointer: press a header and drag it left or right. A marker shows the new slot. Release to drop. The column moves into the new slot.
   - Keyboard: focus a header, press Space to pick it up. The header says "Moving column {c}. Press Left or Right to move it, Space or Enter to drop it, Escape to cancel." Left and Right move it one slot. Space or Enter drops it. Escape returns it to the slot it had.
   - Move buttons: each header has "Move left" and "Move right" (secondary, 40px, 44px on phone). They work for touch and for screen readers without the pick-up method.
   - Rows: the board shows the first 15 rows of each column. The button "Show all {n} rows" shows the rest, and "Show first 15 rows" hides them again. A move still moves the whole column.
4. Button "Reset the order" (secondary). It returns the columns to the order of the ciphertext. It changes only the learner's arrangement, so it needs no confirmation.
5. Readout (Body, after each move): "Reading the columns in this order gives: {preview}." The preview is 32 letters in mono 16px. One line for the scores: "Quadgram score: {score}. Letter pair score: {pairs}. Higher is closer to English." The quadgram part appears once the quadgram table has loaded; the letter pair part needs no table and shows from the first render. Both are sums over the full reading. Under the line, one muted line (Label): "When two columns belong together, their letters sit side by side, so common pairs such as TH appear at the join."

**Search** (`demo-anagram-columns`, live, limited). Heading "Search the widths and orders". Score switch (ToggleGroup labelled "Score guesses with", above the intro, the same switch and position as the Playfair page): "Quadgrams (recommended)" and "Letter pairs only". Changing it clears the result, the check and the replay, and stops a running search. Letter pairs need no quadgram table, so their run starts at once. Intro (Body): "The search tries every width from 2 to 12. Up to a fixed width it tries every order. Above that width it climbs with 30 restarts. Each climb step moves one column to any place or swaps two columns." The intro names no width. The widest width searched in full is the practice width here, so naming it would hint at the hidden width before the run.

1. Reliability note above the Run button (lead "Reliability"): "At {n} letters, the width was exact in {s} of {t} runs. With the width known, the order was exact in {k} of {t} runs. This is {band}." With letter pairs selected, the note reads "At {n} letters, with letter-pair scoring, the width was exact in {s} of {t} runs. With the width known, the order was exact in {k} of {t} runs. This is {band}." Both read from their own committed file (`attacks/reliability.json`, `attacks/reliability-digram.json`). When the text is longer than the longest measured length, the note reads "Measured at {m} letters, the longest measured length, because this text has {n} letters." Between two measured lengths it reads "Measured at {m} letters, the next shorter measured length, because this text has {n} letters." For a width with no measured rate: "Not measured for width {w} at {n} letters. The search runs anyway." For a text below {m} letters: "Not measured below {m} letters. The search runs anyway."
1a. Comparison line (Body, under the note, shown when both files measure the length): "At {n} letters, {quadgrams|letter pairs} found the order in more runs: {h} of {t}, against {l} of {t}." Or, when the counts are equal: "At {n} letters, both scorers found the order in {k} of {t} runs." The scorer named and the counts are computed from the two files; the sentence is never typed. It names no width.
2. Button "Run the width and order search" (secondary).
3. Results (`RankedTable`): columns Rank, Width, Order (the key numbers, mono 16px), Score, Preview (32 letters). Row 1 carries "Top". Limit 10 rows. `sourceColumn` is "Width". There is no action column, so there is no Use this key button. The score note names the chosen scorer: "The quadgram score of the decrypted text. Higher reads more like English. Scores compare readings of the same text only." or, for letter pairs, "The letter pair score of the decrypted text. Higher reads more like English. Scores compare readings of the same text only."
4. Result line (Body): "The best reading uses width {w}. Its score is {x}."
5. Button "Check the top width" (secondary). This is the check control on this page. A match is the practice width and order: "Matches the practice key." and the key is revealed. Otherwise: "This is not the practice key. The key stays hidden."
6. Limits (Body, under the table): "The search does not always find the order, even when the width is known. The reliability note gives both rates for the length you are testing."
7. Button "Replay the best restart" (secondary), shown only when the search climbed at least one width (a width above the widest width the planner sets for a full search). It uses `ReplayPanel`. One step is one column move: a column moves to another place, or two columns swap. Copy: "Each accepted column move raised the score." Each step names the chosen scorer: "Quadgram score {x}." or "Letter pair score {x}.". The planner confirms that the climb accepts only moves that raise the score. If it accepts others, the copy says so, as the Playfair replay does. A width searched in full has no climb, so the replay says nothing about it, and no replay is offered for it. When the top width was tried in full, a note above the replay says so: "Width {w} was tried in full, so it has no climb to replay. This is the best climb, at width {x}." The replay then shows that climb.
8. "Give up and show the practice key" (the shared give-up control), after the results.

Too-short example: 30 letters. Its reliability note reads "Not measured below {m} letters. The search runs anyway."

**States (columnar).** Before a search: "No search run yet. Press Run to start." Invalid width: "Enter a whole number from 2 to 12." Empty text: "Enter text to make a grid." A width larger than the text: "The text is shorter than the width. Some columns hold one letter or none."

**Keyboard (columnar).** The column header is a button with the pick-up method, described above. Tab reaches each header, then its two Move buttons. The Reset button and the Run button use the standard keys. Player keys do not fire while a header is picked up, and Escape cancels the pick-up before it reaches the player.

**Screen reader (columnar).** The grid is named "Columnar grid, width {w}, {rows} rows, {n} letters. Keyword {K}." Each pick-up, move and drop is announced politely: "Column {c} is now in position {p} of {n}." The readout is announced after each drop, not after each arrow press. Before release, a screen reader pass covers the pick-up method and the Move buttons (Accessibility).

**Motion (columnar).** A column slides into its new slot in 200ms on a drop or a Move button press. Pointer drag follows the pointer with no delay. Pick-up outline: 0ms. Reduced motion: every change is instant.

---

### 7. Lab section "Which cipher is this?" (`/lab#which-cipher`)

**Placement and address.** The section is the first section on `/lab`, after the lab input panel and the sticky section navigation. Its id is `which-cipher`. The id is public, so it never changes after release (D-07).

**Section header.** Heading (Heading): "Which cipher is this?" Lead (Body, 68ch): "The tool measures your text first. If you ask, it then ranks the cipher families by how well the measurements fit each one. It uses only statistics of your text, and it runs no attack."

**Too-short line (under 200 letters).** Body, in place of the ranking and the button: "Too short to say. Your text has {n} letters. Below 200 letters the measurements do not separate the families reliably, so the tool shows no ranking. The measurements are shown below." The "Show the ranking" button is not shown.

**Measurements (always visible, before the ranking).** A table with the headings "Measurement", "Your text", "What it measures" and "Lab view". All nine research statistics are shown, and all nine are used by the ranking:

| Measurement | Your text | What it measures | Lab view |
|-------------|-----------|------------------|----------|
| Index of coincidence | {value to 4 decimals} | How often two letters picked at random are the same letter. | Index and entropy (`/lab#index-entropy`) |
| Key-length peak | {value} at key length {k} | The highest average index of coincidence of the letter columns, for key lengths 2 to 20. | Index of coincidence by key length (`/lab#key-length`) |
| Letter frequency fit | chi-squared per letter {value} | How close the letter counts are to English. Lower is closer. | Letter frequencies (`/lab#letters`) |
| Sorted letter spread | {value} percentage points | How far the letter shares, sorted from largest to smallest, are from English shares sorted the same way. Lower is closer. | Letter frequencies, "Largest first" (`/lab#letters`) |
| Neighbouring pair score | {value}, English reference {ref} | The mean English score of the neighbouring letter pairs. Closer to the English reference is closer to English. | Digram heatmap, "Every neighbouring pair" (`/lab#digrams`) |
| Block pair match, from letter 1 | {value} | How often two blocks of two letters, cut from letter 1, match. | Digram heatmap, "Blocks of two from letter 1" (`/lab#digrams`) |
| Block pair match, from letter 2 | {value} | How often two blocks of two letters, cut from letter 2, match. | Digram heatmap, "Blocks of two from letter 2" (`/lab#digrams`) |
| Double letters in blocks | {value} | The share of blocks of two, cut from letter 1, that are the same letter twice. | Digram heatmap, "Blocks of two from letter 1" (`/lab#digrams`) |
| Block triple match | {value} | How often two blocks of three letters, cut from letter 1, match. | Common digrams and trigrams, "Blocks of three from letter 1" (`/lab#common-pairs`) |

Caption (Body, muted, under the table): "The ranking uses all nine measurements. Each one links to the lab view that shows it." The "What it measures" column is in Label size and muted, so the table stays short on a phone.

**Lab views that show the nine measurements (changes to existing lab sections; no new sections).**
- **Digram heatmap** (`/lab#digrams`, the existing section, heading "Digram heatmap"). A ToggleGroup labelled "Read pairs as", with three options: "Every neighbouring pair" (default), "Blocks of two from letter 1" and "Blocks of two from letter 2". The heatmap redraws for the choice. Heatmap26 is unchanged: only the counts passed to it change.
  - "Every neighbouring pair" (default, the Phase 3 view): the counts are the neighbouring pairs, as now. Readout (Body): "Mean pair score: {x}. English reference: {ref}, measured on Moby-Dick, the book the pair table comes from. Closer to the reference is closer to English." The English reference is a committed value, computed by the same code on Moby-Dick, the text behind the Phase 3 scoring tables, and it is shown beside the score. Because the pair table and the reference come from the same book, the reference is not a held-out English measurement, and the copy says which book it is.
  - "Blocks of two from letter 1": the counts are of non-overlapping pairs cut from letter 1. The diagonal, where both letters are the same, is marked with a 2px outline in the text colour, not the accent. Readouts (Body): "Chance that two blocks match: {blk2e}." and "Share of blocks that are double letters: {dbl2e}. The marked diagonal holds these blocks."
  - "Blocks of two from letter 2": the counts are of pairs cut from letter 2. Readout (Body): "Chance that two blocks match: {blk2o}." Double letters are measured only for blocks from letter 1, so this view has no double-letter readout, and its text says: "Double letters are measured only for blocks from letter 1."
- **Common digrams and trigrams** (`/lab#common-pairs`, the existing section, heading "Most common digrams and trigrams"). A ToggleGroup labelled "Read trigrams as", with "Every neighbouring trigram" (default, the current list) and "Blocks of three from letter 1". The blocks view lists the ten most common blocks with their counts, and reads (Body): "Chance that two blocks match: {blk3}."
- **Letter frequencies** (`/lab#letters`, the existing section): the bars stay in A to Z order. A ToggleGroup labelled "Order of bars", with "A to Z" (default) and "Largest first". In "Largest first" the dashed line becomes the English shares sorted the same way. Readouts (Body): "Sorted letter spread: {d} percentage points from English, sorted the same way." and "Chi-squared per letter against English: {x}."
- **Index of coincidence by key length** (`/lab#key-length`, the existing section): the chart already shows the mean index of coincidence for each key length from 1 to 20. Readout (Body): "Key-length peak: {x} at key length {k}, the highest value for key lengths 2 to 20." Length 1 is not part of the peak.
- **Index and entropy** (`/lab#index-entropy`, the existing section): the index of coincidence is shown there already, with no change.

**Reason links and view state.** A reason link sets its view in the lab's page state, not in the address, and then scrolls to the section. The learner lands on the number the reason quotes. A copied link to `/lab#digrams` opens the default view, because the view is not written to the address, and the section navigation writes no view.

**Phase 3 heatmap.** The default view of the digram heatmap is the Phase 3 heatmap. It renders the same grid, cell names and readout as before this phase. The cipher pages that use Heatmap26 (the Playfair digram view, C91, and any Phase 3 digram view on a cipher page) keep their own counts and have no view toggle. Open Item 31 tests both.

**Guess (optional).** Select labelled "Your guess (optional)". Options: "No guess", then "English", "Monoalphabetic", "Transposition", "Vigenère", "Autokey", "Enigma", "Playfair", "Hill, 2 by 2" and "Hill, 3 by 3". Helper (Label, muted): "Guessing is optional. The page checks your guess only when the ranking is shown." Below 200 letters the helper reads: "There is no ranking below 200 letters, so your guess is not checked."

**Show the ranking.** Button (secondary, 40px), shown at 200 letters and above. Pressing it shows the ranking. Status line (polite): "Ranking shown. Nine families, best first. Ties are marked."

**Ranking.** An ordered list. The first three places are open, and a tie card counts as its two places, so a tie and the family at rank 3 are open. The other families sit in one closed Collapsible, Show the other {n} families (secondary button, 40px). Its list continues the place numbers from the next place, so it starts at 4 after a tie or after the first three families. If the learner's guess is in the closed part, the Collapsible opens. The learner can close it again until the guess changes. The bullets in a card use the page's disc style. Each card has the family name (Body, weight 600) and its rank. Two parts per card:
- "Fits": up to four measurements that are close to the family's typical value at this length, each as a sentence with a link to the lab view that shows it. The sentence uses the template "{Measurement} is {value}, close to the typical {family} value."
- "Does not fit": up to four measurements that are far from that value, with the template "{Measurement} is {value}, far from the typical {family} value."
- Every measurement on a card has a lab view, and its sentence links to that view.
- No percentage appears on a card.

**Ties.** A tie card reads "Tie: {family A} and {family B}" and carries the word "Tie". There are two kinds of tie, and each card gives the reason for its kind:
- Fixed tie: Autokey and Enigma are always a tie from 200 to 400 letters, whatever the measurements give (D-11). The tie is the lab's fixed rule and does not claim that the two scores are equal. Reason (Body, template): "Autokey and Enigma are shown as a tie from 200 to 400 letters, by the lab's fixed rule. In testing on another book at {n} letters, {x} of {n_A} Autokey texts were called Enigma, and {y} of {n_B} Enigma texts were called Autokey." The counts come from the committed confusion file at the length used. Under the reason, the card gives the real gap: "The two scores differ by {gap} inter-quartile units. The fixed tie holds them together whatever the gap." Because the tie holds places 1 and 2, a family that the scores place second or third can read lower on the list. The guess result then says so (see Guess result).
- Measured closeness tie: any other pair of families whose scores are within the closeness rule that the planner measures on the tuning text and checks on the test text (Open Item 6). The rule applies to any pair of families at each measured length (D-10). Reason (Body, template): "{A} and {B} are a tie at this length. The measurements do not separate them. In testing on another book at {n} letters, {x} of {n_A} {A} texts were called {B}, and {y} of {n_B} {B} texts were called {A}." Every number in that sentence comes from the committed confusion file, never typed. For a pair with no confusion counts in the file, the reason is only: "{A} and {B} are a tie at this length, by the closeness rule."
If the planner finds no useful closeness rule, the fallback is C94: only the fixed Autokey and Enigma tie from 200 to 400 letters is shown.
Under its reason, a tie card gives each family its own part: the family name as a heading (Body, weight 600), then that family's "Fits" and "Does not fit" lists, with the same sentences and links as a card.

**Accuracy line (Body, under the ranking).** "In testing on another book, the family ranked first was the right one for {p} percent of texts with {n} letters, the measured length closest below yours. Figures as of {asOf}." The {n} is the largest measured length at or below the text. When the text has exactly a measured length, the first sentence ends "texts with {n} letters." and drops "the measured length closest below yours." When a closeness tie is shown, the line ends with: "A tie counts only the family ranked first." When the fixed Autokey and Enigma tie is shown, the line ends with: "The fixed Autokey and Enigma tie is not measured in these figures." The figures were scored with the closeness rule only (C-08). The research values are shown until the planner commits the figures regenerated from the shipped ranking code (Open Item 29). For a length with no value in the table: "Not measured for this length."

**Guess result (Body, after the ranking).** "Your guess, {family}, is ranked {k} of 9." or "Your guess, {family}, is in the tie at {k}." When the place of the guess differs from its score place, one more sentence follows: "Its score ranks it {s} of 9. The tie of {A} and {B} holds places 1 and 2.". When the guess is the top family, the recovered star and the words "Matches your guess" are shown.

**States (identification).** Empty text: "Nothing to analyse yet. Paste text above to see its measurements." The button is not shown. Over 4,000 characters: the lab names the first 4,000 characters it reads (Phase 3 rule), and the ranking uses those. Ranking not yet shown: "The ranking is not shown yet. Press Show the ranking to see it." Above 400 letters: ties follow the closeness rule only. The fixed Autokey and Enigma band stops at 400 letters, as D-11 sets.

**Keyboard (identification).** Tab order inside the section: the measurement table's view links, the guess Select, "Show the ranking", the ranking links in the open places, "Show the other {n} families", then the links in the closed places once that part is open. The Select and the button use the standard keys. No player key applies here.

**Screen reader (identification).** The measurement table has its headers. The "Your text" column is read with its measurement name. After "Show the ranking" the status line is read. The ranking is an ordered list, and a tie card is read "Tie: Autokey and Enigma, at rank {k}". The closed list starts at its place number, so the numbers read on from the open part. Each view link names its lab view, for example "Index and entropy".

**Motion (identification).** None. The ranking appears at once. Reduced motion: unchanged.

---

## Reliability (all six pages and the identification section)

The Phase 3 reliability rule applies without change:
- Each reliability note names the text length it uses, and the restart count or primer length where there is one.
- A text length that is not measured uses the largest measured length at or below it, and the note says so. A text shorter than every measured length shows "Not measured" and no rate. This is conservative, because every measured table rises with length.
- Bands are words, never colour alone: "Usually works" (90 percent of runs or more), "Marginal" (50 to 89 percent) and "Often fails" (under 50 percent) (C63).
- Each rate is read from a committed file with its `source`, `seed`, `measure` script and `asOf` date, in the same form as `app/algorithms/caesar/attacks/reliability.json`. Copy shows only values in those files.

Phase 4 additions:
- **Measured with the product engine.** The figures below come from the research copies. The product engine must reproduce them within sampling error, and the committed `scripts/measure-*.mjs` file must produce them. The research copies are not shipped.
- **Where the rates come from.** Each rate is a summary over many random samples of the book, at the length shown. A practice passage is one text, not a sample, so the rates do not describe any one passage. The planner's test for the practice passages is that each default run succeeds (Open Item 12), not that the rates are reproduced on them.
- **Corpus.** Test text is Pride and Prejudice (eBook 1342). Tuning text is Alice in Wonderland (eBook 11), used only for the identification thresholds. The two stay separate. The Phase 3 corpus helper in `scripts/measure-common.mjs` fetches both and checks the SHA-256 checksums.
- **Search budget (Playfair).** The page uses a fixed iteration count, stored per text length in the file, so the result does not depend on the machine. The browser time is shown from the measured run on the machine the file names (C76). The planner confirms the count against the 15 second column before the page shows any quadgram rate (Open Item 3).
- **Measurements the committed files must hold for the page.** Playfair: both scorers at 100, 200, 300, 400, 600 and 1000 letters. Autokey: primer lengths 1 to 12 at 50, 100, 200 and 400 letters, plus the unknown-length search. Enigma: 4 pairs at 100, 200, 300 and 500 letters. Rail fence: rail counts 2 to 10 at 50, 100, 200 and 400 letters. Columnar: widths 2 to 12 at 50, 100, 200 and 400 letters, with the known-width order. Identification: every length from 50 to 1000 and the confusion counts. A cell the research did not measure is "Not measured" until the planner stores it (Open Items 1 and 2).
- **Lookups.** Playfair reads length and scorer. Autokey reads length and primer length, and the word attack reads the word. Enigma reads length, with 4 pairs and 20 restarts fixed. Rail fence reads length, with the candidate set fixed. Columnar reads length, with the width rate or the known-width key rate. The identification reads the largest measured length at or below the text length.

### Figures the committed files must reproduce

These rows are copied from 04-RESEARCH.md. Each row is 20 runs unless stated. The band is computed with the rule above. They are for the planner and the checker. The page shows only the values stored in the files.

**Playfair (M1, Pride and Prejudice test text, 20 trials, one Node process per cell)**

The page budget is the 15 second checkpoint column (quadgrams), because it gave 19 of 20 at 300 letters. The 5 second columns are stored for comparison and are not shown.

| Letters | Quadgram, page budget (15 s checkpoint) | Band | Quadgram, 5 s schedule (stored only) | Letter-pair, 5 s schedule | Band (letter-pair) |
|---------|------------------------------------------|------|---------------------------------------|---------------------------|--------------------|
| 100 | 9 of 20 | Often fails | 3 of 20 | 2 of 20 | Often fails |
| 200 | 18 of 20 | Usually works | 15 of 20 | 6 of 20 | Often fails |
| 300 | 19 of 20 | Usually works | 16 of 20 | 7 of 20 | Often fails |
| 400 | 20 of 20 | Usually works | 16 of 20 | 13 of 20 | Marginal |
| 600 | 20 of 20 | Usually works | 19 of 20 | 18 of 20 | Usually works |
| 1000 | 19 of 20 | Usually works | 20 of 20 | 17 of 20 | Marginal |

The page budget is a fixed iteration count, not the 15 second clock. The research did not record the iteration count behind the 15 second checkpoint, so the planner must find the count that reproduces this column before the page shows it (Open Item 3). Until then the page shows "Not measured" for every quadgram cell. The letter-pair column is a research figure on a 5 second clock and is never shown on the page (Open Item 22).

Browser timing (M6, Chromium 160 headless, one worker): 2,500,000 iterations at 300 letters took 5,496 ms, and a second run took 5,479 ms. The same job split over eight workers took 10,610 ms wall, so the page uses one worker unless the planner measures a faster split. The count used at 1000 letters, 850,000 iterations, took 6,155 ms.

**Enigma staged search (M2, rings AAA, 20 restarts, 4 plugboard pairs, the only pair count the page offers)**

| Letters | Pairs | Whole message recovered | Band |
|---------|-------|--------------------------|------|
| 100 | 4 | 3 of 20 | Often fails |
| 200 | 4 | 17 of 20 | Usually works |
| 300 | 4 | 20 of 20 | Usually works |
| 500 | 4 | 19 of 20 | Usually works |

These are the values in `app/algorithms/enigma/attacks/reliability.json`, which the page reads. The page and this table must agree with that file, not with earlier research figures. Below 100 letters the rate is "Not measured".

Stored for the limits copy only (not used for a band on the page). Only these were measured; every other pair count and length reads "Not measured":

| Letters | Pairs | Recovered | Band |
|---------|-------|-----------|------|
| 300 | 6 | 0 of 20 | Often fails |
| 500 | 6 | 0 of 20 | Often fails |
| 300 | 8 | 0 of 20 | Often fails |
| 500 | 8 | 0 of 20 | Often fails |
| 300 | 10 | 0 of 20 | Often fails |
| 500 | 10 | 0 of 20 | Often fails |

Random rings (20 restarts, 30 trials, 4 pairs): 300 letters, 0 of 30 (Often fails). This is the figure the limits copy quotes.

Browser timing for stage 1 (one worker, 300 letters) is read from `app/algorithms/enigma/timing.json`, which is provisional until plan 04-24 writes it again: build 0.9 seconds, search 1.5 seconds at the time of the provisional run. Stage 2 and stage 3 timings in the browser are not measured (Open Items).

The 20-restart rate is not measured below {m} letters. The page says so and runs anyway (D-20).

**Autokey (M3, primer hill climb with quadgram scoring, 20 restarts)**

| Letters | Primer 3 | Primer 6 | Primer 9 | Primer 10 | Primer 12 |
|---------|----------|----------|----------|-----------|-----------|
| 50 | 20 of 20, Usually works | 20 of 20, Usually works | 16 of 20, Marginal | 14 of 20, Marginal | 4 of 20, Often fails |
| 100 | 20 of 20, Usually works | 20 of 20, Usually works | 20 of 20, Usually works | 20 of 20, Usually works | 20 of 20, Usually works |
| 200 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 |
| 400 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 | 20 of 20 |

The research measured primers 3, 6, 9, 10 and 12 at these lengths. Primers 1, 2, 4, 5, 7, 8 and 11 were not measured, and the unknown-length search needs every length from 1 to 12 measured (Open Item 25). Until the committed file holds a cell, the page reads "Not measured".

**Probable word, research word ATTACK at 100 letters (the page's default word is different, so these rates do not apply to the page):** primers 3 to 6, 20 of 20 each (Usually works). Primers 7 and 8, 15 of 20 (Marginal). Primer 9, 9 of 20 (Often fails). Primers 10 to 12, 1 of 20 (Often fails). The page's word rates come from the planner's measurement (Open Item 25).

**Per-chain chi-squared (research M3, 20 trials):**

| Letters | Primer 3 | Primer 6 | Primer 9 | Primer 10 | Primer 12 |
|---------|----------|----------|----------|-----------|-----------|
| 50 | 13 of 20, Marginal | 0 of 20, Often fails | 0 of 20, Often fails | 0 of 20, Often fails | 0 of 20, Often fails |
| 100 | 20 of 20, Usually works | 9 of 20, Often fails | 2 of 20, Often fails | 0 of 20, Often fails | 0 of 20, Often fails |
| 200 | 20 of 20, Usually works | 19 of 20, Usually works | 7 of 20, Often fails | 5 of 20, Often fails | 1 of 20, Often fails |
| 400 | 20 of 20, Usually works | 20 of 20, Usually works | 19 of 20, Usually works | 17 of 20, Marginal | 18 of 20, Usually works |

Primers 1, 2, 4, 5, 7, 8 and 11 were not measured for this attack. The page's default primer length for the per-chain test is 6, which is measured at 200 letters (19 of 20).

Kasiski on the two ciphertexts (measured for the note, not for a band): median repeats, Autokey 1 at 100 letters and 4 at 300 letters; Vigenère 0 and 10. Top index of coincidence at the key length, Autokey 2 of 20 at 100 letters and 1 of 20 at 300 letters; Vigenère 8 of 20 and 11 of 20. These are the research's random-key figures. The page's own figures come from the working passage with the keyword LEMON (Open Item 12).

**Rail fence (M4, candidate counts 2, 3, 4, 5, 6 and 8, 20 trials)**

| Letters | Rail count exact | Band |
|---------|------------------|------|
| 50 | 20 of 20 | Usually works |
| 100 | 20 of 20 | Usually works |
| 200 | 20 of 20 | Usually works |
| 400 | 20 of 20 | Usually works |

The research set was rail counts 2, 3, 4, 5, 6 and 8. Rail counts 7, 9 and 10 were not measured, so their notes read "Not measured" until the planner stores them (Open Item 23).

**Columnar letter pairs (`attacks/reliability-digram.json`, `scripts/measure-columnar.mjs --scorer digram`)**

The same 44 cells, 20 texts each and seed as the quadgram file (`attacks/reliability.json`). No table is needed for the run. The committed file is the only source of its rates, and the page reads the two files side by side for the comparison line.

**Columnar transposition (M4, research widths 4, 5, 6, 7, 8, 10 and 12, 20 trials)**

The research set was widths 4 to 8, 10 and 12. Widths 2, 3, 9 and 11 were not measured, and the page searches every width from 2 to 12 (Open Item 24).

| Letters | Width exact | Band | Known-width order exact | Band | Messages with a complete grid |
|---------|-------------|------|--------------------------|------|-------------------------------|
| 50 | 13 of 20 | Marginal | 14 of 20 | Marginal | 3 of 20 |
| 100 | 20 of 20 | Usually works | 19 of 20 | Usually works | 11 of 20 |
| 200 | 18 of 20 | Usually works | 16 of 20 | Marginal | 12 of 20 |
| 400 | 18 of 20 | Usually works | 19 of 20 | Usually works | 10 of 20 |

The known-width order was missed in 4 of 20 runs at 200 letters. The research did not split those misses by width. The planner checks the cause (for example, incomplete last rows, or a climb that never moves a block of columns) before the page explains it (Open Item 24).

**Cipher identification (M5, nine statistics, one test book, 1,800 samples per length; research values, regenerated from the shipped code before release, Open Item 29)**

| Letters | Top guess right | Top two contain the right family |
|---------|-----------------|----------------------------------|
| 50 | 48 percent | 66 percent |
| 100 | 61 percent | 77 percent |
| 200 | 77 percent | 89 percent |
| 400 | 86 percent | 95 percent |
| 1000 | 88 percent | 95 percent |

Confusion tables (test book, 200 texts per family): the research holds the tables at 100 and 200 letters. At 200 letters, Autokey was called Enigma in 50 of 200 texts and Enigma was called Autokey in 55 of 200. The lab copy reads these counts from the committed confusion file, never typed. Tables at 50, 400 and 1000 letters are not measured (Open Item 6).

Two checks on the figures: the accuracy in the table must come from the shipped ranking code, not from the research's own script, and the nine per-family fit tolerances must come from the tuning text. Neither is measured yet (Open Items).

**Hill and Enigma correctness checks (not rates).** Hill: the 2 by 2 and 3 by 3 vectors, the refused non-invertible key and the known-plaintext solve are exact checks, so no rate applies. Enigma: the double step from ADU, the no-self-map check (no letter encrypts to itself) and reciprocity (encrypting twice gives the text back) are checks too. None of these is a published full-machine test vector. The Enigma page claims one only if the planner finds a published worked message with known settings and the engine passes it (Open Item 21).

---

## Copywriting Contract

Tone: short, direct, technically precise. Plain sentences. The audience knows CS basics. No hype, no exclamation marks, no "simply" or "easy". No em dashes or en dashes anywhere, including in copy. Every number on the page is computed from the input or the data files, measured in the build and stored, or a fact from the catalogue. Text in braces is replaced by the page.

### Shared copy

| Element | Copy |
|---------|------|
| Open in the lab, button | Open in the lab |
| Open in the lab, helper | Opens the text in the lab. It stays in this browser and is not in the address. |
| Lab label after a hand-off, ciphertext | Ciphertext from the {page} page |
| Lab label after a hand-off, plaintext | Text from the {page} page |
| Copy link warning | Anyone with this link can see the input and key. |
| Copy link too long | Too long to share |
| Break source label | Break this ciphertext |
| Break source options | Practice ciphertext; Ciphertext from the input |
| Practice source line | {book}, {passage}, {licence}. The key is not shown. |
| Run and check verbs | Run the {thing}; Check the top {thing}; Solve the key; Rank the rail counts |
| Check match | Matches the practice key. |
| Check no match | This is not the practice key. The key stays hidden. |
| Give up, button | Give up and show the practice key |
| Give up, dialog heading | Show the practice key? |
| Give up, dialog body | This ends your try at this break. The practice key will be shown. You can run the break again afterwards. |
| Give up, dialog buttons | Show the key; Keep trying |
| Worker unavailable, notice (every search and climb page) | This browser cannot run the attack in the background. The visuals still work. Reused unchanged from Phase 1 and Phase 3 (the same string is in `app/workers/useAttack.ts` and `app/ui/attacks/AttackRunner.tsx`). The leak views, the hand methods and the visuals still work without the worker; only the search is unavailable |
| Reliability lead | Reliability |
| Band words | Usually works; Marginal; Often fails; Not measured |
| Score note, quadgram | Higher is closer to English. |
| Score note, chi-squared | Lower is closer to English. |
| Ranking source note | The ranking uses only the ciphertext. |
| Ranking top row | Top |
| Empty search | No search run yet. Press Run to start. |
| Starting | Starting the search. |
| Partial | Partial. Cancelled after {n} of {total} {unit}. |
| Stopped | The search stopped: {reason}. Your input is unchanged. |
| Escape hint | Escape cancels the search. |
| Scroll cue | Scroll to see all letters |
| Example select | Too-short example, {n} letters |
| Too-short reliability, below the lowest measured length | Not measured below {m} letters. The search runs anyway. |
| Reset | Reset to example |
| Heatmap readout | {P}{Q}: {n} times, {pct} percent of {total} pairs. |
| Digram cell name | {P} then {Q}: {n} times, {pct} percent of {total} pairs. |

### Reliability sentence templates

- Search with a band: "At {n} letters, with {setting}, the {unit} was recovered in {s} of {t} runs. This is {band}."
- Search with restarts: "At {n} letters, with {setting} and {r} restarts, the {unit} was recovered in {s} of {t} runs. This is {band}."
- Hand ranking: "At {n} letters, the {unit} was exact in {s} of {t} runs, with the candidates {list}. This is {band}."
- Not measured: "Not measured for {n} letters with {setting}. The search runs anyway."

The sentences name the length and the setting every time. The "setting" is the primer length, the word, the scorer, the pair count or the candidate list, as the page has them.

### Page copy

The page-specific copy (headings, captions, helpers, errors, empty states and results) is written in the Surfaces section, next to the element that shows it. This section does not repeat it. The Playfair scorer names are "Quadgrams (recommended)" and "Letter pairs only". The Enigma button names are "Show the double step", "Mark every position", "Clear the marks", "Run the staged search" and "Replay the best restart". The Hill names are "Load the 3 by 3 example" and "Solve the key". The columnar names are "Move left", "Move right", "Reset the order" and "Run the width and order search". The lab names are "Which cipher is this?", "Show the ranking" and "Your guess (optional)".

### Copy rules checked by test

- No em dash (U+2014) or en dash (U+2013) appears in any string of the six pages or the lab section. The build test searches the source strings for both.
- Every number in a sentence comes from a variable, a file or a fixed fact of the cipher, and is shown with its unit.
- No sentence says that a rate or a time is "guaranteed" or "always". The copy says "in testing" or "in these runs".

---

## UI Considerations

> Shape-rooted UI state coverage for the six pages and the identification section. Empty-state and error-state copy lives in the Surfaces and Copywriting sections above.

Applicable state considerations resolved: 53 covered, 2 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Autokey primer field (form) | ✅ covered | "Enter a primer to encrypt. The primer is the start of the key." |
| empty | Enigma window fields (form) | ✅ covered | "Enter three window letters to encrypt." Nothing is encrypted |
| empty | Playfair keyword field (form) | ✅ covered | "Enter a keyword to encrypt. The square is made from it." |
| empty | Hill solve blocks (form) | ✅ covered | "Enter two blocks of 2 letters each to solve the key." |
| empty | Columnar keyword (form) | ✅ covered | "Enter a keyword to encrypt. Its length sets the width." |
| empty | Crib field (form) | ✅ covered | "Enter a crib of 2 to 26 letters." The strip is not drawn |
| empty | Any search before Run (interactive-control) | ✅ covered | "No search run yet. Press Run to start." |
| empty | Rail ranking before the button (list-collection) | ✅ covered | "The ranking is hidden until you press the button." |
| empty | Identification with no text (form) | ✅ covered | "Nothing to analyse yet. Paste text above to see its measurements." |
| empty | Enigma marks table before "Mark every position" (list-collection) | ✅ covered | The table is not rendered until pressed |
| loading | Playfair quadgram table on first run (static-content) | ✅ covered | "Starting the search. The quadgram table loads first." (the Phase 3 table is shared) |
| loading | Enigma stage 1 build and search (interactive-control) | ✅ covered | "Stage 1 is running. Stage 2 starts when stage 1 finishes." |
| loading | Lab identification on the lab text (static-content) | 🧪 backstop | Timed in the build; above 100 ms the analysis moves to a worker (Open Items) |
| error | Hill key with no inverse (form) | ✅ covered | Danger border on the frame, the determinant explanation and "No output" |
| error | Hill entry outside 0 to 25 (form) | ✅ covered | "Enter a whole number from 0 to 25." Nothing is clamped |
| error | Hill known-plaintext blocks not invertible (form) | ✅ covered | The "cannot be solved" sentence with the determinant and the factor |
| error | Enigma two positions with one rotor (form) | ✅ covered | "Each rotor can be used once. Rotor {N} is used twice." |
| error | Enigma plugboard pair errors (form) | ✅ covered | The three plugboard messages, each named |
| error | Enigma window with a non-letter (form) | ✅ covered | "Enter one letter for each window position." |
| error | Playfair keyword with a non-letter (form) | ✅ covered | "Use letters only." |
| error | Rail count outside 2 to 10 (form) | ✅ covered | "Enter a whole number from 2 to 10." |
| error | Columnar width outside 2 to 12 (form) | ✅ covered | "Enter a whole number from 2 to 12." |
| error | Search stopped (interactive-control) | ✅ covered | "The search stopped: {reason}. Your input is unchanged." |
| error | Worker unavailable (interactive-control) | 🧪 backstop | Browser test with Worker support removed: the fallback copy shows and the visuals keep working |
| populated | Autokey key stream picture (static-content) | ✅ covered | Working example (primer LEMON, 302 letters) fills the three rows |
| populated | Enigma signal path and windows (static-content) | ✅ covered | The working example's first letter is drawn on load |
| populated | Playfair square (static-content) | ✅ covered | Keyword PLAYFAIR fills row 1 (P L A Y F) and the first two cells of row 2 (I R). The unused letters follow in alphabetical order from B, with J left out, so row 2 reads I R B C D |
| populated | Hill matrix and steps (static-content) | ✅ covered | The 2 by 2 working key and the block HI, with the steps |
| populated | Rail zigzag and columnar grid (static-content) | ✅ covered | The standard worked examples fill both |
| populated | Lab identification measurements (static-content) | ✅ covered | The lab's default text fills the table |
| partial | Search after cancel (list-collection) | ✅ covered | "Partial. Cancelled after {n} of {total} {unit}." with the ranked restarts so far |
| partial | Enigma stage 1 done, stage 2 not started (interactive-control) | ✅ covered | Stage 1 result shows; stage 2 reads "Not started" |
| partial | Columnar hand order with some columns moved (list-collection) | ✅ covered | The readout updates after each drop |
| partial | Identification ranking with a tie (list-collection) | ✅ covered | The tie card with its reason, the others ranked around it |
| overflow | Playfair square on phone at 320px (static-content) | ✅ covered | 48px cells, 4px gaps, 256px width, no horizontal page scroll |
| overflow | Hill matrix on phone (static-content) | ✅ covered | A 3 by 3 matrix frame is 248px outer (232px of cells and gaps), inside the 288px content width at 320px |
| overflow | Rail zigzag wider than the box (static-content) | ✅ covered | Scrolls inside its box; rail numbers stay visible |
| overflow | Columnar grid wider than the box (static-content) | ✅ covered | Scrolls inside its box; column headers stay visible |
| overflow | Autokey key stream on phone (static-content) | ✅ covered | Each row scrolls inside its own box |
| overflow | Enigma signal path on phone (static-content) | ✅ covered | Vertical, with the return path up the left edge |
| overflow | Identification table on phone (list-collection) | ✅ covered | Stacked rows, one measurement each |
| interactive | Digram heatmap view toggle (interactive-control) | ✅ covered | The grid redraws for the chosen view, and its readout changes. The default view is the Phase 3 heatmap |
| interactive | Trigram list view toggle, and the letter frequency order toggle (interactive-control) | ✅ covered | The list or the bars redraw for the chosen view. The default views are unchanged |
| interactive | Reason link to a lab view (interactive-control) | ✅ covered | The view is set in page state, then the section opens. A copied link opens the default view |
| overflow | Playfair heatmap on phone (static-content) | ✅ covered | The box scrolls inside its border with the scroll cue |
| zero-one-many | Enigma crib at one position (static-content) | ✅ covered | One position, named "Crib starts at letter 1" |
| zero-one-many | Rail count with one rail option ranked (list-collection) | ✅ covered | The ranking shows the candidates that the text can take |
| zero-one-many | Identification with one measurement value (list-collection) | ✅ covered | Each family card lists what it has, without padding |
| zero-one-many | Columnar with width 2 (static-content) | ✅ covered | Two columns, each a strip of the text; the recut sentence shows when the length is not a multiple of 2 |
| long-text | Playfair preview (list-collection) | ✅ covered | Preview cut at 32 letters, mono, no wrap |
| long-text | Enigma message over 400 letters (static-content) | ✅ covered | The player shows the first 400 letters (Phase 1 limit). The break search works on its whole break source, so the 501 letter practice text is searched in full |
| long-text | Lab text over 4,000 characters (static-content) | ✅ covered | The lab names the first 4,000 characters it reads (Phase 3) |
| long-text | Columnar order with 12 columns (static-content) | ✅ covered | The column headers wrap to two lines of letters, the strip stays 40px wide |
| long-text | Autokey primer of 12 letters (form) | ✅ covered | The field is 12 letters in mono; the ranking cuts the primer at 12 letters, no wrap needed |
| long-text | Identification guess list (form) | ✅ covered | The Select lists nine families and "No guess" |

---

## Choices Made by the Researcher

Each row is a discretion item from 04-CONTEXT.md, or a choice this contract makes where the locked decisions leave room. Each has a one-line reason. The numbering continues from Phase 3 (C20 to C74).

| ID | Choice | Alternative | Reason |
|----|--------|-------------|--------|
| C75 | Autokey Kasiski sentences: fewer than 3 repeated sequences reads "Few repeats". Otherwise, if at least half the repeat distances share one factor k of 2 or more, the sentence reads "The repeats point to key length {k}". Otherwise "The repeats do not point to one key length" | A numeric threshold shown on the page | The sentences follow the table, and the rule is the same for both panels |
| C76 | Playfair uses the longer budget, the 15 second checkpoint column (19 of 20 at 300 letters), as a fixed iteration count per length. The browser time is shown from the measured run. Cancel keeps the best square so far. The 5 second column is stored, not shown | The 5 second budget (16 of 20 at 300 letters), or a clock-based budget | An iteration count gives the same result on any machine. The planner must first find the count that reproduces the 15 second column (Open Item 3) |
| C77 | A pair of two X letters is split with Q | Split with another letter, or refuse the text | The conventional rule. The planner confirms it with the engine tests before the page states it |
| C78 | The Playfair check compares decrypted text, not squares. Two squares that decrypt the same text both count | Compare squares letter by letter | Squares can differ and still decrypt the same text; the learner should see the decrypt, not the square |
| C79 | The Enigma search fixes rings at AAA. It has no ring stage. Its plugboard stage runs after the rotor stage | A ring stage with its own measured cost | The ring stage is unreliable as designed (research row 1, amended D-04) |
| C80 | The Enigma search and the Playfair climb run on one browser worker by default | Split the restarts over several workers | Stage 1 takes about 2.3 seconds on one worker. Eight workers took 3.2 seconds of wall time in testing, slower than one worker. The planner may split restarts over a few workers only if it measures a faster split (Open Item 3) |
| C81 | Enigma spaces and punctuation are removed and do not step the rotors | Keep them and skip the rotor step | Matches the machine's input, and keeps the path tied to letters |
| C82 | Enigma "Next letter" and "Previous letter" are buttons. No new player key is added | New keys for letters | The player keys already step sub-steps. Buttons keep the key map unchanged |
| C83 | The Enigma page claims a published full-machine test vector only after the engine passes one with known settings and a citable source | A claim now, or a claim from the cited rotor tables alone | No vector was found in research. The claim is added to "About the checks" only when the check passes (Open Item 21) |
| C84 | Stage 3 alone, with the rotors and start known, reached 10 pairs in testing. This phase does not offer that mode. It is recorded, not built | Build a known-rotor mode now | D-05 caps the search at 4 pairs. A known-rotor mode would change D-05, so it is the user's decision |
| C85 | Hill texts are padded with X at the end. Non-letters are removed. Matrix entries are never clamped | Clamp entries, or keep non-letters | Matches the Phase 3 rule that nothing is silently corrected |
| C86 | The Hill 3 by 3 example uses the key GYBNQKURP and the block ACT, which gives POH | A new example | The vector is a worked example that the Phase 4 tests must confirm before the page uses it (Open Items, item 4) |
| C87 | The rail fence ranking tries every rail count from 2 to 10, or up to the text length when that is shorter. Counts without a measured rate read "Not measured" in their note | Rank only the measured counts 2, 3, 4, 5, 6 and 8 | A feature should not be limited to what the research happened to test. The planner measures counts 7, 9 and 10 (Open Item 23) |
| C88 | The columnar search tries every width from 2 to 12. Up to the widest width the planner measures as quick (research: 8) it tries every order. Above that it climbs with 30 restarts, where a step moves one column to any place or swaps two columns | Every order at every width, or the research's measured widths only | Full enumeration at width 12 is not quick. The climb is the method above the quick limit, and the planner measures the widths 2, 3, 9 and 11 (Open Item 24) |
| C89 | A repeated keyword letter is read from left to right | Refuse repeated letters | The standard convention. The planner confirms it with the engine tests |
| C90 | Columnar drag uses the pick-up method on the keyboard (Space picks up, Left and Right move, Space or Enter drops, Escape cancels), and the Move buttons for touch and screen readers | A drag with no keyboard form | D-19 requires a keyboard way. The Move buttons work without the pick-up mode |
| C91 | The Playfair digram view reuses `Heatmap26` unchanged. The J row and column are empty by the rule | A 25 by 25 grid | One component, and the empty row explains itself |
| C92 | The identification section is first on `/lab`, with the id `which-cipher`. The lab nav has eight entries | Put it last, or give it a different id | D-07 places it first. The id is public, so it is chosen once |
| C93 | Nine families, ranked on all nine research statistics. Each statistic has a view in an existing lab section, and every reason links to that view. The views are a choice in the Digram heatmap and the trigram list, and are added to the Letter frequencies and key-length sections. A four-statistic ranking was tested and rejected (28 December 2026, on the stored M5 samples with the M5 ranking script, only the statistic list changed): at 200 letters the top family was right for 52 percent of texts, against 77 percent with nine, English was named correctly 27.5 percent of the time (84 percent with nine), and transposition 64.5 percent (94.5 percent with nine) | Rank on four statistics, or leave statistics out of the reasons | D-07 requires every reason to link to the chart that shows it. Every statistic has a view, so none needs to be left out, and the accuracy falls without them |
| C94 | Fallback only. If the planner finds no useful closeness rule (Open Item 6), ties are shown only for Autokey and Enigma from 200 to 400 letters, as D-11 sets | Use the fallback while a rule is still possible | The primary rule is a measured closeness rule for any pair of families (D-10). The fallback is used only if the measurement fails |
| C95 | The identification accuracy is the measured figure for the largest measured length at or below the text length | Interpolate between lengths | Matches the Phase 3 lookup rule. Interpolation would invent a figure |
| C96 | Below 200 letters the section shows no ranking, no tie and no button. A guess is recorded but not checked | Check the guess against the measurements | D-11 and the too-short rule. A check would be a ranking in disguise |
| C97 | Each family card shows up to four "Fits" and four "Does not fit" measurements | All nine on every card | Keeps the cards readable on phone. The full measurement table is above the ranking |
| C98 | The provenance line uses commas where the template uses dashes | Keep the template dashes | This document uses no dashes (the no-dash rule) |
| C99 | `StateGrid` is generalised to rows and columns, with 4 and 4 as defaults, and the AES output is unchanged | A separate `MatrixGrid` | One grid component for the AES state and the new matrices. A regression test on the AES grid guards it |
| C100 | The Enigma signal path is drawn from the tape and grid panes that exist. No pane kind is added | A new Enigma pane kind | A new kind needs a format version change (FORMAT.md). The research found the existing panes fit |
| C101 | The Hill brute force rows are text only. The counts 26 to the power 4 and 26 to the power 9 are arithmetic, and no rate is shown | A measured search | Nothing was measured, so no rate is claimed |
| C102 | The too-short example for the rail fence and columnar pages is 30 letters, which is below the measured 50 letters. Its note reads "Not measured" | A longer too-short example | The page should say it has no measured rate at that length, not show a rate |
| C103 | Every search or ranking that runs shows its rate above the run control, before the run (D-20). A hand ranking shows its rate above its button | Show the rate after the run | D-20 says the expected rate is shown before the run |
| C104 | The Autokey per-chain test is shown as a limited attack (live, short primers only) and is rated toy-only | Leave it out | It is the Kasiski-style contrast the page teaches. The toy-only rating says what it stands for |
| C105 | The Autokey primer hill climb defaults to "Try every length" from 1 to 12, ranked together. A single length is an option | Require the learner to give the length | The learner should not need the primer length to start. The planner measures the unknown-length case (Open Item 25) |
| C106 | The Autokey practice primer is SISTER (6 letters), in the practice text from chapter 59. The per-chain default is 6, a measured cell (19 of 20 at 200 letters, from the random-sample measurements). The word default MYDEARLIZZY (11 letters, the greeting that opens the passage) is the true start and covers the whole primer, with 5 later key letters to check | A 7-letter primer, or a 7-letter default | A default run must be able to succeed. A 7-letter primer has no measured per-chain cell at 200 letters |
| C107 | The probable-word attack takes a primer length (default 6). Where the word is longer than the primer, each later key letter is checked against the word. A longer primer is not checked and a search fills the rest | A fixed word with no length and no check | The check makes the word's claim testable. The default word then fixes the primer exactly, so the default run succeeds |
| C108 | The columnar practice text is 200 letters from chapter 38 with the 8-letter keyword BINGLEYS (width 8), so its 8 columns of 25 letters each are whole. Checked by computation: every letter is kept and the cipher begins OAGTOTKW. The width field defaults to 5, not to the practice width. Other widths recut the ciphertext after each move and the board says so in one sentence | Hide the recut, or default the field to the practice width | The learner must see when the cut moves. A default equal to the practice width would reveal it |
| C109 | Enigma stage 2 takes the top 20 stage 1 candidates in rank order and climbs the plugboard for each, with 20 restarts, as measured. Progress is shown in candidates tried. The research's ring stage is removed by D-04 | Only the top candidate, which the measurement does not support | The measured end-to-end rates use 20 candidates. Whether the restarts are per candidate or in total is checked (Open Item 27) |
| C110 | The Enigma crib strip shows the crib and up to 8 ciphertext letters on each side. Every position is listed in the marks table | A strip of the whole message | A whole-message strip does not fit a phone. The marks table gives every position |
| C111 | The Playfair heatmap counts non-overlapping pairs read from the start of the ciphertext. The pair and its reverse are shown beside it, and the rule is checked by computation over every ordered pair of different letters of the square | Overlapping pairs, or a rule stated without a check | Overlapping pairs are not the pairs the cipher produces. The check passed for all 600 ordered pairs of the working square in this revision |
| C112 | The Hill leak copy is computed from the key and the change. The example change of 13 leaves the second output letter unchanged, because 2 times 13 is 0 mod 26 | "Both output letters change" | That sentence is false for this key |
| C113 | The Enigma copy says a letter usually gets a new output, and that a letter never encrypts to itself. It does not say an output never repeats | "Each press gives a different letter" | The output can repeat. Pressing A gave B at press 1 and at press 13 with the page's check settings |
| C114 | Each page's practice text is a different passage from Pride and Prejudice, with the chapter in its source line. Autokey: chapter 59, 200 letters, which begins "My dear Lizzy, where can you have been walking". Enigma: chapter 35, 501 letters, which begins "Elizabeth awoke the next morning". Playfair: chapter 43, 603 letters, which begins "Elizabeth, as they drove along". Rail fence: chapter 3, 104 letters, which begins "Miss Bingley, declined being introduced". Columnar: chapter 38, 200 letters, which begins "On Saturday morning Elizabeth". None overlaps the working example (chapter 1, letters 1 to 302), the lab example, or the Phase 3 practice texts (Caesar, affine and substitution). Checked by computation, with no overlap in letter positions | Reuse the chapter 1 opening for practice texts | Phase 3 Decision A: the practice text is a different passage, and the leak views use the working example. Reusing the opening would show the learner the text they have just read |
| C115 | The Enigma crib THE occurs 11 times in the practice text. Every one of the 11 true positions is clash-free, so the check never rules out the true position. 448 of the 499 positions are clash-free in all | A crib that does not occur in the practice text | The default crib must occur, and the helper's count is computed from the text. A letter never encrypts to itself, so a true position is always clash-free |
| C116 | The Autokey probable word is the true start of the practice text, MYDEARLIZZY, 11 letters. Its helper gives the reason: a greeting with a name, which often opens a letter or a speech. A later key letter that disagrees rules out a primer of that length. Primer 6 is recovered, and primer 7 fails the agreement check | A word that is not the start, or a word of 6 letters or fewer | A probable word is only a guess. Its default must be correct, and at least 4 letters longer than the primer, so that the later letters test the primer length | |

---

## Settled Questions

No question is open with the user. The orchestrator settled the two points that were open in the first draft. Each is now an Open Item for the planner, and the page copy follows the outcome.

**1. Ties.** The planner measures a closeness rule on the tuning text and checks it on the test text. The page then shows ties by that rule for any families, as D-10 asks. The fixed Autokey and Enigma tie from 200 to 400 letters stays in any case (D-11). C94 is the fallback only if no useful rule is found. Open Item 6.

**2. Enigma vector.** The plan must find a published worked message with known settings and a citable source, and test the engine against it. Until the engine passes, the page makes no such claim. If it passes, "About the checks" names it. Open Item 21.

The Enigma reach is settled by the amended D-04 and D-05: rings are assumed at AAA, and the search offers up to 4 plugboard pairs.

---

## Accessibility Requirements

Phase 1, 2 and 3 requirements apply (QUAL-01 to QUAL-04, checked by automated tests where possible). Phase 4 additions:

- **Grids.** The Playfair square is one tab stop with roving arrow keys (25 cells, `row`, `column` and `letter` in each cell's name). The Hill matrix is a set of form fields, each labelled "Row {r}, column {c}". The rail zigzag is not interactive: it has no tab stops, and its cells are read as text with the word "empty" for null cells. The columnar headers are buttons with the pick-up method and Move buttons.
- **Lists.** The Enigma signal path has a visually hidden ordered list of its steps in words (Enigma screen reader text). The identification ranking is an ordered list. The tie card is one list item.
- **Crib strip.** Each crib letter is named with its position and its clash state. A clash is never shown by colour alone (the cross and the word "Clash").
- **Charts.** Every chart has a text alternative. The letter charts on the rail fence, columnar and Playfair pages have the values table in a Collapsible, closed on desktop and open on phone (Phase 1). The Playfair digram view has the common pairs list from the lab and a 27 by 27 table in a Collapsible, as Phase 3. The Kasiski panels have their tables and the IoC by key length values table (Phase 1).
- **Identification.** The measurement table has its headers. Each view link names its lab view. The accuracy and guess results are read as sentences.
- **Search progress.** As Phase 3: the 4px progress bar is labelled "Attack progress". Start, finish, cancel and failure are announced politely. Progress ticks are not announced.
- **Pick-up method.** Announcements: "Moving column {c}" on pick-up, "Column {c} is now in position {p} of {n}" on each move, and the readout after the drop. Escape cancels without a change.
- **Targets.** Every interactive target is at least 24px on desktop and 44px on phone (WCAG 2.5.8). The Playfair cell box is 48px. The columnar headers are 40px on desktop and 44px on phone. The Hill fields and the Enigma Selects are 40px on desktop and 44px on phone. The zigzag cells are not interactive, so the target rule does not apply to them.
- **Dragging.** Every drag has a keyboard method and a button method (WCAG 2.5.7): the columnar pick-up and Move buttons, the Enigma crib Slider with its keys, and the Playfair square with its arrows.
- **Focus.** The focus ring is the Phase 1 ring (2px accent). On the Playfair square it sits in the 4px gap, on the page background, as the Phase 3 heatmap. Focus is never hidden behind the sticky header or the section navigation (scroll padding, unchanged).
- **Anchors.** The row anchors and the demo anchors listed in Shared Pieces work after hydration. The lab's `#which-cipher` scrolls to its section after hydration. The nav still writes no fragment.
- **Reduced motion.** Every duration in the Motion table is 0ms under `prefers-reduced-motion: reduce`. All functionality is identical.
- **Language.** `en`. Letters are announced as letters, pairs as their two letters ("H then I"), and percentages as "percent".
- **Screen reader pass.** Phase 2 Open Item 2 and the Phase 3 pass are extended. Before Phase 4 closes, the pass covers the Playfair square, the columnar pick-up method and the identification ranking. The check is recorded in the verification file, as Phase 3 was.

---

## Keyboard Map

The Phase 1 map applies to the player. The six pages and the identification section add these rows to the keyboard dialog, which takes its rows for each page as a prop (Phase 3 Open Item 11).

| Key | Action |
|-----|--------|
| Arrow keys (Playfair square focused) | Move to the neighbouring cell, without wrapping |
| Home, End (Playfair square focused) | First or last cell of the row |
| Ctrl + Home, Ctrl + End (Playfair square focused) | First or last cell of the square |
| Space or Enter (column header focused) | Pick up the column, or drop it while it is picked up |
| Left arrow, Right arrow (column picked up) | Move the column one slot left or right |
| Escape (column picked up) | Cancel the move and return the column to its slot |
| Tab, Shift+Tab (columnar headers) | Move between headers, then their Move buttons |
| Left arrow, Right arrow (Enigma crib Slider focused) | Crib position down or up by 1 |
| Home, End, Page Up, Page Down (Enigma crib Slider focused) | First position, last position, 10 positions down or up |
| Tab, Shift+Tab (Hill matrix) | Move between entries in row order |
| Space or Enter (Next letter, Previous letter, Run, Solve, Mark every position) | The button's own action |
| Escape (search running, focus in the run area) | Cancel the search (Phase 1 runner rule) |
| Arrow keys (a ToggleGroup focused: Primer length, Score guesses with, Key size) | Move between the options. Space selects the focused option |

Rule: a focused control keeps its own keys (Phase 1). The Sliders, the NumberFields, the Selects, the Playfair square, the column headers and the form fields keep their keys, so the player shortcuts do not fire inside them.

---

## Motion

Phase 1 motion rules hold (200 to 300ms, only when data moves, reduced motion instant, no autoplay, no looping animation). Phase 4 durations:

| Element | Motion | Duration |
|---------|--------|----------|
| Autokey key link line for the current letter | Line appears with the step | 200ms |
| Enigma active box outline and path line | Moves to the next box with the step | 200ms |
| Enigma window letter change | None | 0ms |
| Enigma crib position | Instant, the strip redraws | 0ms |
| Playfair pair outline | Moves to the next pair | 200ms |
| Playfair score curve, restart marker | None (drawn with each tick, 10 to 20 times a second) | 0ms |
| Hill dot product highlight | None | 0ms |
| Rail fence read-off link line | Appears with the step | 200ms |
| Columnar column on a drop or a Move button | Slides into its slot | 200ms |
| Columnar pointer drag | Follows the pointer | 0ms |
| Columnar pick-up outline | None | 0ms |
| Mark every position table | None | 0ms |
| Identification ranking | None | 0ms |
| Collapsible, Select, Dialog, ToggleGroup | None | 0ms |

Scrubbing or stepping a number quickly disables data transitions for the duration, so the picture keeps up with the value. Reduced motion (`prefers-reduced-motion: reduce`): every duration is 0ms. Playback still advances at the chosen speed, because playback is user-controlled, and it can be paused at any time.

---

## Phase 1, 2 and 3 Carry-Overs and Regression Guards

| Guard | Source | Where Phase 4 repeats it |
|-------|--------|--------------------------|
| Clamp the index at render | Phase 1 CR-01 | Enigma step and letter index, Playfair pair index, rail and columnar step indexes |
| Any input, key, mode, break source, window or rotor change clears a finished or cancelled result | Phase 1 CR-02 | Searches, rankings, Hill solve, Enigma stages, the crib marks and the columnar readout |
| Label partial results by the unit actually counted | Phase 1 WR-04 | "restarts" (climbs), "candidates" (Enigma stage 1), "steps" (Playfair), "pairs" (Hill solve) |
| Focus follows the step in a grid | Phase 2 WR-12 | Playfair square focus follows the arrow keys |
| Ignore Ctrl, Alt and Meta chords in player keys | Phase 1 WR-13 | Playfair and columnar keys |
| Disabled buttons give a reason | Phase 1 WR-14 | Run and Solve buttons when their input is invalid, Show the ranking below 200 letters (the too-short line gives the reason) |
| Tests check the rendered link, not the data | Phase 1 WR-16 | Every attack-map anchor and each attack index link |
| Show each example's source | Phase 1 WR-18 | Every example on the six pages, including the practice text origin (no key) |
| Every example decrypts to its plaintext | Phase 1 WR-08 | Working examples and practice texts on the six pages |
| Choosing an example uses the same confirmation as Reset | Phase 1 WR-09 | Every example Select |
| Test each selector against the rendered DOM | Phase 2 WR-23 | Enigma Selects, the Playfair ToggleGroup, the columnar headers, the Hill fields |
| Section navigation test waits for the settled state | Phase 2 D-24 | The lab's section navigation, now with eight entries |
| Reliability wording names the length the table has | Phase 2 D-24 | Every reliability note on the six pages and the identification |
| Phone rule: no horizontal page scroll | Phase 1 QUAL-03 | Square, matrix, zigzag box, columnar box, key stream strip, identification table |
| Copy link rules | Phase 2 D-17, D-18, D-28 | The six new pages |
| Break source and its reset | Phase 3 Decision A | Autokey, Enigma, Playfair, rail fence and columnar |
| Phase 3 lab hand-off | Phase 3 D-16 to D-18 | "Open in the lab" from the six pages, the lab label and the empty-state example |

---

## Open Items for the Planner

These are recorded decisions and checks. Items 1 to 4 must be done before the pages promise a rate or a time. None of them blocks the contract.

1. **Measure and store before any number appears.** Each rate in the Reliability section is measured by a committed script and stored in its file with `source`, `seed`, `measure` and `asOf`. The files are: `app/algorithms/autokey/attacks/reliability.json`, `app/algorithms/enigma/attacks/reliability.json`, `app/algorithms/playfair/attacks/reliability.json`, `app/algorithms/rail-fence/attacks/reliability.json`, `app/algorithms/columnar-transposition/attacks/reliability.json` and `app/lab/identify/accuracy.json`. The scripts are `scripts/measure-autokey.mjs`, `scripts/measure-enigma.mjs`, `scripts/measure-playfair.mjs`, `scripts/measure-transposition.mjs` and `scripts/measure-identify.mjs`, using `scripts/measure-common.mjs`.
2. **Gaps in the measurements.** The Autokey file holds primer lengths 1 to 12 at 50, 100, 200 and 400 letters (the research measured 3, 6, 9, 10 and 12 only; see Open Item 25). The Enigma file holds the 20-restart rate at 100 and 200 letters with 4 pairs, the research having measured 300 and 500 only. The rail file holds counts 2 to 10 (Open Item 23), and the columnar file holds widths 2 to 12 with the known-width order (Open Item 24). Until a cell exists, it reads "Not measured".
3. **Playfair budget and browser time.** The research has the 15 second column (19 of 20 at 300 letters) but no iteration count behind it. The planner finds the fixed iteration count that reproduces that column with the product engine, in Node and in the browser, and stores it per length with its browser time. The research timing is 2,500,000 iterations at 300 letters in 5,496 ms on one worker. Until the count is stored, the page shows no quadgram rate. The planner may split the restarts over workers only if a split measures faster (C80). The Enigma stage 1 timing is measured (build 1.4 seconds, search 0.85 seconds at 300 letters, one worker). The Enigma stage 2 timing is not measured, so the page shows none until it is stored.
4. **Confirm the engine conventions with tests before the page states them.** Playfair: a pair of two X letters is split with Q (C77), J is written as I, and the pair-and-reverse rule and the no-equal-letters rule hold for every ordered pair of different letters. Columnar: a repeated keyword letter is read left to right (C89). Hill: the 2 by 2 example IT to DH, the 3 by 3 vector ACT to POH, the non-invertible refusal, and the changed-letter rule for the leak caption. Enigma: the double step from ADU to BFX in three presses, the no-self-map check with a plugboard as well as without one, and the outputs for the same letter pressed five times.
5. **Trace check.** Each new trace passes `traceViolations` before the page is built: Autokey (key row with links to the plaintext), Enigma (tape for window, plugboard and signal, plus a 3 by 26 grid for the rotor wiring, which the research did not check), Playfair (5 by 5 grid, `order: row`, tape for the pair), Hill (2 by 2 and 3 by 3 grids and the block tape), rail fence (grid with null cells) and columnar (grid with null cells in the last row). If any needs a new pane kind, stop and ask the user (FORMAT.md).
6. **Identification.** (a) Confirm that the shipped ranking is the one that gave the M5 accuracy figures. (b) Set a fit tolerance for each measurement from the tuning text, and store it, so the "fits" sentences have a rule. (c) Check each plain description in the measurement table against the measurement code, since the wording was written from the research. (d) Measure a closeness rule for ties on the tuning text, and check it on the test text, for every pair of families at each length. The page shows ties by that rule (D-10). If no useful rule is found, use the fallback in C94. (e) Confirm which of the nine statistics the triple letter repeats row describes. (f) Store the confusion counts for each measured length in the committed confusion file, which the lab copy reads.
7. **Identification speed.** Measure the analysis of 4,000 characters in the target browser. If it takes more than 100 ms, move it to a worker, as Phase 3 did for the search.
8. **Catalogue.** Set the six entries `available`. The home test reads the count (12 open).
9. **Shared moves and the grid change.** Generalise `StateGrid` (C99) with an AES regression test. Move `ScoreCurve` to `app/ui/analysis/`, and `SearchRunner` and `ReplayPanel` to `app/ui/attacks/`, with their copy passed in. Phase 3 planned the first two moves and did not make them. The `BreakSource` path in this document is `app/ui/attacks/`.
10. **Share codec.** Add the six values to `SHARE_ALGORITHMS` and `CIPHER_PAGES`. Test that the keys of `CIPHER_PAGES` match the picklist, that a Phase 3 link still decodes, and that an Enigma link carries rings and plugboard.
11. **Anchors.** Test that each row anchor and each live demo anchor exists in the rendered page, and that each attack index link resolves to one of them (Phase 3 Open Item 7).
12. **Practice texts and default runs.** The passages are chosen and checked by computation (Choice C114): Autokey chapter 59, 200 letters, starting "My dear Lizzy, where can you have been walking"; Enigma chapter 35, 501 letters, starting "Elizabeth awoke the next morning"; Playfair chapter 43, 603 letters, starting "Elizabeth, as they drove along"; rail fence chapter 3, 104 letters, starting "Miss Bingley, declined being introduced"; columnar chapter 38, 200 letters, starting "On Saturday morning Elizabeth". No passage overlaps the working example, the lab example or a Phase 3 practice text. The planner tests that each default practice run succeeds on the committed text: the Autokey primer search with "Try every length" ranks SISTER first; the probable-word check with MYDEARLIZZY fixes SISTER (checked by computation: 5 later key letters agree, and primer 7 fails the agreement check); the Playfair square search with quadgrams recovers the BRIGHTEN square at 603 letters in the fixed budget (Open Item 3); the Enigma staged search with 4 pairs and 20 restarts recovers the stored settings at 501 letters with the stored seed, and the crib THE occurs 11 times with every true position clash-free (checked); the rail fence ranking puts the stored rail count, 4, first at 104 letters; the columnar search recovers width 8 with the keyword BINGLEYS at 200 letters. These are success tests for the default runs, not new rates. If a default run fails, choose another passage from the same book, in a chapter that no other page uses, change the stored key to match it, and run the test again (Phase 3 Open Item 8).
13. **Too-short examples.** Each too-short example is the first n letters of its page's working example (Example Select), so none adds new text or shows the hidden practice passage. The Autokey example is the first 50 letters of the chapter 1 passage, with primer 12, which reads the band the file gives for that cell (4 of 20 in the random-sample measurements, Often fails). The rail fence and columnar examples are 30 letters, below every measured length, so they read "Not measured". The Playfair example is 100 letters, which reads the band the file gives for the page budget (Open Item 3). Test each against the file.
14. **Lab.** Eight nav entries on desktop (48px) and horizontal scroll on phone (44px). Test that `/lab#which-cipher` scrolls after hydration and that the nav writes no fragment.
15. **Copy rule.** The build test searches the source strings of the six pages and the lab section for U+2014 and U+2013 (Copywriting, copy rules).
16. **Pre-render.** Each new route renders in Node at build time. No `window`, `localStorage`, `Worker` or canvas access during render (CLAUDE.md routing rule). Pre-render errors appear only in `react-router build`, so the build runs in CI.
17. **Phone at 320px.** Test the Playfair square, the Hill 3 by 3 matrix, the zigzag and columnar boxes, the Autokey key stream strip and the identification table for horizontal page scroll.
18. **Continuity of the Enigma example.** The double step example works straight away from its button (D-06). The test runs the three presses and asserts the windows ADU, ADV, AEW and BFX.
19. **Figures in the What it leaks copy.** The check values the Enigma page shows (the outputs for the same letter pressed five times, and the no-self-map count) are read from the committed file, not typed into the copy.
20. **Browser check before the PR.** CI runs Playwright's headless shell, which differs from the local Chromium. Run the e2e suite with the headless shell before opening the pull request (team note).
21. **Enigma published vector.** Find a published worked message with known rotors, reflector, rings, window and plugboard, and a citable source. Test the engine against it. If it passes, name the source in "About the checks" (Enigma, What it leaks). If no such message is found, the page keeps "No published full-machine test vector is claimed for this page." The 1930 message did not reproduce, and the AAAAA values are not a citable vector.
22. **Playfair letter pairs on the fixed budget.** The page uses one kind of budget, a fixed iteration count per text length, for both scorers (C76). The research letter-pair figures were measured on a separate 5 second schedule (M1), so the planner measures the letter-pair scorer on the fixed count at the six lengths and shows a rate only for the lengths measured.
23. **Rail fence full set.** Measure rail counts 2 to 10 at 50, 100, 200 and 400 letters, with the ranking scored as the page scores it. Counts 7, 9 and 10 are not in the research. Until the file holds a count, its note reads "Not measured".
24. **Columnar full set and the missed order.** Measure widths 2 to 12 at 50, 100, 200 and 400 letters, both the width rate and the known-width order rate. Set the widest width that is quick to enumerate in full. Above it, the climb is used. For the 4 of 20 known-width misses at 200 letters, find the cause (incomplete last rows, or a climb that only swaps two columns and never moves a block of columns). Fix the search if the cause is in the search. Then state the cause in the copy only if it is measured.
25. **Autokey unknown length and word rates.** Measure the "Try every length" search, with primer lengths 1 to 12, at 50, 100, 200 and 400 letters. Measure primer lengths 1, 2, 4, 5, 7, 8 and 11 for the single-length search and per-chain test. Measure the probable-word search where the word does not reach the whole primer, for the default word and a short word, so the partial-word note has a rate. The default run ("Try every length") has no research rate, so the page must not ship with that note unmeasured.
26. **Columnar hand board.** Test that the practice text of 200 letters from chapter 38, with the keyword BINGLEYS (width 8, checked: 8 columns of 25 letters each, letters kept), gives whole columns, that every move keeps its letters, and that widths 3, 6, 7, 9, 11 and 12 show the recut sentence after each move. Test the working example, whose 25 letters with width 6 show the recut sentence.
27. **Enigma stage 2 restarts.** The measured end-to-end rates use 20 candidates. Confirm whether the 20 restarts apply to each candidate or to the whole stage, and match the measured method. The page copy names the method that is used (C109). The planner also confirms whether the stage 2 climb accepts only moves that raise the score, which the replay copy states.
28. **Default Autokey run before release.** Measure the default Autokey runs on the committed text before release: the primer search with "Try every length" must rank SISTER first, and the probable-word check with MYDEARLIZZY at primer 6 must fix SISTER. A default run that does not succeed blocks the release until the passage or the default is changed (Open Item 12).
29. **Identification on nine measurements.** The ranking keeps all nine statistics. The planner regenerates the accuracy figures from the shipped ranking code on the test book, at 50, 100, 200, 400 and 1000 letters (the research values are 48, 61, 77, 86 and 88 percent), and the confusion counts, and it sets the closeness rule for ties on the tuning text. Until a figure is committed, the research value is shown, as the Accuracy line says. The research also measured a four-statistic ranking, which fell to 32, 41, 52, 65 and 67 percent at the same lengths, and English and transposition could no longer be told apart. That ranking is not used. The fixed Autokey and Enigma tie from 200 to 400 letters stays (D-11).
30. **Passage overlap test.** Add a build test that compares the letter positions of the five practice passages (Choice C114) with the working example, the lab example and the Phase 3 practice texts, and fails on any overlap. The test runs on the committed corpus files.
31. **Lab views and the Phase 3 heatmap.** Test that the digram heatmap in its default view renders the same grid, cell names and readout as the Phase 3 heatmap, on the lab and on each cipher page that uses Heatmap26 (a snapshot test). Test each view: the blocks from letter 1 and from letter 2 redraw the grid, their readouts match the measurement values, the marked diagonal holds the double letters, and the trigram blocks list has its ten rows. Test that each reason link sets its view and opens the section, and that a copied link opens the default view.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-12-28 (two checker rounds; the last two blockers, the columnar column count and the probable-word fill, were fixed after round two)

---

## Registry Safety

- shadcn official registry: not applicable (shadcn is not initialised; Tool is none).
- Third-party registries: none declared. No registry block is included, so the vetting gate does not apply.
- Npm packages: none added. No icon is added, and no package is installed.
