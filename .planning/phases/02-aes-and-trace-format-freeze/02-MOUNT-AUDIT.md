# Phase 02: Mount Audit (AES and Vigenère pages)

Every visible element of the UI contract (02-UI-SPEC.md) on the AES page and the Vigenère page, with the plan that builds it, the plan that mounts it on the page, and the test that proves it. Plan 23 Task 3 checks the built page against these rows.

## How to read this table

- **ID prefix:** rows named AES-NN are on the AES page and rows named VIG-NN are on the Vigenère page. Plan 23 Test five reads only the AES rows.
- **Shown when:** `load` means the element is on the page at the default state (the Appendix B example, encrypt, AES-128, step 0, operation granularity, not byte mode). Any other value names the action that shows it. Plan 23 Test five checks each AES row with `load` and a text value on the built AES page. Rows with another value, and all VIG rows, are checked by the test named in their proving column.
- **Visible text:** the exact string from the Copywriting Contract or the wireframe. `not text` marks a graphic, a grid cell, an icon or a control that has no text of its own. Those rows are covered by the named test.
- **Building plan:** the plan that writes the component or the copy. `Phase 1` means the element already exists and this phase keeps it.
- **Mounting plan:** the plan that places the element on the page, or confirms its placement.
- **Proving test:** the test file and the test title. Phase 1 titles are quoted from their files. Titles of tests added in this phase are the ones written in the named plan.
- Every cell is filled. Plan 23 greps this file for empty cells.

## AES page

