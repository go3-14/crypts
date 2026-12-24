---
phase: "03"
slug: "monoalphabetic-ciphers-and-analysis-lab"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-24"
revised: "2026-12-24 (revision round 2)"
extends: "01-UI-SPEC.md (approved 2026-12-23), 02-UI-SPEC.md (approved 2026-12-23)"
---

# Phase 03: Monoalphabetic Ciphers and Analysis Lab, UI Design Contract

> Visual and interaction contract for four monoalphabetic cipher pages (Caesar, Atbash, affine and simple substitution), the text analysis lab at `/lab`, the attack index at `/attacks`, the site header and home links, and the "Open in the lab" and "Copy link" controls on the new cipher pages. This file extends `01-UI-SPEC.md` and `02-UI-SPEC.md`. Every token, colour role, type size, spacing rule and copy rule from those files stays in force unless a section here names a change. Written by gsd-ui-researcher for gsd-ui-checker, gsd-planner and gsd-executor.

---

## Scope of This Contract

**New in this phase:**
- Caesar page: shift wheel as the key control and step visual, a ciphertext overlay the learner slides before the ranking, a practice ciphertext with a hidden shift, and the ranking of all 26 shifts with the learner's own pick marked.
- Affine page: a mapping picture between two alphabets, visible collisions for an invalid multiplier, the 312-key search, and the solve from two known letter pairs.
- Atbash page: a short page reusing the mapping picture, with a link to the affine page loaded with a = 25 and b = 25.
- Simple substitution page: key entry, a hand board with locked guesses, the automatic search with its score curve and restart drops, ranked restarts, a replay of the best restart, and the too-short comparison.
- Text analysis lab at `/lab`: one scrolling page with sticky section links, letter frequencies, a 26 by 26 digram heatmap, top digrams and trigrams, index of coincidence and entropy with references, repeated sequences, autocorrelation, and index of coincidence by key length.
- Attack index at `/attacks`: one entry per technique, affected algorithms, cause and feasibility filters, the separate "No practical attack known" list, and the note that more entries appear as pages are added.
- Site header links to the attack index and the lab, home page links, and the "Open in the lab" and "Copy link" controls on the new cipher pages.
- Shared components that move out of the Vigenère folder or gain props (listed under Shared Component Changes).

**Changed in this phase:** the site header (a second links row on phone that scrolls away; the sticky header stays 56px), the attack map rows (each row gains a technique id and a public anchor), the Vigenère and AES pages (anchors for their attack rows and demos, and Copy link on the Vigenère page is unchanged), the Vigenère input panel (row 3 gains "Open in the lab"), and the home page (summary line count and two links).

**Out of scope:** Phase 4 classical ciphers (Autokey, Enigma, Playfair, Hill, rail fence, columnar, cipher identification), the Vigenère page's existing views and leak components beyond the moves listed here, challenges and search (Phase 11), and any new trace pane kind. The frozen trace format (`app/trace/FORMAT.md`) already has the panes these pages need: `tape` for the letters and `constant` shared panes for keys. The mapping picture, the search curve and the hand board read from the manifest, the attack result or the learner's input, not from the trace.

**Design test for every choice:** a learner with CS basics should understand each page from its pictures before reading the pseudocode. Each screen shows one idea. Each break is something the learner does before the answer appears.

**Honesty about testing:** no learner has used these screens. The choices are design judgements. The user removed learner testing from the plan (Phase 2 Open Item 1), so this contract adds no learner test as a gate.

### Decision Sources

| Decision | Source | Status |
|----------|--------|--------|
| Shift wheel is the key control and the step visual, with the pair highlighted (D-01) | 03-CONTEXT.md | Locked |
| Frequency overlay is slid first, the fit score updates live (including during a drag), all 26 shifts are revealed by chi-squared with the learner's pick marked, and the answer is hidden until then (D-02) | 03-CONTEXT.md | Locked |
| Affine picture is plain alphabet over cipher alphabet with one line per letter (D-03) | 03-CONTEXT.md | Locked |
| Invalid multiplier explored in the picture, lines collide, reason given, cannot encrypt, never silently changed (D-04) | 03-CONTEXT.md | Locked |
| Atbash is a short page with the affine picture reversed, the a = 25, b = 25 working, a link to affine, and four sections (D-05) | 03-CONTEXT.md | Locked |
| Hand board before search, locked letters kept by the search, score curve with restart drops, ranked restarts, replay of the best restart, expected success before the run, too-short comparison (D-06 to D-11) | 03-CONTEXT.md | Locked |
| Attack index with one entry per technique, filters, "No practical attack known" list, derived from attack maps, section links are public (D-12 to D-15) | 03-CONTEXT.md | Locked |
| Lab is one scrolling page at `/lab` with sticky section links, opens with a working example, "Open in the lab" keeps the text out of the query string (D-16 to D-18) | 03-CONTEXT.md | Locked |
| N-gram data from Moby-Dick, generated by a committed script with its source record, examples from another book (D-19) | 03-CONTEXT.md | Locked |
| Phone header: the lab and attack index links sit in a second row that scrolls away; only the 56px header stays fixed, so the section navigation offsets do not change | User answer, revision round 1 | Locked by user |
| "Copy link" appears on all four new cipher pages (Caesar, Atbash, affine, substitution), following Phase 2 rules D-17, D-18 and D-28. The lab and the attack index do not get one. This replaces Choice C61 | User answer, revision round 1 | Locked by user |
| Break sections use their own practice ciphertext whose key is hidden in the interface until the Caesar ranking, or, on affine and substitution, until a matching check or the give-up control. A labelled control switches the break to the learner's own ciphertext. This applies to Caesar, affine and substitution (Choice C25 and C62) | Orchestrator decision A | Locked |
| Search scoring uses quadgrams, as measured in 03-RESEARCH.md, loaded by the worker only when needed (Choice C40) | Orchestrator decision B | Locked |
| The too-short substitution example is a 40-letter sentence from Pride and Prejudice, with a test (Choice C44, replaced during wave 9) | Orchestrator decision C | Locked |
| "Open in the lab" keeps the text in router state, never in the address (Choice C50) | Orchestrator decision D | Locked |
| The search scores at most the first 400 letters, says so when the text is longer, and applies the found key to the whole text (Choice C67) | Orchestrator decision E | Locked |
| English index of coincidence keeps the app constant 0.0667, labelled as a reference value (Choice C68) | Orchestrator decision F | Locked |
| Colour roles, tokens, four type sizes, two weights, motion, reduced motion, contrast method | 01-UI-SPEC.md and 02-UI-SPEC.md | Locked by Phases 1 and 2 |
| Colour split (60, 30, 10) | 01-UI-SPEC.md, inherited without change | Inherited (see Color) |
| Mapping lines are key amber; Atbash lines are intermediate grey because Atbash has no key (Choice C34) | This file | Default, researcher decision |
| Invalid affine multiplier is shown but produces no output, the Phase 1 last-valid-key rule does not apply to it (Choice C30) | This file | Default, researcher decision (D-04 requires it) |
| Attack anchors follow one rule for every page, `attack-<rowId>` and `demo-<rowId>` (Choice C22) | This file | Default, researcher decision |
| Header links, home links (Choices C23, C24) | This file | Default, researcher decision, with the user answer above |
| Scoring: chi-squared for Caesar (locked), average bigram log-probability for affine (Choices C29, C33) | This file | Default, researcher decision |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (no components.json in the repository; shadcn not initialised) |
| Preset | not applicable |
| Component library | Base UI, `@base-ui/react` 1.9.0 as installed and as locked in `package-lock.json`. CLAUDE.md lists 1.10.0, which does not match this repository, so this contract uses the installed version. The components in use are listed in the inventory below. This phase adds no Base UI module beyond the nine in the inventory below. Hand board lock toggles use the existing Toggle module. A tenth module is allowed only after it is added to the inventory with its own provenance line. The Caesar wheel is an SVG drawing driven by a Slider. The heatmap, the hand board, the score curve and the mapping picture are hand-written, because Base UI has no grid or chart primitive. |
| Icon library | Material Symbols SVG, weight 400, @material-symbols/svg-400 0.51.0, imported as `?raw`. The Icon map holds 21 icons today (`app/ui/Icon.tsx`). This phase adds one icon: `lock`, from `node_modules/@material-symbols/svg-400/outlined/lock.svg`, used for locked guesses on the hand board. Sizes stay 16 and 20. |
| Font | Inter Variable 5.3.2 for interface text. JetBrains Mono Variable 5.3.1 for letters, keys, the alphabet rows, the heatmap labels and the hand board guesses. `font-variant-ligatures: none` on all mono text. |
| Maths | KaTeX 0.19.1 through `<Tex>`, trust off. Formulas use only trace values or the fixed letters A to Z, never raw user text. |
| Charts | D3 maths modules already installed: d3-scale (linear, band, sqrt), d3-array (extent, bins) and d3-shape (line paths). React owns the DOM. No DOM mutation by D3. |
| New packages and tokens | None. One icon is added to the Icon map. No colour or type token is added. |

### Component inventory (Base UI)

Enumerated by `grep -rhoE "from ['\"]@base-ui/react[^'\"]*['\"]" app --include=*.tsx --include=*.ts | sort | uniq -c`, 9 components, @base-ui/react@1.9.0, 2026-12-24.

The nine modules, from 39 import statements: Collapsible (6), CSP provider (1), Dialog (2), NumberField (3), Select (3), Slider (2), Toggle (11), ToggleGroup (10), Tooltip (1). The list is closed for this phase: a further Base UI module needs a new provenance line in this file before a page uses it.

