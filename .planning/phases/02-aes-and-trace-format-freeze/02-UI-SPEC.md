---
phase: "02"
slug: "aes-and-trace-format-freeze"
status: approved
shadcn_initialized: false
preset: none
created: "2026-12-23"
extends: "01-UI-SPEC.md (approved 2026-12-23)"
---

# Phase 02: AES and Trace Format Freeze, UI Design Contract

> Visual and interaction contract for the AES page, the Copy link control on the Vigenère and AES pages, and the three pane views the trace format needs (4x4 grid, words, bits). This file extends `01-UI-SPEC.md`. Every Phase 1 token, colour role, copy line and rule stays in force unless a section here names a change. Written by gsd-ui-researcher for gsd-ui-checker, gsd-planner and gsd-executor.

---

## Scope of This Contract

**New in this phase:** the AES page (input panel with a format per field, key size, filler, error copy; cipher player with round strip and "Show each byte"; operation pictures; dependency highlighting; key schedule player; flip-one-bit view; leak section; square attack runner with its three-round view; demo box; side-channel block; AES attack map rows), the Copy link control, and the 4x4 grid, words and bits pane views.

**Changed in this phase:** the Vigenère input panel (Copy link added), the Vigenère reliability note wording (D-24), and the Vigenère tabula recta, which moves to the shared roving grid in this phase (Choice C13).

**Out of scope:** modes of operation (Phase 7), removing or weakening components (Phase 6), prediction and challenges (Phase 11), the trials (no shipped UI, D-19), the curve pane (trial only, D-27), every other algorithm page.

**Design test for every choice:** a first-time learner with CS basics should understand one round from the pictures before reading the pseudocode. Each screen shows one idea: one operation, its before and after states, one picture, two sentences. Byte detail, field arithmetic, the full S-box, the key schedule and the trace back sit one control away and stay closed until asked for.

**Honesty about testing:** no learner has used these screens yet. The choices are design judgements, not findings about learners. The user removed learner testing from the plan. Open Item 2 asks for an accessibility pass before Phase 2 closes.

### Decision Sources

| Decision | Source | Status |
|----------|--------|--------|
| One operation per step, "Show each byte" switch keeps the place (D-01) | 02-CONTEXT.md | Locked |
| 4x4 state before and after, one picture per operation (D-02) | 02-CONTEXT.md | Locked |
| Two plain sentences per step, field arithmetic in an expandable note (D-03) | 02-CONTEXT.md | Locked |
| Round strip as the round control, key schedule as its own view, straightforward inverse cipher (D-04 to D-06) | 02-CONTEXT.md | Locked |
| FIPS 197 Appendix B default, one 16-byte block, filler, AES-128 default, text, hex, binary, Base64 (D-07 to D-10) | 02-CONTEXT.md | Locked |
| "could affect" wording, avalanche per round with "not proof" (D-11, D-12) | 02-CONTEXT.md | Locked |
| Leak statement, 4-round square attack, demo beside real AES, simulated side-channel block (D-13 to D-16) | 02-CONTEXT.md | Locked |
| Fragment payload, Copy link warning, step ids, too-long link creates nothing (D-17, D-18, D-28) | 02-CONTEXT.md | Locked |
| 4x4 grid is one tab stop with arrows inside; player step keys do not fire inside the grid (D-25) | 02-CONTEXT.md | Locked |
| Colour roles, tokens, four type sizes, two weights, motion, reduced motion, contrast method | 01-UI-SPEC.md | Locked by Phase 1 |
| Keys are never padded with filler; the last valid key and key size travel together; format changes never change bytes | This file | Default, see Choices C1 |
| Key size switch loads the Appendix C example key when the key is still the example; a typed key is kept | This file, revision | Default, see Choices C1 and C11 |
| Operation picture rules, byte mode mapping, trace back options shown only while a byte is pinned, pinned dependency on tap | This file | Default, see Choices C2 and C5 |
| Avalanche as one small grid per round and one enlarged grid, no bars (D-12) | 02-CONTEXT.md D-12, this file | Locked by D-12; form see Choice C19 |
| Avalanche placement, leak sample size, side-channel model and feasibility | This file | Default, see Choices C6, C7 and C8 |

---

## Design System

| Property | Value |
|----------|-------|
| Tool | none (no components.json in the repository; shadcn not initialised) |
| Preset | not applicable |
| Component library | Base UI, @base-ui/react 1.9.0 as installed in package.json. The Phase 1 contract and CLAUDE.md say 1.10.0, which is out of date for this repository. Components in use, from a grep of the source (non-exhaustive: a component missing from this list is not thereby excluded): Collapsible, Dialog, NumberField, Select, Slider, Toggle, ToggleGroup, Tooltip. Base UI has no grid primitive, so the 4x4 grid, the round strip and the grid-like pane views are hand-written (D-25). |
| Icon library | Material Symbols SVG, weight 400, @material-symbols/svg-400 0.51.0, imported as `?raw`. Phase 2 adds `arrow_downward`, `arrow_forward` and `check` to the Icon map, which currently holds 18 icons. |
| Font | Inter Variable 5.3.2 for interface text. JetBrains Mono Variable 5.3.1 for bytes, hex, binary, Base64, keys and the S-box. `font-variant-ligatures: none` on all mono text. |
| Maths | KaTeX 0.19.1 through `<Tex>`, trust off. Phase 2 adds one role sentinel, `state` (grey), beside `plain`, `key` and `cipher` in `ROLE_TEX_COLOURS` and `ROLE_CLASSES`. |