| ID | Element (UI spec section) | Shown when | Visible text | Building plan | Mounting plan | Proving test |
|----|---------------------------|------------|--------------|---------------|---------------|--------------|
| AES-01 | Breadcrumb (Algorithm header) | load | All pages / Block | 02-20 (AlgorithmHeader, Phase 1 component) | 02-20 | tests/ui/aes/page.test.tsx :: heading and breadcrumb visible |
| AES-02 | Title (Algorithm header) | load | AES | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: heading AES visible |
| AES-03 | Subtitle (Algorithm header) | load | A block cipher for one 16-byte block at a time, with 128, 192 or 256-bit keys. | 02-20 (manifest.ts) | 02-20 | tests/ui/aes/page.test.tsx :: subtitle text |
| AES-04 | Secure badge (Algorithm header) | load | Secure | 02-20 (Phase 1 StatusBadge, AES facts) | 02-20 | tests/ui/aes/page.test.tsx :: Secure status text |
| AES-05 | Status date (Algorithm header) | load | as of 2026-12-23 | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: Secure status text contains as of 2026-12-23 |
| AES-06 | Teaching-only notice (Algorithm header) | load | For teaching only. | Phase 1 (TeachingNotice) | 02-20 | tests/ui/aes/page.test.tsx :: teaching notice text visible |
| AES-07 | SectionNav label Overview (PAGE-01) | load | Overview | 02-20 (sections prop), Phase 1 SectionNav | 02-20 | tests/ui/aes/page.test.tsx :: SectionNav shows the four labels |
| AES-08 | SectionNav label How it works (PAGE-01) | load | How it works | 03, Phase 1 | 02-20 | tests/ui/aes/page.test.tsx :: SectionNav shows the four labels |
| AES-09 | SectionNav label What it leaks (PAGE-01) | load | What it leaks | 03, Phase 1 | 02-27 (section mounted in part 2) | tests/ui/aes/sections.test.tsx :: section id what-it-leaks present |
| AES-10 | SectionNav label How it breaks (PAGE-01) | load | How it breaks | 02-20 (sections prop), Phase 1 SectionNav | 02-27 (section mounted in part 2) | tests/ui/aes/sections.test.tsx :: section id how-it-breaks present |
| AES-11 | Overview summary (Copywriting Contract) | load | AES encrypts one 16-byte block at a time with a 128, 192 or 256-bit key. | 02-20 (manifest.ts summary) | 02-20 | tests/ui/aes/page.test.tsx :: summary sentence visible |
| AES-12 | Overview formula, encryption (KaTeX) | load | not text (KaTeX render of C = AES_K(P)) | 02-20 (manifest formulaGeneral, Phase 1 Tex) | 02-20 | tests/ui/aes/page.test.tsx :: general formula renders |
| AES-13 | Overview formula, decryption (KaTeX) | load | not text (KaTeX render of P = AES_K^-1(C)) | 02-20 (manifest formulaDecrypt) | 02-20 | tests/ui/aes/page.test.tsx :: decrypt formula renders |
| AES-14 | Overview fact, block size | load | 128 bits (16 bytes) | 02-20 (manifest facts) | 02-20 | tests/ui/aes/page.test.tsx :: block size fact visible |
| AES-15 | Overview fact, key size | load | 128, 192 or 256 bits: 16, 24 or 32 bytes, with exactly that many bytes. No padding. | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: key size fact visible |
| AES-16 | Overview fact, rounds | load | 10, 12 or 14 | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: rounds fact visible |
| AES-17 | Overview fact, round | load | SubBytes, ShiftRows, MixColumns, AddRoundKey. The last round has no MixColumns. | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: round fact visible |
| AES-18 | Overview fact, standard | load | FIPS 197 (2001), with the 2023 update | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: standard fact visible |
| AES-19 | Overview fact, security status | load | Secure, as of 2026-12-23 | 02-20 | 02-20 | tests/ui/aes/page.test.tsx :: Overview status and date (PAGE-02) |
| AES-20 | Overview fact, quantum note (no marker) | load | No marker. Grover's search needs about 2^64 evaluations to search a 128-bit key (Grover, 1996), so the 256-bit key is the safer choice when that matters. | 02-20 (manifest quantum) | 02-20 | tests/ui/aes/page.test.tsx :: quantum line visible and no quantum marker |
| AES-21 | Overview note, Round structure (Collapsible, closed) | load | Round structure | 02-17 (RoundStructureNote) | 02-20 | tests/ui/aes/operations.test.tsx :: RoundStructureNote closed by default; tests/ui/aes/page.test.tsx :: Overview note present |
| AES-22 | Overview note, Finite field arithmetic (Collapsible, closed) | load | Finite field arithmetic | 02-17 (FiniteFieldNote) | 02-20 | tests/ui/aes/operations.test.tsx :: FiniteFieldNote closed by default; tests/ui/aes/page.test.tsx :: Overview note present |
| AES-23 | Mode toggle, Encrypt | load | Encrypt | 02-12 (panel), Phase 1 ToggleGroup | 02-20 | tests/ui/aes/page.test.tsx :: mode toggle shows Encrypt and Decrypt |
| AES-24 | Mode toggle, Decrypt | load | Decrypt | 02-12, Phase 1 ToggleGroup | 02-20 | tests/ui/aes/page.test.tsx :: mode toggle shows Encrypt and Decrypt |
| AES-25 | Input label, plaintext | load | Plaintext | 02-12 (AES input panel) | 02-20 | tests/ui/aes/input.test.tsx :: field labels visible |
| AES-26 | Input label, key | load | Key | 02-12 | 02-20 | tests/ui/aes/input.test.tsx :: field labels visible |
| AES-27 | Format select, field header | load | Format | 02-12 (Select Format, four options) | 02-20 | tests/ui/aes/input.test.tsx :: Format select on each field with four options |
| AES-28 | Key size select | load | AES-128, 10 rounds | 02-12 (key size options) | 02-20 | tests/ui/aes/input.test.tsx :: key size select lists three options |
| AES-29 | Example select (default) | load | FIPS 197 Appendix B, AES-128 (default) | 02-12 (AES_EXAMPLES, C.1, C.2 and C.3 (D-33)), 09 (ReplaceDialog) | 02-20 | tests/ui/aes/input.test.tsx :: default example is Appendix B |
| AES-30 | Reset to example button | load | Reset to example | 02-12 | 02-20 | tests/ui/aes/input.test.tsx :: Reset to example opens the Replace input dialog when the input differs |
| AES-31 | Plaintext count, full block | load | 16 of 16 bytes typed. No filler. | 02-12 (counts), 04 (codec) | 02-20 | tests/ui/aes/input.test.tsx :: count text for a full block; tests/engine/aes/inputState.test.ts :: byte count |
| AES-32 | Key count | load | 16 bytes. AES-128 needs 16. | 02-12 | 02-20 | tests/ui/aes/input.test.tsx :: key count text |
| AES-33 | Source line, Appendix B | load | Source: FIPS 197, Appendix B. Matches the published result. | 02-12 (sourceLine prop) | 02-20 | tests/ui/aes/input.test.tsx :: source line shows matches only when sourceLine.matches is true |
| AES-34 | Copy link button | load | Copy link | 02-10 (CopyLink, COPY_LINK_COPY) | 02-21 | tests/ui/share/share-pages.test.tsx :: Copy link beneath the input on the AES page |
| AES-35 | Share warning | load | Anyone with this link can see the input and key. | 02-10 | 02-21 | tests/ui/share/copy-link.test.tsx :: warning visible beside the button |
| AES-36 | Share length line | load | The limit is 2,000. | 02-10 | 02-21 | tests/ui/share/copy-link.test.tsx :: length line shows the count and the limit |
| AES-37 | Key size pair banner | after a key of the wrong length | Showing results for AES-128 with the last valid key: | 02-12 (pair banner) | 02-20 | tests/ui/aes/input.test.tsx :: wrong-length key shows the pair banner |
| AES-38 | Key size switch announcement (polite region) | after a key size change with the example key | Loaded the FIPS 197 Appendix C.2 key for AES-192. The block is the Appendix C.2 block. | 02-12 (added this revision) | 02-20 | tests/ui/aes/input.test.tsx :: AES-128 to AES-192 switch announces the load in the polite region |
| AES-39 | Validation message, hex odd digits | after an odd hex digit count | Hex needs two digits for each byte. | 02-12 (error copy rows) | 02-20 | tests/ui/aes/input.test.tsx :: odd-digit error copy |
| AES-40 | Share too-long button | after input over the link limit | Too long to share | 02-10 (too-long state) | 02-21 | tests/ui/share/copy-link.test.tsx :: long payload shows too-long message and disabled button |
| AES-41 | Share too-long note | after input over the link limit | Shorten the text or the key. No link was created. | 02-10 | 02-21 | tests/ui/share/copy-link.test.tsx :: too-long note and no link field |
| AES-42 | Modes planned link text (too-long copy and limits) | after input over 16 bytes | Modes of operation are planned, see ECB mode. | 02-12 (error copy), 02-14 (limits) | 02-20 | tests/ui/aes/input.test.tsx :: too-long copy names ECB mode |
| AES-43 | Empty input message | after the plaintext field is cleared | Empty input. All 16 bytes are filler. | 02-12 | 02-20 | tests/ui/aes/input.test.tsx :: empty plaintext shows the filler message |
| AES-44 | Player header line, start | load | Encrypt, start | 02-20 (playerText.ts headerFor) | 02-20 | tests/engine/aes/playerText.test.ts :: start header; tests/ui/aes/page.test.tsx :: header text |
| AES-45 | Player counter, start | load | Step 0 of 40 | 02-20 (playerText.ts counterFor) | 02-20 | tests/engine/aes/playerText.test.ts :: counter text; tests/ui/aes/page.test.tsx :: counter text |
| AES-46 | Round strip label | load | Round | 02-16 (RoundStrip) | 02-20 | tests/ui/aes/roundStrip.test.tsx :: strip label and chips |
| AES-47 | Round chip, start in encrypt | load | 0 Start | 02-16 (chip names) | 02-20 | tests/ui/aes/roundStrip.test.tsx :: current chip reads 0 Start at the start step |
| AES-48 | Round line on phone | at phone width | Current operation: | 02-16 (phone operation line) | 02-20 | tests/ui/aes/roundStrip.test.tsx :: phone operation line shown at phone width |
| AES-49 | Byte mode toggle | load | Show each byte | 02-18 (ByteToggle) | 02-25 (CipherVisuals) | tests/ui/aes/mount.test.tsx :: byte toggle visible in How it works |
| AES-50 | Byte mode helper | load | Operation steps: 0 to 40. Byte steps: 0 to 532. | 02-18 (helper text) | 02-25 | tests/ui/aes/mount.test.tsx :: helper text visible |
| AES-51 | Byte notice, switch to bytes | after moving to SubBytes, round 1, then Show each byte | Showing each byte of SubBytes, round 1. Byte 0, 1 of 16. | 02-25 (notice) | 02-25 | tests/ui/aes/mount.test.tsx :: switching to bytes shows the notice |
| AES-52 | Byte notice, switch to operations | after Show each byte is turned off at SubBytes, round 1 | Showing SubBytes, round 1, for all 16 bytes. | 02-25 | 02-25 | tests/ui/aes/mount.test.tsx :: switching to operations shows the notice |
| AES-53 | Operation picture, start (column-order key) | load | Byte 0 is row 0, column 0. Bytes run down the columns. | 02-17 (OperationPicture, start) | 02-25 | tests/ui/aes/operations.test.tsx :: start picture labels; tests/ui/aes/mount.test.tsx :: picture visible at step 0 |
| AES-54 | Operation picture label, SubBytes | after moving to SubBytes | Example: byte 0, input | 02-17 (OperationPicture, SubBytes) | 02-25 | tests/ui/aes/operations.test.tsx :: SubBytes picture label |
| AES-55 | Show the full S-box (closed Collapsible) | after moving to SubBytes | Show the full S-box | 02-17 (SboxTable inside the picture) | 02-25 | tests/ui/aes/operations.test.tsx :: S-box collapsible closed by default; tests/ui/aes/mount.test.tsx :: trigger visible |
| AES-56 | Operation picture label, ShiftRows | after moving to ShiftRows | Row 0 stays. Row 1 shifts 1 byte left, row 2 shifts 2 bytes left, row 3 shifts 3 bytes left. | 02-17 | 02-25 | tests/ui/aes/operations.test.tsx :: ShiftRows labels |
| AES-57 | Operation picture label, MixColumns | after moving to MixColumns | Column 0 before: | 02-17 | 02-25 | tests/ui/aes/operations.test.tsx :: MixColumns before and after text |
| AES-58 | AddRoundKey grid label, before | after AddRoundKey in round 1 | Before AddRoundKey | 02-26 (AddRoundKeyGrids) | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: three grid labels |
| AES-59 | AddRoundKey grid label, round key | after AddRoundKey in round 1 | Round key 1 | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: three grid labels |
| AES-60 | AddRoundKey grid label, after | after AddRoundKey in round 1 | After AddRoundKey | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: three grid labels |
| AES-61 | AddRoundKey XOR and equals signs | after AddRoundKey in round 1 | not text (XOR and equals signs between the grids) | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: sign order in each arrangement |
| AES-62 | AddRoundKey arrangement, one row at 1280 pixels and up | after AddRoundKey, at 1280 pixels | not text (three grids in one row) | 02-26 (CSS breakpoints) | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: one row at 1280 pixels |
| AES-63 | AddRoundKey arrangement, two rows from 640 to 1279 pixels | after AddRoundKey, at 900 pixels | not text (two rows) | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: two rows at 900 pixels |
| AES-64 | AddRoundKey arrangement, stacked on phone | after AddRoundKey, at 375 pixels | not text (stacked grids) | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: stacked at 375 pixels, no page horizontal scroll |
| AES-65 | Example byte outlined in all three grids | after AddRoundKey | not text (byte outline cue) | 02-26 (StateGrid byteOutline cue) | 02-25 | tests/ui/aes/grid.test.tsx :: byte outline cue; tests/ui/aes/addRoundKey.test.tsx :: outline in three grids |
| AES-66 | AddRoundKey bit picture label | after AddRoundKey | State byte, round key byte and result, as bits. | 02-13 (BitsView), 02-26 (bit picture) | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: bit picture rows |
| AES-67 | Round key link | after AddRoundKey in round 1 | Round key 1 is in the key schedule. Open words 4 to 7. | 02-26 (link), 02-24 (target) | 02-25 (opens key schedule) | tests/ui/aes/addRoundKey.test.tsx :: link text; tests/ui/aes/mount.test.tsx :: link opens words 4 to 7 |
| AES-68 | Before and after pair label, before | after SubBytes | Before SubBytes | 02-26 (BeforeAfterPair) | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: pair labels |
| AES-69 | Before and after pair label, after | after SubBytes | After SubBytes | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: pair labels |
| AES-70 | Before and after pair arrow | after SubBytes, at 900 pixels | not text (right arrow from 640 pixels; down arrow below) | 02-26 | 02-25 | tests/ui/aes/addRoundKey.test.tsx :: arrow direction at 900 and 375 pixels |
| AES-71 | Round operation list, dashed box | at round 10 in encrypt | No MixColumns in round 10 | 02-17 (RoundOperationList) | 02-25 | tests/ui/aes/operations.test.tsx :: dashed No MixColumns in round 10 box and three items |
| AES-72 | Round operation list, item name | after selecting round 1 | MixColumns | 02-17 | 02-25 | tests/ui/aes/operations.test.tsx :: round 1 lists four operations |
| AES-73 | Dependency card, quiet line | load | Hover, focus or tap a byte to see where it came from. | 02-18 (DependencyCard) | 02-25 | tests/ui/aes/dependency.test.tsx :: quiet line while closed |
| AES-74 | Dependency card, could affect line | after hovering a byte of the after grid | of the state before this step. | 02-18 (could-affect copy from trace links) | 02-25 | tests/ui/aes/dependency.test.tsx :: could affect copy; tests/engine/aes/dependencies.test.ts :: counts from trace links |
| AES-75 | Dependency card, structure note | after hovering a byte | This shows which bytes the operation reads. It does not measure how much a change to them would change this byte. | 02-18 | 02-25 | tests/ui/aes/dependency.test.tsx :: structure note visible |
| AES-76 | Pinned tag | after tapping a byte | pinned. Escape clears it. | 02-18 | 02-25 | tests/ui/aes/dependency.test.tsx :: pinned tag and Escape hint |
| AES-77 | Trace back options | after a byte is pinned | One step, Start of round, Input | 02-18 (trace back toggle) | 02-25 | tests/ui/aes/dependency.test.tsx :: trace back options change the highlight without moving the step |
| AES-78 | Grid accessible name | load | not text (grid name: State after SubBytes, round 1, 4 by 4) | 02-08 (StateGrid on the roving hook), 02-26 (cue names) | 02-25 | tests/ui/aes/grid.test.tsx :: grid name and cell names |
| AES-79 | Grid cue, changed in this step | after a step that writes cells | not text (outline and cell name cue) | 02-26 (cue layer) | 02-25 | tests/ui/aes/grid.test.tsx :: changed cue has a non-colour form |
| AES-80 | Pseudocode panel | load | state <- input block, column by column | Phase 1 (PseudocodePanel), 02-01 (listing), 02-17 (names) | 02-20 | tests/ui/aes/page.test.tsx :: pseudocode shows the AES ids load to out |
| AES-81 | Explanation heading, What happens | load | What happens | Phase 1 (Player), 02-01 (explain prop) | 02-20 | tests/ui/aes/page.test.tsx :: What happens heading visible |
| AES-82 | Explanation sentence, start | load | The 16 input bytes are loaded into the state, one column at a time. | 02-17 (copy.ts explanationFor) | 02-20 | tests/engine/aes/copy.test.ts :: start sentence; tests/ui/aes/page.test.tsx :: sentence visible |
| AES-83 | Explanation heading, What it is for | load | What it is for | 02-01, 02-17 | 02-20 | tests/ui/aes/page.test.tsx :: What it is for heading visible |
| AES-84 | Explanation sentence, start purpose | load | The state at step 0 is the input, so each later value can be checked against it. | 02-17 | 02-20 | tests/engine/aes/copy.test.ts :: start purpose sentence |
| AES-85 | Worked step heading | load | Worked step | Phase 1 (WorkedStep), 02-17 (workedFormulaFor) | 02-20 | tests/ui/aes/page.test.tsx :: Worked step panel present |
| AES-86 | Worked step formula, SubBytes | after moving to SubBytes | not text (KaTeX b' = S(b) with worked values) | 02-17 (formula.ts workedFormulaFor) | 02-20 | tests/engine/aes/copy.test.ts :: workedFormulaFor returns the SubBytes formula |
| AES-87 | Transport, keyboard keys button | load | not text (icon button, accessible name Keyboard keys) | Phase 1 (Transport), 02-01 (props) | 02-20 | tests/ui/aes/page.test.tsx :: Keyboard keys button opens the map |
| AES-88 | Keyboard map title | after Keyboard keys is pressed | Keyboard keys | Phase 1 (dialog), 02-01 (keyRows prop) | 02-20 (AES_KEY_ROWS) | tests/ui/aes/page.test.tsx :: dialog titled Keyboard keys with AES rows |
| AES-89 | Keyboard map row, next round | after Keyboard keys is pressed | Next round | 02-20 (AES_KEY_ROWS) | 02-20 | tests/ui/aes/page.test.tsx :: AES rows include Next round |
| AES-90 | Counter after the last step | after End | Step 40 of 40 | 02-20 (counterFor) | 02-23 (e2e) | e2e/aes.spec.ts :: Test two, counter at the last step |
| AES-91 | Header after the last step | after End | Encrypt, round 10 of 10, AddRoundKey | 02-20 (headerFor) | 02-23 (e2e) | e2e/aes.spec.ts :: Test two, header at the last step |
| AES-92 | Key schedule heading | load | Key schedule | 02-24 (KeySchedule), 02-25 (mount) | 02-25 | tests/ui/aes/mount.test.tsx :: Key schedule heading visible |
| AES-93 | Key schedule header | load | Key schedule, AES-128 | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: header text |
| AES-94 | Key schedule counter | load | Step 0 of 40 | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: counter text |
| AES-95 | Key schedule start sentence | load | The cipher key is the first 4 words, w0 to w3, in the key role. | 02-24 (keyScheduleExplainFor) | 02-25 | tests/ui/aes/keySchedule.test.tsx :: start sentence |
| AES-96 | Key schedule start purpose | load | Each later word is built from earlier words, so each one can be checked against the words before it. | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: purpose sentence |
| AES-97 | Key schedule word, cipher key | load | 2b7e1516 | 02-16 (WordsView), 02-24 | 02-24 (KeySchedule), 02-25 (page) | tests/ui/aes/wordsView.test.tsx :: padded hex words; tests/ui/aes/keySchedule.test.tsx :: first word text |
| AES-98 | Key schedule step text, generated word | after the first key schedule step | Word w4 = w0 XOR temp. | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: step text for w4 |
| AES-99 | Key schedule step text, AES-256 extra | after a word with i mod 8 equal to 4 in AES-256 | For AES-256, words where i mod 8 is 4 also use temp = SubWord(w{i-1}). | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: AES-256 sentence |
| AES-100 | Key schedule decrypt note | in decrypt | Decryption uses round keys from 10 down to 0. | 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: decrypt note |
| AES-101 | Key schedule round key strip | load | not text (round key chips 0 to 10) | 02-16 (RoundStrip), 02-24 | 02-25 | tests/ui/aes/keySchedule.test.tsx :: strip jump lands on the first word of the round key |
| AES-102 | Avalanche heading | load | Flip one bit and watch it spread | 02-13 (Avalanche) | 02-25 | tests/ui/aes/mount.test.tsx :: heading visible |
| AES-103 | Avalanche control, Flip | load | Flip | 02-13 (ToggleGroup Input and Key) | 02-25 | tests/ui/aes/avalanche.test.tsx :: controls named Flip and Bit |
| AES-104 | Avalanche control, Bit | load | Bit | 02-13 (NumberField) | 02-25 | tests/ui/aes/avalanche.test.tsx :: Bit field and stepper names Decrease bit and Increase bit |
| AES-105 | Avalanche round 0 line | load | Round 0 changes 1 bit | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: default flip shows Round 0 changes 1 bit |
| AES-106 | Avalanche round 0 note, one changed bit | load | Round 0 changes exactly one bit: the flipped bit, because round 0 is only an XOR. | 02-13 (note, added this revision) | 02-25 | tests/ui/aes/avalanche.test.tsx :: note under the round 0 line |
| AES-107 | Avalanche round 0 note, no changed bits | after a key flip at bit 128 with a 24-byte key | Round 0 changes no bits: this key bit is not part of round key 0. | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: key flip at bit 128 shows no-bits note |
| AES-108 | Avalanche caption | load | Measured for this input and this flip. Structure (could affect) is a separate view. | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: caption visible |
| AES-109 | Avalanche limit | load | Good diffusion is not proof of security. | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: limit line visible |
| AES-110 | Avalanche announcement | after a flip change | Flipped input bit 0. 1 of 128 bits changed after round 0. | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: polite region names the bit and the count |
| AES-111 | Avalanche round grid counts | load | not text (count under each small round grid) | 02-13 (round grids, BitsView) | 02-25 | tests/ui/aes/avalanche.test.tsx :: round grids show counts out of 128 |
| AES-112 | Avalanche round grid name | load | not text (accessible name Round 0: 1 of 128 bits changed) | 02-13 | 02-25 | tests/ui/aes/avalanche.test.tsx :: round grid name |
| AES-113 | Avalanche table alternative | at phone width, or after opening the table | Round, Changed bits | 02-13 (table alternative, 11 rows) | 02-25 | tests/ui/aes/avalanche.test.tsx :: table alternative lists 11 rows for AES-128 |
| AES-114 | What it leaks heading | load | What it leaks | 02-14 (WhatItLeaks), 02-27 (mount) | 02-27 | tests/ui/aes/sections.test.tsx :: What it leaks and How it breaks follow How it works, with their headings in that order |
| AES-115 | What it leaks summary | load | No statistic here is expected to reveal anything about AES. This is not a proof of security. | 02-14 | 02-27 | tests/ui/aes/leak.test.tsx :: summary text |
| AES-116 | Chart title, output bytes | after the 4,096-block sample is computed | Output bytes, 4,096 blocks. | 02-14 (histograms) | 02-27 | tests/ui/aes/leak.test.tsx :: chart titles |
| AES-117 | Chart title, input bytes | after the 4,096-block sample is computed | Input bytes, the counter. | 02-14 | 02-27 | tests/ui/aes/leak.test.tsx :: chart titles |
| AES-118 | Chart reference line label | after the 4,096-block sample is computed | Uniform, 0.39% per value | 02-14 | 02-27 | tests/ui/aes/leak.test.tsx :: reference label |
| AES-119 | Chi-squared reading | after the 4,096-block sample is computed | Chi-squared against uniform: | 02-14 (computed value) | 02-27 | tests/ui/aes/leak.test.tsx :: chi-squared line with 255 degrees of freedom |
| AES-120 | Chi-squared meaning | after the 4,096-block sample is computed | For uniform random bytes the average is 255. | 02-14 | 02-27 | tests/ui/aes/leak.test.tsx :: average sentence |
| AES-121 | Statement of limits | load | A flat histogram does not prove security. | 02-14 | 02-27 | tests/ui/aes/leak.test.tsx :: limits text |
| AES-122 | Statement of limits, planned ECB page | load | the ECB mode page is planned | 02-14 | 02-27 | tests/ui/aes/sections.test.tsx :: the summary, both chart titles and the statement of limits are shown |
| AES-123 | Computing the sample status line | while the 4,096-block sample is pending | Computing the sample | 02-14 (worker path, leak.worker.ts) | 02-27 | tests/ui/aes/leak.test.tsx :: status line while pending |
| AES-124 | How it breaks heading | load | How it breaks | 02-19 (container), 02-27 (mount) | 02-27 | tests/ui/aes/sections.test.tsx :: What it leaks and How it breaks follow How it works, with their headings in that order |
| AES-125 | How it breaks intro | load | Each attack lists what it needs, what it exploits, the result, and its complexity. Cause and feasibility are separate. | 02-27 (intro copy) | 02-27 | tests/ui/aes/sections.test.tsx :: the intro, the legend, the simulated model and the limits are visible without opening anything |
| AES-126 | Attack legend, Simulated | load | Simulated means the page runs a model, not a measurement. | 02-19 (attack map legend) | 02-27 | tests/ui/aes/sections.test.tsx :: the intro, the legend, the simulated model and the limits are visible without opening anything |
| AES-127 | Attack map cause, full AES | load | None known | 02-19 (AttackCause none-known, C9) | 02-27 | tests/ui/aes/sections.test.tsx :: the full AES row says None known, and the square attack is marked 4 rounds |
| AES-128 | Attack map row, square attack | load | Square attack, 4 rounds | 02-19 (attack map rows) | 02-27 | tests/ui/aes/attacks.test.tsx :: the attack map has the three AES rows, with None known and the simulated demo |
| AES-129 | Attack map row, table lookup timing | load | Table-lookup timing (cache) | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the attack map has the three AES rows, with None known and the simulated demo |
| AES-130 | Runner view switch, first option | load | Run the attack | 02-19 (view switch) | 02-27 | tests/ui/aes/attacks.test.tsx :: the run view is the default, with its heading, note and empty state |
| AES-131 | Runner view switch, second option | load | Why the sums balance | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the sums view replaces the runner, and only one view is on screen |
| AES-132 | Runner heading | load | Run the attack on the 4-round cut | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the run view is the default, with its heading, note and empty state |
| AES-133 | Runner note | load | The attack receives only plaintexts and ciphertexts from the 4-round cut, never the key. The page compares the result with your key afterwards. | 02-19 (added this revision) | 02-27 | tests/ui/aes/attacks.test.tsx :: the run view is the default, with its heading, note and empty state |
| AES-134 | Run attack button | load | Run attack | 02-19 (AttackRunner), Phase 1 button | 02-27 | tests/ui/aes/attacks.test.tsx :: a key size other than 128 disables Run, gives the reason, and offers the switch |
| AES-135 | Empty state heading | load | No attack run yet | Phase 1 (AttackRunner) | 02-27 | tests/ui/attack-runner.test.tsx :: an idle runner shows the empty heading |
| AES-136 | Empty state body | load | Run the attack to recover the key of the 4-round cut for this key. Results appear here. | 02-19 (emptyBody prop) | 02-27 | tests/ui/aes/attacks.test.tsx :: the run view is the default, with its heading, note and empty state |
| AES-137 | Candidate grid | while the run is running or done | not text (4 by 4 candidate counts) | 02-19 (candidate grid from SquareSnapshot) | 02-27 | tests/ui/aes/attacks.test.tsx :: the candidate grid reads down the columns with a caption, like the other AES grids |
| AES-138 | Progress line, encryption | while running | Encrypting set 1 of 2: 128 of 256 plaintexts | 02-15 (SquareSnapshot), 02-19 (progress labels) | 02-27 | tests/ui/aes/attacks.test.tsx :: a run that is still going shows the progress and Cancel attack, and cancel gives the partial line |
| AES-139 | Finished line | after the run finishes | Finished. The attack used 513 chosen plaintexts. | 02-19 | 02-27 | e2e/aes.spec.ts :: Test three, finished line |
| AES-140 | Matched line | after a run whose key matches | Recovered the cipher key. It matches the key you used. | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the page key is compared with the recovered key after a real run |
| AES-141 | Not matched line | after a run whose key does not match | Not matched to the key you used. The key is shown as a candidate only. | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: a finished run with a different cipher key says not matched, and shows the key as a candidate |
| AES-142 | Cancel attack button | while running | Cancel attack | 02-19 (Phase 1 secondary button) | 02-27 | tests/ui/attack-runner.test.tsx :: a running attack shows progress and Cancel attack, and idle does not |
| AES-143 | Input change cancel line | after the key changes during a run | Input changed, so the attack was cancelled. Run it again on the new input. | 02-27 (wiring) | 02-27 | tests/ui/aes/sections.test.tsx :: a key change while a run is going cancels it, shows the line and stops the worker |
| AES-144 | Disabled reason, AES-192 and AES-256 | after choosing AES-192 | This demo needs an AES-128 key. Choose AES-128 to run it. | 02-19 | 02-27 | tests/ui/aes/sections.test.tsx :: AES-192 disables Run with the reason, and Switch to AES-128 gives the runnable key back |
| AES-145 | Switch to AES-128 button | after choosing AES-192 | Switch to AES-128 | 02-19 | 02-27 | tests/ui/aes/sections.test.tsx :: AES-192 disables Run with the reason, and Switch to AES-128 gives the runnable key back |
| AES-146 | Why the sums balance, body | after Why the sums balance is chosen | Fix every byte of the input except byte 0. Let byte 0 take all 256 values. For each byte of the state, XOR the 256 results together. | 02-19 | 02-27 | none yet: the sentence is rendered by SumsView.tsx and no test asserts it (open item) |
| AES-147 | Sums count line | after Why the sums balance is chosen, after three rounds | Bytes that sum to 00: 16 of 16. | 02-19 (computed count) | 02-27 | tests/ui/aes/attacks.test.tsx :: the sums view names its rounds and shows the 00 count after each; tests/engine/aes/sums.test.ts :: gives 16 of 16 zero sums after rounds 1, 2 and 3 for the Appendix B key and block |
| AES-148 | Sums caption | after Why the sums balance is chosen | After round 3, N bytes are mixed, yet they still sum to 00, because MixColumns only XORs multiples of balanced bytes. (N is computed; round 1, 2 and 4 sentences are on the same card.) | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the sums view names its rounds and shows the 00 count after each |
| AES-149 | Demo title | load | Demo versus real AES | 02-19 (demo box) | 02-27 | tests/ui/aes/attacks.test.tsx :: the demo box names the toy parameters and the scope of the result |
| AES-150 | Demo tag | load | Toy parameters | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the demo box names the toy parameters and the scope of the result |
| AES-151 | Demo table status cell | load | Toy parameters only | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the demo box names the toy parameters and the scope of the result |
| AES-152 | Demo footer | load | Full AES is not broken. This demo attacks a cut of the cipher to 4 rounds. Its result does not carry over to 10 rounds. | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the demo box names the toy parameters and the scope of the result |
| AES-153 | Side-channel heading | load | Attacks on implementations, not on AES itself | 02-19 (side-channel block) | 02-27 | tests/ui/aes/attacks.test.tsx :: the side-channel block is labelled simulated and marks the lines the first round touches |
| AES-154 | Side-channel body | load | These attacks target how AES is run, such as its timing or its memory access, not the algorithm. | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the side-channel block is labelled simulated and marks the lines the first round touches |
| AES-155 | Side-channel rule | load | Real table layouts differ. | 02-19 (model rule) | 02-27 | none yet: no test asserts the rule sentence (open item) |
| AES-156 | Side-channel tag | load | Simulated | 02-19 | 02-27 | tests/ui/aes/attacks.test.tsx :: the side-channel block is labelled simulated and marks the lines the first round touches |
| AES-157 | Side-channel cell tag | load | touched | 02-19 (16 cells, touched tag) | 02-27 | tests/ui/aes/attacks.test.tsx :: the side-channel block is labelled simulated and marks the lines the first round touches |
| AES-158 | Copy link status, copied | after Copy link is pressed | Link copied. | 02-10 (COPY_LINK_COPY) | 02-21 | tests/ui/share/copy-link.test.tsx :: confirms a copy, clears the status after three seconds and keeps the button label |
| AES-159 | Copy link status, refused | after a refused clipboard write | Could not copy automatically. Select the link below and copy it. | 02-10 | 02-21 | tests/ui/share/copy-link.test.tsx :: shows the refusal message and a readonly link field when the browser refuses the copy |
| AES-160 | Bad link banner, cannot be read | after opening a corrupt link | This link could not be read, so the page shows the example instead. | 02-21 (BadLinkBanner, cannot-read) | 02-21 | tests/ui/share/share-pages.test.tsx :: bad charset shows the cannot-be-read banner |
| AES-161 | Bad link banner, unknown version | after opening a link with version 2 | This link was made by a version of this page that cannot read it. The page shows the example instead. | 02-21 (BadLinkBanner, unknown-version) | 02-21 | tests/ui/share/share-pages.test.tsx :: version 2 prefix shows the unknown-version banner |
| AES-162 | Bad link banner, step not found | after opening a link with an unknown step | This link points to a step this version does not have. The page opens at the start of its operation. | 02-21 (BadLinkBanner, step-not-found) | 02-21 | tests/ui/share/share-pages.test.tsx :: unknown step opens at the start of its operation |
| AES-163 | Bad link banner, wrong cipher | after opening a Vigenere link on the AES page | This link is for the Vigenère page, so this page shows its example instead. (D-32) | 02-21 (BadLinkBanner, wrong-cipher kind) | 02-21 | tests/ui/share/share-pages.test.tsx :: wrong-cipher banner shown with data-kind wrong-cipher |
| AES-164 | Round 4 sentence, the attack stops at four rounds | after Why the sums balance, after full round 4 | After full round 4, the sums are no longer 00 in general, because round 4's S-box breaks the balance. That is why more rounds stop this version of the attack. A single byte can be 00 by chance. | 02-27 (SumsView copy) | 02-27 | tests/ui/aes/sections.test.tsx :: the sums view names every round, and the round 4 sentence says this version of the attack |
| AES-165 | Set 1 copy, chance | after set 1 of the run, on the stage view | A wrong guess can also stay by chance, and set 2 removes most of those. | 02-27 (AesAttacks stage copy) | 02-27 | tests/ui/aes/attacks.test.tsx :: set 1 says a wrong guess can also stay by chance, and set 2 removes most of those |
| AES-166 | Input change cancel line, block | after the block changes during a run | Input changed, so the attack was cancelled. Run it again on the new input. | 02-27 (wiring) | 02-27 | tests/ui/aes/sections.test.tsx :: a block change while a run is going cancels it too |

## Vigenère page

Phase 1 elements are kept as built. Phase 2 changes to this page are marked in the Building plan column (plans 03, 08, 09, 10, 16, 21).

| ID | Element (UI spec section) | Shown when | Visible text | Building plan | Mounting plan | Proving test |
|----|---------------------------|------------|--------------|---------------|---------------|--------------|
| VIG-01 | Title | load | Vigenère cipher | Phase 1 (catalogue) | Phase 1 | tests/ui/page.test.tsx :: renders its title and the teaching notice |
| VIG-02 | Teaching-only notice | load | For teaching only. | Phase 1 (TeachingNotice) | Phase 1 | tests/ui/page.test.tsx :: renders its title and the teaching notice |
| VIG-03 | Overview summary, first sentence | load | Vigenère encrypts each letter with a Caesar shift. | Phase 1 (manifest.ts) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (e) summary sentence |
| VIG-04 | Overview formula, encryption (KaTeX) | load | not text (KaTeX render of C_i = (P_i + K_{i mod m}) mod 26) | Phase 1 (Tex) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (e) formulas render |
| VIG-05 | Overview formula, decryption (KaTeX) | load | not text (KaTeX render of P_i = (C_i - K_{i mod m}) mod 26) | Phase 1 (Tex) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (e) formulas render |
| VIG-06 | Security status badge | load | Broken | Phase 1 (StatusBadge) | Phase 1 | tests/ui/page.test.tsx :: PAGE-02: the overview states the security status and its date |
| VIG-07 | Overview note, Index of coincidence (Collapsible, closed) | load | Index of coincidence | Phase 1 (AlgorithmNote) | Phase 1 | tests/ui/page.test.tsx :: PAGE-06: the index of coincidence note is closed until it is opened; tests/ui/vigenere-regression.test.tsx :: guard (e) both notes closed |
| VIG-08 | Overview note, Kasiski examination (Collapsible, closed) | load | Kasiski examination | Phase 1 (AlgorithmNote) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (e) both notes closed |
| VIG-09 | Input label, Mode | load | Mode | Phase 1 (InputPanel, shared shell in 09) | 09 | tests/ui/vigenere-regression.test.tsx :: guard (f) labelled controls |
| VIG-10 | Input label, Input | load | Input | Phase 1 (InputPanel), 09 (shared shell) | 09 | tests/ui/vigenere-regression.test.tsx :: guard (f) labelled controls |
| VIG-11 | Example select | load | Example | Phase 1 (InputPanel), 09 | 09 | tests/ui/vigenere-regression.test.tsx :: guard (f) labelled controls; tests/ui/input-panel.test.tsx :: Reset to example opens the dialog first and replaces only on Replace input |
| VIG-12 | Replace input dialog | after choosing an example with typed input | Replace input | 09 (app/ui/input/ReplaceDialog.tsx) | 09 | tests/ui/input-panel.test.tsx :: Reset to example opens the dialog first and replaces only on Replace input; tests/ui/vigenere-regression.test.tsx :: guard (f) dialog |
| VIG-13 | Reset to example button | load | Reset to example | Phase 1 (InputPanel), 09 | 09 | tests/ui/input-panel.test.tsx :: Reset to example applies at once when the input matches the example |
| VIG-14 | Source line, Gutenberg example | after choosing the Gutenberg example | Source: | Phase 1 (InputPanel source note), 09 | 09 | tests/ui/page.test.tsx :: WR-18: the Gutenberg example shows its source under the text field, with a link |
| VIG-15 | Copy link button | load | Copy link | 10 (CopyLink) | 21 | tests/ui/share/share-pages.test.tsx :: Copy link beneath the input on the Vigenère page |
| VIG-16 | Share warning | load | Anyone with this link can see the input and key. | 10 | 21 | tests/ui/share/copy-link.test.tsx :: warning visible beside the button |
| VIG-17 | Copy link status, copied | after Copy link is pressed | Link copied. | 10 | 21 | tests/ui/share/copy-link.test.tsx :: successful clipboard write shows Link copied. |
| VIG-18 | Wrong-cipher banner on the Vigenère page | after opening an AES link | This link is for the AES page, so this page shows its example instead. (D-32) | 21 (BadLinkBanner) | 21 | tests/ui/share/share-pages.test.tsx :: AES payload on the Vigenère page shows the wrong-cipher banner and keeps the input |
| VIG-19 | Player, what happens heading | load | What happens | Phase 1 (Player), 01 (defaults unchanged) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (b) What happens visible with a sentence |
| VIG-20 | Keyboard keys button | load | not text (icon button, accessible name Keyboard keys) | Phase 1 (Transport), 01 (keyRows default) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (c) button opens the map |
| VIG-21 | Keyboard map title | after Keyboard keys is pressed | Keyboard keys | Phase 1 (Player dialog) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (c) dialog titled Keyboard keys |
| VIG-22 | Keyboard map row, next line | after Keyboard keys is pressed | next line (16 characters) | Phase 1 (KEY_ROWS) | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (c) row reads next line (16 characters) |
| VIG-23 | View toggle, Tabula recta | load | Tabula recta | Phase 1 (ToggleGroup), 08 (shared roving grid) | 08 | tests/ui/vigenere-regression.test.tsx :: guard (a) view toggle |
| VIG-24 | View toggle, Shift view | load | Shift view | Phase 1 (ToggleGroup) | 08 | tests/ui/vigenere-regression.test.tsx :: guard (a) view toggle and shift panel |
| VIG-25 | Shift view panel | after Shift view is pressed | not text (shift panel of the cipher alphabet) | Phase 1 (ShiftView) | 08 | tests/ui/vigenere-regression.test.tsx :: guard (a) shift panel visible |
| VIG-26 | Tabula recta grid, highlight follows the step | load | not text (26 by 26 grid cells) | 08 (useRovingGrid), Phase 1 highlight rule | 08 | tests/ui/tabula-follow.test.tsx :: highlighted row and column follow the step |
| VIG-27 | Pseudocode panel | load | not text (ordered list with stable step ids) | Phase 1 (PseudocodePanel) | Phase 1 | tests/ui/player-sync.test.tsx :: Step forward updates the counter, the output cell, the marks and the formula together |
| VIG-28 | Worked step | after a step with a formula | not text (KaTeX worked line) | Phase 1 (WorkedStep) | Phase 1 | tests/ui/player-sync.test.tsx :: Step forward updates the counter, the output cell, the marks and the formula together |
| VIG-29 | Player transport and counter | load | not text (Play, speed and step counter controls) | Phase 1 (Transport) | Phase 1 | tests/ui/player-sync.test.tsx :: starts paused at step 0 of 12; tests/ui/player-sync.test.tsx :: Space starts playback, the counter advances, and Space pauses it |
| VIG-30 | Tape window | load | not text (plaintext, key and ciphertext rows) | Phase 1 (TapeWindow) | Phase 1 | tests/ui/tape-window.test.tsx :: stacks plaintext, key and ciphertext per line, then the next line |
| VIG-31 | Reliability hint wording | after a key length not in the measured table (for example 9) | so the next longer measured length, 10, is used. | 02-03 (wording fix), Phase 1 (ReliabilityHint), 02-09 (shared) | 02-09 | tests/ui/reliability-ranked.test.tsx :: the two tests added by 02-03 for the next longer measured length |
| VIG-32 | Ranked table of key lengths | after a ciphertext-only run | not text (ranked key length rows) | Phase 1 (RankedTable), 02-09 (shared) | 02-09 | tests/ui/reliability-ranked.test.tsx :: RankedTable shows the gap between rank 1 and rank 2 |
| VIG-33 | Section navigation, How it works | load | How it works | 02-03 (test made deterministic), Phase 1 | Phase 1 | tests/ui/section-nav.test.tsx :: scrolling so How it works is under the margin makes it the active item; tests/ui/vigenere-regression.test.tsx :: guard (e) SectionNav labels |
| VIG-34 | Section navigation, What it leaks | load | What it leaks | 02-03, Phase 1 | Phase 1 | tests/ui/section-nav.test.tsx :: clicking What it leaks scrolls it to the margin and marks the button active; tests/ui/vigenere-regression.test.tsx :: guard (e) SectionNav labels |
| VIG-35 | Section navigation, How it breaks | load | How it breaks | 02-03, Phase 1 | Phase 1 | tests/ui/vigenere-regression.test.tsx :: guard (e) SectionNav labels |
| VIG-36 | Leak section histograms | load | not text (histogram bars of the leak section) | Phase 1 (Histograms) | Phase 1 | tests/ui/histograms.test.tsx :: setting the key length to 20 renders 20 histograms that do not overflow |
| VIG-37 | Attack map | load | not text (attack map rows) | Phase 1 (AttackMap) | Phase 1 | tests/ui/attack-map.test.tsx :: AttackMap renders six body rows and eight header cells |
| VIG-38 | Attack type, Ciphertext only | load | Ciphertext only | Phase 1 (AttackRunner modes) | Phase 1 | tests/ui/attack-runner.test.tsx :: Run attack calls onRun with the selected mode id |
| VIG-39 | Attack type, Known plaintext | load | Known plaintext | Phase 1 (AttackRunner modes, KnownPlaintextView) | Phase 1 | tests/ui/known-plaintext-view.test.tsx :: WR-01: known letters that disagree name the position and report no recovery |
| VIG-40 | Attack type, Brute force | load | Brute force | Phase 1 (AttackRunner modes) | Phase 1 | tests/ui/page.test.tsx :: WR-05: brute force on one letter is refused with a reason and Run stays disabled |
| VIG-41 | Attack runner empty body | load | Run the attack to rank candidate keys for this text. Results appear here. | Phase 1 (AttackRunner empty state) | Phase 1 | tests/ui/attack-runner.test.tsx :: an idle runner shows the empty heading |
| VIG-42 | Run attack button and cancel | while running | Cancel attack | Phase 1 (AttackRunner) | Phase 1 | tests/ui/attack-runner.test.tsx :: a running attack shows progress and Cancel attack, and idle does not |
| VIG-43 | Partial result line | after a cancelled run | Partial. Cancelled after | Phase 1 (AttackRunner) | Phase 1 | tests/ui/page.test.tsx :: WR-04: a cancelled brute force run shows the best keys tried so far, marked partial |
| VIG-44 | Attack input-change cancel line | after the text changes during a run | Input changed, so the attack was cancelled. Run it again on the new text. | Phase 1 (AttackRunner) | Phase 1 | e2e/attack.spec.ts :: test that asserts the Input changed line (Phase 1) |

## Checks made while writing this table

- Every AES row names a plan that builds it and a plan that mounts it. Rows mounted in plan 27 (What it leaks, How it breaks) are wired there.
- Every Vigenère row marked Phase 1 keeps its existing test. Rows changed in this phase name the plan that changes them (03, 08, 09, 10, 21).
- The rows with `load` in Shown when, and a text in Visible text, are the rows plan 23 Test five asserts on the built page.
- Copy that the UI spec lacks is decided in 02-CONTEXT.md, D-32 to D-35.