Mismatch: none. The filesystem and the grep agree (the grep reads source, not a tool's report).

---

## Spacing Scale

Phase 1 scale applies (multiples of 4: 4, 8, 16, 24, 32, 48, 64). Phase 3 component sizes:

| Element | Desktop (1024px and up) | Tablet (640 to 1023px) | Phone (0 to 639px) | Notes |
|---------|-------------------------|------------------------|--------------------|-------|
| Shift wheel (SVG ring) | 240px diameter | 240px | 216px | Decorative drawing; the Slider beside it is the control |
| Alphabet cell in the mapping picture | 20px wide, 20px high | 20px | Not used (vertical layout, see Affine page) | Letters in mono 13px. 26 cells are 520px |
| Mapping picture gap between alphabet rows | 120px | 120px | Not used | Lines are drawn across this gap |
| Heatmap cell | 20px visible square, 4px page-background gap, so the pitch is 24px. The focusable cell element is 24px square (the 4px gap is inside it), so the pointer target is 24px | Same, 24px pitch | Same, 24px pitch, in a box that scrolls | 1px `ctrl` outline inside each visible square. The 2px focus ring sits in the 4px gap. 20px and 4px are multiples of 4 (Spacing exceptions: none needed) |
| Heatmap label column and header row | 24px | 24px | 24px | Mono 13px letters |
| Letter bars (frequency chart) | 160px high | 160px high | 120px high | Full width of the column; bar width from the band scale with a 4px gap |
| Search score curve | 240px high | 240px high | 200px high | Full width of the column (as the Phase 1 IoC chart) |
| Hand board row | 40px high | 40px high | 44px high | Guess field is 40px desktop and 44px phone |
| Hand board guess field | 40px wide, 40px high | 40px wide, 40px high | 44px wide, 44px high | Mono 16px, one letter, maximum length 1 |
| Hand board lock toggle | 40px high, 40px wide | 40px high, 40px wide | 44px high, 44px wide | Labelled Toggle, pressed state, lock icon 20px (C64) |
| Restart count NumberField | 40px high | 40px high | 44px high | |
| Lab section nav | 48px sticky | 48px sticky | 44px sticky, horizontal strip | Phase 1 rule |
| Site header, row 1 | 56px, sticky | 56px, sticky | 56px, sticky | Phase 1 height, unchanged |
| Site header, links row (phone only) | not shown (links are in row 1 on desktop and tablet) | not shown | 44px, not sticky, scrolls away | See Site header |
| Transport buttons, Select, Slider | As Phase 1 | As Phase 1 | As Phase 1 | Unchanged |
| "Open in the lab" and "Copy link" buttons | 40px high | 40px high | 44px high | Secondary style |

Exceptions: 1px hairlines, 2px emphasis borders and focus ring width, the 3px double border on ciphertext cells, the 3px ink bar on changed cells (Phase 2), and the 1px `ctrl` outline on heatmap cells. Radii are as Phase 1 and Phase 2: 4px on byte cells, matrix cells and heatmap cells, 12px on buttons, chips and fields, 16px on panels.

---

## Typography

Four sizes and two weights, unchanged from Phase 1. Phase 3 uses no other size.

| Role | Size | Weight | Line Height | Font | Usage |
|------|------|--------|-------------|------|-------|
| Display | 28px | 600 | 1.2 | Inter | Page titles: "Caesar cipher", "Affine cipher", "Atbash cipher", "Simple substitution cipher", "Text analysis lab", "Attacks" |
| Heading | 20px | 600 | 1.2 | Inter | Section titles, "Worked step", "What happens", "What it is for", attack entry names, "No practical attack known" |
| Body | 16px | 400 | 1.5 | Inter | Summaries, explanations, button labels, error text, copy, attack entry exploits line |
| Label | 13px | 400 (600 for role and status words) | 1.4 | Inter | Counts, fit and score lines, table headers, chart axis labels, the "Your pick" and "Matches the key you used" tags, filter group labels |
| Mono 20px | 20px | 400 (600 for the current letter) | 1 | JetBrains Mono | Tape cells (as Phase 1) |
| Mono 16px | 16px | 400 | 1.5 | JetBrains Mono | Key and text fields, hand board guess letters, pseudocode, worked values, the alphabet rows on phone |
| Mono 13px | 13px | 400 | 1.4 | JetBrains Mono | Alphabet cells in the mapping picture, heatmap labels, rank and key cells in ranked tables, chart tick labels in mono |

Code drift check for this phase: each new component uses only these sizes. Phase 2 Open Item 3 (the 12px, 14px and 18px sizes found in older code) applies to any code this phase touches. The executor checks new CSS against this table.

---

## Layout and Breakpoints

Phase 1 breakpoints apply: phone 0 to 639px, tablet 640 to 1023px, desktop 1024px and up (designed at 1280px). Gutters 16, 24 and 32px. Content maximum width 1200px. Prose maximum 68 characters per line.

| Area | Desktop (1024px and up) | Tablet (640 to 1023px) | Phone (0 to 639px) |
|------|------------------------|------------------------|--------------------|
| Caesar: wheel and Slider | Wheel 240px beside the Slider and its readout (1fr) | Same, stacked if the readout does not fit beside the wheel | Wheel 216px above the Slider and readout |
| Caesar: break view | Overlay chart full width of the column, then the Slider and fit line, then the Rank all 26 shifts button | Same as desktop | Same, the chart is 120px high |
| Caesar: ranking table (26 rows) | Full width of the column, 26 rows, 40px each | Full width, rows 40px | Stacked rows: rank and shift on the first line, chi-squared and preview below. No table scroll |
| Affine: mapping picture | Two alphabet rows of 26 cells at 20px (520px) with lines between them, full width of the column (about 528px at 1024px). Row labels ("Plaintext alphabet", "Ciphertext alphabet") sit above each row as Label text, not to its left, so the 520px of cells uses the full column width and the picture fits with no overflow | Same, the column is 592px at 640px wide, so it fits | Vertical: plaintext letters in a column on the left, ciphertext letters on the right, 26 rows of 20px with lines between |
| Affine: key fields | Row of NumberFields a and b, then the readout line | Same | Stacked |
| Affine: two-pair solve | Four letter fields in one row, then the results list | Same | Four fields in a 2 by 2 grid |
| Substitution: hand board | Table: ciphertext letter, count, share, English rank, guess, lock toggle. Full width of the column | Same, horizontal scroll inside the table container if needed | Compact blocks: letter, count and share, guess and lock on one line, the rank under them. No table scroll |
| Substitution: search view | Curve (full width) over the best text and best key, then ranked restarts. Replay below | Stacked, same order | Stacked, same order |
| Lab: input | Textarea full width of the content (1200px max), counts beside the Example Select | Stacked | Stacked |
| Lab: section nav | Sticky 48px strip, seven entries | Same | Sticky 44px strip, horizontal scroll, the active item kept in view |
| Lab: heatmap | 26 cells at 20px with a 4px gap (624px pitch, 24px per cell element) plus a 24px label column (648px), in a box with horizontal scroll only if the box is narrower | Box scrolls horizontally when the column is narrower than 648px | Box scrolls horizontally inside its own border, the pitch stays 24px |
| Lab: charts | Full width, up to 720px | Full width | Full width |
| Attack index | Entries in two columns: technique name and exploits line on the left (240px), affected algorithms on the right (1fr) | Stacked entries | Stacked entries. Affected algorithms are rows of 44px or more |

Phone rule (QUAL-03): every new page is readable without horizontal page scrolling. The only boxes that scroll inside themselves are the ones already allowed in Phase 2 (the round strip, the pseudocode panel, the attack table container and the worked-step formula) plus the lab heatmap box and the substitution hand board's table container on tablet.

---

## Site Header and Home (Phase 1 change)

Phase 1 specified the header as one 56px row with the wordmark and the theme switch, and no navigation. This phase adds the two links the attack index and the lab need. The user chose the second-row option: the links row scrolls away, and only the 56px row stays fixed.

- **Desktop and tablet (640px and up):** one 56px row, sticky, as Phase 1. Left: wordmark "Crypts" (links home), then the links "Attacks" and "Lab" (Body, ink colour, 2px accent underline on the current page with `aria-current="page"`). Right: the theme switch. Tablet fits this row because the theme switch keeps its labels.
- **Phone (0 to 639px):** row 1 is 56px, sticky, with the wordmark and the theme switch, as Phase 1. Row 2 is 44px, not sticky: it is the first block of the page content, so it scrolls away. It holds the links "Attacks" and "Lab", left-aligned, each at least 44px high. The sticky part of the header stays 56px.
- Accent use added to the reserved list: the 2px underline on the current header link, the same weight and style as the section underline.
- No dropdown, no menu button and no popover in the header. Both links are plain links in the tab order, after the wordmark and before the theme switch on desktop and tablet, and first in the page content on phone.

### Section navigation offsets

Unchanged from Phase 1 (the sticky header is still 56px). The section navigation offsets stay 120px on desktop and 116px on phone (56 + 48 + 16 and 56 + 44 + 16). `scroll-padding-top` on the document keeps the same values. The links row on phone does not stick, so it does not need an offset. The Phase 1 section navigation test does not change.

### Home page

- The summary line reads "42 pages in 10 families. {n} open." The open count is computed from the catalogue. After this phase the count is 6 (Vigenère, AES, Caesar, Atbash, affine and simple substitution). The status filter and the family blocks are unchanged.
- Beside the filled "Open Vigenère" button (still the only filled button), two plain text links in Body size with an underline: "Attack index" (to `/attacks`) and "Text analysis lab" (to `/lab`). On phone the three items wrap onto their own lines, each target at least 44px high.
- The teaching-only notice and the footer copy are unchanged.

---

## Color

### Surface and text tokens

Unchanged from Phase 1 (`01-UI-SPEC.md`, Surface and text tokens). No new hue, no new token. The lab heatmap uses existing surface and text tokens only (see Heatmap ramp).

### Colour split

The 60, 30 and 10 split is inherited from `01-UI-SPEC.md` without change: 60 percent page background (`bg`), 30 percent surfaces (`surface-1` and `surface-2`, panels, cards and navigation), and 10 percent accent (`ink`), used only for the accent list in this file.

### Data roles on the new pages

Roles follow the data, as in Phases 1 and 2. Each role keeps its tint or graphic colour, its border style and its marker shape, so no role depends on colour. Ink (the accent, the same hex as text in both themes) is never a data role.

| Element | Role | Marker | Border or outline | Tint or graphic |
|---------|------|--------|-------------------|-----------------|
| Plaintext alphabet row (affine, Atbash, substitution pictures); plaintext bars in the Caesar and substitution leak sections | plaintext (blue) | Filled circle in the row label | 1px solid | `--plain-graphic` bars; `--plain-tint` cells |
| Mapping lines in the affine and substitution pictures; the Caesar shift wheel; the Caesar and affine key values | key (amber) | Filled diamond in the label | 2px dashed on the key cells | `--key-graphic` lines; `--key-tint` cells |
| Ciphertext alphabet row; ciphertext bars; ciphertext letters in the hand board and the mapping picture | ciphertext (magenta) | Filled triangle in the label | 3px double on ciphertext cells | `--cipher-graphic` bars; `--cipher-tint` cells |
| Intermediate values: fit numbers, candidate keys, guesses on the hand board, the best key and best text before confirmation, the search score line, the lab's bars and autocorrelation bars (the lab does not know the role of its text), the Atbash mapping lines | intermediate (grey, role name `state`) | Hollow square | 2px dotted | `--state-graphic` lines and bars; `--state-tint` cells |
| Recovered by a verified comparison: the candidate that matches the key used in encrypt mode | recovered (green) | Five-point star | 2px solid | `--recovered-tint` |
| Collision: two plaintext letters that share one ciphertext letter in an invalid affine picture | ciphertext role, with a dashed outline | Triangle plus the words "2 letters map here" | 2px dashed `--cipher-graphic` | `--cipher-tint` |
| Invalid input (a, a key with a repeated letter, a two-pair input that cannot be solved) | danger text, not a data role | Error icon | 2px danger border on the field | none |
| Reference lines (the English letter frequencies, the English and random index marks, the English autocorrelation line, the random autocorrelation line) | none (reference, not data) | Dashed line for English, dotted line for random | 2px dashed `text-2` (English), 2px dotted `text-2` (random) | `text-2` |
| Score restart drop (the curve's vertical markers) | none (structure, not data) | Dashed vertical line | 1px dashed `text-2` | none |
| Lab heatmap cells | none. The heatmap is a neutral text ramp, defined only in the Heatmap ramp paragraph below, and is not a data role | Square-root ramp; the readout names the count | 1px `ctrl` outline inside each 20px cell | `text-2` ramp from `surface-1` (C48) |

### Cues on the new grid and chart elements

| State | Visual cue | Non-colour form |
|-------|-----------|-----------------|
| Current pair in the Caesar tape | Current cell outline and the current column bar (Phase 1 tape) | Outline and bar, and the word "current" in the step header |
| Your pick (Caesar ranking) | 2px accent outline on the row (outline inside the row), no fill | The words "Your pick" in the row |
| Key used (Caesar and affine ranking, encrypt mode, own text only) | Recovered star marker with recovered text, as Phase 1 | The words "Matches the key you used" |
| Practice key revealed | Recovered star marker on the practice key row. Caesar: in the ranking only. Affine and substitution: only after a successful check or the give-up control | The words "Matches the practice key" |
| Heatmap cell, focused or hovered | 2px accent ring drawn outside the 20px cell, in the 4px page-background gap, so it sits on the page background (not on a data colour) | Ring shape, and the readout line names the pair and its count |
| Heatmap cell, zero count | Surface-2 fill with the 1px `ctrl` outline | The readout says "0 times" |
| Hand board guess that conflicts | 2px danger border on the field, error icon | The message names the conflicting letter |
| Locked hand board guess | The row's lock toggle in the pressed state, showing the text-colour lock icon and the word "Locked" beside it | The word, the icon and the pressed state of the toggle |
| Replay current swap | Both swapped letters outlined in the key row (current-byte outline style, Phase 2) | The step text names the two letters |
| Search best key | Intermediate role, with a "Best so far" tag | The tag |

Heatmap ramp (C48, replaced): a neutral text ramp from `surface-1` (lowest non-zero count) to `text-2` (highest count) on a square-root scale. Light theme: `surface-1` #F5F5F3 to `text-2` #46463F. Dark theme: `surface-1` #17171A to `text-2` #C9C9CE. No accent and no data hue is used, so the heatmap cannot be read as a data role or as the accent. Zero-count cells use `surface-2` with the 1px inset `ctrl` outline, so they stay visible. The count is always in the readout, so colour is not the only cue. This paragraph is the only definition of the heatmap colour. The data-roles table and the contrast table refer to it and do not define it separately.

### Accent reservation

Phase 1 and Phase 2 lists stay. Phase 3 adds these uses of the accent (ink, the same hex as text in both themes):
- The 2px underline on the current header link (Attacks or Lab).
- The "Your pick" outline on the ranked shift row.
- The focus ring on heatmap cells and on the hand board guess fields (the standard focus ring, unchanged).
- The Slider thumb and progress fill on the Caesar break view and the search (as Phase 1).

The accent is still never used for a data role, a status, a mapping line, a reference line or a chart bar.

### Contrast results added in this phase

No new token, so every pair from the Phase 1 and Phase 2 contrast tables applies. Phase 3 adds these pairs, computed from the existing hex values with the WCAG relative luminance method. Required: text 4.5:1, graphics and component boundaries 3:1. The automated contrast test runs over `tokens.source.json`, so no new pair needs a token.

| Pair | Light ratio | Dark ratio | Needed |
|------|-------------|------------|--------|
| `ctrl` outline on `bg` (heatmap cell outline) | 3.47:1 | 4.50:1 | 3:1 |
| `ctrl` outline on `surface-1` (heatmap cell outline inside a panel) | 3.18:1 | 4.21:1 | 3:1 |
| `text` on the lightest non-zero heatmap cell (`surface-1`) | 16.58:1 | 15.98:1 | 4.5:1 (readout text on the panel) |
| Heatmap ramp end (`text-2`) against its start (`surface-1`) | 8.7:1 | 10.8:1 | 3:1 (the count is also in the readout) |
| Focus ring (`ink`) on the page background (`bg`) | 18.1:1 | 17.1:1 | 3:1 |
| `text-2` reference lines on `surface-1` | 8.7:1 | 10.8:1 | 3:1 |
| `key-graphic` mapping lines on `bg` | 5.01:1 | 9.27:1 | 3:1 |
| `plain-graphic` alphabet bars on `surface-1` | 5.46:1 | 7.15:1 | 3:1 |
| `cipher-graphic` ciphertext bars on `surface-1` | 5.38:1 | 6.38:1 | 3:1 |
| `state-graphic` lab bars and autocorrelation bars on `surface-1` | 4.91:1 | 7.58:1 | 3:1 |
| `danger` error text on `surface-1` | 6.02:1 | 7.84:1 | 4.5:1 |

The ratios for `text-2` are computed from the hex values by the WCAG method and rounded; the contrast test confirms them.

---

## Surfaces

Focal point per screen: on the Caesar page, the wheel beside the tape. On the affine page, the mapping picture. On the substitution page, the hand board in the break section and the score curve during a search. On the lab, the heatmap. On the attack index, the entry names. Everything else on those screens is visually quieter.

### Shared page frame (all new algorithm pages)

The algorithm header, teaching notice and section order are Phase 1 unchanged. Each new algorithm page has these four sections, in this order, with the Phase 1 section navigation: Overview, How it works, What it leaks, How it breaks. Atbash has the same four sections and fewer controls.

- Breadcrumb "All pages / Monoalphabetic", Title (Display), subtitle (Body, text-2, 68ch), status badge "Broken" with "as of 2026-12-23" (catalogue value). No quantum marker (no public-key component).
- Teaching-only notice (Phase 1 panel).
- Input panel (below).
- Section navigation (sticky).

### Input panel for the new pages (shared shell)

The Phase 1 input panel (surface-1, 16px radius, 1px hair border) keeps its shell: Row 1 with the Mode toggle, the Example Select and "Reset to example". Row 2 with the Plaintext or Ciphertext field and the key area. Row 3 with the action buttons:
- Caesar, Atbash, affine, substitution and Vigenère: "Open in the lab" (router state, see Lab hand-off).
- Caesar, Atbash, affine and substitution: "Copy link" (Phase 2 shared component, with its warning and states, see Copy link on the new pages).
- The key area is a slot, because each cipher's key differs. The shared `InputPanel` takes the key area as a child instead of the text key field (see Shared Component Changes). Validation, the Replace input dialog and the polite messages follow Phase 1.

Key areas:
- **Caesar key area:** the shift wheel and its Slider. There is no key text field. Helper line (Label, muted): "One shift from 0 to 25. Each letter moves this many places."
- **Affine key area:** two NumberFields, "a (multiplier)" and "b (shift)", range 0 to 25 each. Helper (Label, muted): "a must have no common factor with 26. Valid values are 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25."
- **Atbash:** no key area. The row reads "No key. The mapping is fixed."
- **Substitution key area:** one 26-letter mono text field "Cipher alphabet for A to Z" (40px high, 16px mono, maximum 26 letters, letters only, case folded). Helper (Label, muted): "The cipher letter for A, then B, and so on. Each letter once."

### Working example and practice ciphertext (decision A)

Each break section uses a practice ciphertext, separate from the working example. The working example opens in Encrypt mode, so the learner sees the cipher work with its key. The practice key is hidden in the interface. It is not a secret: the example data ships with the site, so anyone who reads the code can find it. The contract relies on hiding in the interface only, and the tests check the rendered page, the accessible names and the address, not the code.

- **Working example:** the Pride and Prejudice opening passage (Project Gutenberg eBook 1342, public domain in the United States), in the input. Caesar: encrypted with shift 3, so H becomes K. Affine, Atbash and substitution: encrypted with a stored valid key that is not the identity.
- **Practice ciphertext:** a different passage from the same book, encrypted with a key stored in the example data. The key is not in any link, and the page does not show it until the disclosure rule for that page allows it (see Hidden key). Lengths: Caesar at least 200 letters, affine at least 200 letters, substitution exactly 400 letters. Each practice text has a source line (book, passage location and public-domain note, with no key; see Copywriting). Each stored key is checked by a test (see Open Items 8 and 15).
- **Break source control:** a labelled ToggleGroup at the top of each break section, named "Break this ciphertext", with two options: "Practice ciphertext" (default on load) and "Ciphertext from the input" (the learner's own ciphertext: the output in Encrypt mode, the typed text in Decrypt mode). The break uses the chosen source. Changing the source clears any check, reveal and ranking (Phase 1 rule CR-02). With Ciphertext from the input in Encrypt mode, the key used to make that ciphertext is visible elsewhere on the page (the key area or the wheel). That is expected, because the learner's own ciphertext was made with it, and the page says so in the copy.
- **Leak charts:** the leak charts on Caesar, affine, Atbash and substitution always use the working example, never the practice text, so the practice text is not shown before the break. The break source control does not change the leak charts.
- **Hidden key:** in Practice mode the key is hidden in the interface until the page's disclosure rule allows it.
  - Caesar (D-02 stands): nothing before "Rank all 26 shifts" confirms or shows the practice shift. No pick check and no reveal exist before the ranking. The ranking is the reveal. After it, the page says whether the learner's pick was the practice shift and gives the key.
  - Affine and substitution: a reveal control, "Give up and show the practice key", sits at the end of the break section, after the results, in a separate row away from Run attack or Run search. It is labelled as giving up on the break and opens a confirmation dialog before it shows the key. "Check this key" (affine) and "Check the top key" (substitution) confirm a match and reveal the key only on a match. "Check the board" (substitution) reports a count of matching guesses and never reveals. A check that does not match says so and keeps the key hidden.
- **Share links:** a Copy link restores the mode, the input text, the key, the section and the step id. It never restores the break source, the practice key, the slider value, the checks, the reveal or the ranking. On opening a link, the break returns to the practice ciphertext with its initial state.

---

### Caesar page

**Overview.** Summary (three sentences, Body, 68ch max) in the Phase 1 pattern. Facts list (Phase 1 definition list): Formula (KaTeX `C_i = (P_i + k) \bmod 26`, and below it `P_i = (C_i - k) \bmod 26`), Key (one shift k from 0 to 25), Block size (none: letter by letter), Alphabet (26 capital letters), Input rule (other characters pass through unchanged), Security status (Broken, as of 2026-12-23), Quantum marker (not applicable). Two Collapsible notes, closed by default: "Why shifting keeps the frequencies" and "Chi-squared". No charts in the Overview.

**How it works.** Visual column and panel column (desktop) or stacked (phone and tablet), as Phase 1.

Visual column, in this order:
1. The shift wheel and its Slider. Wheel: an SVG ring with the 26 letters of the plaintext alphabet in mono 13px around the outside, and the cipher letters inside the ring, rotated by the shift. The ring is `aria-hidden`; the Slider carries the name and the value text. The plaintext letters are plaintext blue (text shade), the cipher letters are ciphertext text shade, the shift value is the key role (amber marker, diamond). Under the wheel, a readout line (Body): "Shift 3 (D). H becomes K." The readout names the current letter pair while the step player is on a letter.
2. Header line of the player (Label): "Encrypt, step 7 of 300" or "Decrypt, step 7 of 300", then "Letter 8 of 10 in the listing" as Phase 1 (the listing has ten lines).
3. The tape (Phase 1), with a constant key row. Because the key is one shift for every letter, the key row repeats the shift. There is no key divider, because the key length is 1.
4. Transport bar (Phase 1).

Panel column: the pseudocode (listing below), the worked step, and the explanation. The explanation template is in the Copywriting Contract.

Shift wheel rules:
- The Slider is labelled "Shift". Its value text is "Shift 3 (D). H becomes K." (the letter pair is the one the player shows, or H to K as the example's starting pair).
- In the step player the wheel stays at the shift the learner set. It does not move during playback.
- Pointer: drag or click on the Slider track. There is no pointer action on the ring. The ring is only drawn.
- Keyboard: Left and Right change the shift by 1, Up and Down by 1, Home sets 0, End sets 25, Page Up and Page Down by 5. The player step keys do not fire while the Slider has focus (Phase 1 rule).
- The wheel rotates over 200ms when the shift changes by one step, and instantly when scrubbed or with reduced motion.
- Step buttons "Decrease shift" and "Increase shift" sit beside the Slider (40px desktop, 44px phone), for dragging-free use (WCAG 2.5.7).

Default state (C25, replaced): the page opens in Encrypt mode with the working example (the Pride and Prejudice opening, shift 3, H becomes K). The wheel holds the shift used to make the output, which is the example's own key. The break does not use the working example, so its answer stays hidden.

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Shifting moves each letter to another letter, but it keeps every frequency. The ciphertext bars are the plaintext bars moved along the alphabet." Then the statement of limits, Body (see Copywriting). Visual: two LetterBars charts, one above the other on phone and side by side on desktop: "Plaintext letter frequencies" (plaintext blue bars, English reference line dashed `text-2`) and "Ciphertext letter frequencies, same text" (ciphertext magenta bars, English reference line dashed `text-2`). Both are 26 bars A to Z with the same y scale (0 to 15 percent). Both charts always use the working example, never the practice text. The chart title and a visually hidden summary: "Plaintext: E is the most common letter. Ciphertext: {letter} is the most common letter, {n} percent." The summary is computed, not written.

Note on the plaintext chart: it shows the plaintext the page uses at the current settings. In Encrypt that is the typed text. In Decrypt it is the decryption at the current shift. The note "In Decrypt the plaintext is the decryption at the current shift. It matches the true plaintext only when the wheel holds the real shift." is shown. The page never presents a guessed plaintext as the true one.

**How it breaks.** Heading "How it breaks". Intro (Body, as Phase 1).

1. The attack map (eight columns). Rows below.
2. Heading "Break it by frequency" (Heading). Body: "Real text uses some letters much more often than others. Slide the ciphertext bars against the English line. The fit number falls as the bars line up. Your own best slide comes before the full ranking."
3. The break source ToggleGroup (see Working example and practice ciphertext). It starts on "Practice ciphertext", a passage of at least 200 letters with its shift hidden.
4. Break view:
   - Overlay chart: the ciphertext bars (magenta) with the English reference line (dashed `text-2`). The bars move with the decryption shift, wrapping from A to Z (see the direction rule below). Height 160px desktop, 120px phone.
   - Slider "Decryption shift" from 0 to 25. Value text "Decrypting with shift {s}. Each ciphertext letter moves back {s} places." Step buttons "Increase decryption shift" and "Decrease decryption shift". This Slider is separate from the wheel (C27) and starts at 0 on load.
   - Direction rule (replaces the earlier "Slide" wording): decrypting with shift s moves ciphertext letter c to the plaintext position (c - s) mod 26. The bars are drawn at that position. As the decryption shift increases, every bar moves left by one place, and "Increase decryption shift" moves them left. "Decrease decryption shift" moves them right.
   - Fit line (Label, intermediate role): "Fit: {chi}. Lower is closer to English." Chi-squared of the decryption at the current shift, one decimal. It updates on every Slider change, including during a drag (D-02). The bars also update during the drag, with no transition.
   - No check and no reveal control exists before the ranking (D-02). Nothing on the page confirms or shows the practice shift until the ranking is pressed.
   - Button "Rank all 26 shifts" (secondary style, 40px) is the only break action besides the Slider and its step buttons. Before it is pressed, the text under the chart reads: "The full ranking is hidden until you press the button. The ranking is also where the practice shift is shown."
   - Pick result, after the ranking only (Practice mode): the page states whether the learner's slider value was the practice shift and gives the key: "Your pick was the practice shift. The practice shift is {s} ({L})." or "Your pick, shift {s}, was not the practice shift. The practice shift is {s} ({L})." With the "Ciphertext from the input" source the practice shift does not apply; the ranking's match rule for the key used applies instead.
5. Revealed ranking (appears only after the button is pressed; stays until the break source or the ciphertext changes):
   - Heading "All 26 shifts, ranked by fit".
   - Table (list-collection), 26 rows, columns: Rank, Shift (mono, intermediate role, hollow square), Chi-squared (mono 16px, 1 decimal), Preview (first 32 letters, mono, intermediate role). Row 1 carries the Label "Top". The learner's own pick is marked "Your pick" (C28), with a 2px accent outline on the row. If the learner's pick is row 1, the line "Your pick is the top rank." appears under the table.
   - The practice shift row is marked "Matches the practice key" in this ranking, because the ranking is the reveal (see the cue table). In Encrypt mode with the input source, the key used is always one of the 26 rows, so that row carries the recovered star and "Matches the key you used" (Phase 1 match rule). The no-match sentence never applies to Caesar.
   - Under the table: "Lower is closer to English. Chi-squared compares the counts of the text with English letter frequencies. The ranking uses only the ciphertext." (Body) and the Reliability note (below).
   - After the ranking, the line "The most common letter is often E. That guess fails on short texts, so use the ranking." (Body, muted).
   - Phone: the table stacks rows (Rank and shift on line one, chi-squared and preview on line two).
6. Reliability note (ATTK-06), under the ranking: a bordered note (surface-1 panel, info icon, Body). The numbers are the research measurement recorded in the Copywriting Contract, which the build must reproduce and store (Open Items 1). Before the measurement is stored, the note reads "Not measured" and gives no rate.
7. Example selector (in the input panel): "Analysis example (default)", "Too-short example, 12 letters".

Attack map rows for Caesar (row ids are unique on the page and are part of the public anchors):

| Row id | Attack | Attacker needs | Exploits | Result | Complexity | Cause | Feasibility | Demo |
|---|---|---|---|---|---|---|---|---|
| brute-force | Brute force over 26 shifts | Ciphertext and a way to recognise plaintext | The key has 26 values, so every shift can be tried | Full key | 26 trials, each scored over the whole text | Parameters (key of 26 values) | Practical: 26 keys | Live, below. Anchor `demo-brute-force` (the ranking) |
| frequency | Letter frequency analysis | Ciphertext and English letter frequencies | Each letter keeps its frequency, so the shift that fits English best is the key | Ranked shifts | 26 fits, each over the 26 letters | Algorithm (single fixed shift) | Practical | Live, below. Anchor `demo-frequency` (the overlay) |
| known-plaintext | Known plaintext | One known letter pair | Shifting one letter reveals the shift for every letter | Full key | One subtraction | Algorithm (single fixed shift) | Practical | Text only, with the note "One known letter gives the whole key." Anchor `attack-known-plaintext` |

Technique ids (Choice C21): `brute-force-keys`, `frequency-analysis`, `known-plaintext`.

**Shared rule, all four new pages:** the attack map reads the same eight columns and the Phase 1 stacked pattern on phone. Each row has a row id. Its anchor is `attack-<rowId>` on its `<tr>` (phone: its stacked block). A row with a live demo also has its demo container `demo-<rowId>` (see Anchors).

### Affine page

**Overview.** Summary in the Phase 1 pattern. Facts list: Formula (KaTeX `C_i = (a P_i + b) \bmod 26`, and below `P_i = a^{-1} (C_i - b) \bmod 26`, where `a^{-1}` is the number that gives 1 when multiplied by a, mod 26), Key (a from the 12 values with no common factor with 26: 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25; b from 0 to 25; so 12 times 26 = 312 keys), Block size (none), Alphabet (26 capital letters), Input rule (other characters pass through unchanged and do not change the key), Security status (Broken, as of 2026-12-23), Quantum marker (not applicable). Collapsible note "Why a must have no common factor with 26", closed by default (see Copywriting).

**How it works.**

Visual column, in this order:
1. The mapping picture (D-03). Top row: the plaintext alphabet A to Z, plaintext blue, each letter in a 20px cell with a plaintext circle marker in the row label. Bottom row: the cipher alphabet, ciphertext magenta, each letter in a 20px cell with a triangle marker in the row label. Between the rows, 26 straight lines, one from each plaintext letter to the cipher letter it maps to, in key amber, 2px wide. The row labels read "Plaintext alphabet" and "Ciphertext alphabet". Caption (Label, muted): "Each plaintext letter x joins the ciphertext letter a x + b (mod 26)."
2. For a valid key, each cipher letter has one incoming line. For an invalid a, two or more lines meet at one cipher letter. That cipher letter takes the ciphertext role with a dashed outline and the tag "2 letters map here" (or "3 letters" and so on), written under the bottom row.
3. The mapping picture on phone: vertical. The plaintext letters form a column on the left, the cipher letters a column on the right, 26 rows of 20px, with the lines between the columns. Same colours, markers and tags.
4. Mapping as text (Collapsible, closed by default, always in the DOM): "A goes to {x}, B goes to {y}, ..." (plain text list of all 26 pairs). Title "Mapping as text".
5. Header line of the player and the tape, as Caesar, with the key row showing a and b for every letter ("a = 5, b = 8" as the key cell text, in key role).
6. Transport bar (Phase 1). For an invalid a the player's transport is disabled, with the reason beside it: "No output: a = {a} is not valid. The picture shows the mapping, but no ciphertext is made with this key."

Invalid multiplier behaviour (D-04, Choices C30 and C31):
- The typed value stays in the field. It is never changed to a valid value.
- The field shows the error message (danger text, 2px danger border, error icon). The message: "a = {a} is not valid. a must have no common factor with 26. The picture shows what goes wrong, and no ciphertext is made with this key."
- The mapping picture and the "Mapping as text" list show the invalid key, with the collisions.
- The player's visual column shows the tape with the plaintext row and no ciphertext row, and the explanation line reads the reason.
- The output panel and Encrypt and Decrypt results show "No output" with the reason. Decryption is also disabled.
- Mode changes do not produce output for an invalid key.
- The Phase 1 "last valid key" banner does not apply to an invalid affine multiplier. The page does not switch to a valid key. (C30)
- a outside 0 to 25 (the NumberField range) shows "Enter a whole number from 0 to 25." and no collisions are drawn.
- b is always valid for any whole number from 0 to 25.

**What it leaks.** Heading "What it leaks". Summary (Body, first): "Affine keeps the shape of the letter frequencies, so it leaks what a shift leaks. Its mapping is a relabelling of the alphabet, not a new alphabet." Visual: two LetterBars charts as on the Caesar page (plaintext and ciphertext), with the shared y scale and the English reference line in `text-2`. Both charts always use the working example, never the practice text. Statement of limits (Body, see Copywriting). Digram shapes leak as well: a text link to the lab.

**How it breaks.** Heading "How it breaks". Intro (Body, as Phase 1).

1. The break source ToggleGroup (Practice ciphertext or Ciphertext from the input). The practice ciphertext is at least 200 letters, with a and b hidden.
2. Heading "Try all 312 keys" (Heading). Body: "The page tries every valid key, decrypts the break text with each one and ranks the results. Each run is in the background, so the page stays responsive." Controls: "Run attack" (primary, 40px desktop, 44px phone), Cancel while running. Progress: "Trying keys: {n} of 312". Results: the ranked table (top 10) with the attack runner's Phase 1 states. Each row carries a and b in mono: "a = 5, b = 8". The table reuses the shared RankedTable with the bigram score copy (higher is better). The keyboard path and all progress states follow Phase 1.
3. Reliability note above "Run attack" (C56): the expected rate for the break text length, from the stored affine measurement (see Copywriting). Before the measurement is stored it reads "Not measured". The note appears before the run, because the run is the action (D-10).
4. Check and give up (Practice mode only): "Check this key" (secondary) compares the key in the key area with the practice key. A match shows "This is the practice key. Its a and b are {a} and {b}." and reveals it. A mismatch shows "This is not the practice key. Try another key, or run all 312 keys." and keeps it hidden. "Give up and show the practice key" sits in its own row after the ranked table, apart from Run attack, and opens a confirmation dialog (heading "Show the practice key?", body "The key will be shown, so this text is no longer a puzzle.", buttons "Show the key" (secondary) and "Keep trying" (primary)). Only after confirmation does it show "The practice key is a = {a}, b = {b}."
5. Heading "Solve from two known letter pairs" (Heading). Body: "If you know two plaintext letters and the cipher letters they became, the two pairs give two equations. Solve them for a and b. If the difference of the two plaintext letters has no common factor with 26, the equations have exactly one solution." This section uses the learner's four letters, not the break text.
   - Four letter fields in one row: "Plaintext letter 1", "Ciphertext letter 1", "Plaintext letter 2", "Ciphertext letter 2". Each field one letter, mono 16px, case folded, 40px high (44px phone).
   - Results (updated on each change, announced politely after 300ms, as input messages):
     - One key: "One key fits both pairs: a = {a}, b = {b}." Then a button "Use this key" (secondary) that writes a and b into the key area.
     - Several keys: "{n} keys fit both pairs. Add a third letter pair to choose between them." Then the list of keys, each a row with "Use this key".
     - No key: "No valid key fits both pairs. Check the four letters."
     - Rejections, appended under the results when any solution had a with a common factor with 26: "{n} other solutions use a with a common factor with 26, so they are not keys." (Body, muted).
     - Same plaintext letter in both pairs with the same ciphertext letter: "These two pairs say the same thing, so they give no information. Choose a second plaintext letter."
     - Same plaintext letter with different ciphertext letters: "One plaintext letter cannot become two ciphertext letters. Check the pairs."
     - Any blank field: "Enter all four letters to solve the pairs." (no result shown).
   - Candidates shown in intermediate role (grey, hollow square). Recovered green only if the page verifies the key used in Encrypt mode (the same rule as Vigenère).

Attack map rows for affine:

| Row id | Attack | Attacker needs | Exploits | Result | Complexity | Cause | Feasibility | Demo |
|---|---|---|---|---|---|---|---|---|
| brute-force | Brute force over 312 keys | Ciphertext and a way to recognise plaintext | Only 312 valid keys, so every key can be tried | Full key | 312 trials, each scored over the whole text | Parameters (key of 312 values) | Practical: 312 keys | Live, below. Anchor `demo-brute-force` (the 312-key run) |
| frequency | Letter frequency analysis | Ciphertext and English letter frequencies | The mapping relabels letters, so the frequency pattern survives | Ranked keys | Over the 312 keys | Algorithm (single fixed mapping) | Practical | Live, above. Anchor `demo-frequency` (the picture and the leak charts above) |
| known-plaintext | Solve from two known letter pairs | Two plaintext letters and their ciphertext letters | Two equations in a and b, solved mod 26 | Keys that fit both pairs, or none | Constant time, 26 by 26 checks | Algorithm (linear mapping) | Practical, with no solution or several solutions possible | Live, below. Anchor `demo-known-plaintext` (the two-pair solve) |

The known-plaintext row names the trap in its "Exploits" cell: "A difference that shares a factor with 26 gives no solution or several, and only a valid a makes a key." Technique ids: `brute-force-keys`, `frequency-analysis`, `known-plaintext`.

### Atbash page

Atbash is a short page. It has the four sections, one picture, one player and a short break.

**Overview.** Summary (three sentences): "Atbash reverses the alphabet: A becomes Z, B becomes Y, and so on. It has no key, so anyone who knows the method can read it. It is the affine cipher with a = 25 and b = 25." Facts list: Formula (KaTeX `C_i = 25 - P_i`, which is `(25 P_i + 25) \bmod 26`), Key (none: the mapping is fixed), Block size (none), Alphabet (26 capital letters), Input rule (other characters pass through unchanged), Security status (Broken, as of 2026-12-23), Quantum marker (not applicable). One Collapsible note "Why it has no key", closed by default (see Copywriting).

**How it works.** Visual column:
1. The reversed mapping picture: the same component as the affine picture, with the cipher alphabet written Z to A and cells at 20px. The lines are intermediate grey (C34), not key amber, because the mapping is a fixed rule. Caption (Label, muted): "The mirror rule: A is paired with Z, B with Y, and so on. There is no key to change."
2. Link, in Body, under the picture: "Open the affine page with a = 25 and b = 25. Atbash is the affine cipher with those values, so you can see the same mapping with a key." (C35) The link opens `/ciphers/affine` with the share-format fragment that sets a and b.
3. The tape and the transport (Phase 1), with the key row showing "no key" in the key row cells: a single "Fixed rule" cell instead of key letters.

Panel column: pseudocode and worked step, as the others.

**Decryption (synced listing).** Atbash decryption uses the same mirror. The mirror is its own inverse, because 25 times 25 = 625 = 24 times 26 + 1, so a = 25 is its own inverse mod 26. Applying the mirror twice returns the letter. The decrypt listing differs only in its direction label (see the Atbash listing in Copywriting). The worked step shows the check 25 - (25 - 0) = 0 for A.

**What it leaks.** Summary: "Atbash keeps the shape of the letter frequencies, so it leaks what any substitution leaks. A reader who recognises the mirror can read the text without any statistics." Visual: the two LetterBars charts, with the English reference line in `text-2`. Limits (Body, see Copywriting).

**How it breaks.** Heading and intro. The break uses the input (there is no hidden key, so no practice ciphertext). Attack map rows:

| Row id | Attack | Attacker needs | Exploits | Result | Complexity | Cause | Feasibility | Demo |
|---|---|---|---|---|---|---|---|---|
| mirror | Recognise the mirror | Ciphertext and some familiarity with the alphabet | The mapping is fixed, so one look at the mirror reads the text | The plaintext | One reading | Algorithm (fixed mirror, no key) | Practical | Text only. The picture above shows the mirror. Anchor `attack-mirror` |
| frequency | Letter frequency analysis | Ciphertext and English letter frequencies | The mirror keeps frequencies, so the letters rank as in English | The plaintext, by matching ranks | One count of the text | Algorithm (fixed substitution) | Practical | Live, above. Anchor `demo-frequency` (the leak charts, read against the mirror) |

Technique ids: `recognition` (the mirror row, named "Recognise the cipher from its pattern") and `frequency-analysis`.

Break text (Body, under the map, short): "There is no key to find, so the break is recognition. Frequency analysis also works, as it does on any fixed substitution. Open in the lab to see the letter statistics of the text." The "Open in the lab" button sits here as well as in row 3.

### Substitution page

**Overview.** Summary (three sentences): "Each plaintext letter is replaced by one fixed cipher letter. The key is a rearrangement of the alphabet. There are 26 factorial keys, about 4 x 10^26, which is about 2 to the power 88, so searching them one by one is not feasible; the protection that fails is the letter statistics, not the key size." Facts list: Formula (KaTeX `C_i = \pi(P_i)`, where `\pi` is the key, a rearrangement of A to Z), Key (a rearrangement of the 26 letters, each once), Block size (none), Alphabet (26 capital letters), Input rule (other characters pass through unchanged), Security status (Broken, as of 2026-12-23), Quantum marker (not applicable). Collapsible note "Why key size does not protect it", closed by default (see Copywriting).

**How it works.**
1. The key picture: the mapping picture (the affine component) with the plaintext alphabet on top in plaintext blue and the cipher alphabet below in ciphertext magenta, with 26 lines in key amber. Under the cipher alphabet: "Mapping as text" Collapsible (as affine).
2. Header line, tape and transport (Phase 1). The key row repeats the cipher letter for each plaintext letter, as "key" cells (amber). There is no divider, since the key is constant.
3. Key entry is in the input panel. If the key is not a valid rearrangement, the key area shows the error (see Copywriting). The page keeps the last valid key and shows the banner (the Phase 1 rule, C36).

**Decryption (synced listing).** Decryption uses the inverse key. Building the inverse is a separate, visible step: for each cipher letter c, `inv[c]` is the plaintext letter whose key entry is c. The decrypt listing reads it as a lookup. The worked step shows one lookup, for example the cipher letter J, which the key maps from H, so `inv[J] = H`. The key area shows the inverse alphabet on request in a Collapsible "Show the inverse key" (closed by default), as one row of 26 mono letters under the cipher row. The row is labelled "Inverse key (cipher letter to plaintext letter)".

**What it leaks.** Summary: "Substitution keeps the frequency shape of English, and it keeps common pairs of letters. The two charts show the letter statistics; the lab shows the pairs." Visual: the two LetterBars charts (plaintext and ciphertext) with the English reference line in `text-2`. Both charts always use the working example, never the practice text. A text note under the charts: "Each letter count is the same as the plaintext count, moved to the cipher letter that stands for it." Limits (Body, see Copywriting).

**How it breaks.** Heading "How it breaks". Intro. Attack map rows (below). Then the break sections in this order (D-06, C58):

1. The break source ToggleGroup (see Working example and practice ciphertext). The practice ciphertext is exactly 400 letters, with its key hidden. The hand board and the search both use the same break text (D-07).
2. "Break it by hand" (Heading). Body: "Pick a guess for each ciphertext letter. Use the counts and the English order as hints. Locked guesses stay when you run the search."
   - The board (table, list-collection). One row per ciphertext letter A to Z. Columns: Ciphertext letter (mono 16px, ciphertext role, triangle marker), Count, Share (percent, one decimal), English rank (the rank of this letter by count in the break text, compared with the English order), Your guess (one mono text field, one letter, 40px high), Lock (a labelled Toggle button, "Lock guess for {L}", C64: pressed state, the lock icon and the word "Locked" when pressed, 40px desktop and 44px phone). Rows with no count show "0" and "0.0%" and are still guessable.
   - The English order is E, T, A, O, I, N, S, H, R, D, L, C, U, M, W, F, G, Y, P, B, V, K, J, X, Q, Z. Each row says "Rank {r} in your text. English rank {e}: {E}."
   - Locking (C64): each row has a lock Toggle button, labelled "Lock guess for {L}", that works by pointer, touch, keyboard and screen reader. Activating it sets or clears the locked state, shown by the pressed state, the lock icon and the word "Locked". It sits in the tab order, so the board has 52 tab stops (26 guess fields and 26 lock toggles). The reason: one visible, labelled control per action means no route needs documenting or announcing separately. Enter in a guess field with a letter present is a shortcut that does the same as the row's toggle. A locked field refuses typing, Backspace and Delete, and says: "{L} is locked. Unlock it before changing the guess." A row without a guess cannot be locked, and says: "Enter a guess for {L} before locking it."
   - Hints (C37): under the board, two Lines: "Most common pairs in your text, ignoring spaces: {pair} ({n} times), {pair} ({n} times), {pair} ({n} times)." and "Most common pairs in English: TH, HE, IN, ER, AN, RE, ON, AT, EN and ND." (the pairs in the English line are the top of the reference pair table; the words are fixed copy, the order in the first line is computed.)
   - Check the board (secondary button, Practice mode only): "{k} of {n} guessed letters match the practice key." It names no letter and does not reveal the key. Hidden in the input source. It is the only check on the board; the full key is shown only by the give-up control after the search, at the end of the section (see Working example and practice ciphertext).
   - Plaintext so far (Label, then Body): the text with the guesses applied. Each letter from a guess shows in intermediate role (grey) with a "Guess" tag in the Label. Each unknown letter shows as a middle dot in text-3. A locked guess shows the "Locked" tag as well.
   - Conflict rule (C38): a plaintext letter can be the guess for one ciphertext letter. Entering a letter already in use is refused and the field shows the error: "{g} is already the guess for {other}. Each plaintext letter can be the guess for one ciphertext letter. Clear that guess first." The board never swaps two guesses by itself.
   - Keyboard: each guess field and each lock toggle is its own tab stop (C39, C64). Enter in a guess field toggles that row's lock as a shortcut. Escape does not clear a guess. Clear with Backspace or Delete, when the field is not locked.
   - Phone: each letter is a compact block. First the ciphertext letter, count and share, guess field and lock toggle side by side, then the English rank under them. Label and value pairs one above the other made the board over 7,000 pixels tall (changed after wave 8).
3. "Search for the key" (Heading). Body: "The search tries swaps of two cipher letters and keeps each swap that makes the text read more like English. It starts from random keys, restarts when it stops improving, and keeps the best key. Your locked guesses stay fixed." Controls: "Restarts" NumberField (default 20, range 1 to 60, C41; the default stays 20 because 20 restart drops stay readable on the score curve, and learners can raise it to 60, which the research measured higher at 80 to 200 letters), "Run search" (primary), Cancel "Cancel search" while running, and the reliability note above the Run button (C56 and D-10).
   - Scoring (C40, decision B): the search scores four-letter groups with the quadgram table. The table is 457 KB raw and 63 KB gzipped (research measurement), loaded by the worker when the search first needs it, not in the main bundle. The search scores at most the first 400 letters (C67). If the break text is longer, the copy below says so.
   - Scoring note (Body, muted, shown with the search): "The score is the sum of log10 probabilities of each four-letter group in the decrypted text. Higher, meaning less negative, reads more like English. Scores compare keys for the same text only, because longer texts have larger totals."
   - Reliability note (before run, see Copywriting for the measured rows): "In our tests with {L} letters and {R} restarts, the search recovered the key in {P} of {T} texts. Band: {band}." If this text has more than 400 letters, the note reads from the first 400.
   - Progress: determinate bar (4px, accent fill, no transition), Label above: "Restart {r} of {R}. Swaps tried: {n}." Then "Best score so far: {s}."
   - During the run the page shows together (D-08):
     - Score curve: SVG line, X axis "Swaps tried", Y axis "Score (higher is closer to English)" (d3 linear scales, tick labels in mono 13px). The line is intermediate grey. Each restart adds a vertical dashed `text-2` marker at the restart point labelled "Restart {r}" (Label, muted, at the top of the marker). The curve drops at each restart, so the drop is visible. Height 240px desktop, 200px phone. The page keeps at most 500 points, decimated evenly (C42). A table alternative (Collapsible "Show the curve as a table", closed) lists the restart number, the score at the restart and the best score so far.
     - Best text so far (Body, mono 16px, intermediate role) under the curve, 4 lines maximum with scroll.
     - Best key so far (mono 16px, 26 letters, intermediate role, with the Best so far tag). The key is printed as "A to Z: {26 letters}" with each cipher letter under its plaintext letter in the phone layout.
   - Finished: the Label "Finished. {R} restarts, {n} swaps tried."
   - Results: "Ranked restarts" (Heading). The RankedTable (shared, with a Restart column added, C55): Rank, Restart, Key, Score, Preview, Use this key. Top 10 rows; the Top label on row 1; the gap line; the "Higher is closer to English" explanation. In Encrypt mode with the input source, a candidate that matches the key used is marked "Matches the key you used" (recovered), and if none matches the closest-rank sentence shows.
   - Check the top key (Practice mode only, after a finished run): "The top key is the practice key." (reveals it) or "The top key is not the practice key. Its score is {s}." (no reveal). "Give up and show the practice key" (secondary) sits in its own row after the ranked restarts, apart from Run search, and opens the same confirmation as affine. Only after confirmation it shows "The practice key is {cipher alphabet}."
   - Too-short comparison (D-11, C44, decision C): the block appears only with the input source, in Encrypt mode, after a finished run. It has three cases: the search found the key used, found a different key that scores higher, or found a different key that scores no higher. The text below is the higher-scoring case. The block, "Your key and the search result" (Heading), reads: "The search found a key that scores {s1}. Your key scores {s2}." and "The search found a key that scores higher than your key. The score prefers the wrong key for a text this short, so more restarts cannot fix this. Try a longer text." If the search found the key used, the block reads "The search found your key." If it found a different key with a score at most the key used, it reads "The search found a different key that scores {s1}. Your key scores {s2}. {k} of 26 letters match your key." The block never claims the wrong key is the true key, and it is absent in Decrypt mode.
   - Replay (D-09, C43): "Replay the best restart" (Heading) appears after the run. Body: "Each step swaps two cipher letters in the key and shows the score before and after. Each accepted swap raises the score." Transport (Phase 1 buttons: "Go to start", "Step back", "Play", "Pause", "Step forward", "Go to end"), a Slider labelled "Swap", the counter "Swap {i} of {last}", and the step text. The step text is under the transport and is announced politely after each manual step only.
   - Replay visual: the key row with the two swapped letters outlined (current-byte style), the text with the letters that changed in the current swap outlined.
   - Replay step text: "Swap {x} and {y} in the key. The score rises from {s1} to {s2}. The text now reads: {preview}." The preview is the first 32 characters, because the step text is read aloud; the box above shows the whole text. The replay stays and goes with the search results.
4. The attack map rows, Substitution (below).

Attack map rows for substitution:

| Row id | Attack | Attacker needs | Exploits | Result | Complexity | Cause | Feasibility | Demo |
|---|---|---|---|---|---|---|---|---|
| frequency | Letter frequency and pair hints by hand | Ciphertext and English letter and pair frequencies | Common letters and common pairs match common cipher letters and pairs | A partial or full key, guessed by hand | Linear in the text, then the learner's guesses | Algorithm (fixed substitution) | Practical | Live, below. Anchor `demo-frequency` (the hand board) |
| language-score-search | Hill climbing on a language score | Ciphertext of enough length, and a score for English text | Swaps that raise the English score lead to the key, with restarts to escape local peaks | A key, ranked by score | Per swap: one decryption and one score, over many swaps and restarts | Algorithm (fixed substitution) | Practical for texts long enough, see the reliability note | Live, below. Anchor `demo-language-score-search` (the search) |
| known-plaintext | Known plaintext | Some plaintext letters and their cipher letters | Each known pair fixes one letter of the key | The letters covered | One lookup per pair | Algorithm (fixed substitution) | Practical | Text only. The hand board takes known letters as locked guesses. Anchor `attack-known-plaintext` |

Note under the map (Body, muted): "Brute force over every key is not listed. 26 factorial keys is not feasible, and no feasibility word describes that case, so the search above is the practical method." (C54)

Technique ids: `frequency-analysis`, `language-score-search` (new), `known-plaintext`.

### Text analysis lab (route `/lab`)

The lab is a tool, not a cipher page. It has no status badge, no attack map and no pseudocode. It has a privacy line and the same typography, colours and motion rules.

**Header.** Display title "Text analysis lab". Lead (Body, 68ch): "Paste any text to see its letter statistics, digram counts, and the measures used in cipher analysis. Nothing you paste leaves this browser." Under the lead, the Label line: "No accounts, no analytics, no third-party requests." (Phase 1 footer rule.)

**Input panel.** Same panel shell as the algorithm pages.
- Label "Text to analyse". Textarea, mono 16px, 6 rows on desktop, 4 rows on phone, 12px radius, 1px control border, focus ring. When the text comes from a page with "Open in the lab", the label reads "Ciphertext from the {page} page" with the ciphertext triangle marker (C47). The Example Select then reads "Choose an example" until one is picked.
- Clear button, labelled "Clear the text" (secondary, C70). It is shown when the textarea holds text. Pressing it opens a confirmation dialog (Dialog, as the Phase 1 Replace input dialog): heading "Clear this text?", body "The text in the box is removed. It is not saved anywhere, so it cannot be recovered.", buttons "Clear text" (danger) and "Keep my text" (secondary). Clearing returns to the empty state, not to the example.
- Count line (Label, muted): "{n} characters. Letters analysed: {m}. Only A to Z are counted, in either case."
- Example Select: "Vigenère ciphertext, analysis example (default)" (300 letters, key CIPHER, source line below) and "Plain English, the same passage". Choosing an example uses the Phase 1 Replace input dialog when the current text differs.
- Source line under the textarea for the example (WR-18): see Copywriting.
- Limit (C46): the lab reads up to 4,000 characters. Over the limit, the count line changes to the error text (Copywriting) and the analysis reads the first 4,000 characters, named in the copy. Nothing is cut silently.
- Empty state (no text): heading "Nothing to analyse yet" with the body text (Copywriting), and the section bodies show their empty copy.

**Lab hand-off (decision D).** "Open in the lab" on a classical page navigates to `/lab` with the text in router state (`navigate("/lab", { state })`). The address is `/lab` with no fragment and no query string, so the text never reaches the address bar, a shared link or the query string.
- Reload in the same tab: the text stays, because router state survives a reload in that history entry. The label still reads "Ciphertext from the {page} page".
- A new tab, a shared address, or a bookmark: the state is not there. The lab opens the Vigenère analysis example (C45) and shows the message in Copywriting ("The text from the {page} page is not in this tab").
- A page's text is at most 400 characters (the Phase 2 player limit), far below the 2,000-character link cap, so the state carries the whole text. The state is validated as a string and checked against the 4,000-character lab limit (C46).

**Section navigation (sticky).** Seven entries in this order, using the Phase 1 SectionNav component: "Letters", "Digrams", "Common pairs", "Index and entropy", "Repeats", "Autocorrelation", "Key length". Each entry targets its section id: `letters`, `digrams`, `common-pairs`, `index-entropy`, `repeats`, `autocorrelation`, `key-length`. The section nav does not write the fragment (Phase 1 rule), so plain fragment links still work for these ids.

**Tables of numbers on a phone.** The letter, autocorrelation, key length, digram count and restart tables stay tables with their headings, one line a row (changed after wave 9, when stacked rows made the lab 17,000 pixels tall). Tables with long text still stack.

**Section 1: Letter frequencies (`letters`).** Heading "Letter frequencies". Caption (Body, muted): "Bars show the share of each letter in your text. The dashed line shows standard English letter frequencies." Chart: LetterBars with the text bars in intermediate grey and the English reference line dashed `text-2`. Height 160px desktop, 120px phone. Text alternative (Collapsible "Show the values", open by default on phone, closed on desktop): a table of 26 rows, letter, count and percentage, with the English percentage beside it.

**Section 2: Digram heatmap (`digrams`).** Heading "Digram heatmap". Caption (Body): "Rows are the first letter of a pair, columns the second. Cells that stand out more from the background are more common. Spaces and punctuation are removed first, so a pair can span a word break."
- The heatmap: a 26 by 26 SVG grid (C48, C49), 20px cells with a 4px gap (24px pitch; each cell element is 24px, so the pointer target is 24px) and a 24px label column and header row, row and column labels in mono 13px. One tab stop for the whole grid (roving grid, arrow keys move within it, Home and End move to the row ends, Ctrl+Home and Ctrl+End to the corners). Each cell has a name: "{P} then {Q}: {n} times, {pct} percent of {total} pairs."
- Readout (Body, below the heatmap, polite only on keyboard focus and not during pointer hover): "{P}{Q}: {n} times, {pct} percent of {total} pairs." Before any cell is focused or hovered: "Move over a cell, or focus it with the arrow keys, to see its count."
- Scale: square-root from zero to the largest count. Zero cells use surface-2 fill and the 1px ctrl outline.
- Phone: the heatmap box scrolls horizontally inside its border, with a Label cue "Scroll to see all letters" when the box is narrower than the grid. The box does not move the page (D-43).
- Text alternative: the common pairs list in the next section, and a Collapsible "Show all counts as a table" (closed by default): a 27 by 27 table (header row and column plus 676 counts) in mono 13px, in a container that scrolls inside its box.
- Focus rules: the focus ring is the 2px accent ring drawn outside the cell in the page-background gap (no halo). Focus is never hidden by the sticky section nav (scroll-padding).

**Section 3: Common pairs (`common-pairs`).** Heading "Most common digrams and trigrams". Two tables side by side on desktop, stacked on phone:
- "Digrams": Rank, Pair (mono 16px, intermediate role), Count, Share. Top 10.
- "Trigrams": Rank, Trigram (mono 16px), Count, Share. Top 10.
- Caption (Body, muted): "Counts overlap: in THE, the pairs TH and HE both count. Counts ignore spaces and punctuation, so a pair can join two words."
- Empty for fewer than 2 letters (digrams) or 3 letters (trigrams): "Not enough letters for pairs yet."

**Section 4: Index of coincidence and entropy (`index-entropy`).** Heading "Index of coincidence and entropy". Two measures, as compact definition rows (not cards):
- "Index of coincidence": your value to 4 decimals. Reference marks on a horizontal scale from 0.03 to 0.08: "English 0.0667, reference value" (dashed `text-2` mark) and "Random 0.0385" (dotted `text-2` mark). The scale is an SVG with D3 linear scale, height 48px. The text values are the primary reading, the scale is a picture of the same numbers.
- "Entropy of the letter frequencies": your value in bits per letter to 3 decimals. References: "English 4.18 bits, measured on two English books (4.176 and 4.182)" and "Random 4.700 bits, the maximum for 26 letters".
- Caption (Body, muted): "The index of coincidence is the chance that two letters picked at random are the same letter. Entropy counts the spread of single letters, so it ignores order." Limits (Body): "These measures describe letter counts. A high index can come from a long text, a single-letter repeat or a plain English passage. Neither measure says which cipher made the text."
- Small text: fewer than 2 letters shows the empty copy.

**Section 5: Repeated sequences (`repeats`).** Heading "Repeated sequences". The shared KasiskiTable with the lab copy (the same columns: Repeated sequence, Length, Positions, Distances, Factors). Caption (Body): "A repeated sequence of 3 or more letters is a clue to a repeating key. Its distances are often multiples of the key length. Some repeats are chance, so the distances are evidence, not a result." Empty copy in the Copywriting Contract. Shows 10 rows and "Show all {n}" (in place, Phase 1).

**Section 6: Autocorrelation (`autocorrelation`).** Heading "Autocorrelation". Caption (Body, muted): "For each distance k from 1 to 20, the bar shows how often a letter matches the letter k places later. A repeating key of length m makes the bars rise at multiples of m."
- Chart: an SVG of 20 bars, all in the intermediate role (grey, one colour, with the 1px ctrl outline; C66). The English reference is a dashed `text-2` line drawn per distance, from the stored English values measured on Moby-Dick (research Q7: lag 1 about 0.033, lags 2 to 12 mostly between 0.063 and 0.067). The random reference is a dotted `text-2` line at 0.0385, which is flat at every distance. X axis "Distance k (letters)", ticks at 1, 5, 10, 15, 20. Y scale from 0.00 to 0.10. Height 200px desktop and phone.
- The English per-distance values are a committed data file with its source (Open Items 2). Until the file is stored, the English line is omitted and the caption says "English reference not yet stored".
- Text alternative: a visually hidden summary: "The largest match rate is at distance {k}, {pct} percent." and the values table in a Collapsible (closed), with the English value beside each distance.

**Section 7: Index of coincidence by key length (`key-length`).** Heading "Index of coincidence by key length". The shared IocChart with the lab copy. Caption and limit text from the Vigenère leak section, with the lab words "Candidate key length" for the Suggested mark. The chart shows lengths 1 to 20 with the same flags (Top, Multiple of top, Suggested). Values table in a Collapsible (closed on desktop, open on phone, as Phase 1).

**Lab keyboard.** Tab order: header links, input textarea, Example Select, Clear the text (when shown), sticky section nav, then the section content in reading order. Each section's controls keep their own keys. The heatmap is one tab stop with arrow keys inside (Escape does nothing in the lab grid).

### Attack index (route `/attacks`)

**Header.** Display "Attacks". Lead (Body, 68ch): "One entry for each attack technique, with every page that uses it. The index is built from the attack maps of the pages that exist. More entries appear as pages are added."
- Summary line (Label, muted): "{n} techniques on {m} pages. More appear as pages are added."

**Filters.**
- Toggle Group "Cause": "All causes", "Algorithm", "Parameters", "Misuse", "Implementation". Default "All causes".
- Toggle Group "Feasibility": "All", "Practical", "Toy parameters only", "Misuse only". Default "All". The feasibility filter applies to the main list only (C52).
- Filters are local state, not in the URL (Phase 1 home rule).
- Empty filter result: heading "No attacks match these filters" and body "Clear a filter to see more attacks." with the button "Clear filters" (secondary).

**Entries (main list).** One entry per technique id, in the order of the first page that uses it (catalogue order).
- Entry name (Heading) from the technique name in the first row (C21).
- Exploits line (Body, 68ch): on each affected algorithm row, from that row (changed after wave 13: the first row's reason, "The key has 26 values", is wrong for the other pages).
- Affected algorithms: one row per page and row that uses the technique. Each row: algorithm name (a link to `/ciphers/{slug}#<anchor>`, where the anchor is `demo-<rowId>` for a live demo and `attack-<rowId>` otherwise, C22), then its exploits line, then the cause word, the feasibility word and the demo word (Label). Demo words here: "Live demo", "Live demo, small keys only", "Simulated demo", "Explained in text", because "below" has no meaning in the index. Each row is at least 44px high on phone.
- Desktop: entry name and exploits on the left (240px), affected algorithms on the right (1fr), a hairline between entries.
- Phone: stacked. Affected algorithm rows are each one line of name and one line of words.
- The link order inside an entry follows the catalogue order.

**No practical attack known (separate list, D-15, C52).** Heading "No practical attack known". Body (Body): "These attacks are listed here, separately, so the index never suggests a break where none is known. Full AES is not broken: no practical attack on the full cipher is known." The list always shows, even when the filters remove every main entry. The cause filter applies to this list. The feasibility filter does not. Entries use the same layout as the main list. The AES full-key row (`full-key`, technique `full-key-recovery`, cause and feasibility "None known") is the entry in this list.

**Footer.** Label muted: "Built from the attack maps of the pages that exist. Each row records its cause and feasibility separately."

**Keyboard.** Tab order: header links, filter groups, entries (each affected algorithm link is a tab stop), the separate list.

### Anchors (one rule for every page)

Public anchors are permanent addresses, so they follow one rule.

- Every attack-map row has the anchor `attack-<rowId>` on its `<tr>` (phone: its stacked block).
- A row whose demo is live (`live-above`, `live-below` or `live-below-limited`) also has a demo container with the anchor `demo-<rowId>`. The container is a static wrapper, so it exists in the pre-rendered HTML before the demo runs. Rows with `text-only` or `simulated-below` demos have no demo anchor.
- Row ids are unique within a page, and they never change after release. The index links to `#demo-<rowId>` for a live row and to `#attack-<rowId>` for every other row (C22).
- Section ids (`overview`, `how-it-works`, `what-it-leaks`, `how-it-breaks`) and the lab's section ids are unchanged.

Anchors per page:

| Page | Row anchors | Demo anchors (live rows only) |
|------|-------------|-------------------------------|
| Vigenère (existing rows, added in this phase) | `attack-kasiski`, `attack-ioc-by-length`, `attack-column-frequency`, `attack-known-plaintext`, `attack-brute-force`, `attack-key-reuse` | `demo-kasiski`, `demo-ioc-by-length`, `demo-column-frequency`, `demo-known-plaintext`, `demo-brute-force` |
| AES (existing rows, added in this phase) | `attack-square-4`, `attack-full-key`, `attack-timing-cache` | `demo-square-4` |
| Caesar | `attack-brute-force`, `attack-frequency`, `attack-known-plaintext` | `demo-brute-force`, `demo-frequency` |
| Affine | `attack-brute-force`, `attack-frequency`, `attack-known-plaintext` | `demo-brute-force`, `demo-frequency`, `demo-known-plaintext` |
| Atbash | `attack-mirror`, `attack-frequency` | `demo-frequency` |
| Substitution | `attack-frequency`, `attack-language-score-search`, `attack-known-plaintext` | `demo-frequency`, `demo-language-score-search` |

Vigenère and AES rows get their anchors in this phase. Their live demos are the rows whose `demo` field in `attack-map.ts` is `live-above`, `live-below` or `live-below-limited`, as read in this session. The Vigenère and AES pages add the anchor ids to the list their hash reader accepts (`sectionInHash`), so the anchor fragment scrolls to the target after hydration. The section navigation still tracks only the section ids.

Share fragments and anchors coexist. A link may be `/ciphers/vigenere#s1=...&attack-kasiski` (the Phase 2 fragment reader keeps bare keys, Research Q4).

---

### Shared Component Changes

These are the moves and prop changes needed. The contract does not change their visual design except where it says so.

| Component | Current location | Change this phase | Reason |
|-----------|------------------|-------------------|--------|
| `InputPanel` (`app/ui/input/InputPanel.tsx`) | Shared, text-and-key shape | Key field becomes a slot (`keyArea` child). The text key field becomes one slot option. Example, mode, reset, replace dialog and the action row stay shared | Caesar, affine and substitution key areas differ. Copying the panel would duplicate the reset and validation rules |
| `RankedTable` (`app/ui/attacks/RankedTable.tsx`) | Shared; score copy and "Score" wording hardcoded, higher is better, 10 rows | Add props: `scoreNote` (the explanation text), `direction` ("higher" or "lower", which sets the Top rule and the gap sign), `limit` (default 10; Caesar uses 26), `sourceColumn` (optional column, for "Restart"), `practiceKeyRow` (optional, marks the practice key only after reveal or check) | Caesar chi-squared is lower is better and shows all 26 rows. Substitution ranks restarts |
| `IocChart` and `KasiskiTable` | `app/algorithms/vigenere/leak/` | Move to `app/ui/analysis/` with the page's copy passed in (the "Top" and "Suggested" words, the summary sentence and the empty copy) | The lab needs them with lab wording (ANLZ-05 and ANLZ-06) |
| `LetterBars` (new, `app/ui/analysis/LetterBars.tsx`) | New | 26 bars, optional English reference line (per distance is not used here), optional slide offset, role prop (plain, cipher or state), shared y scale prop, text summary | Used by the Caesar, affine, Atbash and substitution leak sections, the Caesar overlay and the lab. Not copied from `ColumnHistograms` |
| `MappingPicture` (new, `app/ui/analysis/MappingPicture.tsx`) | New | Two alphabet rows of 20px cells, lines, collision tags, vertical layout on phone, line role prop (key or state) | Affine, Atbash and substitution |
| `Heatmap26` (new, `app/ui/analysis/Heatmap26.tsx`) | New | 26 by 26 roving grid, square-root text ramp from token values, 20px cells with a 4px gap (24px pitch), readout, focus ring in the gap | Lab. Could serve Phase 4 Playfair |
| `ScoreCurve` (new, `app/ui/analysis/ScoreCurve.tsx`) | New | Score by swap line with restart markers and decimation, table alternative | Substitution search |
| `ShiftWheel` (new, `app/algorithms/caesar/ui/ShiftWheel.tsx`) | New, Caesar only | SVG ring, rotation, aria-hidden | Caesar |
| `BreakSource` (new, `app/ui/analysis/BreakSource.tsx`) | New | The labelled ToggleGroup "Break this ciphertext" with the two sources, and the reset of checks and rankings on change | Caesar, affine and substitution |
| `OpenInLabButton` (new, `app/share/OpenInLab.tsx`) | New | Navigates to `/lab` with the text in router state | Classical pages |
| `CopyLink` (Phase 2 shared component) | `app/share/` | Used unchanged on the four new pages, with the new algorithm values in the link codec | Phase 2 rules D-17, D-18 and D-28 |
| Site header (`app/root.tsx`) | Wordmark and theme switch | Add the two links. Phone: the links are a second row that is not sticky | Attack index and lab reached from the header |
| Section navigation offsets (`app/ui/algorithm/SectionNav.tsx`) | Phone margin 116px | No change | The links row scrolls away |
| Icon map (`app/ui/Icon.tsx`) | 21 icons | Add `lock` (16 and 20px sizes) | Locked hand board guesses |
| Vigenère leak and attack components | `app/algorithms/vigenere/` | Only the moves above, the technique ids and the anchors on the attack map rows. No visual change | Shared use |

---

## Copywriting Contract

Tone: short, direct, technically precise. Audience knows CS basics. No hype, no exclamation marks, no "simply" or "easy". No em dashes or en dashes anywhere, including in copy. Every number on the page is computed from the input or the data files, measured in the build, or a fact from the table in the project data, or is a research measurement the build must reproduce (named as such). Text in braces is replaced by the page.

### Reliability rule (all pages)

- Each reliability note names the text length it uses and the restart count where there is one.
- Texts with lengths that are not measured use the next shorter measured length, and the note says so. This is conservative, because a shorter text has a lower rate. Texts shorter than the shortest measured length show "Not measured" and no rate.
- Bands are words, never colour alone: "Usually works" (90 percent of texts or more), "Marginal" (50 to 89 percent), "Often fails" (under 50 percent). The thresholds are design choices recorded here (C63).
- The rates are research measurements from 03-RESEARCH.md. The build must reproduce them within sampling error and store them in a committed file with its source and date (Open Items 1). Copy shows only values in that file.

Measured rows used by the copy (research measurements, the build must reproduce them):

| Page and scoring | Length (letters) | Result | Rate | Band |
|---|---|---|---|---|
| Caesar, chi-squared, 1,000 texts per length (Q7) | 10 | 764 of 1,000 | 76.4 percent | Marginal |
| Caesar | 20 | 938 of 1,000 | 93.8 percent | Usually works |
| Caesar | 30 | 985 of 1,000 | 98.5 percent | Usually works |
| Caesar | 40 | 989 of 1,000 | 98.9 percent | Usually works |
| Caesar | 60 | 996 of 1,000 | 99.6 percent | Usually works |
| Caesar | 80 | 999 of 1,000 | 99.9 percent | Usually works |
| Caesar | 120, 200, 400 | 1,000 of 1,000 | 100 percent | Usually works |
| Substitution, 20 restarts, grid, 300 texts (Q1 main table) | 40 | 2 of 300 | 0.7 percent | Often fails |
| Substitution, 20 restarts, grid, 300 texts | 80 | 42 of 300 | 14.0 percent | Often fails |
| Substitution, 20 restarts, grid, 300 texts | 120 | 180 of 300 | 60.0 percent | Marginal |
| Substitution, 20 restarts, grid, 300 texts | 200 | 291 of 300 | 97.0 percent | Usually works |
| Substitution, 20 restarts, grid, 300 texts | 400 | 300 of 300 | 100 percent | Usually works |
| Substitution, 1 restart, restart study, 200 texts (Q1 restart study) | 120 | 9 of 200 | 4.5 percent | Often fails |
| Substitution, 1 restart, restart study | 200 | 35 of 200 | 17.5 percent | Often fails |
| Substitution, 5 restarts, restart study | 120 | 31 of 200 | 15.5 percent | Often fails |
| Substitution, 5 restarts, restart study | 200 | 115 of 200 | 57.5 percent | Marginal |
| Substitution, 10 restarts, restart study | 120 | 65 of 200 | 32.5 percent | Often fails |
| Substitution, 10 restarts, restart study | 200 | 165 of 200 | 82.5 percent | Marginal |
| Substitution, 40 restarts, restart study | 120 | 146 of 200 | 73.0 percent | Marginal |
| Substitution, 40 restarts, restart study | 200 | 199 of 200 | 99.5 percent | Usually works |
| Substitution, 60 restarts, restart study | 40 | 7 of 200 | 3.5 percent | Often fails |
| Substitution, 60 restarts, restart study | 80 | 60 of 200 | 30.0 percent | Often fails |
| Substitution, 60 restarts, restart study | 120 | 163 of 200 | 81.5 percent | Marginal |
| Substitution, 60 restarts, restart study | 200 | 200 of 200 | 100 percent | Usually works |
| Substitution, 60 restarts | 400 | not measured | not measured | Not measured |
| Affine, bigram ranking, 312 keys | any | not measured | not measured | Not measured |

The affine row is "Not measured" on purpose. The research measured affine with chi-squared (Q7: 10 letters 33.2 percent, 20 letters 74.9 percent, 40 letters 93.7 percent, 60 letters 98.3 percent, 80 letters 99.4 percent, 120 letters 99.9 percent, 200 letters and above 100 percent), but this contract ranks affine with the bigram score (Choice C33). The build measures the bigram ranking and stores that figure.

Search lookup, in order. N is the text length, capped at 400 letters for scoring (C67). R is the chosen restart count.
1. Length: use the largest measured length at or below N (the next shorter measured length). If N is below 40, show "Not measured".
2. Restarts: at that length, use the largest measured restart count at or below R. If R is below the lowest measured count at that length, show "Not measured". A count above the measured counts (for example 60 at 400 letters) uses the highest measured count below it and says so: "Measured with {m} restarts, the next lower measured count, because {R} restarts were not measured at this length."
3. Sources: the 20-restart figures come from the grid (300 texts per cell). The other restart counts come from the restart study (200 texts per cell). The research reports a second 20-restart figure at 80 letters (12.0 percent, 24 of 200, from the restart study). This contract uses the grid figure (14.0 percent) for 20 restarts. The build reproduces both and states which one it uses.
4. This lookup applies the Reliability rule above to restart counts. It is conservative because in every measured table the rate rises with the restart count at each length, so a lower measured count gives an estimate that is at or below the rate for the chosen count. The copy names the count it used, so the learner can see the difference.

The rules above also explain the defaults. The default is 20 restarts because 20 restart drops stay readable on the score curve. The research restart study measured 60 restarts higher than 20 at 80, 120 and 200 letters (at 80 letters, 30.0 percent against 12.0 percent, 200 texts each), so learners can raise the count to 60.

The worked too-short case: 40 letters, the shortest measured length, in "Often fails" at 20 restarts. The page reads the count from the committed table.

### Shared and site copy

| Element | Copy |
|---------|------|
| Header links | Attacks, Lab |
| Home links | Attack index, Text analysis lab |
| Home summary | 42 pages in 10 families. {n} open. |
| Open in the lab, button | Open in the lab |
| Open in the lab, helper | Opens the text in the lab. It stays in this browser and is not in the address. |
| Clear the text, button (lab) | Clear the text |
| Clear dialog heading | Clear this text? |
| Clear dialog body | The text in the box is removed. It is not saved anywhere, so it cannot be recovered. |
| Clear dialog buttons | Clear text (danger), Keep my text (secondary) |
| Carried text missing (lab) | The text from the {page} page is not in this tab. It was kept only in that page's history entry. Open it again from the page, or paste text. The lab shows the example. |
| Copy link, button | Copy link |
| Copy link warning | Anyone with this link can see the input and key. (as Phase 2, now shown on the new pages as well as Vigenère and AES). Atbash has no key, so it says: Anyone with this link can see the input. |
| Copy link states | As Phase 2: "Link copied.", "Could not copy automatically. Select the link below and copy it.", "Too long to share" with the count line |
| Wrong-cipher link (Phase 2 D-32, exact) | This link is for the {linked page name} page, so this page shows its example instead. Followed by the link "Open it on the {linked page name} page", which keeps the shared state. |
| Reset to example | Reset to example |
| Replace input dialog | As Phase 1: "Replace input" (danger) and "Keep my input" (secondary) |
| Teaching-only notice | As Phase 1 |
| Privacy line (lab) | Nothing you paste leaves this browser. |
| Break source label | Break this ciphertext |
| Break source options | Practice ciphertext, Ciphertext from the input |
| Give-up button (affine and substitution only) | Give up and show the practice key |
| Give-up confirmation heading | Show the practice key? |
| Give-up confirmation body | The key will be shown, so this text is no longer a puzzle. |
| Give-up confirmation buttons | Show the key (secondary), Keep trying (primary) |
| Give-up line | The practice key is {key}. (affine: a and b; substitution: the cipher alphabet) |
| Working example source | Source: Pride and Prejudice, Project Gutenberg eBook 1342, opening passage. Public domain in the United States. |
| Practice text source (Caesar) | Source: Pride and Prejudice, Project Gutenberg eBook 1342, passage {location} from the example data. Public domain in the United States. The key is not shown. |
| Practice text source (affine) | Source: Pride and Prejudice, Project Gutenberg eBook 1342, passage {location} from the example data. Public domain in the United States. The key is not shown. |
| Practice text source (substitution) | Source: Pride and Prejudice, Project Gutenberg eBook 1342, passage {location} from the example data, 400 letters. Public domain in the United States. The key is not shown. |
| Break source note (own ciphertext, Encrypt mode) | Your ciphertext was made with the key shown in the key area above. That is expected, so this break uses a key you can see. Use Practice ciphertext to break a text whose key is hidden. |
| Break source note (own ciphertext, Decrypt mode) | The key is not known to this page, so this break works as on any ciphertext you type. |
| Practice check, match | Matches the practice key. The key is revealed. |
| Practice check, no match | Not the practice key. The key stays hidden. Try another, or use the full ranking. |

### Caesar

| Element | Copy |
|---------|------|
| Subtitle | Shift every letter by the same amount. The key is one of 26 shifts. |
| Summary (Overview) | A Caesar cipher replaces each letter with the letter a fixed number of places later in the alphabet, wrapping from Z to A. The shift is the key. Shifting changes which letter is which, but not how often each letter appears, so the letter statistics of the plaintext reach the ciphertext unchanged. |
| Facts: key | One shift from 0 to 25 |
| Note title: why shifting keeps the frequencies | Why shifting keeps the frequencies |
| Note body: why shifting keeps the frequencies | Each letter moves to another letter, so the number of Es in the text becomes the number of some other letter. Every count survives, only its label changes. |
| Note title: chi-squared | Chi-squared |
| Note body: chi-squared | Chi-squared compares the count of each letter with its expected count in English. The smaller the total, the closer the text is to English. The page uses it to rank shifts and to fit the bars. |
| Shift Slider label | Shift |
| Shift value text | Shift {k} ({L}). {P} becomes {C}. |
| Shift helper | Turn the wheel or use the arrow keys. Each letter moves this many places. |
| Step buttons | Decrease shift, Increase shift |
| Header line | Encrypt, step {i} of {last}, letter {n} of {m}. Decrypt, step {i} of {last}, letter {n} of {m}. |
| Explanation template (letter step) | {P} is plaintext letter {p}. Shift {k} moves it {k} places on. ({p} + {k}) mod 26 = {c}, which is {C}. |
| Explanation template (passed through) | {char} is not a letter from A to Z. It passes through unchanged, and the shift does not change. |
| Explanation template (start) | Step 0: no letter has been processed. Press Step forward or Space to begin. |
| Explanation template (end) | Done. The last letter has been processed. |
| Plaintext chart note (Decrypt) | In Decrypt the plaintext is the decryption at the current shift. It matches the true plaintext only when the wheel holds the real shift. |
| Leak heading | What it leaks |
| Leak summary | Shifting moves each letter to another letter, but it keeps every frequency. The ciphertext bars are the plaintext bars moved along the alphabet. |
| Leak limits | If the ciphertext bars match the English shape at one slide, that supports a single shift. A shape that matches English when sorted by height, but not at any slide, only suggests a one-to-one substitution. A text too short to have a shape shows nothing, and a flat frequency would not prove the cipher strong. |
| Chart titles | Plaintext letter frequencies. Ciphertext letter frequencies, same text. |
| Chart summary (computed) | Plaintext: {L1} is the most common letter. Ciphertext: {L2} is the most common letter, {pct} percent. |
| Break heading | Break it by frequency |
| Break body | Real text uses some letters much more often than others. Slide the decryption shift until the ciphertext bars line up with the English line. The fit number falls as they line up. Your own best shift comes before the full ranking. |
| Decryption Slider label | Decryption shift |
| Decryption value text | Decrypting with shift {s}. Each ciphertext letter moves back {s} places. |
| Decryption buttons | Increase decryption shift (bars move left), Decrease decryption shift (bars move right) |
| Fit line | Fit: {chi}. Lower is closer to English. Updates as you move the shift, including while you drag. |
| Pick result, match (after the ranking only) | Your pick was the practice shift. The practice shift is {s} ({L}). |
| Pick result, no match (after the ranking only) | Your pick, shift {s}, was not the practice shift. The practice shift is {s} ({L}). |
| Practice break note | This is a practice ciphertext. Its shift is hidden until you press Rank all 26 shifts, and the ranking shows it. |
| Reveal button (ranking) | Rank all 26 shifts |
| Before ranking | The full ranking is hidden until you press the button. The ranking is also where the practice shift is shown. |
| Ranking heading | All 26 shifts, ranked by fit |
| Ranking columns | Rank, Shift, Chi-squared, Preview |
| Your pick tag | Your pick |
| Your pick, top rank | Your pick is the top rank. |
| Ranking note | Lower is closer to English. Chi-squared compares the counts of the text with English letter frequencies. The ranking uses only the ciphertext. |
| After ranking | The most common letter is often E. That guess fails on short texts, so use the ranking. |
| Matched candidate label | Matches the key you used |
| Practice key row label | Matches the practice key |
| Reliability (Caesar) | In our tests with {rowN} letters, the ranking put the right shift first in {P} of {T} texts. Band: {band}. Measured at {rowN} letters, the next shorter measured length, because this text has {N} letters. Not measured: texts of this length were not measured, so there is no success rate to show. |
| Too-short example label | Too-short example, 12 letters |
| Attack map intro | As Phase 1: "Each attack lists what it needs, what it exploits, the result, and its complexity. Cause and feasibility are separate." |
| Attack empty state (ranking not yet shown) | No ranking yet. Press Rank all 26 shifts to see every shift in order of fit. |
| Attack (demo) note | The ranking uses only the ciphertext. |

Pseudocode listing (Caesar, encrypt):

```
1  k <- shift, 0 to 25                       init-k
2  for each character p of P:                loop
3    if p is not in A to Z:                  test
4      output p unchanged                    pass-output
5      continue                              pass-continue
6    c <- (p + k) mod 26                     shift
7    output c as a letter                    emit
```

Pseudocode listing (Caesar, decrypt; the same ids, with line 6 changed):

```
1  k <- shift, 0 to 25                       init-k
2  for each character c of C:                loop
3    if c is not in A to Z:                  test
4      output c unchanged                    pass-output
5      continue                              pass-continue
6    p <- (c - k) mod 26                     unshift
7    output p as a letter                    emit
```

Worked step (decrypt, for the break view): ciphertext letter c is drawn at position (c - s) mod 26, so with s = 3, the ciphertext K is drawn at position H.

### Affine

| Element | Copy |
|---------|------|
| Subtitle | Each letter x becomes a x + b, mod 26. The multiplier a must have no common factor with 26. |
| Summary (Overview) | An affine cipher multiplies each letter's number by a, adds b, and takes the remainder mod 26. The pair (a, b) is the key. Only some values of a can be decrypted, because a must have an inverse mod 26. |
| Facts: key | a from 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25; b from 0 to 25. 12 times 26 is 312 keys. |
| Note title: why a must have no common factor | Why a must have no common factor with 26 |
| Note body: why a must have no common factor | Each letter must map to one letter and the map must be reversible. When a shares a factor with 26, two letters land on the same letter, and the one-to-one map is lost. |
| Key field label | a (multiplier) and b (shift) |
| Helper line | a must have no common factor with 26. Valid values are 1, 3, 5, 7, 9, 11, 15, 17, 19, 21, 23 and 25. |
| Key error, a not valid | a = {a} is not valid. a must have no common factor with 26. The picture shows what goes wrong, and no ciphertext is made with this key. |
| Key error, a out of range | Enter a whole number from 0 to 25. |
| Key valid, a | Valid: a has no common factor with 26. |
| Output, invalid key | No output: a = {a} is not valid. The picture shows the mapping, but no ciphertext is made with this key. |
| Collision tag | {n} letters map here |
| Collision text, in the picture caption | {x} and {y} both become {z}. A letter cannot be decrypted from a ciphertext letter that two plaintext letters share. |
| Mapping as text title | Mapping as text |
| Mapping as text line | {X} goes to {Y}. |
| Explanation template (letter step) | {P} is plaintext letter {p}. Multiply by a = {a} and add b = {b}: ({a} x {p} + {b}) mod 26 = {c}, which is {C}. |
| Explanation template (passed through) | {char} is not a letter from A to Z. It passes through unchanged, and the key does not change. |
| Note title: why a must have no common factor (collapsible on the overview) | Why a must have no common factor with 26 |
| Leak heading | What it leaks |
| Leak summary | Affine keeps the shape of the letter frequencies, so it leaks what a shift leaks. Its mapping relabels the alphabet and does not add a new one. |
| Leak limits | The frequency shape shows a monoalphabetic cipher. It does not show the key, and a flat frequency would not prove the cipher strong. Digram shapes leak as well: see the lab. |
| Solve heading | Solve from two known letter pairs |
| Solve body | If you know two plaintext letters and the cipher letters they became, the two pairs give two equations. Solve them for a and b. If the difference of the two plaintext letters has no common factor with 26, the equations have exactly one solution. |
| Solve field labels | Plaintext letter 1, Ciphertext letter 1, Plaintext letter 2, Ciphertext letter 2 |
| Solve incomplete | Enter all four letters to solve the pairs. |
| Solve, one key | One key fits both pairs: a = {a}, b = {b}. |
| Solve, several keys | {n} keys fit both pairs. Add a third letter pair to choose between them. |
| Solve, no key | No valid key fits both pairs. Check the four letters. |
| Solve, rejected | {n} other solutions use a with a common factor with 26, so they are not keys. |
| Solve, same plaintext letter, same cipher letter | These two pairs say the same thing, so they give no information. Choose a second plaintext letter. |
| Solve, same plaintext letter, different cipher letters | One plaintext letter cannot become two ciphertext letters. Check the pairs. |
| Solve, use key | Use this key |
| Solve, factor note | If the difference shares a factor with 26, the equations have no solution or several. Only solutions with a valid a are keys, so no key, one key or several can remain. |
| Try-keys heading | Try all 312 keys |
| Try-keys body | The page tries every valid key, decrypts the break text with each one and ranks the results. The run is in the background, so the page stays responsive. |
| Progress (keys) | Trying keys: {n} of 312 |
| Attack done | Finished. 312 keys were tried. |
| Attack partial | Partial. Cancelled after {n} of 312 keys. |
| Score explanation | Average natural log probability of each letter pair in the decrypted text. Higher (closer to 0) reads more like English. Scores compare keys for the same text only. |
| Reliability (affine) | Not measured. The affine rate for the bigram ranking appears here when the build stores it, with the same wording and bands as Caesar, using the word "keys" in place of "shifts". |
| Check this key, button | Check this key |
| Check this key, match | This is the practice key. Its a and b are {a} and {b}. The key is revealed. |
| Check this key, no match | This is not the practice key. Try another key, or run all 312 keys. |
| Give-up line (affine) | The practice key is a = {a}, b = {b}. It is shown only after the confirmation. |
| Atbash link (on the Atbash page) | Open the affine page with a = 25 and b = 25 |
| Break note (affine) | Brute force is practical here because there are 312 keys. Longer keys make the same method far more expensive. |

Pseudocode listing (affine, encrypt; decrypt uses the same ids with `unshift` and `inv-a`):

```
1  check a has no common factor with 26     check-a
2  for each character p of P:               loop
3    if p is not in A to Z:                 test
4      output p unchanged                   pass-output
5      continue                             pass-continue
6    c <- (a * p + b) mod 26                shift
7    output c as a letter                   emit
```

Pseudocode listing (affine, decrypt):

```
1  check a has no common factor with 26     check-a
2  inv-a <- the inverse of a mod 26         inv-a
3  for each character c of C:               loop
4    if c is not in A to Z:                 test
5      output c unchanged                   pass-output
6      continue                             pass-continue
7    p <- inv-a * (c - b) mod 26            unshift
8    output p as a letter                   emit
```

### Atbash

| Element | Copy |
|---------|------|
| Subtitle | Each letter is replaced by its mirror in the alphabet: A becomes Z, B becomes Y. |
| Summary (Overview) | Atbash reverses the alphabet: A becomes Z, B becomes Y, and so on. It has no key, so anyone who knows the method can read it. It is the affine cipher with a = 25 and b = 25. |
| Facts: key | None. The mapping is fixed. |
| Note title: why it has no key | Why it has no key |
| Note body: why it has no key | The mapping comes from the alphabet itself. A key would change the mapping, and Atbash has none, so there is nothing to search. |
| Picture caption | The mirror rule: A is paired with Z, B with Y, and so on. There is no key to change. |
| Key area | No key. The mapping is fixed. |
| Decryption note | Decryption is the same mirror. Applying it twice returns the letter, because 25 times 25 is 1 mod 26. |
| Explanation template (letter step) | {P} is plaintext letter {p}. Its mirror is 25 - {p} = {c}, which is {C}. |
| Explanation template (passed through) | {char} is not a letter from A to Z. It passes through unchanged. |
| Leak summary | Atbash keeps the shape of the letter frequencies, so it leaks what any substitution leaks. A reader who recognises the mirror can read the text without statistics. |
| Leak limits | The frequency shape shows a fixed substitution. It does not show a key, because there is none. A text that looks unfamiliar is not proof that a cipher is strong. |
| Break body | There is no key to find, so the break is recognition. Frequency analysis also works, as it does on any fixed substitution. |
| Attack row (recognition) | Recognise the mirror |

Pseudocode listing (Atbash, encrypt):

```
1  for each character p of P:               loop
2    if p is not in A to Z:                 test
3      output p unchanged                   pass-output
4      continue                             pass-continue
5    c <- 25 - p                            reflect
6    output c as a letter                   emit
```

Pseudocode listing (Atbash, decrypt; the same mirror, with the direction named in the step):

```
1  for each character c of C:               loop
2    if c is not in A to Z:                 test
3      output c unchanged                   pass-output
4      continue                             pass-continue
5    p <- 25 - c                            reflect
6    output p as a letter                   emit
```

### Simple substitution

| Element | Copy |
|---------|------|
| Subtitle | Each plaintext letter is replaced by one fixed cipher letter. The key is a rearrangement of the alphabet. |
| Summary (Overview) | A simple substitution cipher gives each plaintext letter one fixed cipher letter. The key is a rearrangement of the 26 letters. There are 26 factorial keys, about 4 x 10^26, which is about 2 to the power 88. The key size is not the weak point: letter and pair statistics reveal the mapping. |
| Facts: key | A rearrangement of A to Z, each letter once. 26 factorial, about 4 x 10^26 keys. |
| Note title: why key size does not protect it | Why key size does not protect it |
| Note body | A search does not need to try every key, because English text scores far higher than random letters. Common letters and common letter pairs give the mapping away. |
| Key field label | Cipher alphabet for A to Z |
| Helper line | The cipher letter for A, then B, and so on. Each letter once. |
| Key error, not a rearrangement | The key must use each letter once. {L} appears {n} times and {M} is missing. Showing results for the last valid key. |
| Key error, wrong length | The key needs 26 letters. This key has {n}. Showing results for the last valid key. |
| Key error, character | Use letters A to Z only. Remove "{char}". Showing results for the last valid key. |
| Banner, last valid key | Showing results for the last valid key: {key}. |
| Inverse key label | Inverse key (cipher letter to plaintext letter) |
| Mapping picture caption | Each plaintext letter in the top row joins its cipher letter in the bottom row. |
| Leak summary | Substitution keeps the frequency shape of English and keeps common pairs of letters. The charts show the letters, and the lab shows the pairs. |
| Leak limits | Letter frequencies do not show the key, and a flat chart would not prove the cipher strong. Pairs of letters leak as well, as the lab's digram heatmap shows. |
| Break heading | Break it by hand |
| Break body | Pick a guess for each ciphertext letter. Use the counts and the English order as hints. Locked guesses stay when you run the search. |
| Board columns | Ciphertext letter, Count, Share, English rank, Your guess, Lock |
| English rank line | Rank {r} in your text. English rank {e}: {E}. |
| Lock status | Locked (with the lock icon) |
| Lock toggle label | Lock guess for {L} |
| Lock shortcut (guess field) | Press Enter in this field to toggle the lock. The lock button in the row does the same. |
| Locked refusal | {L} is locked. Unlock it before changing the guess. |
| Guess tag | Guess |
| Locked tag | Locked |
| Board conflict | {g} is already the guess for {other}. Each plaintext letter can be the guess for one ciphertext letter. Clear that guess first. |
| Hint, your pairs | Most common pairs in your text, ignoring spaces: {pair} ({n} times), {pair} ({n} times), {pair} ({n} times). |
| Hint, English pairs | Most common pairs in English: TH, HE, IN, ER, AN, RE, ON, AT, EN and ND. |
| Check the board, button | Check the board |
| Check the board, result | {k} of {n} guessed letters match the practice key. The letters are not named. |
| Plaintext so far label | Plaintext so far |
| Search heading | Search for the key |
| Search body | The search tries swaps of two cipher letters and keeps each swap that makes the text read more like English. It starts from random keys, restarts when it stops improving, and keeps the best key. Your locked guesses stay fixed. |
| Restarts label | Restarts |
| Run button | Run search |
| Running button state | Running |
| Cancel button | Cancel search |
| Reliability (substitution, before run) | In our tests with {rowN} letters and {rowR} restarts, the search recovered the key in {P} of {T} texts. Band: {band}. Measured at {rowN} letters with {rowR} restarts. The length is the next shorter measured length when this text has {N} letters, and the restart count is the next lower measured count when {R} restarts were chosen. Not measured: no measured row exists at or below these values, so there is no rate to show. |
| Long text note (scoring cap) | The search scores the first 400 letters of your text. Your text has {n} letters. The key it finds is applied to all of them. |
| Scoring note | The score is the sum of log10 probabilities of each four-letter group in the decrypted text. Higher, meaning less negative, reads more like English. Scores compare keys for the same text only. |
| Progress | Restart {r} of {R}. Swaps tried: {n}. Best score so far: {s}. |
| Progress, not started | Starting the search. |
| Curve title | Score by swap |
| Curve axes | Swaps tried; Score (higher is closer to English) |
| Restart marker | Restart {r} |
| Curve table title | Show the curve as a table |
| Best text label | Best text so far |
| Best key label | Best key so far |
| Best so far tag | Best so far |
| Finished | Finished. {R} restarts, {n} swaps tried. |
| Ranked heading | Ranked restarts |
| Ranked columns | Rank, Restart, Key, Score, Preview |
| Score explanation (substitution) | Sum of log10 probabilities of each four-letter group in the decrypted text. Higher (less negative) reads more like English. Scores compare keys for the same text only. |
| Matched (substitution, encrypt only) | Matches the key you used |
| Check the top key, button | Check the top key |
| Check the top key, match | The top key is the practice key. The key is revealed. |
| Check the top key, no match | The top key is not the practice key. Its score is {s}. |
| Too-short heading | Your key and the search result |
| Too-short, wrong key scores higher | The search found a key that scores {s1}. Your key scores {s2}. The search found a key that scores higher than your key. The score prefers the wrong key for a text this short, so more restarts cannot fix this. Try a longer text. |
| Too-short, found the key used | The search found your key. |
| Too-short, different key, not higher | The search found a different key that scores {s1}. Your key scores {s2}. {k} of 26 letters match your key. |
| Replay heading | Replay the best restart |
| Replay body | Each step swaps two cipher letters in the key and shows the score before and after. Each accepted swap raises the score. |
| Replay counter | Swap {i} of {last} |
| Replay step text | Swap {x} and {y} in the key. The score rises from {s1} to {s2}. The text now reads: {preview}. |
| Replay start | Swap 0: the key from the start of this restart. Press Step forward or Space to begin. |
| Replay end | Done. The last swap of the best restart has been shown. |
| Empty state heading (search) | No search run yet |
| Empty state body (search) | Run the search to climb toward a key that scores well. The curve and the best key appear here while it runs. |
| Attack stopped | The search stopped: {reason}. Your input is unchanged. Run it again. |
| Partial, cancelled | Partial. Cancelled after {n} of {total} swaps tried. |
| Too-short example label | Too-short example, 40 letters |
| Too-short example source | Source: Pride and Prejudice, Project Gutenberg eBook 1342, one sentence from Chapter 56, public domain in the United States. Choosing it loads the sentence and its key into the input and switches the break to Ciphertext from the input. |
| Too-short example, the sentence | Has he, has my nephew, made you an offer of marriage? |
| Attack map note (no brute force) | Brute force over every key is not listed. 26 factorial keys is not feasible, and no feasibility word describes that case, so the search above is the practical method. |

Pseudocode listing (substitution, encrypt):

```
1  for each character p of P:               loop
2    if p is not in A to Z:                 test
3      output p unchanged                   pass-output
4      continue                             pass-continue
5    c <- key[p]                            lookup
6    output c as a letter                   emit
```

Pseudocode listing (substitution, decrypt, with the inverse key built first):

```
1  inv <- for each cipher letter c, the plaintext letter p with key[p] = c    inv-key
2  for each character c of C:               loop
3    if c is not in A to Z:                 test
4      output c unchanged                   pass-output
5      continue                             pass-continue
6    p <- inv[c]                            unshift
7    output p as a letter                   emit
```

Pseudocode listing (search, shown in the search view):

```
1  key <- a random rearrangement, with locked guesses fixed   start
2  score <- score of the decryption with key                   score
3  for each restart r:                                         restart
4    repeat for a fixed number of swaps:                       loop
5      swap two unlocked cipher letters in key                 swap
6      rescore the decrypted text (first 400 letters)          rescore
7      if the score rose, keep the swap                        accept
8      otherwise undo the swap                                 undo
9    record the restart's key and score                        record
10 rank the restarts; the best key is the top rank              rank
```

### Text analysis lab

| Element | Copy |
|---------|------|
| Title | Text analysis lab |
| Lead | Paste any text to see its letter statistics, digram counts, and the measures used in cipher analysis. Nothing you paste leaves this browser. |
| Input label | Text to analyse |
| Input label, from a page | Ciphertext from the {page} page |
| Count line | {n} characters. Letters analysed: {m}. Only A to Z are counted, in either case. |
| Over limit | This text has {n} characters. The lab analyses the first 4,000 characters, so the figures below use only those. Paste a shorter part to analyse the rest. |
| Example, default | Vigenère ciphertext, analysis example (default) |
| Example, plain | Plain English, the same passage |
| Example source, ciphertext | Source: the same passage as the Vigenère analysis example, encrypted with the key CIPHER. Pride and Prejudice, Project Gutenberg eBook 1342, opening passage, public domain in the United States. |
| Example source, plain | Source: Pride and Prejudice, Project Gutenberg eBook 1342, opening passage. Public domain in the United States. |
| Empty state heading | Nothing to analyse yet |
| Empty state body | Paste text above. Letters A to Z are counted, in either case. Spaces, digits, punctuation and accented letters are not counted. |
| Empty state, sections | Paste text to see this measure. |
| Carried text missing | The text from the {page} page is not in this tab. It was kept only in that page's history entry. Open it again from the page, or paste text. The lab shows the example. |
| Letters heading | Letter frequencies |
| Letters caption | Bars show the share of each letter in your text. The dashed line shows standard English letter frequencies. |
| Values toggle | Show the values, and Hide the values while they are open |
| Digram heading | Digram heatmap |
| Digram caption | Rows are the first letter of a pair, columns the second. Cells that stand out more from the background are more common. Spaces and punctuation are removed first, so a pair can span a word break. |
| Digram cell name | {P} then {Q}: {n} times, {pct} percent of {total} pairs. |
| Digram readout, idle | Move over a cell, or focus it with the arrow keys, to see its count. |
| Digram readout | {P}{Q}: {n} times, {pct} percent of {total} pairs. |
| Heatmap scroll cue | Scroll to see all letters. |
| Heatmap table toggle | Show all counts as a table |
| Pairs heading | Most common digrams and trigrams |
| Pairs columns | Rank, Pair, Count, Share (digrams); Rank, Trigram, Count, Share (trigrams) |
| Pairs caption | Counts overlap: in THE, the pairs TH and HE both count. Counts ignore spaces and punctuation, so a pair can join two words. |
| Pairs empty | Not enough letters for pairs yet. |
| IoC and entropy heading | Index of coincidence and entropy |
| IoC line | Index of coincidence: {x}. English 0.0667, a reference value used on every page. Two English books measure {m1} and {m2}. Random 0.0385. |
| Entropy line | Entropy of the letter frequencies: {h} bits per letter. English about 4.18 bits, measured on two English books (4.176 and 4.182). Random 4.700 bits, the maximum for 26 letters. |
| IoC and entropy caption | The index of coincidence is the chance that two letters picked at random are the same letter. Entropy counts the spread of single letters, so it ignores order. |
| IoC and entropy limits | These measures describe letter counts. A high index can come from a long text, a repeated phrase or a plain English passage. Neither measure says which cipher made the text. |
| Repeats heading | Repeated sequences |
| Repeats caption | A repeated sequence of 3 or more letters is a clue to a repeating key. Its distances are often multiples of the key length. Some repeats are chance, so the distances are evidence, not a result. |
| Repeats empty | No repeats found. Repeated sequences of 3 or more letters are needed. Try a longer text. |
| Autocorrelation heading | Autocorrelation |
| Autocorrelation caption | For each distance k from 1 to 20, the bar shows how often a letter matches the letter k places later. A repeating key of length m makes the bars rise at multiples of m. |
| Autocorrelation references | Dashed line: English, measured on Moby-Dick at each distance. Dotted line: random, 0.0385 at every distance. |
| Autocorrelation English not stored | English reference not yet stored. |
| Autocorrelation axis | Distance k (letters) |
| Autocorrelation summary (computed) | The largest match rate is at distance {k}, {pct} percent. |
| Key length heading | Index of coincidence by key length |
| Key length caption | Multiples of the true key length score as high as the length itself, so the suggested length is the shortest one near the top, not the highest bar. |
| Key length empty | Nothing to analyse yet. |
| Key length, Suggested label | Suggested |
| Key length, Top label | Top |
| Key length, Multiple label | Multiple of top |
| Key length, too few letters | Not enough letters |
| Lab section links | Letters, Digrams, Common pairs, Index and entropy, Repeats, Autocorrelation, Key length |

### Attack index

| Element | Copy |
|---------|------|
| Title | Attacks |
| Lead | One entry for each attack technique, with every page that uses it. The index is built from the attack maps of the pages that exist. More entries appear as pages are added. |
| Summary | {n} techniques on {m} pages. More appear as pages are added. |
| Cause filter label | Cause |
| Cause options | All causes, Algorithm, Parameters, Misuse, Implementation |
| Feasibility filter label | Feasibility |
| Feasibility options | All, Practical, Toy parameters only, Misuse only |
| Empty filter heading | No attacks match these filters |
| Empty filter body | Clear a filter to see more attacks. |
| Clear filters | Clear filters |
| Affected row | {algorithm}: {cause}. {feasibility}. {demo}. |
| No practical attack heading | No practical attack known |
| No practical attack body | These attacks are listed here, separately, so the index never suggests a break where none is known. Full AES is not broken: no practical attack on the full cipher is known. |
| Footer | Built from the attack maps of the pages that exist. Each row records its cause and feasibility separately. |

### Shared words used on the new pages

| Element | Copy |
|---------|------|
| Demo legend (attack maps, updated) | Demo legend: Live, above or below means the page runs it on the current input, and the word gives where it sits. Text only means the page explains the attack. Simulated means the page runs a model, not a measurement. |
| Cause words | Algorithm, Parameters, Misuse, Implementation, None known (as Phase 2) |
| Feasibility words | Practical, Toy parameters only, Misuse only, No practical attack known (as Phase 1 and Phase 2) |
| Reliability bands | Usually works, Marginal, Often fails, Not measured (words, never colour alone; C63) |
| Empty attack state (Caesar, affine, substitution) | No attack run yet. Run the attack to rank candidate keys for this text. Results appear here. |
| Attack cancelled by input change | Input changed, so the attack was cancelled. Run it again on the new text. |
| Worker unavailable | This browser cannot run the attack in the background. The visuals still work. |

---

## UI Considerations

Applicable state considerations resolved: 47 covered, 3 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Caesar ranking before it is pressed (list-collection) | ✅ covered | "No ranking yet" copy and the hidden-until-ranked line |
| empty | Caesar practice key before the ranking, and affine and substitution practice key before a match or the give-up control (static-content) | ✅ covered | The key is absent from the rendered page and its accessible names until the disclosure rule allows it. The key is hidden in the interface, not kept secret: the example data ships with the site |
| empty | Affine solve before four letters (form) | ✅ covered | "Enter all four letters" copy; no result shown |
| empty | Substitution search before run (interactive-control) | ✅ covered | "No search run yet" copy; the curve and best key are absent until the run starts |
| empty | Lab with no text (form, all sections) | ✅ covered | "Nothing to analyse yet" heading, empty section copy |
| empty | Lab repeats (list-collection) | ✅ covered | "No repeats found" copy |
| empty | Lab digrams and trigrams under 2 or 3 letters (list-collection) | ✅ covered | "Not enough letters for pairs yet" |
| empty | Attack index with every filter off (list-collection) | ✅ covered | "No attacks match these filters" with Clear filters |
| empty | Attack index "No practical attack known" list (list-collection) | ✅ covered | The heading and body always show, even with no rows, so the list is never silently removed |
| loading | Algorithm page chunks (static-content) | ✅ covered | "Loading this page" text, as Phase 1 |
| loading | Lab and attack index (static-content) | ✅ covered | Pre-rendered; the lab's example is computed synchronously on load. Measured in the build; move to the worker if it takes over 100ms (Open Items) |
| loading | Substitution search after Run (interactive-control) | ✅ covered | "Starting the search." and a 0 percent bar; Run shows its busy state |
| loading | Quadgram table on first search (static-content) | ✅ covered | The worker fetches the 63 KB table once; the search shows "Starting the search." until it arrives |
| loading | Attack worker preload (D-22 carried) | 🧪 backstop | Browser test checks that the worker is created before Run is pressed on the new pages |
| error | Caesar key (none: the Slider cannot give an invalid value) | ✅ covered | No error state. The Slider range makes invalid input impossible |
| error | Affine a outside 0 to 25 (form) | ✅ covered | "Enter a whole number from 0 to 25." Nothing is clamped |
| error | Affine a with a common factor with 26 (form) | ✅ covered | Invalid message, the picture shows the collisions, no output, no banner that hides the invalid key (C30) |
| error | Affine two-pair solve, conflicting letters (form) | ✅ covered | The two conflict messages (same plaintext with different cipher letters; the same pair twice) |
| error | Substitution key not a rearrangement (form) | ✅ covered | Error names the repeated and missing letters; last valid key and banner (Phase 1 rule) |
| error | Hand board conflict (form) | ✅ covered | The conflict message names the other guess; the board never swaps by itself |
| error | Hand board locked field edit (form) | ✅ covered | The refusal reads "{L} is locked. Unlock it before changing the guess." The row's lock toggle unlocks it |
| error | Substitution search stopped (interactive-control) | ✅ covered | "The search stopped: {reason}. Your input is unchanged." |
| error | Lab over the 4,000 character limit (form) | ✅ covered | The over-limit message names the characters and the limit; the first 4,000 are analysed and named |
| error | Worker unavailable on the new pages (interactive-control) | 🧪 backstop | Browser test with Worker support removed; the fallback copy shows and the visuals keep working |
| error | Carried text missing in a new tab (static-content) | ✅ covered | The carried-text message and the example |
| populated | Caesar tape and wheel (static-content) | ✅ covered | Working example (encrypt, shift 3, H becomes K) fills the tape and the wheel |
| populated | Mapping picture (static-content) | ✅ covered | Valid default key a = 5, b = 8 draws 26 lines, one per cipher letter |
| populated | Attack index with pages from Phases 1 to 3 (list-collection) | ✅ covered | Vigenère and AES rows plus the new pages; the count line is computed |
| partial | Search after cancel (list-collection) | ✅ covered | "Partial. Cancelled after {n} of {total} swaps tried." with the ranked restarts so far |
| partial | Two-pair solve with one or several keys (list-collection) | ✅ covered | One, several and none copy each have a line |
| partial | Hand board with some guesses (list-collection) | ✅ covered | Guessed letters in intermediate role with a Guess tag; unknown letters as a middle dot |
| overflow | Mapping picture on phone (static-content) | ✅ covered | Vertical layout, no horizontal scroll |
| overflow | Affine picture on desktop at 1024px (static-content) | ✅ covered | 520px of cells in a column of about 528px; no overflow |
| overflow | Heatmap at 20px cells with a 4px gap (24px pitch) on phone (static-content) | ✅ covered | The box scrolls inside its own border with the scroll cue, the page does not scroll |
| overflow | Hand board on tablet (list-collection) | ✅ covered | Horizontal scroll inside the table container, header row kept at the top of the container |
| overflow | Attack index with many affected algorithms (list-collection) | ✅ covered | Rows stack on phone; each row is at least 44px |
| overflow | Long key text (key of 26 letters, form) | ✅ covered | The field is 26 letters in mono; the preview cuts at 32 letters in the ranking |
| overflow | Replay best text (static-content) | ✅ covered | Text in a box of 4 lines with scroll inside the box |
| zero-one-many | Attack index entry with one algorithm (list-collection) | ✅ covered | One row, its line reads "1 algorithm" in the summary |
| zero-one-many | Lab letters with one letter typed (static-content) | ✅ covered | One bar is non-zero; the other 25 bars are zero with their outlines |
| zero-one-many | Ranked restarts with fewer than 10 restarts (list-collection) | ✅ covered | The table shows the restarts that ran; the gap line appears only with two rows |
| long-text | Plaintext without spaces, lab (static-content) | ✅ covered | Letters count as one stream; the textarea wraps |
| long-text | Caesar ranking preview (list-collection) | ✅ covered | Preview cut at 32 letters, mono, no wrap |
| long-text | Search on text longer than 400 letters (static-content) | ✅ covered | The scoring cap copy names the count, and the key applies to the whole text |
| long-text | Affine picture at 320px (static-content) | 🧪 backstop | Vertical layout checked by a visual test at 320px width |
| error | Quadgram table cannot be loaded (interactive-control) | ✅ covered | The search does not start with missing data. It shows "The search stopped: {reason}. Your input is unchanged." and Run can be pressed again |
| partial | Affine 312-key search cancelled or stopped (interactive-control, list-collection) | ✅ covered | The shared attack runner states apply: partial ranking after cancel, reason after a stop |
| empty | Replay when the best restart accepted no swaps (interactive-control) | ✅ covered | "The best restart accepted no swaps, so there is nothing to replay." The transport is absent |
| overflow | Header links at 320px (nav) | ✅ covered | The links sit in their own row, which scrolls away. No horizontal page scroll |
| long-text | Affine and substitution practice text in the results (list-collection) | ✅ covered | Previews cut at 32 letters, as in the Caesar ranking |

<!-- Status vocabulary (locked by probe-core projectTruths):
     ✅ covered   → a plain truth string lifted into must_haves.truths
     🧪 backstop  → a flat scalar { statement, verification: backstop }; at verify time, no explicit
                    evidence → insufficient_spec → human_needed (never a silent pass, #1154)
     ⚠ unresolved → an explicit planner assumption (surfaced, never silently dropped) -->

---

## Choices Made by the Researcher

Each row is a discretion item from 03-CONTEXT.md, or a choice this contract makes where the locked decisions leave room. Each has a one-line reason. Choices marked "replaced" were changed in revision round 1 by the user answers or the orchestrator decisions in Decision Sources.

| ID | Choice | Alternative | Reason |
|----|--------|-------------|--------|
| C20 | Attack index at `/attacks`. The lab stays at `/lab` (locked by D-16) | Other names | Short, and it matches the `/ciphers/<slug>` pattern |
| C21 | Each attack-map row gets a `technique` object with a stable id and a name. The index groups rows by id and takes the name from the first page in catalogue order | Matching by row name or by hand-kept list | D-13 forbids a hand-kept list. Row ids are page-local and cannot match across pages |
| C22 | Public anchors follow one rule: `attack-<rowId>` on every attack-map row, `demo-<rowId>` on each live demo container only. Row ids are unique per page and listed in Anchors (replaced in revision round 1) | Anchors by page section only, or a demo anchor name that differs from the row id | One rule lets the checker and the index resolve every link the same way. The anchors are permanent, so the list is fixed here |
| C23 | Header: row 1 is 56px and sticky on every size. On phone the links are a second row that is not sticky and scrolls away (user answer, replaces the 100px sticky header) | A sticky second row | The user chose the scrolling row. Only the 56px header is fixed, so the section navigation offsets do not change |
| C24 | Home links beside the Open Vigenère button, as plain text links | A second filled button | Vigenère stays the only filled button (Phase 1) |
| C25 | Caesar opens in Encrypt with the working example (shift 3, H becomes K). The break uses a practice ciphertext whose shift is hidden until the ranking is pressed (replaced in revision round 1, orchestrator decision A) | Decrypt at shift 0 (the earlier choice), or the answer shown in Encrypt | Encrypt shows the cipher working with its own key, and the break is separate, so the answer is not on the page before the learner's break |
| C26 | The Caesar ranking runs on the page thread | Worker | 26 scores are a fixed, tiny computation. Measured in the build, and moved to the worker if over 100ms |
| C27 | The break slider is separate from the wheel, named "Decryption shift", and starts at 0 | One shared control | The break must be the learner's own work, not a copy of the key |
| C28 | "Your pick" is the break slider's value at the moment the ranking is pressed | The wheel's value | D-02 says the learner's own pick, which is the break work |
| C29 | Caesar ranks by chi-squared (lower is better, locked by D-02). Affine ranks by the bigram average log-probability and substitution by the quadgram sum (higher is better) | One score everywhere | Caesar's chi-squared is locked. Affine and substitution rank with the measured n-gram scores |
| C30 | An invalid affine multiplier is shown and produces no output. The Phase 1 last-valid-key rule does not apply | Switch to the last valid key | D-04 says never silently corrected. This is a deliberate exception to Phase 1 |
| C31 | Affine a and b are NumberFields with range 0 to 25. Out-of-range values show an error and are not clamped | Clamping | No silent correction |
| C32 | The two-pair solve lists every valid key that fits both pairs and counts the rejected a values with a common factor with 26 | Showing only the first answer | The factor trap. A difference that shares a factor with 26 gives zero or several solutions |
| C33 | Affine brute force ranks with the bigram score. Its reliability rate is "Not measured" until the build stores a bigram measurement. The research affine rates are chi-squared and are not used for copy | Chi-squared, as Caesar | Keeps the scoring the page uses. Switching affine to chi-squared would let the research figures ship and is a choice the user may want to make |
| C34 | The Atbash mapping lines are intermediate grey, not key amber | Amber | Atbash has no key, so its lines are the fixed rule |
| C35 | The Atbash to affine link is a share-format address with a = 25 and b = 25 (Phase 2 D-17) | A new link mechanism | No new mechanism. The affine page reads it like any share link |
| C36 | The substitution key is a 26-letter cipher alphabet, checked as a rearrangement. An invalid key keeps the last valid key with a banner | Other key notations | Matches the mapping picture: plaintext row above, cipher row below |
| C37 | Hints: cipher letters ranked by count against the English order, and the most common cipher pairs beside common English pairs. Hints never fill the board | Automatic hints | Learners act before the answer. Hints are evidence, not a solution |
| C38 | A plaintext letter may be the guess for one ciphertext letter. A repeat is refused, not swapped | Swapping guesses | No silent correction |
| C39 | The hand board has 26 guess fields and 26 lock toggles (revision round 2). Each field and each toggle is its own tab stop, so the board has 52 tab stops, and each row's lock is reached by Tab from its guess field | One roving grid, or a single lock mode that is keyboard-only, or toggles out of the tab order | A grid's arrow keys would conflict with typing in each field. Toggles out of the tab order would need a separately documented and announced keyboard route, which this design does not add. 52 stops is the cost, and it buys one labelled control per action for pointer, touch, keyboard and screen reader |
| C40 | Search scoring uses quadgrams (replaced in revision round 1, orchestrator decision B). The dense 8-bit table is 457 KB raw and 63 KB gzipped (research measurement), loaded by the worker when first needed. Trigrams are not shipped | Trigrams, or a pruned table | Quadgrams beat trigrams at 80 and 120 letters. The pruned table saves 12 KB gzipped and costs 2 to 6 points at 120 and 200 letters |
| C41 | Restarts default to 20, range 1 to 60 (the range now includes the measured 60) | Range 1 to 50 | The default stays 20 because 20 restart drops stay readable on the score curve. Learners can raise it to 60, which the research measured higher at 80, 120 and 200 letters (30.0 against 14.0 percent at 80 letters). The range reaches 60 so the measured row is reachable |
| C42 | The score curve keeps at most 500 points, decimated evenly on the page | Full history | D-41 and the bounded progress snapshot rule |
| C43 | The replay of the best restart uses the Phase 1 transport and steps accepted swaps. Every accepted swap raises the score | A new player | D-09 asks for one accepted swap at a time. The search only keeps improvements, so the copy says rises |
| C44 | The too-short substitution example is the 40-letter sentence "Has he, has my nephew, made you an offer of marriage?" (Pride and Prejudice, Chapter 56), with the key JHNLKARBDTVOWXYFSEGCUMIPQZ. Replaced during wave 9: the first choice, a 42-letter sentence with seed 7000, did not give a higher-scoring wrong key in the built search, and gave one in 167 of 300 seeds. The new sentence gave one in 300 of 300 seeds at 20 restarts and 100 of 100 at 60, and the search never found the true key. The page therefore uses an ordinary run with no special seed. A test runs many seeds and asserts a higher-scoring wrong key in each | A sentence that needs a chosen seed | The lesson must not depend on a lucky seed |
| C45 | The lab opens with the Vigenère analysis ciphertext (300 letters, key CIPHER). The plain passage is the second example | Plain English first | The leak charts show something on load |
| C46 | The lab analyses up to 4,000 characters (the existing limit) and names the cut when text is longer | Silent truncation | The constant exists, and no silent cut is allowed |
| C47 | Lab bars are intermediate grey, because the lab does not know the role of its text. A carried ciphertext is labelled as ciphertext in the input label only | Ciphertext magenta for the bars | Roles follow the data, and the lab's text may be plaintext or ciphertext |
| C48 | The heatmap uses a neutral text ramp from `surface-1` to `text-2` on a square-root scale, with a 1px `ctrl` outline on every cell (replaced in revision round 1) | An ink ramp, or a hue ramp | Ink is the accent and cannot be a data role. A hue would collide with the five data roles |
| C49 | The heatmap cells are 20px squares with a 4px gap, so the pitch is 24px at every width and each cell element is 24px (the pointer target). The focus ring sits in the gap on the page background (replaced in revision round 1) | 24px cells with an outside ring, or a page-background halo | Keeps the 24px target pitch and gives the focus ring a clear background, with no overlap on the next cell |
| C50 | "Open in the lab" passes the text in router navigation state, not in the URL. Reload in the same tab keeps it, a new tab or shared address does not (decision D) | The fragment or the query string | The text never reaches the address bar, a shared link or the query string |
| C51 | The lab's section links reuse the Phase 1 section navigation with seven entries and no fragment writing | A new tab component | D-16 asks for sticky section links, not tabs. The component exists |
| C52 | The feasibility filter applies to the main list. The "No practical attack known" list always shows and only the cause filter applies to it | Filtering the separate list too | D-15 requires that list to stay visible |
| C53 | Each affected algorithm line in the index shows its own cause and feasibility | One value per entry | A technique can have different causes on different pages |
| C54 | The substitution attack map has no brute-force row, and a note explains why | A "not feasible" feasibility value | No feasibility word fits 26 factorial keys, and adding one is a new shared value |
| C55 | RankedTable gains `scoreNote`, `direction`, `limit`, `sourceColumn` and `practiceKeyRow` props | A new table component | Reuse keeps the Phase 1 table pattern |
| C56 | For affine and substitution, the reliability note appears above the Run button. For Caesar, it sits under the ranking, after the ranking is pressed | Note always below results | D-10 requires the expected rate before a search run. Caesar's reveal is not a run |
| C57 | The Caesar "most common letter is E" line appears only after the ranking is pressed, with no number | Before the ranking | The guess is the trap the break teaches against. The line says it fails on short texts |
| C58 | Substitution "How it breaks" order: break source, attack map, hand board, search | Search first | D-06 puts the hand board before the search |
| C59 | The affine picture is vertical on phone | Two rows of 13 letters | Two rows would make the lines cross unreadably at 288px |
| C60 | Pseudocode ids follow the Phase 1 pattern: the step ids are short names such as init-k, loop, test, shift, emit | Line numbers as ids | Ids stay stable when lines move |
| C61 | Copy link on all four new cipher pages (Caesar, Atbash, affine, substitution), following Phase 2 rules D-17, D-18 and D-28. Not on the lab or the attack index (user answer, replaces the earlier "no Copy link" choice) | No Copy link on the new pages | The user chose it. Payload fields are in Copy link on the new pages |
| C62 | Each break section has a practice ciphertext from stored example data. Its key is never in a link, and the interface hides it until the page's disclosure rule allows it (Caesar: the ranking; affine and substitution: a matching check or the give-up control). The key is hidden in the interface, not kept secret in the code. A labelled break source control switches to the learner's own ciphertext (decision A) | The learner's text only, or a shared hidden key | The learner's own text may be plaintext they know, so the practice text gives a real break with a known answer |
| C63 | Reliability bands use one rule on every page: Usually works (90 percent or more), Marginal (50 to 89 percent), Often fails (under 50 percent) | Band words per page | One rule keeps the words comparable. The thresholds are design choices |
| C64 | Each hand board row has a labelled Toggle button, "Lock guess for {L}", with pressed state, the lock icon and the word "Locked". It works by pointer, touch, keyboard and screen reader and is visible. Enter in a guess field with a letter present is a shortcut that does the same as that row's toggle (revision round 2, replaces the Enter-only lock) | Enter-only locking (the earlier choice), which left pointer, touch and screen reader users without a visible control | The lock must be a visible, operable control for every input method. Enter stays as an added shortcut, not the only route |
| C65 | Break direction: the bars move with the decryption shift. A higher decryption shift moves the bars left, with "Increase decryption shift" moving them left. The value text states the direction in words | Slider labelled "Slide", with unstated direction | The earlier labels did not say which way the bars move or which shift they represent |
| C66 | Autocorrelation bars use one colour, the intermediate grey. The English reference is a per-distance line from measured data, and the random reference is flat at 0.0385 (dotted) | Two bar colours, or a flat English line at 0.067 | Ink is the accent. The English autocorrelation is not flat (research Q7: lag 1 is about 0.033), so a flat line would mislead |
| C67 | The search scores at most the first 400 letters and applies the found key to the whole text. A note says so when the text is longer (decision E) | Scoring the whole text | Bounds the per-run cost and matches the measured lengths. The page input limit makes the note a guard for now |
| C68 | The English index of coincidence keeps the app constant 0.0667, labelled as a reference value on every page (decision F) | A different reference value | The constant is already in use, so all pages agree. Measured corpora (0.0653 and 0.0654) are in the research only |
| C69 | Reference lines and restart markers use `text-2`, not ink (accent reservation) | Ink dashed lines | Ink is reserved for the accent list |
| C70 | The lab clears with "Clear the text", behind a confirmation dialog when the box holds text (the Phase 1 replace pattern). Clearing returns to the empty state | A bare Clear button | Clearing removes the learner's text, so it needs the same confirmation as a replace |
| C71 | Affine mapping picture cells are 20px, so 26 cells are 520px and fit the 528px visual column at 1024px | 24px cells (624px, which does not fit) | The earlier 624px width overflowed. This keeps the picture on one row at every desktop and tablet width |
| C72 | One icon is added to the Icon map: `lock`, for locked guesses | No icon, or text only | The lock state needs a non-colour form, and the svg-400 file is installed |
| C73 | Practice ciphertext lengths: Caesar at least 200 letters, affine at least 200 letters, substitution exactly 400 letters | Shorter practice texts | The measured rates are at 200 and 400 letters, so the practice text is in the measured range |
| C74 | The substitution hand board's check reports a count of matching guesses and names no letter | Naming the matching letters | Naming letters would reveal the key one letter at a time |

---

## Open Questions for the User

None. The phone header, the Copy link on the new pages, the practice ciphertext, the quadgram scoring, the too-short example, the lab hand-off, the search cap and the reference value were settled in revision round 1. Any new question found during build goes here with a default.

---

## Accessibility Requirements

Phase 1 and Phase 2 requirements apply (QUAL-01 to QUAL-04, checked by automated tests where possible). Phase 3 additions:

- **Grids and grid-like views:** the heatmap is one tab stop with arrow movement (roving index), Home and End for the row ends, Ctrl+Home and Ctrl+End for the corners. Each cell has a name with its pair, count and share. The hand board is a set of 26 form fields and 26 lock toggles (C39, C64). Each field is labelled "Your guess for {L}", with the ciphertext letter in the row header. Each toggle is labelled "Lock guess for {L}" and exposes its pressed state. A locked field says it is locked in its description.
- **Mapping pictures:** each picture has the "Mapping as text" list, always in the DOM, so the mapping is read without seeing the lines. Collisions are named in the text and by the tag, never by colour alone.
- **Wheel:** the wheel is aria-hidden. The Slider carries the name "Shift" and the value text, so a screen reader hears "Shift 3 (D). H becomes K."
- **Break slider:** the decryption shift Slider carries its value text in words, including the direction, so a screen reader hears "Decrypting with shift 3. Each ciphertext letter moves back 3 places."
- **Charts:** every chart has a text alternative. The letter bars have the Collapsible values table and a visually hidden summary. The score curve has the Collapsible table with the restart points and the best score. The autocorrelation chart has the values table with the English value at each distance. The IoC by key length has its values table (Phase 1). The IoC and entropy scale has the text values as its primary reading.
- **Search progress:** the progress bar follows the Phase 1 runner (4px bar, aria-label "Attack progress"). Progress ticks are not announced. Start, finish, cancel and failure are announced politely, as the runner does.
- **Replay:** the replay step text is announced politely after each manual step and not during playback (Phase 1 rule).
- **Hand board:** each guess field is labelled. A conflict or a locked refusal is announced politely after 300ms of no typing, like the other input messages.
- **Attack index:** the filters are Toggle Groups with labels. Each entry name is a heading, so the page can be navigated by heading.
- **Targets:** every interactive target is at least 24px, and 44px on phone (WCAG 2.5.8). Heatmap cells are 24px elements on every width (20px visible squares with a 4px gap), so the pointer target is 24px, which meets WCAG 2.5.8 without relying on the spacing exception. Slider step buttons, guess fields and the header links are at least 44px on phone.
- **Dragging:** the Caesar Slider keeps its step buttons and keyboard control (WCAG 2.5.7). The affine and substitution NumberFields keep their steppers.
- **Focus:** the focus ring is the Phase 1 ring (2px accent). On the heatmap it sits in the page-background gap, so it never sits on a data colour. Focus is never hidden behind the sticky header or the section navigation (scroll padding, unchanged).
- **Anchors:** a fragment that names an attack row or a demo scrolls to it after hydration and sets the section active. The element id is the public anchor, so renaming it breaks links (C22).
- **Reduced motion:** Motion table. All functionality identical.
- **Language:** `en`. Letters are announced as letters, pairs as their two letters (for example "T then H"), and percentages as "percent".
- **Screen reader pass (Phase 2 Open Item 2, extended):** the heatmap and the hand board get the screen reader pass before Phase 3 closes.

---

## Keyboard Map

Phase 1 map applies to the player. The new pages add these rows, shown in the existing keyboard dialog, which is passed rows per page.

| Key | Action |
|-----|--------|
| Left arrow, Right arrow (wheel Slider focused) | Shift down or up by 1 (Caesar key) |
| Up arrow, Down arrow (wheel Slider focused) | Shift up or down by 1 (Caesar key) |
| Home, End (wheel Slider focused) | Shift 0 or shift 25 |
| Page Up, Page Down (wheel Slider focused) | Shift up or down by 5 |
| Left arrow, Right arrow (decryption Slider focused) | Decryption shift down or up by 1 (bars move right or left) |
| Arrow keys (heatmap focused) | Move to the neighbouring cell, without wrapping |
| Home, End (heatmap focused) | First or last cell of the row |
| Ctrl + Home, Ctrl + End (heatmap focused) | First or last cell of the grid |
| Space or Enter (heatmap focused) | No action (the readout is always shown) |
| Tab, Shift+Tab (hand board) | Move between guess fields and lock toggles, in row order (C39) |
| Space or Enter (lock toggle focused) | Lock or unlock that row's guess (C64) |
| Enter (guess field focused, letter present) | Shortcut: lock or unlock that row's guess, the same as its lock toggle (C64) |
| Backspace, Delete (guess field focused, not locked) | Clear the guess |
| Escape (search running, focus in the run area) | Cancel the search (Phase 1 runner rule) |

Rule: a focused control keeps its own keys (Phase 1). The Sliders, the NumberFields, the heatmap and the guess fields keep their keys, so the player shortcuts do not fire inside them.

---

## Motion

Phase 1 motion rules hold (200 to 300ms, only when data moves, reduced motion instant, no autoplay, no looping animation). Phase 3 durations:

| Element | Motion | Duration |
|---------|--------|----------|
| Caesar wheel rotation, one step | Rotation on a shift change | 200ms |
| Caesar wheel, scrub or reduced motion | Instant | 0ms |
| Overlay bars move with the decryption shift (break view) | Horizontal position, wrapping | 250ms (instant while the Slider is dragged or stepped quickly) |
| Mapping picture lines on a key change | Line end position | 200ms (instant while the NumberField is stepped quickly) |
| Score curve during a search | None (drawn at each progress tick, 10 to 20 times a second) | 0ms |
| Restart marker | None (appears with its tick) | 0ms |
| Heatmap cell colour on new text | None | 0ms |
| Heatmap focus ring | None | 0ms |
| Letter bars on new text | Height change on a new text | 250ms |
| Progress bar | None (width set directly) | 0ms |
| Replay current swap outline | Position change on a single step | 200ms |
| Attack index filters, entries | None | 0ms |
| Collapsible, Toggle, Select, Dialog | None | 0ms |

Scrubbing or stepping a number quickly disables data transitions for the duration, so the picture never lags behind the value. Reduced motion (`prefers-reduced-motion: reduce`): every duration is 0ms. Playback still advances at the chosen speed, because playback is user-controlled, and it can be paused at any time.

---

## Phase 1 and Phase 2 Carry-Overs and Regression Guards

| Guard | Source | Where Phase 3 repeats it |
|-------|--------|--------------------------|
| Clamp the index at render | Phase 1 CR-01 | Replay index, Caesar step index, lab sections |
| Any input, key, mode or break source change clears a finished or cancelled result | Phase 1 CR-02 | Ranking, search results, the two-pair solve, the affine run, the practice checks and the give-up control. Format or mode changes that keep the same text do not clear (Phase 2 rule) |
| Label partial results by the unit actually counted | Phase 1 WR-04 | "keys tried" (affine), "swaps tried" (search), "letters" (Caesar) |
| Focus follows the step in a grid | Phase 2 WR-12 | Heatmap focus follows the arrow keys |
| Ignore Ctrl, Alt and Meta chords in player keys | Phase 1 WR-13 | Heatmap and Slider keys |
| Disabled buttons give a reason | Phase 1 WR-14 | Run search, Run attack, Reveal (when the input is empty), Open in the lab (when empty), Copy link (too long) |
| Tests check the rendered link, not the data | Phase 1 WR-16 | Every attack-map anchor link and the affine link from Atbash |
| Show each example's source | Phase 1 WR-18 | Every example on the new pages, including the practice text's origin (no key) |
| Every example decrypts to its plaintext | Phase 1 WR-08 | Caesar, affine, Atbash and substitution working examples, and the practice texts |
| Choosing an example uses the same confirmation as Reset | Phase 1 WR-09 | Every example Select |
| Test each selector against the rendered DOM | Phase 2 WR-23 | Wheel Slider, decryption Slider, heatmap cell, hand board field |
| Section navigation test waits for the settled state | Phase 2 D-24 | The lab's sticky section navigation, with seven entries |
| Reliability wording names the length the table has | Phase 2 D-24 | Every reliability note on the new pages |
| Phone rule: no horizontal page scroll | Phase 1 QUAL-03 | Mapping picture, heatmap box, hand board table on tablet |
| Copy link rules | Phase 2 D-17, D-18, D-28 | The four new cipher pages |

Phase 2 Open Item 2 (screen reader pass on the grids and round strip) stays open. Phase 3 adds the same pass for the heatmap and the hand board before Phase 3 closes.

---

## Copy link on the new pages

The Phase 2 Copy link control is used unchanged, on Caesar, Atbash, affine and substitution (user answer, Choice C61).

- **Link fields:** version, section, input, key, mode and step id, as Phase 2. The key field holds the Caesar shift, the affine a and b, or the substitution cipher alphabet. Key size and format are not used on these pages and are omitted. The algorithm value in the link codec gains the new values `caesar`, `atbash`, `affine` and `subst` (an additive change, so existing Vigenère and AES links still decode).
- **Break state:** never in the link. The break source, the practice key, the slider value, checks, reveals, rankings and search results are not restored.
- **Input cap:** the player shows up to 400 characters (Phase 2). A link holds up to 2,000 characters. Text that makes a link over the cap shows "Too long to share" (D-28).
- **Warning:** "Anyone with this link can see the input and key." is visible beside the button before it is used, as Phase 2.
- **Wrong-cipher link:** a link whose algorithm value names another page opens this page with its example and the banner from Phase 2 D-32, worded exactly as in Copywriting ("This link is for the {linked page name} page, so this page shows its example instead.", followed by "Open it on the {linked page name} page"). The link keeps the shared state. The banner clears when the learner changes the input, as the Phase 2 banner.
- **Atbash:** the link to the affine page with a = 25 and b = 25 (C35) is a share-format address, not a Copy link output.

---

## Open Items for the Planner

These are recorded decisions and checks. None blocks the contract.

1. **Measure and store before any number appears.** Every reliability rate, every timing figure and the file sizes are measured in the build and stored in a committed file with its source and `asOf` date, the way `reliability.json` already works for Vigenère. Copy shows only values in that file. Until the file exists, the note reads "Not measured".
   - Caesar: reproduce the research measurement (03-RESEARCH.md Q7, chi-squared, 1,000 texts per length: 764, 938, 985, 989, 996, 999 and 1,000 of 1,000 at the listed lengths). The build's figures must agree within sampling error.
   - Affine: the 312-key ranking with the bigram score, at 10, 20, 40, 80, 120, 200 and 400 letters. Not measured yet.
   - Substitution: reproduce the quadgram rows in the Copywriting Contract (research Q1) at 40, 80, 120, 200 and 400 letters with 20 restarts, and at 40, 80, 120 and 200 letters with 60 restarts.
   - Ranking and run times: the Caesar ranking, the 312-key search, the quadgram table load and the lab analysis of 4,000 characters, each in the target browser. Move any that exceed 100ms to the worker.
   - File sizes: the quadgram table (457 KB raw, 63 KB gzipped) is measured when generated.
2. **N-gram data.** Generate the quadgram table with a committed script that extends `scripts/gen-bigram-table.mjs`, from the same Moby-Dick source record (D-19). Store the English per-distance autocorrelation values from the same source in a committed file (the lab's English line). Each table carries its `source` block.
3. **Shared component moves** (Shared Component Changes): move `IocChart` and `KasiskiTable` out of `app/algorithms/vigenere/leak/` with the copy passed in. Each Vigenère test keeps its wording.
4. **InputPanel slot.** Make the key area a child slot and the action row shared. The Vigenère key field is the first user of the slot, so its output stays the same.
5. **Technique field (settled).** The `technique` field on the nine existing Vigenère and AES attack rows is approved by the orchestrator as a data-only change required by D-12 and D-13. It is not an open question. Add a `technique` object to each of the nine rows (six Vigenère, three AES) and to the new Caesar, affine, Atbash and substitution rows. Vigenère rows: kasiski, ioc-by-length, column-frequency, known-plaintext, brute-force, key-reuse (row ids). Technique ids: kasiski (repeat distances), ioc-by-length, frequency-analysis (per column), known-plaintext, brute-force-keys, key-reuse. AES rows: square-4, full-key, timing-cache (row ids), with technique ids square-balanced-sums, full-key-recovery, table-timing. New: recognition (Atbash mirror), language-score-search (substitution). Record each row's id in the test that checks the anchors.
6. **Pseudocode and worked steps.** Check each listing's ids against the trace step ids before build. Every id in the listing must exist on a line, as Phase 1 requires. The decrypt listings (Caesar, affine, Atbash, substitution) use the same ids as encrypt except where stated.
7. **Anchors.** Add a test that each `attack-<rowId>` and each `demo-<rowId>` (live rows only) exists in the rendered page, and that each attack-index link resolves to one of them. The Vigenère and AES pages add their anchor ids to the list their hash reader accepts.
8. **Example sources and practice texts.** Working examples and practice texts come from the Pride and Prejudice opening and passages recorded in the Vigenère examples (Project Gutenberg eBook 1342, public domain in the United States). Test each stored key: the practice key for Caesar (the top-ranked shift is the stored shift for at least 200 letters), the practice key for affine (the top-ranked key of the 312 is the stored key), and the practice key for substitution (the search with 20 restarts and the stored seed recovers the stored key at 400 letters). If a test fails, another passage from the same book is chosen and the test runs again.
9. **Header test.** The Phase 1 section navigation test is unchanged (56px sticky header, 120px desktop and 116px phone offsets). Add a test that the phone links row is not sticky and that the header row 1 height is 56px.
10. **Home count.** The home summary test reads the catalogue count (6 open after this phase).
11. **Keyboard map.** The keyboard dialog takes the rows for each page as a prop, so the Caesar and heatmap rows do not change the Phase 1 rows.
12. **Attack index data.** The index is built from the manifests of the built pages (the same glob the worker uses for attacks), not from a list. A new page's manifest adds its entries without editing the index.
13. **Lab data flow.** The lab analysis is computed from the pasted text or the router state on the page. It sends nothing and loads no third-party resource (QUAL-04).
14. **Heatmap grid API.** Record the `Heatmap26` props so Phase 4 (Playfair) can reuse it.
15. **Disclosure tests (rendered page only).** Caesar: test that the practice shift and the ranking are absent from the rendered page, its accessible names and the address until Rank all 26 shifts is pressed, and present afterwards. Affine and substitution: test that the practice key is absent until a matching check or the confirmed give-up control. Do not test the code for hiding: the key is hidden in the interface, not kept secret (Surfaces, Working example and practice ciphertext).
16. **Copy link wiring.** The four new pages use the Phase 2 Copy link component. Test the payload fields, the "Too long to share" state at a link over 2,000 characters, and that the break state is absent from the link.
17. **Lab carried text.** Test the router-state hand-off: reload keeps the text, a new tab shows the example and the missing-text message, and the address never contains the text.
18. **Search cap.** Test that the search scores only the first 400 letters, that the found key is applied to the whole text, and that the note appears for a longer text. The page input limit (400 characters, PLAYER_CHAR_LIMIT) means this path is a guard today; confirm the substitution input cap during build.
19. **Icon.** Add `lock` to the Icon map and test its render at 16px and 20px.
20. **Affine picture.** Test that the 26-cell picture at 20px has no horizontal overflow at 1024px, 640px and 320px (the phone layout is vertical).

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** approved 2026-12-24 by gsd-ui-checker after two revision rounds. The orchestrator then fixed the checker's wording notes and added five state rows.

---

## Registry Safety

- shadcn official registry: not applicable (shadcn is not initialised; Tool is none).
- Third-party registries: none declared. No registry block is included, so the vetting gate does not apply.
- Npm packages: none added. The only addition is the `lock` icon from the installed `@material-symbols/svg-400` package.