Component Inventory: omitted, because Tool is none (the gate's rule for projects without a design system). The Base UI components in use are listed above from a grep of the source, not from recall.

---

## Spacing Scale

Phase 1 scale applies (multiples of 4: 4, 8, 16, 24, 32, 48, 64). Phase 2 component sizes, also multiples of 4:

| Element | Desktop and tablet | Phone | Notes |
|---------|--------------------|-------|-------|
| AES state cell (4x4 grid) | 56px square from 1280px and up and from 640 to 1023px; 48px from 1024 to 1279px | 48px square | Gap 4px between cells. Frame padding 8px on each side (16px total). Frame sums are in Grid fit |
| Round strip chip | 40px high, 40px min width | 44px high, 44px min width | Gap 4px. The strip scrolls inside its own box wherever the chips do not fit (Round strip widths) |
| Key schedule word | 8 hex digits, one row per round key | Two words per row | Words wrap inside the box |
| Operation picture area | 120px min height | Auto | Pictures never widen the page |
| S-box row cell | 28px, one row of 16 cells | 32px, two rows of 8 cells | Phone: two rows of 8 at 32px (256px, fits 288px). 13px mono |
| Enlarged avalanche bit cell (selected round) | 16px square, 4px gap (316px wide) | 12px square, 4px gap (252px wide) | Display only, not a pointer target |
| Avalanche small grid, one per round (no gap, 1px hairlines, 128px by 64px) | 8px cells | 8px cells | Display only. Each small grid with its count is one button, at least 44px high on phone. No bars |
| Transport buttons, Select, Slider | As Phase 1 | As Phase 1 | Unchanged |
| Copy link button | 40px high | 44px high | |

Exceptions: 1px hairlines, 2px emphasis borders and focus ring width, the 3px double border on ciphertext cells, the 3px ink bar on changed cells (see Color). Radii: 4px on state cells, bit cells and badges; 12px on buttons, chips and fields; 16px on panels.

---

## Typography

Four sizes and two weights, unchanged from Phase 1. Phase 2 uses no other size.

| Role | Size | Weight | Line Height | Font | Usage |
|------|------|--------|-------------|------|-------|
| Display | 28px | 600 | 1.2 | Inter | Page title "AES" |
| Heading | 20px | 600 | 1.2 | Inter | Section titles, "Worked step", "What happens", "What it is for", "Key schedule", sub-block titles |
| Body | 16px | 400 | 1.5 | Inter | Summaries, explanations, button labels, error text, copy |
| Label | 13px | 400 (600 for role and status words) | 1.4 | Inter | Counts, the "could affect" line, table headers, chart labels, filler and pinned tags |
| Mono 20px | 20px | 400 (600 for the changed byte) | 1 | JetBrains Mono | Values in state cells and round key words |
| Mono 16px | 16px | 400 | 1.5 | JetBrains Mono | Hex, binary and Base64 fields, pseudocode, worked values |
| Mono 13px | 13px | 400 | 1.4 | JetBrains Mono | S-box row, bit numbers, bit grid labels, S-box table |

Code drift to correct in this phase (Open Items 3): the code uses 12px (one place), 14px (15 places) and 18px (two places). Phase 2 moves each to 13px or 16px. No new sizes.

---

## Layout and Breakpoints

Phase 1 breakpoints apply: phone 0 to 639px, tablet 640 to 1023px, desktop 1024px and up (designed at 1280px). Gutters 16, 24 and 32px. Content maximum width 1200px.

| Area | Desktop (1024px and up) | Tablet (640 to 1023px) | Phone (0 to 639px) |
|------|------------------------|------------------------|--------------------|
| Input panel | Row 1: Mode, Key size, Example, Reset. Row 2: Plaintext field (2fr) beside Key field (1fr). Row 3: Copy link | Row 1 wraps. Fields stack | Everything stacks. Controls 44px high |
| Cipher player | Visual column 1fr (about 736px at 1280, about 528px at 1024). Panel column 400px. Gap 32px | Stacked: visual, transport, listing, worked step, explanation | Stacked, same order |
| Before and after grids | Side by side with a right arrow between them | Side by side. The pair needs 544px and the tablet visual is 592px or more, so it is always side by side | Stacked, with a down arrow between them |
| Operation picture | Full width of the visual column | Full width | Full width |
| Attack runner and demo box | Runner 1fr, demo box 400px, side by side | Stacked: runner, then demo box | Stacked: runner, then demo box |
| Key schedule player | Same two-column layout as the cipher player | Stacked | Stacked |
| Avalanche bit grids | Enlarged 16 by 8 at 16px. One small 16 by 8 grid per round at 8px, wrapping | Same as desktop | Enlarged 16 by 8 at 12px with a 4px gap (252px, fits 288px). Small grids wrap |
| Attack map | Eight-column table in a container | Horizontal scroll inside the container | Stacked rows (Phase 1 rule) |

Phone rule (QUAL-03): every page is readable without horizontal page scrolling. Only these boxes scroll inside themselves: the round strip, the pseudocode panel, the S-box table, the attack map container, the key schedule word list and the worked-step formula, which cannot reflow.

**Grid fit (state grids).** A 4x4 frame is 4 x cell + 12 (three 4px gaps) + 16 (8px padding on each side). A 56px frame is 252px and a 48px frame is 220px. The before and after pair has a 24px arrow with 8px margins (40px). AddRoundKey has 24px operators with 4px margins (32px each). Sums in pixels, against the visual column at each width (gutters 32px on desktop, 24px on tablet, 16px on phone):

| Width | Visual column | Before and after: cell, frame and sum | AddRoundKey: cell and arrangement |
|-------|---------------|---------------------------------------|-----------------------------------|
| 1280px and up | 736px at 1280 | 56px, frame 252. Side by side: 252 + 40 + 252 = 544, fits 736 | 48px, frame 220. One row: 220 + 32 + 220 + 32 + 220 = 724, fits 736 (12px spare) |
| 1024 to 1279px | 528px at 1024 | 48px, frame 220. Side by side: 220 + 40 + 220 = 480, fits 528 | 48px, frame 220. Two rows: before, XOR and round key = 220 + 32 + 220 = 472, fits 528. Equals sign and After on the second row (252) |
| 640 to 1023px | 592px at 640, 975px at 1023 | 56px, frame 252. Side by side: 544, fits 592 | 48px. Two rows: 472, fits 592 |
| 320 to 639px | 288px at 320, 607px at 639 | 48px, frame 220. Side by side would need 480, so it stacks. Stacked: 220, fits 288 | 48px. Stacked: each grid 220, fits 288, with the operators on their own lines |

AddRoundKey keeps 48px cells at every width. The one-row arrangement is used only at 1280px and up, the only width where it fits. Below 1280px the two-row arrangement keeps the same cell size, so no grid falls below the 48px phone target.

**Phone reflow (F16).** Wide pictures reflow instead of scrolling, where possible: the S-box row is two lines of eight cells; the state grids and AddRoundKey stack; each MixColumns matrix row sits on its own line with its column beside it; the AddRoundKey bit picture puts each label above its bits; the enlarged bit grid is 16 by 8 at 12px with a 4px gap (252px, fits 288px); key schedule words wrap two to a row; the leak histograms and the S-box picture scale to the column width.

---

## Color

### Surface and text tokens

Unchanged from Phase 1 (`01-UI-SPEC.md`, Surface and text tokens). No new hues. Phase 2 adds no token; the grid, bit and filler styles use existing tokens only.

### Data roles in AES

Roles follow the data, as in Phase 1. Each role keeps its tint, border style and marker shape, so no role depends on colour.

| AES value | Role | Marker | Cell border | Tint |
|-----------|------|--------|-------------|------|
| Input block in Encrypt; plaintext output in Decrypt | plaintext (blue) | Filled circle | 1px solid | `--plain-tint` |
| Cipher key; round key in use; key-schedule words w0 to w(Nk-1); key words in the key schedule view | key (amber) | Filled diamond | 2px dashed | `--key-tint` |
| Ciphertext output in Encrypt; input block in Decrypt | ciphertext (magenta) | Filled triangle | 3px double | `--cipher-tint` |
| Intermediate state after each operation; generated key words; candidate counts in the square attack; changed bits in the avalanche view | intermediate (grey, role name `state`) | Hollow square | 2px dotted | `--state-tint` |
| Key bytes recovered by the square attack, only when the page verifies them | recovered (green) | Five-point star | 2px solid | `--recovered-tint` |
| Filler bytes (zero bytes that pad a short plaintext) | not a data role | none | hatch in `--hair`, text `--text-3` | none |
| Pending cells in byte mode (not produced yet) | not a data role | none | none | none. Middle dot in `--text-3`, as in Phase 1 |

### Cues on grid cells (every cue has a non-colour form)

| State of a cell | Visual cue | Non-colour form |
|-----------------|-----------|-----------------|
| Changed by the current step | Value in weight 600, plus a 3px ink bar along the bottom edge of the cell | Weight and bar, and the word "changed" in the accessible name |
| Current byte (byte mode) | 2px solid accent outline drawn inside the cell (outline-offset -2px) | Outline style, and "byte 5 of 16" in the name |
| Could affect this cell (a source, see Dependency highlighting) | `--surface-2` background, 2px dashed ink outline inside the cell | Dashed outline, and "could affect" in the card |
| Pinned trace (tap or Enter has fixed the highlight) | Same as "could affect", plus the word "pinned" in the card | The word |
| Keyboard focus | Global focus ring: 2px accent outline outside the cell, offset 2px | Ring shape |
| Filler | Hatch in `--hair`, text "00" in `--text-3` | Hatch and the word "filler" in the name |
| Pending | Middle dot, no fill | The dot and "not yet computed" in the name |

The current-byte outline is drawn inside the cell and the focus ring outside it, so the two never look the same.

### Accent reservation

Phase 1 list stays. Phase 2 adds these uses of the accent (ink, the same hex as text in both themes):
- The current-byte outline in the state grid (byte mode only), and the outline on the words of the round key in use in the key schedule (the same style).
- The 3px ink bar on changed cells in the state grids. Each keeps its weight cue.
- The 2px dashed ink outline on could-affect and pinned cells. Each keeps its dashed outline and its word.
- The selected chip in the round strip and the selected round grid in the avalanche view (selected segment, as in Toggle Group).
- The Format and Key size Select triggers keep their Phase 1 border. They do not take the accent.

### Contrast results added in this phase

Computed from the Phase 1 hex values with the WCAG relative luminance method. Required: text 4.5:1, graphics 3:1.

| Pair | Light ratio | Dark ratio | Needed |
|------|-------------|------------|--------|
| `#FFFFFF` (on-accent) text on changed-bit fill `#6B6B66` (state graphic) | 5.36:1 | `#0F0F11` on `#A8A8B0`: 8.11:1 | 4.5:1 |
| `text-3` filler text on `surface-1` | 5.98:1 | 7.14:1 | 4.5:1 |
| `state-graphic` bit-cell border on `surface-1` | 4.91:1 | 7.58:1 | 3:1 |
| Ink dashed outline on `surface-2` (could-affect source) | 15.15:1 on inset | 14.16:1 on inset | 3:1 |
| `state-cell-text` on `state-tint` (grid cell text, intermediate) | 11.21:1 | 11.30:1 | 4.5:1 |
| `plain-cell-text` on `plain-tint` (input block cells) | 9.47:1 | 11.26:1 | 4.5:1 |
| `key-cell-text` on `key-tint` (round key cells) | 9.05:1 | 10.98:1 | 4.5:1 |
| `cipher-graphic` output histogram bars on `surface-1` | 5.38:1 | 6.38:1 | 3:1 |
| `plain-graphic` input histogram bars on `surface-1` | 5.46:1 | 7.15:1 | 3:1 |
| `state-graphic` changed-bit fills in the bit grids on `surface-1` | 4.91:1 | 7.58:1 | 3:1 |

The Phase 1 pairs for every other role, status and text colour still apply. The checker's automated contrast test runs over the token file, so no new token is needed for these pairs.

---

## Surfaces

Focal point per screen: on the AES page, the state grids and the operation picture in the visual column. In How it breaks, the square attack's candidate grid. Everything else is quieter.

### Algorithm header

- Breadcrumb (Label, muted): "All pages / Block".
- Title (Display): "AES".
- Subtitle (Body, text-2, 68ch): "A block cipher for one 16-byte block at a time, with 128, 192 or 256-bit keys."
- Status: Secure badge (check_circle, "Secure") with "as of 2026-12-23". No quantum marker in the badge (see Overview facts).
- Teaching-only notice, as Phase 1.

### Input panel (AES)

The panel uses the Phase 1 panel style (surface-1, 16px radius, 1px hair border). Three rows.

```
+------------------------------------------------------------------------------------------+
| [ Encrypt | Decrypt ]   Key size [AES-128, 10 rounds  v]   Example [FIPS 197 App. B  v]   |
|                                                              [ Reset to example ]        |
|                                                                                          |
| (o) Plaintext                    Format [Hex   v]   (<>) Key            Format [Hex  v]   |
| +------------------------------------------------+   +----------------------------------+ |
| | 32 43 f6 a8 88 5a 30 8d 31 31 98 a2 e0 37 07 34|   | 2b 7e 15 16 28 ae d2 a6 ab f7 15 88 09 cf 4f 3c |
| +------------------------------------------------+   +----------------------------------+ |
| 16 of 16 bytes typed. No filler.                  16 bytes. AES-128 needs 16.             |
| Source: FIPS 197, Appendix B. Matches the published result.                              |
|                                                                                          |
| [ Copy link ]   Anyone with this link can see the input and key.                         |
+------------------------------------------------------------------------------------------+
```

Rules for the input panel:
- **Mode** is the Phase 1 Toggle Group (Encrypt, Decrypt). Decrypt changes the input label to "Ciphertext" with the triangle marker, and changes the operation names (see Cipher player). Changing mode carries the output across as the new input, as on the Vigenère page (WR-08 rule), when the typed field checks. When the typed field does not check (W-4), the switch keeps the typed text and its error, and the results keep the last valid block. A visible line under the input says so: "The typed ciphertext does not check. The results show the last valid block, {block}, as ciphertext." (or plaintext, in Encrypt). The block is the one the player shows. It changes only when the typed text checks in the new mode.
- **Key size** is a Select with three options: "AES-128, 10 rounds", "AES-192, 12 rounds", "AES-256, 14 rounds". Default AES-128.
- **Example** is a Select (Phase 1 pattern). The options are listed under Example copy in the Copywriting Contract. Selecting an example uses the Phase 1 Replace input dialog when the current input differs.
- **Format** is a Select on each field, in the field header, right-aligned. Options: "Text (UTF-8)", "Hex", "Binary", "Base64". Changing format re-displays the same bytes and never changes them (D-10). Changing format does not invalidate results, because the bytes are unchanged.
- **Counts** under each field (Label, muted), updated live: the plaintext field says how many bytes are typed and how many filler bytes fill the block. The key field says how many bytes it has and how many the key size needs.
- **Source line** under the plaintext field for the example, as the Vigenère page does (WR-18): "Source: FIPS 197, Appendix B. Matches the published result." The "Matches the published result" phrase appears only when the page's output equals the published output for the same key size and example. It is never shown for typed input.
- **Validation** runs on every change. Messages are announced politely after 300ms without typing (Phase 1 rule). Errors use the danger text colour, a 2px danger border on the field, an error icon and the message text. Colour is never the only cue.

#### Format rules

| Format | Accepts | Displays | Notes |
|--------|---------|----------|-------|
| Text (UTF-8) | Any text. Counted in UTF-8 bytes, so an accented letter counts as 2 bytes | The text as typed | Bytes that are not valid UTF-8 cannot be shown as text. Then the field stays in Hex and says so (see error copy) |
| Hex | 0 to 9, a to f, A to F, spaces optional, no 0x prefix | Lowercase, grouped by byte with one space: `32 43 f6 a8` | 2 digits for each byte. Upper and lower case are both accepted, and the field shows lowercase |
| Binary | 0 and 1, spaces optional | Grouped by byte: `00110010 01000011` | 8 digits for each byte |
| Base64 | Standard alphabet A to Z, a to z, 0 to 9, + and /, with = padding | Standard Base64 with padding. The example block shows `MkP2qIhaMI0xMZii4DcHNA==` | Not the URL-safe alphabet. The URL-safe form is used only in share links |

#### Filler and keys

- **Plaintext filler (D-08):** a plaintext shorter than 16 bytes is padded at the end with zero bytes to fill the block. The padding is shown in the state as filler cells (hatch, "00"). It is never written into the field text. Empty input is valid: all 16 bytes are filler, and the page says so. Filler is marked only where the input block is shown as the input: the Start picture (the input bytes in order and the state the Start step loads) and the Input source of the dependency card. Each filler byte has the hatch and the value in the muted text colour, and its accessible name or text says filler, so meaning does not rest on colour (W-5). From the first operation on, no byte is marked filler. Decrypt reads a ciphertext, which is never padded, so it marks none.
- **Plaintext too long:** more than 16 bytes is not encrypted. The page shows the reason and keeps the last valid input in use (banner, see Copywriting). No partial block is ever encrypted.
- **Keys are not padded.** A key must have exactly 16, 24 or 32 bytes for the chosen size. A short key is an error, because filler in a key would silently change the key and hide a typing mistake (Choices C1).

#### Key size change

- If the key is still the example key of the selected example, a key size change loads the published key for the new size from FIPS 197 (2001), Appendix C: C.1 for AES-128, C.2 for AES-192 and C.3 for AES-256. A block that is still the example block is replaced with the Appendix C block for that size. A block the learner typed is never replaced. The polite region announces the change, for example "Loaded the FIPS 197 (2001) Appendix C.2 key for AES-192." The Example select then shows the matching example, so the first switch never shows an error.
- If the learner typed their own key, a size change keeps that key when its length matches the new size. If it does not match, the key field names the length the new size needs, and the page keeps the last valid pair of key size and key. A banner says which pair is in use. The results never mix a new size with an old key.
- Choosing an example sets its key size. Reset to example returns to Appendix B with AES-128, using the Replace input dialog if the input differs.
- The "last valid" pair is one value. Results, the step count and the round strip follow that pair until the input is valid again.

### Cipher player

The How it works section holds the cipher player first. The layout follows the Phase 1 player (visual column and panel column on desktop, stacked on tablet and phone), with these changes:
- The header shows the round and the operation, not the line number.
- The tape window is not rendered for AES (it has no tape panes, and 02-RESEARCH.md Pitfall 14 forbids an empty focusable group).
- The keyboard map rows are the AES rows, passed in as a prop (see Keyboard Map).

```
+-------------------------------------------------------+  +----------------------------+
| Encrypt, round 1 of 10, SubBytes         Step 2 of 40 |  | Pseudocode                 |
| Round  [0][1 SubBytes][2]...[10]  (names the operation)     |  |  1 load        ...         |
|-------------------------------------------------------|  |  2 ark0        ...         |
| Show each byte  [ off ]    Operation steps: 0 to 40.  |  |  3 loop        ...         |
|                            Byte steps: 0 to 532.       |  |  4 sub         current     |
|-------------------------------------------------------|  |  ...                       |
|  Before SubBytes           After SubBytes             |  |                            |
|  intermediate              intermediate               |  | Worked step                |
|  +----+----+----+----+    +----+----+----+----+       |  |  S(0x19) = 0xd4 (byte 0)   |
|  | 19 | a0 | 9a | e9 |    | d4 | e0 | b8 | 1e |       |  |                            |
|  | 3d | f4 | c6 | f8 |    | 27 | bf | b4 | 41 |       |  | What happens               |
|  | e3 | e2 | 8d | 48 |    | 11 | 98 | 5d | 52 |       |  | Each byte is replaced ...  |
|  | be | 2b | 2a | 08 |    | ae | f1 | e5 | 30 |       |  |                            |
|  +----+----+----+----+    +----+----+----+----+       |  | What it is for             |
|  Column 0 reads down: 19 3d e3 be.                     |  | The lookup is the only ... |
|-------------------------------------------------------|  +----------------------------+
|  +---------------------------------------------------+ |
|  | Example: byte 0                                   | |
|  | S-box row 1: ca 82 c9 7d fa 59 47 f0 ad [d4] ...  | |
|  | 0x19 is row 1, column 9. The result is d4.        | |
|  | [ Show the full S-box ]                           | |
|  +---------------------------------------------------+ |
|  Hover, focus or tap a byte to see where it came from. |
|  Trace back: shown only while a byte is pinned.        |
|-------------------------------------------------------|
|  [|<] [<] [Play] [>] [>|]  ----o------  Step 2 of 40  Speed [1x v]  [Keyboard keys] |
+-------------------------------------------------------+
```

Note on the wireframe: the grids show the real Appendix B values for round 1 (FIPS 197, Appendix B), so each cell can be checked against the standard. Grids are column-major: byte index is row + 4 times column, and column 0 is the first four input bytes read down.

#### Round strip

- Chips for rounds 0 to 10 (AES-128), 0 to 12 (AES-192), 0 to 14 (AES-256). Each chip is a button with the round number. In encrypt, round 0 holds the start position and the first AddRoundKey. In decrypt, round Nr holds them, because decryption starts at round Nr.
- The current round is the selected segment (accent fill). Other chips use the Phase 1 control border. The current chip also names the operation, for example "1 SubBytes". At the start step it reads "0 Start" in encrypt and "{Nr} Start" in decrypt, for example "10 Start" (D-04). On phone the chip shows the round number only, and the operation name sits on a line below the strip.
- Clicking or pressing Enter on a chip jumps to the first operation of that round in the current granularity. In byte mode, that is its first byte step (D-04).
- One tab stop for the whole strip. Left and Right arrows move the focus between chips. Enter and Space jump. The player step keys do not fire while focus is in the strip.
- Decrypt mode lists rounds 10 down to 0 from left to right, following the order the trace runs in (Choices C16).
- Widths. Chips are 40px (44px on phone) with 4px gaps. The current chip grows to fit its name, and the longest name is InvMixColumns (for example "9 InvMixColumns"). Its width must be measured in the browser, not assumed. A strip scrolls inside its own box when its chips and the current name are wider than the box. Chips alone need 480px for AES-128, 568px for AES-192 and 656px for AES-256.
  - Phone (0 to 639px): every key size scrolls.
  - 640px (a 592px box): AES-128 fits. AES-192 and AES-256 scroll.
  - 1024px (a 528px box): AES-192 and AES-256 scroll. AES-128 scrolls with the longer names.
  - 1280px (a 736px box): AES-128 and AES-192 fit. AES-256 fits only if the current chip grows by 80px or less, otherwise it scrolls.
  - When the strip scrolls, the current chip stays in view when it changes (the same rule as the Phase 1 section navigation strip).

#### Operation names and counts

| Mode | Round 0 | Rounds 1 to Nr-1 | Round Nr (last in encrypt, first in decrypt) | Positions |
|------|---------|------------------|-----------------------------------------------|-----------|
| Encrypt | AddRoundKey | SubBytes, ShiftRows, MixColumns, AddRoundKey | SubBytes, ShiftRows, AddRoundKey (no MixColumns) | 40 operation steps for AES-128 (0 to 40), plus the start |
| Decrypt | InvShiftRows, InvSubBytes, AddRoundKey (no InvMixColumns) | InvShiftRows, InvSubBytes, AddRoundKey, InvMixColumns | AddRoundKey only, at the start (round Nr holds the start step) | 40 operation steps for AES-128 (0 to 40) |

In byte mode the step count is 532 for AES-128 (0 to 532). AES-192 has 48 operation steps (0 to 48) and 636 byte steps. AES-256 has 56 operation steps (0 to 56) and 740 byte steps.

Counter convention (Choices C17): the counter follows the Phase 1 convention, so it shows the last step index. The start is step 0.

#### Operation pictures

Each operation has one picture (D-02). The picture shows byte 0 (or column 0, or the whole row arrangement) at operation level, and the current byte or column in byte mode. Each picture is a separate block below the grids and is never more than one idea.

**Start (step 0).** Picture: column-order key. A 4x4 frame with the bytes numbered 0 to 15 down each column, labelled "Byte 0 is row 0, column 0. Bytes run down the columns." Purpose: the input is column by column, which the first grid check depends on.

**SubBytes (encrypt) and InvSubBytes (decrypt).** Picture: one S-box row (16 cells in mono 13px), the row of the example byte, with the selected column highlighted and the result beside it.

```
Example: byte 0, input 0x19
S-box row 1:  ca 82 c9 7d fa 59 47 f0 ad [d4] a2 af 9c a4 72 c0
0x19 is row 1, column 9. The result is d4.
[ Show the full S-box ]     (Collapsible, closed; the 16 by 16 table in 13px mono)
```

The example byte is the first byte of the state. In Decrypt the picture uses the inverse S-box row and the text says "inverse S-box". On phone the row is set as two lines of eight cells, 32px each, so each cell fits two 13px characters.

**ShiftRows (encrypt) and InvShiftRows (decrypt).** Picture: four rows of four cells. Row 0 has no arrow. Row 1 has a left arrow with "1 byte", row 2 "2 bytes", row 3 "3 bytes" (decrypt: right arrows). In byte mode, the picture shows the single byte that moves, with its source and destination cells outlined.

**MixColumns (encrypt) and InvMixColumns (decrypt).** Picture: the fixed 4 by 4 matrix times column 0, as mono text, then the result column.

```
[02 03 01 01]   [d4]   [04]
[01 02 03 01] x [bf] = [66]
[01 01 02 03]   [5d]   [81]
[03 01 01 02]   [30]   [e5]
Column 0 before: d4 bf 5d 30.  After: 04 66 81 e5.
```

In byte mode, MixColumns steps are per column, so the picture shows the column for that step (four steps per round).

**AddRoundKey (encrypt and decrypt).** This operation has two inputs, so it always shows three grids: "Before AddRoundKey" (intermediate), an XOR sign, "Round key r" (key role, amber, with its text label), an equals sign, and "After AddRoundKey" (intermediate). For this step, cells are 48px at every width. At 1280px and up the three grids sit in one row (724px in the 736px column, see Grid fit). Below 1280px they sit in two rows: the before grid, the XOR sign and the round key on the first row (472px), then the equals sign and the after grid on the second row. On phone they stack in that order, with the XOR and equals signs between them. A learner must be able to see the whole round key, not only one byte of it.

Picture below the grids: one byte XOR, as bits, with the key byte in the key role. The example byte is outlined in all three grids.

```
State byte   0x32   0 0 1 1 0 0 1 0   (intermediate, grey)
Round key    0x2b   0 0 1 0 1 0 1 1   (key, amber)
Result       0x19   0 0 0 1 1 0 0 1   (intermediate, grey)
```

Below the picture: the link "Round key 0 is in the key schedule. Open words 0 to 3." In round r the link text is "Round key r is in the key schedule. Open words 4r to 4r+3." (D-05). The link jumps the key schedule player to its first word.

**Final round in Encrypt (round 10 for AES-128).** Picture: the three operations, with a dashed empty box in place of MixColumns labelled "Not in round 10". The operation list shows three items, not four.

**Decrypt round 0.** Same rule as the final round: a dashed empty box for InvMixColumns, labelled "Not in round 0".

#### Explanation panel

Phase 1 "What happens" panel, plus a second block for purpose. Two headings, both Heading size.
- **What happens:** one plain sentence (D-03).
- **What it is for:** one plain sentence.
- **Field arithmetic:** a Collapsible note titled "Finite field arithmetic", closed by default, never in the main sentences (D-03). Its text is in the Copywriting Contract.

Screen readers hear the explanation only after a manual step, through the polite region, which is off during playback (Phase 1 rule).

#### Worked step

The worked step panel is the Phase 1 panel. It shows the general formula in KaTeX for the operation, then the worked line for the current byte, with values in their role colours (input in plaintext text, key in key text, output in state text):
- SubBytes: general `b' = S(b)`, worked `S(\mathtt{19}) = \mathtt{d4}` (mono), with the role colours. The worked line is always shown in byte mode and in operation mode for byte 0.
- AddRoundKey: general `s' = s \oplus k`, worked `\mathtt{32} \oplus \mathtt{2b} = \mathtt{19}`.
- ShiftRows: general `s'_{r,c} = s_{r,(c+r) \bmod 4}`.
- MixColumns: general `s' = M \cdot s` on the column, worked line for one output byte.

Hex values in TeX use `\mathtt{}`. Only trace values enter TeX, never raw user text (Phase 1 rule).

#### Pseudocode panel

- The same listing for all four operation types, with the same stable ids. The listing is in Copywriting Contract, "Pseudocode listing (encrypt)". Ids are never line numbers.
- Role colouring of standalone variable letters follows Phase 1 (`P`, `K`, `C`). The AES listing has no standalone `p`, `k` or `c`, so the Phase 1 regex does not colour it. The AES listing uses `state` and `Nr` as names, and writes each round key as "round key r". The colouring function takes a per-algorithm list of names, so the AES names are not coloured by accident.
- The panel is a scrollable region with one tab stop (tabindex 0), so keyboard users can scroll a long line.

#### Transport

The Phase 1 transport, with the AES counter ("Step 2 of 40") and the AES keyboard map. Playback never starts on page load. Each step runs at the Phase 1 speeds. Playback in byte mode takes the same time per step, so a full AES run in byte mode is long at 0.5x. The page does not add a "play this round" control in this phase (Choices C2).

### Show each byte and place-keeping (D-01, D-26)

- **Control:** a Toggle labelled "Show each byte". Pressed means byte mode. Helper text beside it (Label, muted): "Operation steps: 0 to 40. Byte steps: 0 to 532."
- **Mapping:** the step ids are prefixes. An operation id such as `enc/r1/sub` contains its byte steps `enc/r1/sub/b0` to `enc/r1/sub/b15`. MixColumns uses column steps `enc/r1/mix/c0` to `enc/r1/mix/c3`.
- **Operation to byte:** the page moves to the first byte step of the operation the learner is in. Example: from `enc/r1/sub` (step 2) to `enc/r1/sub/b0` (step 17). From MixColumns, the first column step of that round.
- **Byte to operation:** the page moves to the operation that contains the current byte. Example: byte 6 of `enc/r1/sub` returns to step 2, with the whole SubBytes state shown.
- **Start step:** it has one position in both modes. Switching at the start keeps the start.
- **Notice:** when the mode changes, the polite region says "Showing each byte of SubBytes, round 1. Byte 1 of 16." or "Showing SubBytes, round 1 for all 16 bytes." Switching never clears the trace back pin unless the pinned cell no longer exists in the new step.
- **Index clamp:** after any switch, round jump or key size change, the index is clamped during render, not in an effect. Phase 1 CR-01 showed an error screen when the index ran past the end of a shorter trace.

In byte mode, the after grid shows bytes already produced with their new values and pending bytes as a middle dot. The before grid stays as the state before the operation.

### Dependency highlighting (PLAY-04, D-11)

- **Trigger:** hover or keyboard focus on a cell of the after grid shows its sources. A tap or click pins the highlight, because touch has no hover (Choices C5). A second tap on the same cell, or Escape, clears the pin.
- **Where sources appear:** in the before grid for the same operation (One step). For Start of round, in the state at the start of the current round, shown in a second small grid labelled "Start of round". For Input, in a small 4 by 4 input grid that appears only while the Input option is chosen.
- **Trace back control:** Toggle group with three options: "One step" (default), "Start of round", "Input". Changing the option changes what is highlighted for the current pin. It does not move the step. The control is hidden until a byte is pinned, appears only while a pin is set, and goes when the pin is cleared.
- **Card text (Label):** on hover or focus the line is the source sentence, "Byte N after <operation> came from bytes ... before it." (amended 2026-12-24, gap W-1, orchestrator decision; see D-11 in 02-CONTEXT.md). Once a byte is pinned, the label is "Could affect this byte: N bytes of the state before this step." N comes from the trace links, not from a table. For the other options: "N bytes at the start of this round" and "N input bytes". The pinned copy always says "could affect". It never says "affects" or "changes".
- **Structure note (Body, muted, once under the card, pinned only; amended 2026-12-24, gap W-1):** "This shows which bytes the operation reads. It does not measure how much a change to them would change this byte." Measured change is the avalanche view's job (D-11). The note is not shown on hover or focus.
- **Quiet line (card closed):** "Hover, focus or tap a byte to see where it came from." The card and the trace back control stay closed until the first hover, focus or tap. States: (1) closed, with only the quiet line; (2) open while a cell is hovered or focused, showing the source sentence and no count, and closed again when the pointer leaves and no cell has focus; (3) pinned after a tap, click, Enter or Space, which stays open when the pointer leaves and shows the trace back options; (4) a second tap or Escape clears the pin and returns to state 2 if the cell is still hovered or focused, otherwise to state 1.
- **Pinned card:** the card shows the word "pinned" and "Escape clears it".
- **Live region:** the card's line is a polite region only for a keyboard focus and for a pin (and for the clear of a pin, by its change). A pointer hover changes the line but is never announced, and neither is the quiet line that follows a hover (review I-6). Not updated during playback.
- **Animation:** the source background changes over 200ms. Reduced motion: instant.

### Grid keyboard behaviour (D-25, PLAY-04)

The 4x4 grid is one tab stop, using a roving index. It uses `role="grid"` on the frame, `role="row"` on each row and `role="gridcell"` on each cell, with `aria-readonly="true"`. The current cell is `tabindex="0"`, all others `tabindex="-1"`.

- **Entry:** Tab enters the grid at the current cell. The current cell is the byte written by the current step in byte mode, or the first cell (row 0, column 0) in operation mode. When the step changes, the current cell resets to the cell the step writes (WR-12). Focus moves with it.
- **Arrow keys** move between cells. They stop at the edges, they do not wrap.
- **Home** and **End** move to the first and last cell of the row. **Ctrl+Home** and **Ctrl+End** move to the first and last cell of the grid.
- **Enter** and **Space** pin the trace back for the focused cell, with the option chosen in the trace back control.
- **Escape** clears the pin. If nothing is pinned, Escape falls through to the player and pauses playback.
- **Player keys do not fire inside a grid.** Space, Left and Right arrows, Up and Down arrows, Shift+arrows, Home and End are grid keys while focus is in the grid. The transport buttons pass the arrow keys, Home, End, Shift with the arrows, Up and Down to the player (W-3). Space and Enter stay the button's own, so Space on a transport button plays or pauses once. The slider, the speed select, the text fields, the grids and the round strip keep their own keys (Phase 1 rule).
- **Focus after a picture change (W-3):** when a step removes the element that has focus (the S-box table, a state grid or a bit grid of the old picture), focus moves to the player root, which is a stable element inside the player (tabindex -1). It moves without scrolling the page and with no announcement of its own. Focus never falls to the body while the learner is in the player. This applies to every picture, not only the S-box.
- **Accessible name of a cell:** "row 1, column 1, byte 1 of 16, value 19, changed in this step" (the parts that apply are included, and the text names the operation). Filler: "row 4, column 4, filler byte, value 00". Pending: "row 1, column 2, not yet computed".
- **Grid name:** "State after SubBytes, round 1, 4 by 4. Column 0 is the first four bytes."
- **Focus ring:** outside the cell, 2px accent, offset 2px (global rule). The current-byte outline is inside the cell, so they stay distinct.
- **Focus never hidden** behind the sticky header or section nav (Phase 1 rule, scroll padding).
- **Replaces** the `aria-activedescendant` model used by the Vigenère tabula recta. That model does not give each cell its own name or position (Choices C13).

### Key schedule view (D-05)

The key schedule is a second player on the How it works section, below the cipher player, with its own transport and its own store (Choices C4). It has its own trace. Step 0 is the start: it shows the cipher key words w0 to w(Nk-1) in the key role, with the same counter convention as the cipher player. After it there is one step per generated word: 40 steps for AES-128 (w4 to w43), 46 for AES-192 (w6 to w51) and 52 for AES-256 (w8 to w59). The counter reads 0 to 40, 0 to 46 and 0 to 52.

```
+-----------------------------------------------------------------+
| Key schedule, AES-128                              Step 0 of 40 |
| Round keys  [0][1][2][3][4][5][6][7][8][9][10]   (strip)        |
|-----------------------------------------------------------------|
| Word w4 = w0 XOR temp                                          |
| temp = SubWord(RotWord(w3)) XOR Rcon[1]                         |
|                                                                 |
|   w3       09 cf 4f 3c       (key, amber)                        |
|   RotWord  cf 4f 3c 09                                          |
|   SubWord  8a 84 eb 01                                          |
|   XOR Rcon 8b 84 eb 01       Rcon[1] = 01                       |
|   w0       2b 7e 15 16       (key, amber)                        |
|   w4       a0 fa fe 17       (intermediate, grey)                |
|-----------------------------------------------------------------|
| Words of round key 1:  a0fafe17  88542cb1  23a33939  2a6c7605  |
| Round key 1 is used by AddRoundKey in round 1.                   |
+-----------------------------------------------------------------+
```

- **Steps:** step 0 is the start (see above). Each later step is one generated word, and its picture is the word's arithmetic. Words where the index is a multiple of Nk use RotWord, SubWord and Rcon. For AES-256, words whose index mod 8 is 4 also apply SubWord, with no RotWord and no Rcon. The step text says which case applies.
- **Words:** each word is one mono 20px cell with eight hex digits. Original key words (w0 to w(Nk-1)) use the key role. Generated words use the intermediate role. The words of the round key in use are outlined (current-byte outline style).
- **Round key strip:** the same strip pattern as the cipher player. Jumping to a round key lands on its first word.
- **Links back:** the AddRoundKey picture in the cipher player links to the key schedule (above). The key schedule has no link back to the cipher player in this phase.
- **Decrypt:** the key schedule view is the same. The text says "Decryption uses round keys from 10 down to 0." (Phase 1 rule: a note, not a change of data.)
- **Round key order:** words are shown as the standard lists them. Round keys are not reversed in the view.

### Flip one bit (avalanche, PLAY-06, D-12)

Placed in How it works, below the key schedule (Choices C6). Title (Heading): "Flip one bit and watch it spread".

```
Flip [ Plaintext | Key ]   Bit [ 0 ] [-][+]   (0 to 127 for the plaintext; 0 to 127, 191 or 255 for keys)
Round 0 line, computed: "Round 0 changes 1 bit" or "Round 0 changes 0 bits" (see Copy below).
Changed bits after each round, out of 128. One small grid per round, with its count under it:
+--------+ +--------+ +--------+ +--------+
|r0 grid | |r1 grid | |r2 grid | |  ...   |
+--------+ +--------+ +--------+ +--------+
   1          16         64          ...
Selected round: 2. Enlarged bit grid, 16 by 8. Changed bits are filled, with 1; unchanged bits are outlined, with 0.
[ enlarged bit grid 16 by 8, round 2 ]
Table alternative: round, changed bits, of 128 (collapsed on desktop, shown on phone).
Measured for this plaintext and this flip. Structure (could affect) is a separate view.
Good diffusion is not proof of security.
```

- **Controls:** Toggle group "Flip" with "Plaintext" and "Key". Number Field "Bit" with the range for the chosen target and key size. Default: input bit 0. The two stepper buttons are named "Decrease bit" and "Increase bit".
- **Round grids:** one small grid per round from 0 to Nr, with the count of changed bits out of 128 written under it. Changed bits are filled with the intermediate role (grey), and unchanged bits are outlined, so the state is readable without colour. The selected round has the accent selected-segment outline. The small grids are buttons in one tab stop, and arrows move between them. There are no bars: the grids and their counts show the same numbers (Choice C19).
- **Enlarged grid:** the selected round, 16 columns by 8 rows, so 128 cells. Each bit is shown as its value, 1 or 0, so the state is readable without colour. Changed bits have the intermediate fill and the text in on-accent colour. The small grids show only fill and outline, and the table alternative gives the count for every round.
- **Fill transition:** 250ms when the flip or the selected round changes. Reduced motion: instant. No transition while the number field is being stepped quickly (the Phase 1 scrub rule, extended to number fields).
- **Announcement:** when the flip changes, the polite region says "Flipped plaintext bit 0. 1 of 128 bits changed after round 0."
- **Decrypt analysis (C-1, W-1):** the three views below the player (Flip one bit, Why the sums balance and the side-channel block) analyse the encryption of the page plaintext. In Encrypt that is the padded input block. In Decrypt it is the decryption the player shows, so the three views are the same in both modes for the same plaintext. In Decrypt only, each view shows one plain line: "Shown for encrypting the plaintext, not for the decryption above."
- **Copy:** the round 0 note depends on the flip and is computed from the trace. An input bit, or a key bit from 0 to 127, changes exactly one bit at round 0. A key bit from 128 upward (AES-192 and AES-256) changes no bits at round 0, because round key 0 is only the first 16 key bytes. Test both cases. No averages from the research are quoted in the page copy. The grids show this flip only.

### What it leaks (D-13)

Heading: "What it leaks". Summary (Body, first): "No statistic here is expected to reveal anything about AES. This is not a proof of security. Real leaks come from misuse and from implementations."

Visual: one pair of SVG histograms (D3 scales, React owns the DOM). Both are 256 bars, one per byte value, from the same 4,096 blocks (65,536 bytes):
- **Output bytes** (ciphertext role, magenta graphic): the encryption of each block. Title: "Output bytes, 4,096 blocks".
- **Input bytes** (plaintext role, blue graphic): a counter, one block per number from 0 to 4,095, in 16 bytes big-endian. Title: "Input bytes, the counter".
- **Reference line:** dotted, text colour, labelled "Uniform, 0.39% per value" at the right end.
- **Height:** 240px desktop, 200px phone. X axis: byte value 0 to 255, ticks at 0, 64, 128, 192, 255.
- **Y scales differ, and the labels say so.** Output bytes: 0 to 1.2 percent, so a flat distribution shows as flat bars near the uniform line. Input bytes: 0 to 100 percent, because about 88 percent of the counter's bytes are zero (14 of the 16 bytes in every block are zero until the counter passes 255). On a 0 to 1.2 percent scale the input bar would leave the chart.

Reading (Body, under the charts): "Output bytes: chi-squared against uniform is {x} with 255 degrees of freedom. For uniform random bytes the average is 255. A value near 255 means no flatness problem was found. It does not show that the cipher is secure." The value {x} is computed by the page from the sample. The design does not fix it, and no figure is written into the copy.

The counter histogram is peaked at 0, because most counter bytes are zero. That contrast is the point: the cipher output is flat, the input is not.

Text alternative: the chi-squared statement and a visually hidden summary for each chart ("Input bytes: 0 is the most common value. Output bytes: no value is much more common than the others.") The second sentence is computed, not written by hand, so it stays true for any sample.

Statement of limits (Body, under the visual, D-13): "A flat histogram does not prove security. Block modes leak more than the block cipher does, and the page for ECB mode is planned. Leaks in use come from misuse, such as reusing a key, and from implementations, such as timing and cache effects. Those are covered under How it breaks."

Computation: the 4,096-block sample is computed on the page's engine. If the measured time in the target browser is over 100ms, the sample moves to a worker and the chart shows "Computing the sample" (Choices C7).

### How it breaks

Heading: "How it breaks". Intro (Body): "Each attack lists what it needs, what it exploits, the result and its complexity. Cause and feasibility are separate. Demo legend: Live means the page runs it on the current input. Text only means the page explains the attack and links to its planned page. Simulated means the page runs a model, not a measurement."

#### AES attack map

Same eight columns as Phase 1 (Attack, Attacker needs, Exploits, Result, Complexity, Cause, Feasibility, Demo). Stacked rows on phone.

| Attack | Attacker needs | Exploits | Result | Complexity | Cause | Feasibility | Demo |
|---|---|---|---|---|---|---|---|
| Square attack, 4 rounds | Chosen plaintexts, 513 for AES-128 (two sets and a check block), and encryption under the key | Balanced sums: after three full rounds, the XOR of one byte over all 256 values is 00 for every byte | Recovers the key of the 4-round cut of the cipher | Chosen plaintexts and per-byte key guesses. Browser time is shown in the runner | Parameters (4 rounds) | Toy parameters only | Live, below |
| Full AES key recovery | Ciphertext and plaintext pairs, and a way to check a key | No practical weakness known in the full cipher | No key recovered | 2^128 keys for exhaustive search, the size of the key space | None known | No practical attack known | Text only |
| Table-lookup timing (cache) | Timing or cache observation on the same machine, and a table-based implementation | Secret-dependent table lookups touch different cache lines | Key bytes can leak in some implementations | Depends on the implementation and the measurement | Implementation | Practical: on some implementations | Simulated, below |

The full-AES row must not name a cause, because no weakness is known. Add the value `none-known` to `AttackCause`, shown as "None known", with a marker and a non-colour cue like the other causes. Vigenère rows do not change (Choices C9). No work figure is shown for published attacks without a cited source (D-31).

#### Runner view switch

Toggle group "View" above the runner, two options: "Run the attack" (default) and "Why the sums balance". One view on screen at a time.

#### Why the sums balance (three-round view)

- **Heading:** "Why the sums balance".
- **Body:** "Fix every byte of the plaintext except byte 0. Let byte 0 take all 256 values. For each byte of the state, XOR the 256 results together."
- **Toggle group** "After round 1", "After round 2", "After round 3". The chosen round sets the grid.
- **Grid:** 4 by 4 state cells showing each byte's XOR sum in hex. Cells with 00 are in the intermediate role.
- **Count line (Label):** "Bytes that sum to 00: 16 of 16." (computed.)
- **Caption (Body):** "The sums after one and two rounds are shown as computed. The balanced-sum property is claimed only after three full rounds. That is the property the attack uses."

#### Run the attack (4-round square attack, D-14)

- **Heading:** "Run the attack on the 4-round cut". The live attack is defined for AES-128 only (D-14). It attacks the 4-round cut of the current AES-128 key. When AES-192 or AES-256 is selected, the Run button is disabled with the reason "This demo needs an AES-128 key. Choose AES-128 to run it." and a button "Switch to AES-128", which follows the key size change rules. No AES-128 count or key recovery step is ever applied to a longer key. The attack receives only plaintexts and ciphertexts from that cut, never the key. The page compares the result with the key afterwards, as on the Vigenère page. Encryption is always the encrypting direction, whatever the mode.
- **Controls:** one mode, "Square attack, 4 rounds". Primary button "Run attack" (accent, 40px desktop, 44px phone).
- **Candidate grid:** a 4 by 4 grid of the 16 round key 4 bytes. Each cell shows how many values are still possible for that byte (text count), and the count drops at each set. Intermediate role throughout the run. Cells reaching 1 keep the count "1" in text.
- **Progress:** determinate bar (Phase 1 runner, 4px, accent fill), with the Label above it and no transition on width.
- **Finished:** the line reads "Finished. The attack used 513 chosen plaintexts." The round key 4 and the cipher key are shown, and the matched or not-matched line then states the result. Recovered role (green star) only if the comparison with the page's key matches. Otherwise the key shows in the intermediate role with "Not matched to the key you used".
- **Cancel attack:** the Phase 1 secondary button, labelled "Cancel attack", visible only while running. Escape cancels when focus is in the runner, in the order given under the Keyboard Map. Results after cancel show as partial, with the unit that was actually counted (WR-04).
- **Reliability:** the page shows the count of plaintexts and the sets used, not a success rate. The attack takes a fixed set of chosen plaintexts, so a correct run gives the same answer each time. Research recovered the key in every run it measured, but that rate is not shown in the page copy. (Choices C18.)

#### Demo box beside the attack (D-15, ATTK-03)

Panel (surface-1, 16px radius, 1px hair border). Heading: "Demo versus real AES". Tag: "Toy parameters" (Label, 600, text-2, 1px solid text-2, no hue).

| Measure | This demo | Full AES-128 |
|---------|-----------|--------------|
| Rounds | 4 | 10 (12 for AES-192, 14 for AES-256) |
| Chosen plaintexts | 513 | Not applicable: no practical attack on full AES needs them |
| Work | Measured in this browser, in ms, after each run | 2^128 keys for exhaustive search |
| Result | Recovers the key of the 4-round cut | No practical attack known |
| Status | Toy parameters only | Secure, as of 2026-12-23 |

Footer (Body, under the table): "Full AES is not broken. This demo attacks a cut of the cipher to 4 rounds. Its result does not carry over to 10 rounds." Work figures for attacks on more rounds are not shown without a cited source (D-31).

Layout: side by side with the runner on desktop, stacked below on tablet and phone.

#### Attacks on implementations (D-16)

A separate block, under its own heading, after the attack map and runner. Heading: "Attacks on implementations, not on AES itself".

Body: "These attacks target how AES is run, such as its timing or its memory access, not the algorithm. This block is a simulated model. It does not measure real timing and does not describe your browser or any real system."

Visual: one row of 16 cells, labelled 0 to f, the cache lines of the model. Cells touched by the first round's table lookups are filled (state role, with a text "touched" tag under each touched cell). Model rule, written beside the visual: "Line = high nibble of the byte entering the first SubBytes, which is plaintext byte XOR key byte. Real table layouts differ."

Caption (Label, the status tag): "Simulated". The status is an explicit word in the heading block, not only in colour.

Phone: the 16 cells wrap into two rows of eight.

### Copy link (SITE-04, D-17, D-18, D-28)

Placed in the input panel, row 3, on the AES page and on the Vigenère page. One shared component.

```
[ Copy link ]   Anyone with this link can see the input and key.
Link length: 1,284 characters. The limit is 2,000.
```

States:
- **Ready:** button "Copy link" (secondary style, 40px). Label line shows the length.
- **Copied:** the polite status line says "Link copied." It stays for 3 seconds, then clears. The button label does not change.
- **Copy refused by the browser:** the polite status line says "Could not copy automatically. Select the link below and copy it." A read-only text field with the link appears below it, full width, selectable, mono 13px, wrapping (not truncated).
- **Too long:** the button label becomes "Too long to share" and the button is disabled. The Label line says "This input would make a link of 2,314 characters. The limit is 2,000. Shorten the text or the key. No link was created." No link is generated, and the link field does not appear (D-28).

The warning "Anyone with this link can see the input and key." is always visible beside the button, before it is used.

The link contains these named fields: version, section, input, key, key size, format, mode and step id. The section field names the section the learner was in when they copied the link. A plain section link, such as a fragment that names a section on its own, keeps working and opens that section with the example input. Section navigation still does not write the fragment (Phase 1 rule). Only the Copy link button writes the state fields.

#### Bad or old link opened

A banner at the top of the How it works section, state-tint, 12px radius (the Phase 1 banner style). It appears above the player, and the page shows the example input.

- **Cannot be read** (bad characters, corrupt data, the payload is too large, or invalid structure): "This link could not be read, so the page shows the example instead. Check that the whole link was copied."
- **Unknown version:** "This link was made by a version of this page that cannot read it. The page shows the example instead."
- **Step not found** (the link names a step this version does not have): the page opens at the start of the operation the step belonged to, if it can be found, and shows "This link points to a step this version does not have. The page opens at the start of its operation." If the operation cannot be found either, it opens at step 0 with the same sentence.

The banner clears when the learner changes the input. It is not dismissible, as with the Phase 1 banner for an invalid key.

### Vigenère page changes

- **Copy link** added to the input panel (row 3), using the shared component. The text cap and the link cap are separate: the player shows up to 400 characters, the analysis up to 4,000, and a link holds up to 2,000 link characters. Text over the link cap shows "Too long to share" (D-28). Research measured about 2,000 English letters fitting a link, so most player texts fit.
- **Reliability note wording (D-24):** the current sentence "the nearest measured length, {m}, is used" becomes "the next longer measured length, {m}, is used". The measured key lengths are 3, 4, 5, 6, 7, 8, 10 and 12, so the substitution is 9 to 10 and 11 to 12, and key lengths 1 and 2 to 3. The sentence names the length the table has and the length asked for. Confirm this list against the data file before the copy ships (Open Items 5).
- **Tabula recta:** the Vigenère table still uses `role="grid"` with `aria-activedescendant` (TabulaRecta.tsx). Phase 2 writes the shared grid for AES, and the Vigenère tabula recta moves to that same grid in this phase (D-23 shared components, Choice C13). This changes the keyboard model only, with no visual change.
- **Phase 1 player keys stay.** Shift+arrows on Vigenère keep "next line (16 characters)". The keyboard map is per algorithm.
- **No other visual change.**

---

## Motion

Phase 1 motion rules hold (200 to 300ms, only when data moves, reduced motion instant, no autoplay, no looping animation). Phase 2 durations:

| Element | Motion | Duration |
|---------|--------|----------|
| Current-byte outline moves in byte mode | Position change on a single step | 200ms |
| Produced cell reveal in byte mode | Opacity from 0 to 1 | 200ms |
| Could-affect source background | Background change on pin, focus or hover | 200ms |
| Changed-cell bar | None (appears with the step) | 0ms |
| Avalanche bit fills, enlarged and small grids | Fill change on a new flip or a new selected round | 250ms |
| Candidate counts (square attack) | None | 0ms |
| Progress bar | None (width set directly, 10 to 20 updates a second) | 0ms |
| Round strip, toggles, Select, Collapsible, Dialog | None | 0ms |

Scrubbing the slider or stepping a number field quickly disables data transitions for the duration, so the picture never lags behind the value.

Reduced motion (`prefers-reduced-motion: reduce`): every duration is 0ms. Playback still advances at the chosen speed, because playback is user-controlled, and it can be paused at any time.

---

## Keyboard Map

Shown from the Keyboard keys button or by pressing `?`. Phase 1 dialog, with AES rows passed in as a prop. The table lists what applies when focus is in the cipher player, and the grid rows apply only inside a grid.

| Key | Action |
|-----|--------|
| Space | Play or pause (not while focus is in a grid or the round strip) |
| Right arrow | Step forward one operation, or one byte in byte mode |
| Left arrow | Step back one operation, or one byte in byte mode |
| Shift + Right arrow | Next round |
| Shift + Left arrow | Previous round |

- **Shift + arrows (W-2):** on the AES cipher player and the key schedule player, Shift + Right moves to the start of the next segment (the next round, or the next round key) and Shift + Left to the start of the previous one, as the round strip does. From the start of the last segment Shift + Right stays put, and from the start of the first segment Shift + Left stays put. In byte mode the segments are the same rounds. On the Vigenère page Shift + arrows move one line of 16 characters on desktop, which is one tape line there (checked at 1280 px). That page has no Enter row for tape cells, because tape cells take pointer clicks only and the tape is one tab stop.
| Home | Go to start (step 0) |
| End | Go to end (last step) |
| Up arrow | Faster (next speed preset) |
| Down arrow | Slower (previous speed preset) |
| Escape | Pause playback, or cancel a running attack when focus is in the runner, or clear a pinned trace when focus is in a grid. The order is in the rule below the table |
| Enter on a round chip | Jump to that round |
| Arrow keys in a grid | Move between cells |
| Home, End in a grid | First or last cell of the row |
| Ctrl + Home, Ctrl + End in a grid | First or last cell of the grid |
| Enter or Space in a grid | Pin what the cell could be affected by |
| Escape in a grid | Clear the pin |
| ? | Show or hide the keyboard map |

Rule: a focused control keeps its own keys. Space and Enter act on a focused button, chip or grid cell, and arrow keys and Home and End move a focused slider, select, chip or grid. In those cases the player shortcut does not also fire (Phase 1 rule). The transport buttons and the Keyboard keys button work everywhere in the player. Escape order, first match wins: (1) an open dialog closes; (2) with focus in a grid and a trace pinned, Escape clears the pin; (3) with focus in the runner and an attack running, Escape cancels the attack; (4) otherwise Escape pauses playback.

Tab order in How it works: round strip (one stop), Show each byte, before grid (one stop), after grid (one stop), trace back group, the S-box Collapsible button, transport buttons, slider, speed select, Keyboard keys, then the pseudocode panel (one stop), then the worked step and explanation (no stops). The key schedule player follows the same order.

---

## Copywriting Contract

Tone: short, direct, technically precise. Audience knows CS basics. No hype, no exclamation marks, no "simply" or "easy". No em dashes in any copy. Every number on the page is computed from the trace or measured on the page, or is a fact from FIPS 197.

| Element | Copy |
|---------|------|
| Primary CTA (attack) | Run attack |
| Cancel attack label (while running) | Cancel attack |
| Primary CTA (share) | Copy link |
| Secondary CTA (input) | Reset to example |
| Reset to example, result | Returns to FIPS 197 Appendix B with AES-128, after the Replace input dialog if the input differs |
| Empty state heading (attack) | No attack run yet |
| Empty state body (attack) | Run the attack to recover the key of the 4-round cut for this key. Results appear here. |
| Empty input (plaintext) | Empty input. All 16 bytes are filler. |
| Quiet line (dependency, card closed) | Hover, focus or tap a byte to see where it came from. |
| Example list | "FIPS 197 Appendix B, AES-128 (default)", "FIPS 197 (2001) Appendix C.1, AES-128", "FIPS 197 (2001) Appendix C.2, AES-192", "FIPS 197 (2001) Appendix C.3, AES-256". Choosing an example sets its key size. C.2 and C.3 must pass their D-31 test checks before release, and are not shown before then (Choices C11, Open Items 4). |
| Key size options | AES-128, 10 rounds. AES-192, 12 rounds. AES-256, 14 rounds. |
| Format options | Text (UTF-8), Hex, Binary, Base64 |
| Stepper names | Decrease bit, Increase bit |
| Key size switch, example loaded | Loaded the FIPS 197 Appendix {app} key for {size}. Then either "The block is the Appendix {app} block." (the block was the example) or "Your block is unchanged." (the block was typed). |
| Source line (Appendix B) | Source: FIPS 197, Appendix B. Matches the published result. |
| Source line (Appendix C.1) | Source: FIPS 197 (2001), Appendix C.1. Matches the published result. |
| Source line (Appendix C.2) | Source: FIPS 197 (2001), Appendix C.2. Matches the published result. |
| Source line (Appendix C.3) | Source: FIPS 197 (2001), Appendix C.3. Matches the published result. |
| Error: plaintext too long | This text is {n} bytes in UTF-8. One block holds 16 bytes, so the page does not encrypt it. Shorten it to 16 bytes or less. Longer input needs a mode of operation, and modes are planned (see ECB mode). Showing results for the last valid input. |
| Error: hex, odd number of digits | Hex needs two digits for each byte. This has {n} digits. Add or remove one digit. Showing results for the last valid input. |
| Error: hex, invalid character | Hex uses 0 to 9 and a to f, in either case. Remove "{char}" at position {pos}. Showing results for the last valid input. |
| Error: hex, too long | This is {n} bytes. One block holds 16. Remove {k} bytes. Modes of operation are planned (see ECB mode). Showing results for the last valid input. |
| Error: binary, invalid character | Binary uses 0 and 1 only. Remove "{char}" at position {pos}. Showing results for the last valid input. |
| Error: binary, length | Binary needs 8 digits for each byte. This has {n} digits. Add or remove {k} digits. Showing results for the last valid input. |
| Error: binary, too long | This is {n} bytes. One block holds 16. Remove {k} bytes. Modes of operation are planned (see ECB mode). Showing results for the last valid input. |
| Error: Base64, invalid character | Base64 uses A to Z, a to z, 0 to 9, + and /, with = only at the end. Remove "{char}" at position {pos}. Showing results for the last valid input. |
| Error: Base64, does not decode | This Base64 does not decode to whole bytes. Check that nothing was cut from the end. Showing results for the last valid input. |
| Error: text format cannot show the bytes | These bytes are not valid UTF-8, so Text cannot show them. The field stays in {format}. The bytes were not changed. |
| Error: key empty | Enter a key. An {size} key is {req} bytes. Showing results for the last valid key and key size: {last}. |
| Error: key wrong length, too short | The {size} key needs {req} bytes. This key has {n} bytes. Keys are not padded. Add {k} bytes. Showing results for the last valid key and key size: {last}. |
| Error: key wrong length, too long | The {size} key needs {req} bytes. This key has {n} bytes. Keys are not padded. Remove {k} bytes. Showing results for the last valid key and key size: {last}. |
| Error: key invalid character | Key contains "{char}" at position {pos}. Use the format you chose for the key field. Showing results for the last valid key and key size: {last}. |
| Banner: key size pair in use | Showing results for {size} with the last valid key: {key}. |
| Share: link copied | Link copied. |
| Share: warning | Anyone with this link can see the input and key. |
| Share: refused by browser | Could not copy automatically. Select the link below and copy it. |
| Share: too long (button) | Too long to share |
| Share: too long (note) | This input would make a link of {n} characters. The limit is 2,000. Shorten the text or the key. No link was created. |
| Share: link length | Link length: {n} characters. The limit is 2,000. |
| Link: cannot be read | This link could not be read, so the page shows the example instead. Check that the whole link was copied. |
| Link: unknown version | This link was made by a version of this page that cannot read it. The page shows the example instead. |
| Link: step not found | This link points to a step this version does not have. The page opens at the start of its operation. |
| Header line, round | Encrypt, round {r} of {Nr}, {operation}. Decrypt, round {r} of {Nr}, {operation}. |
| Header line, start | Encrypt, start. Decrypt, start. |
| Counter | Step {i} of {last} |
| Counter, byte mode | Step {i} of {last}, byte {b} of 16 |
| Toggle: byte mode | Show each byte |
| Helper: byte mode | Operation steps: 0 to {opLast}. Byte steps: 0 to {byteLast}. |
| Notice: switch to bytes | Showing each byte of {operation}, round {r}. Byte {b} of 16. |
| Notice: switch to operations | Showing {operation}, round {r}, for all 16 bytes. |
| Round strip label | Round |
| Round chip, current | {r} {operation}, for example 1 SubBytes. At the start step: {r} Start, where r is 0 in encrypt and Nr in decrypt. |
| Round line, phone (below the strip) | Current operation: {operation}. |
| Avalanche round grid name | Round {r}: {n} of 128 bits changed. |
| Could affect, one step | Could affect this byte: {n} bytes of the state before this step. |
| Could affect, start of round | Could affect this byte: {n} bytes at the start of this round. |
| Could affect, input | Could affect this byte: {n} input bytes. |
| Could affect, note | This shows which bytes the operation reads. It does not measure how much a change to them would change this byte. |
| Pinned tag | pinned. Escape clears it. |
| Trace back options | One step, Start of round, Input |
| Operation: start, what happens | The 16 input bytes are loaded into the state, one column at a time. |
| Operation: start, what it is for | The state at step 0 is the input, so each later value can be checked against it. |
| Operation: AddRoundKey, round 0, what happens | Each state byte is XORed with the matching byte of the cipher key. |
| Operation: AddRoundKey, round 0, what it is for | This is the first use of the key. After it, the state is input XOR key. |
| Operation: SubBytes, what happens | Each byte is replaced by its S-box value. The S-box looks up the byte's row and column in a fixed 16 by 16 table. |
| Operation: SubBytes, what it is for | The lookup is the only non-linear step in AES, so the cipher is not a set of linear equations. |
| Operation: ShiftRows, what happens | Row 0 stays. Row 1 shifts left by 1 byte, row 2 by 2 and row 3 by 3. |
| Operation: ShiftRows, what it is for | Bytes from one column move into other columns, so the next MixColumns mixes bytes from different columns. |
| Operation: MixColumns, what happens | Each column is multiplied by one fixed 4 by 4 matrix. The arithmetic is in GF(2^8), in the note below. |
| Operation: MixColumns, what it is for | Each output byte depends on all four bytes of its column, so a change to one byte reaches the whole column. |
| Operation: AddRoundKey, round r, what happens | Each state byte is XORed with the matching byte of round key {r}. |
| Operation: AddRoundKey, round r, what it is for | The round key is where the secret key enters each round, so every round depends on the key. Round key {r} is in the key schedule: open words {4r} to {4r+3}. |
| Operation: last round (no MixColumns), what happens | Round {Nr} has SubBytes, ShiftRows and AddRoundKey. It has no MixColumns. |
| Operation: last round (no MixColumns), what it is for | The standard defines the last round this way, so the output is AES ciphertext. |
| Operation: InvShiftRows, what happens | Row 1 shifts right by 1 byte, row 2 by 2 and row 3 by 3. |
| Operation: InvShiftRows, what it is for | This undoes ShiftRows, so each byte returns to the column it came from. |
| Operation: InvSubBytes, what happens | Each byte is replaced by its inverse S-box value. |
| Operation: InvSubBytes, what it is for | This undoes SubBytes, so the lookups run in reverse order. |
| Operation: InvMixColumns, what happens | Each column is multiplied by the inverse matrix. |
| Operation: InvMixColumns, what it is for | This undoes MixColumns. Decryption runs the same rounds as encryption, in reverse. |
| Operation: decrypt AddRoundKey, what happens | Each state byte is XORed with round key {r}, the same key used for that round in encryption. |
| Operation: decrypt AddRoundKey, what it is for | XOR undoes itself, so the same key bytes remove what AddRoundKey added. |
| Operation: decrypt round 0, what happens | Round 0 has InvShiftRows, InvSubBytes and AddRoundKey. It has no InvMixColumns. |
| Operation: decrypt round 0, what it is for | This mirrors the encryption round that has no MixColumns, and it ends with the cipher key. |
| Operation: picture label, S-box | Example: byte {b}, input {hex}. In decrypt: inverse S-box. |
| Operation: picture label, ShiftRows | Row 1 shifts 1 byte, row 2 shifts 2 bytes, row 3 shifts 3 bytes. |
| Operation: picture label, MixColumns | Column {c} before: {hex}. After: {hex}. |
| Operation: picture label, AddRoundKey | State byte, round key byte and result, as bits. |
| Note: Finite field arithmetic (Collapsible title) | Finite field arithmetic |
| Note body: finite field | Each byte is read as a polynomial with 8 coefficients of 0 or 1. Multiplying by 02 shifts the byte left. If the top bit was set, the result is XORed with 1B (hex), which is the reduction by x^8 + x^4 + x^3 + x + 1 (hex 11B). For example, 02 times 87 is 15 (hex). Addition is XOR. |
| Note: Round structure (Collapsible title) | Round structure |
| Note body: round structure | Rounds 1 to Nr-1 have four operations: SubBytes, ShiftRows, MixColumns and AddRoundKey. The last round has three: SubBytes, ShiftRows and AddRoundKey. The standard defines it this way, so the page follows FIPS 197 round by round. |
| Pseudocode listing (encrypt) | See Pseudocode listing below. |
| Worked step title | Worked step |
| What happens title | What happens |
| What it is for title | What it is for |
| Key schedule title | Key schedule |
| Key schedule, start, what happens | The cipher key is the first {Nk} words, w0 to w{Nk-1}, in the key role. |
| Key schedule, start, what it is for | Each later word is built from earlier words, so each one can be checked against the words before it. |
| Key schedule, step counter | Step {i} of {last}, where {last} is 40, 46 or 52 for AES-128, AES-192 and AES-256 |
| Key schedule, step text (general) | Word w{i} = w{i-Nk} XOR temp. Words where i is a multiple of {Nk} use temp = SubWord(RotWord(w{i-1})) XOR Rcon[{i/Nk}]. |
| Key schedule, step text (AES-256 extra) | For AES-256, words where i mod 8 is 4 also use temp = SubWord(w{i-1}). There is no RotWord and no Rcon. |
| Key schedule, decrypt note | Decryption uses round keys from {Nr} down to 0. |
| Avalanche title | Flip one bit and watch it spread |
| Avalanche controls | Flip, Input, Key, Bit |
| Avalanche round 0 note, one bit | Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR. |
| Avalanche round 0 note, no bits | Round 0 changes no bits: this key bit is not part of round key 0. |
| Avalanche announcement | Flipped {target} bit {n}. {changed} of 128 bits changed after round {r}. |
| Avalanche caption | Measured for this plaintext and this flip. Structure (could affect) is a separate view. |
| Avalanche limit | Good diffusion is not proof of security. |
| Avalanche, grid and bar | No bars. One small grid per round, and one enlarged grid for the selected round (Choice C19). |
| What it leaks summary | No statistic here is expected to reveal anything about AES. This is not a proof of security. Real leaks come from misuse and from implementations. |
| What it leaks, chart titles | Output bytes, 4,096 blocks. Input bytes, the counter. |
| What it leaks, chi-squared | Chi-squared against uniform: {x} with 255 degrees of freedom. For uniform random bytes the average is 255. A value near 255 means no flatness problem was found. It does not show that the cipher is secure. |
| What it leaks, limits | A flat histogram does not prove security. Block modes leak more than the block cipher does, and the page for ECB mode is planned. Leaks in use come from misuse, such as reusing a key, and from implementations, such as timing and cache effects. |
| What it leaks, computing | Computing the sample |
| Attack map intro | Each attack lists what it needs, what it exploits, the result and its complexity. Cause and feasibility are separate. |
| Attack map, cause (full AES) | None known |
| Attack map legend (added) | Simulated means the page runs a model, not a measurement. |
| Runner view switch | Run the attack, Why the sums balance |
| Why the sums balance, body | Fix every byte of the plaintext except byte 0. Let byte 0 take all 256 values. For each byte of the state, XOR the 256 results together. |
| Why the sums balance, count | Bytes that sum to 00: {n} of 16. |
| Why the sums balance, caption | The sums after one and two rounds are shown as computed. The balanced-sum property is claimed only after three full rounds. That is the property the attack uses. |
| Runner heading | Run the attack on the 4-round cut |
| Runner note | The attack receives only plaintexts and ciphertexts from the 4-round cut, never the key. The page compares the result with your key afterwards. |
| Progress: encryption | Encrypting set {s} of 2: {n} of 256 plaintexts |
| Progress: elimination | Eliminating candidates for round key byte {i} of 16: {n} left |
| Progress: recovery | Recovering round key 4 from the candidates |
| Progress: schedule | Reversing the key schedule to the cipher key |
| Attack done | Finished. The attack used 513 chosen plaintexts. |
| Attack done, matched | Recovered the cipher key. It matches the key you used. |
| Attack done, not matched | Not matched to the key you used. The key is shown as a candidate only. |
| Reliability: key length not in the table | Key length {asked} is not in the measured table, so the next longer measured length, {m}, is used. Used with the Vigenère reliability note (D-24). Key lengths 9 and 11 map to 10 and 12. |
| Attack partial, cancelled before any set | Cancelled before any set finished. No key recovered yet. |
| Attack partial, cancelled in set 1 (under 256 plaintexts) | Cancelled during set 1 of 2. No key recovered yet. |
| Attack partial, cancelled after set 1 (exactly 256 plaintexts) | Cancelled after set 1 of 2. No key recovered yet. |
| Attack partial, cancelled in set 2 (257 to 511 plaintexts) | Cancelled during set 2 of 2. No key recovered yet. |
| Attack partial, cancelled after set 2 (512 plaintexts) | Cancelled after set 2 of 2. No key recovered yet. |
| Attack error, no key recovered (W-7) | No key recovered: {reason}. No key is shown. |
| Attack failed | The attack stopped: {reason}. Your input is unchanged. Run it again. |
| Attack disabled, key invalid | (removed, review I-4: the page always passes an AES-128 key of 16 bytes, so no key reason can show. The key size reason stays.) |
| Attack disabled, key size | This demo needs an AES-128 key. Choose AES-128 to run it. |
| Attack key size button | Switch to AES-128 |
| Attack cancelled by input change | Input changed, so the attack was cancelled. Run it again on the new input. |
| Demo title | Demo versus real AES |
| Demo tag | Toy parameters |
| Demo footer | Full AES is not broken. This demo attacks a cut of the cipher to 4 rounds. Its result does not carry over to 10 rounds. |
| Side-channel heading | Attacks on implementations, not on AES itself |
| Side-channel body | These attacks target how AES is run, such as its timing or its memory access, not the algorithm. This block is a simulated model. It does not measure real timing and does not describe your browser or any real system. |
| Side-channel rule | Line = high nibble of the byte entering the first SubBytes, which is plaintext byte XOR key byte. Real table layouts differ. |
| Side-channel tag | Simulated |
| Overview summary | AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key. Each round applies SubBytes, ShiftRows, MixColumns and AddRoundKey, and the key schedule expands the key into one round key for each round. This page shows one block, round by round. For the FIPS 197 Appendix B example, every round value can be checked against the standard. |
| Overview fact: block size | 128 bits (16 bytes) |
| Overview fact: key size | 128, 192 or 256 bits: 16, 24 or 32 bytes, with exactly that many bytes. No padding. |
| Overview fact: rounds | 10, 12 or 14 |
| Overview fact: round | SubBytes, ShiftRows, MixColumns, AddRoundKey. The last round has no MixColumns. |
| Overview fact: standard | FIPS 197 (2001), with the 2023 update |
| Overview fact: security status | Secure, as of 2026-12-23 |
| Overview fact: quantum | No marker. Grover's search needs about 2^64 evaluations to search a 128-bit key (Grover, 1996), so the 256-bit key is the safer choice when that matters. |
| Overview note: rounds (Collapsible) | Round structure (see the note above) |
| Overview note: field arithmetic (Collapsible) | Finite field arithmetic (see the note above) |
| Teaching-only notice | As Phase 1 |
| Planned mode link | Modes of operation are planned, see ECB mode. |
| Theme label and options | As Phase 1 |

**Pseudocode listing (encrypt, AES-128 and up).** Ids are stable. The listing is the same for all key sizes, with Nr set by the key size.

```
1  state <- input block, column by column               load
2  state <- state XOR round key 0                        ark0
3  for round r = 1 to Nr - 1:                            loop
4    state <- SubBytes(state)                            sub
5    state <- ShiftRows(state)                           shift
6    state <- MixColumns(state)                          mix
7    state <- state XOR round key r                      ark
8  state <- SubBytes(state)                              sub-last
9  state <- ShiftRows(state)                             shift-last
10 state <- state XOR round key Nr                       ark-last
11 output state as ciphertext                            out
```

The decryption listing uses the ids below. Its loop runs from Nr-1 down to 1, and round 0 uses `inv-shift-last`, `inv-sub-last` and `ark-last` as the last ids. Every id appears on its line, and the cipher player's operation names follow these ids.

```
1  state <- input block, column by column               load
2  state <- state XOR round key Nr                      ark0
3  for round r = Nr-1 down to 1:                        loop
4    state <- InvShiftRows(state)                       inv-shift
5    state <- InvSubBytes(state)                        inv-sub
6    state <- state XOR round key r                     ark
7    state <- InvMixColumns(state)                      inv-mix
8  state <- InvShiftRows(state)                         inv-shift-last
9  state <- InvSubBytes(state)                          inv-sub-last
10 state <- state XOR round key 0                       ark-last
11 output state as plaintext                            out
```

---

## UI Considerations

Applicable state considerations resolved: 24 covered, 2 backstop, 0 unresolved.

| Category | Element(s) | Status | Resolution / Reason |
|----------|------------|--------|---------------------|
| empty | Plaintext field (form) | ✅ covered | Empty input is valid: all 16 bytes are filler, with the empty input copy |
| empty | Could-affect card (static-content) | ✅ covered | Quiet line until a byte is hovered, focused or tapped; the card and trace back options then open (Dependency highlighting) |
| empty | Attack results before run (list-collection) | ✅ covered | "No attack run yet" copy |
| loading | Algorithm page chunk (static-content) | ✅ covered | "Loading this page" text, as Phase 1 |
| loading | Attack runner after Run (interactive-control) | ✅ covered | "Encrypting set 1 of 2" with a 0 percent bar; Run shows the busy state and is not re-activated |
| loading | Attack worker preload (D-22) | 🧪 backstop | Not visible. A browser test checks that the worker is created before Run is pressed |
| error | Plaintext, key and format errors (form) | ✅ covered | One message per error in the Copywriting Contract, last valid input or key stays in use with a banner |
| error | Copy link (interactive-control) | ✅ covered | Too long, refused and copied states, each with copy |
| error | Bad or old link (static-content) | ✅ covered | Banner with the example input and the reason |
| error | Attack runner (interactive-control) | ✅ covered | "The attack stopped" copy; input unchanged |
| populated | State grids (static-content) | ✅ covered | Default FIPS 197 Appendix B example fills all cells |
| populated | Round strip (list-collection) | ✅ covered | 11 chips for AES-128, 13 for AES-192, 15 for AES-256 |
| partial | Attack after cancel (list-collection) | ✅ covered | "Partial" label with the unit actually counted |
| partial | Format switch when bytes are not text (form) | ✅ covered | Field stays in Hex; message says the bytes were not changed |
| overflow | Round strip at each width (list-collection) | ✅ covered | Scrolls inside its own box where the chips and the current name do not fit; current chip kept in view (Round strip widths) |
| overflow | Pseudocode long line (static-content) | ✅ covered | Lines do not wrap; the panel scrolls horizontally and takes one tab stop |
| overflow | Attack map on phone (list-collection) | ✅ covered | Stacked rows, no horizontal table scroll on phone |
| overflow | Full S-box table (static-content) | ✅ covered | Horizontal scroll inside its box, on desktop and phone |
| overflow | Share link text (interactive-control) | ✅ covered | The link wraps in its read-only field and is never truncated |
| zero-one-many | Plaintext with 0, 1 and 16 bytes (form) | ✅ covered | 0 is all filler; 1 leaves 15 filler bytes; 16 leaves none |
| zero-one-many | Flip bit range by key size (form) | ✅ covered | Input 0 to 127; key 0 to 127, 191 or 255 for AES-128, 192 and 256 |
| error | Key size switch with a typed key of the wrong length (form) | ✅ covered | The error names the bytes to add or remove; the last valid key and size stay in use with the banner |
| populated | Avalanche round grids (static-content) | ✅ covered | One small grid per round with its count, and the enlarged grid for the selected round; the table gives every count |
| long-text | Text with multi-byte characters (form) | ✅ covered | Counted in bytes; the field wraps and the count shows the byte total |
| long-text | Binary and Base64 for a full block (static-content) | ✅ covered | Fields wrap inside their box; the grouped display wraps by byte |
| long-text | KaTeX worked step at 320px (static-content) | 🧪 backstop | Formula scrolls inside its panel, checked by a visual test at 320px |

---

## Accessibility Requirements

Phase 1 requirements apply (QUAL-01 to QUAL-04, checked by automated tests where possible). Phase 2 additions:

- **Grids:** each state grid is one tab stop with arrow movement (roving index). Each cell has a name with its row, column, value, change and, in byte mode, its byte index. The grid's `aria-describedby` points at the operation sentence.
- **Round strip and avalanche round selector:** one tab stop each, arrows move, Enter or Space act. Each chip names its round and whether it is the current one.
- **Dependency:** the pinned or focused state is spoken once, in the polite region. It is never repeated on every keystroke.
- **Charts:** every chart has a text alternative. Output and input histograms have a visually hidden summary and the chi-squared sentence. The bit grids have a table of round, changed bits and "of 128". The three-round grid has a count line. The S-box picture has the row as text.
- **Colour:** each role keeps its marker, border style and text label. Changed cells keep their weight and bar. Pinned and could-affect states keep their dashed outline and their words. Bits keep their 1 and 0 text. Filler keeps its hatch and word. Each status keeps its icon and word.
- **Targets:** interactive targets are at least 24px and 44px on phone (WCAG 2.5.8). State cells are 48px on phone and are tappable for pinning. The avalanche small grid buttons are at least 44px high on phone.
- **Dragging:** the transport slider keeps its step buttons and keyboard control (WCAG 2.5.7). The bit number field keeps its steppers, named "Decrease bit" and "Increase bit".
- **Focus:** focus order follows reading order (header, input panel, section nav, section content). Focus is never hidden behind the sticky bars. Focus is kept on the control or the result heading when an attack runs (WR-10).
- **Live announcements:** input messages after 300ms; the explanation after manual steps only; the could-affect card on focus and pin, not during playback; attack start, finish, cancel and failure, and the completion of each set, but not each progress tick (WR-11).
- **Reduced motion:** Motion table. All functionality identical.
- **Language:** `en`. Hex, binary and Base64 values are announced as their characters, with the prefix "hex" or "binary" in the field label, not in the value.

---

## Phase 1 Carry-Overs and Regression Guards

01-REVIEW-FIX.md records all 29 Phase 1 findings as fixed. The guards below are the Phase 1 rules that AES repeats. Each one is a regression test for Phase 2, not a new feature.

| Guard | Phase 1 source | Where Phase 2 repeats it |
|-------|----------------|--------------------------|
| Clamp the index at render | CR-01 | Granularity switch, round jump, key size change and the key schedule player |
| Any input, key, mode or key-size change clears a finished or cancelled attack result | CR-02 | Square attack and the three-round view. A format change does not clear results, because the bytes do not change |
| Label partial results by the unit actually counted | WR-04 | "keys tried", "sets", "steps" for the square attack |
| Focus follows the step in a grid | WR-12 | The current cell resets to the cell the step writes |
| Ignore Ctrl, Alt and Meta chords in player keys | WR-13 | All new keys, including grid keys |
| Disabled buttons give a reason | WR-14 | Run attack and Copy link (too long) |
| Tests check the rendered link, not the data | WR-16 | The AES attack map link to the planned ECB page |
| Show each example's source | WR-18 | Source line for FIPS 197 Appendix B and Appendix C.1 |
| Tests assert step ids and round states, not only output | WR-22 | Round state tests against FIPS 197 for each operation |
| Test each selector against the rendered DOM | WR-23 | Round strip, grid cells, byte toggle and bit grid |
| Every example decrypts to its plaintext | WR-08 | Each AES example carries its ciphertext, and the Decrypt mode uses it |
| Choosing an example uses the same confirmation as Reset | WR-09 | AES example Select |

Carried items from Phase 1 that Phase 2 still owns (from 02-CONTEXT.md, D-22 to D-24):
- **D-22:** the attack worker is created in advance, so the first attack does not wait on the network. No visible change.
- **D-23:** InputPanel, RankedTable and ReliabilityHint move back to shared components. The AES input panel is different (a format per field, a key size control, filler), so the shared piece is the panel shell and the field header, with wording passed in. No visual change to the Vigenère page.
- **D-24:** the flaky section-navigation test waits for the settled state. The reliability wording changes as in Vigenère page changes.

---

## Open Items for the Planner

These are recorded decisions and checks. None blocks the contract.

1. **No learner test:** the user removed learner testing from the plan. Do not add one as a task or a gate.
2. **Accessibility pass:** a screen reader pass on the AES grid and the round strip is required before close (Phase 1 carried this to Phase 2, as an open item in STATE.md).
3. **Type-size drift:** the code uses 12px, 14px and 18px in places. Phase 2 moves each to 13px or 16px so the page keeps the four-size scale.
4. **AES-192 and Appendix C values:** the AES-192 and Appendix C.2 and C.3 example values are added to the Example list only after each is checked against the published document (D-31). The page computes its own output; the "Matches the published result" phrase appears only after the check. Until then the list holds Appendix B and Appendix C.1. C.2 and C.3 must pass in tests before release, so the list never shows them unchecked (F19).
5. **Reliability key lengths:** confirm the measured key length list (3, 4, 5, 6, 7, 8, 10, 12) in the data file before the D-24 sentence ships. Key length 9 maps to 10, and 11 maps to 12.
6. **Work figures:** the demo box shows no literature work figure for attacks on more rounds (D-31). If one is added later, it needs a cited source.
7. **Tex role sentinel:** add `state` to `ROLE_TEX_COLOURS` and `ROLE_CLASSES`, with a test that the worked step uses the grey role class.
8. **Icon map:** add `arrow_downward`, `arrow_forward` and `check` to `Icon.tsx`, from `@material-symbols/svg-400`.
9. **Pseudocode role colouring:** the regex that colours `P`, `K` and `C` becomes a per-algorithm name list, so the AES listing is not coloured by accident.
10. **Player props:** `modeLabel`, the header text, the keyboard map rows and the tape window visibility become props, or a per-algorithm configuration. The counter convention follows Phase 1.
11. **Base UI version:** the repository has 1.9.0 installed. The contract records 1.9.0. CLAUDE.md and the Phase 1 contract say 1.10.0. The stack record should be corrected when the next dependency update happens.
12. **Leak sample timing:** measure the 4,096-block computation in the target browser. Move it to the worker if it takes over 100ms (Choices C7).
13. **Grid pattern:** the roving grid is written in Phase 2 for AES. The Vigenère tabula recta is the second user. Record the grid's API so Phase 3 onwards reuse it.
14. **Final round copy:** the copy says the standard defines the last round without MixColumns and does not give a reason. Check the FIPS 197 text before adding any reason.
15. **Trace back counts:** the "could affect" counts come from the trace links. The planner's test compares them with the engine's structural sets: 1 byte for SubBytes, ShiftRows and the state byte in AddRoundKey, 4 bytes for MixColumns in one column, and 4 bytes at the start of a round for one round back.

---

## Choices to Confirm

These are real toss-ups. Each has a default in this contract, and the user or planner can change it.

| ID | Choice in this contract | Alternative | Why this default |
|----|-------------------------|-------------|------------------|
| C1 | A size change loads the Appendix C key for the new size when the key is still the example key. A typed key is kept, and a length mismatch keeps the last valid key and size as a pair, with an error | Keep the key and show an error on the first switch | The example switch works first time, a typed key is never replaced, and keys are never padded |
| C2 | "Show each byte" applies to all four operations, with MixColumns per column | Byte steps only for SubBytes and AddRoundKey | One rule for every operation |
| C3 | Round 0 holds the start step and the first AddRoundKey in one chip in encrypt. In decrypt, round Nr holds them | A separate "Start" chip | Fewer chips on phone; the start is step 0 inside round 0 |
| C4 | Key schedule is a second player with its own transport | One player with a view switch | Keeps each trace and index separate, as the Phase 1 store rules require |
| C5 | Tap or click pins the dependency highlight; Escape or a second tap clears it | Hover only, with a long press on touch | Touch has no hover; pinning gives the same result by mouse |
| C6 | Flip one bit sits in How it works, below the key schedule | In What it leaks | It is about how changes spread through rounds, not a statistic |
| C7 | The leak sample is 4,096 blocks, computed on the page, moved to a worker if over 100ms | A fixed sample shipped as data | Live, honest, and checked by the test |
| C8 | Side-channel feasibility is "Practical: on some implementations", with the existing feasibility words | A new feasibility word, "Implementation dependent" | Uses the existing enum; the note carries the qualifier |
| C9 | Full-AES cause is a new value, "None known" | `algorithm` with the note "no weakness known" | Listing full AES under a weakness of the algorithm would mislead |
| C10 | The default example's format is Hex | Text | The block is not printable text, so Hex is the only format that shows it exactly |
| C11 | Appendix B, C.1, C.2 and C.3 are in the Example list. C.2 and C.3 must pass their D-31 tests before release | Keep only Appendix B and C.1 for AES-128 | The key size switch needs an AES-192 and an AES-256 example. D-31 requires the test check first |
| C12 | Round strip scrolls inside its box wherever its chips and current name do not fit (Round strip widths) | Two rows of chips on phone | One row is easier to scan and keeps the current chip in view |
| C13 | The Vigenère tabula recta moves to the shared roving grid in this phase | Leave the Vigenère table as it is | One grid pattern across the site, and D-23 asks for shared components |
| C14 | No quantum marker on the AES badge; a note in the facts | A quantum marker | The marker means a public-key break by a quantum algorithm; the note explains the search effect |
| C15 | Trace back defaults to One step | Start of round | Smallest change first; the other two are one click away |
| C16 | Decrypt round strip runs 10 down to 0, left to right | 0 to 10 in numeric order | Follows the order the trace runs in |
| C17 | Counter shows the last step index (Phase 1 convention), so AES-128 operations read "of 40" | Show the count of positions (41) | Matches the Vigenère counter, so the two pages read alike |
| C18 | The square attack shows counts and sets, not a success rate | A success rate | The attack is deterministic for a correct run, so a rate would be invented |
| C19 | Avalanche shows one small grid per round, with its count, and one enlarged grid for the selected round. No bar chart | Keep bars beside the grids | The bars show the same counts that the grids and their table already give, and the grids show the bits themselves (D-12) |

---

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|----------|-------------|-------------|
| shadcn official | none (shadcn not initialised) | not applicable |
| Third-party registries | none declared | not applicable |

Base UI, Material Symbols, Fontsource and KaTeX are npm dependencies (see Design System). They are not UI registry blocks. The fflate and valibot additions for share links are dependencies that need the user's approval (D-30). They are not UI blocks and are not part of this contract.

---

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS (omitted: Tool is none)

**Approval:** approved 2026-12-23. The second check passed five dimensions and blocked two (avalanche cell sizes, and the attack scope for longer keys). The orchestrator fixed both and the five flags after that check. No third check was run on those edits.
