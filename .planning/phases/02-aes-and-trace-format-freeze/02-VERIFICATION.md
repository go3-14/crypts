---
phase: 02-aes-and-trace-format-freeze
verified: 2026-12-23T19:58:40Z
status: gaps_found
score: 4/5 must-haves verified (ROADMAP success criteria); 6/7 requirement IDs satisfied
covered_files:
  - .planning/phases/02-aes-and-trace-format-freeze/02-01-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-01-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-02-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-02-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-03-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-03-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-04-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-04-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-05-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-05-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-06-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-06-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-07-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-07-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-08-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-08-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-09-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-09-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-10-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-10-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-11-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-11-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-12-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-12-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-13-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-13-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-14-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-14-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-15-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-15-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-16-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-16-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-17-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-17-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-18-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-18-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-19-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-19-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-20-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-20-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-21-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-21-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-22-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-22-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-23-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-23-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-24-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-24-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-25-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-25-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-26-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-26-SUMMARY.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-27-PLAN.md
  - .planning/phases/02-aes-and-trace-format-freeze/02-27-SUMMARY.md
  - app/algorithms/aes/dependencies.ts
  - app/algorithms/aes/page.tsx
  - app/algorithms/aes/ui/DependencyCard.tsx
  - app/engine/aes.ts
  - app/share/CopyLink.tsx
  - app/share/codec.ts
  - app/trace/FORMAT.md
  - app/trace/types.ts
  - app/trace/version.ts
  - app/workers/useAttack.ts
  - tests/engine/trace-freeze.test.ts
  - tests/trials/ecc.test.ts
  - tests/trials/rc4.test.ts
  - tests/trials/sha256.test.ts
  - tests/trials/streaming.test.ts
covered_digest: "v4:sha256:0d52fa69c2b96c949018d078ff43b47b31bfb44002be3c7b76566cebf1db77fc"
behavior_unverified: 0
overrides_applied: 0
gaps:
  - truth: "ROADMAP success criterion 5: the trials of SHA-256, ECC, RC4 and a streaming attack work with the shared trace format, the step player and the attack runner, long traces stay responsive, and only then is the format frozen. Requirement PLAY-05 long-trace clause: long traces (such as SHA-256 and RC4) stay responsive."
    status: failed
    reason: "The trials check the trace format (traceViolations returns zero, tests/trials/sha256.test.ts:47, rc4.test.ts:19, ecc.test.ts:86) and the attack runner (streaming.test.ts:139, runAttackJob). No trial imports or drives the step player: a grep of tests/trials for player, reducer or Player returns nothing, and no test in tests/engine or tests/ui drives app/player/reducer.ts over the SHA-256 (130 steps), RC4 (3258 steps for 3000 bytes) or ECC shapes. The only long-trace measurement is RC4 trace build time under 500 ms (rc4.test.ts:38-44). 02-07-SUMMARY.md:63 states the player is built in later plans, and no later plan added this evidence. The format was frozen (FORMAT.md:3) on trace-level evidence only."
    artifacts:
      - path: "tests/trials/rc4.test.ts"
        issue: "Measures trace build time only. It does not step, jump or scrub the player."
      - path: "app/player/reducer.ts"
        issue: "reduce and segmentJump are not exercised by any trial over the trial trace shapes."
    missing:
      - "Trial test(s) that drive reduce() from app/player/reducer.ts (step, jump, segment jump, home, end) over the SHA-256, RC4 (3000 bytes) and ECC trial traces, asserting that every index stays in range and every segment jump lands on a segment start."
      - "A measured time bound for a jump or scrub on the 3258-step RC4 trace, in the trials project, with the result written into the Freeze gate section of 02-TRIAL-FINDINGS.md."
      - "If the owner judges the generic reducer already covers these shapes, record that judgement as a decision in 02-CONTEXT.md and in 02-TRIAL-FINDINGS.md so that criterion 5 is recorded as accepted rather than silently missing."
deferred: []
human_verification:
  - test: "Screen reader pass on the AES 4 by 4 grid (NVDA or VoiceOver): move through a state grid with the arrow keys."
    expected: "Each cell announces its row, column, byte and value, and the dependency card announces its line once."
    why_human: "Needs a real screen reader (validation manual list, PLAY-04)."
  - test: "Keyboard-only pass through the cipher player, round strip, a state grid, the dependency card and the attack runner."
    expected: "Focus follows page order, visible focus is always shown, and focus never sits behind a sticky bar (PLAY-04, PLAY-05)."
    why_human: "Focus order and visible focus need a person."
  - test: "Firefox pass for the AES page in light and dark: step to the last step, run the attack, and open a shared link."
    expected: "The finished line appears, no layout breaks, and the link restores the page (SITE-04, PLAY-05)."
    why_human: "Browser-specific rendering."
  - test: "Safari pass, the same steps as the Firefox pass."
    expected: "As the Firefox pass."
    why_human: "Browser-specific rendering."
  - test: "Read round 1 in the operation view, stepping through each picture and sentence."
    expected: "Each picture and sentence matches the operation it names (BLCK-05, judgement)."
    why_human: "Clarity is a judgement. The owner has decided there is no testing with learners, so this is a developer or owner check only."
  - test: "Owner approval of the end-of-phase manual list in 02-VALIDATION.md (currently marked pending)."
    expected: "Owner or developer records approval."
    why_human: "Approval is a human decision."
  - test: "Owner decision on the dependency line wording (warning W-1 below)."
    expected: "Either the hover line says could affect, or D-11 and the UI spec are amended with a recorded decision."
    why_human: "The wording is a product decision."
  - test: "Owner confirmation that version 1 of the trace format may be amended in place before release (warning W-2 below)."
    expected: "Owner accepts the in-place amendment, or requires version 2 for any later change."
    why_human: "A costly-to-reverse decision (D-20)."
  - test: "Live-site check of the AES page and its share link after the branch is merged."
    expected: "The AES page is served on the live site and its share link restores the page."
    why_human: "Pending: the AES page is not on the live site until the branch is merged. Not a failure."
  - test: "Owner confirmation of the recorded doubts in 02-REVIEW-UI.md: items 2 (Shift with Left goes to the previous round start), 3 (16 characters per tape line is measured at 1280 px only) and 6 (Decrypt's last step is round 0)."
    expected: "Owner accepts or corrects each reading."
    why_human: "Recorded doubts that the review left for the owner."
---

# Phase 2: AES and Trace Format Freeze Verification Report

**Phase Goal:** As a learner, I want to follow AES round by round and attack a reduced version, so that I can explain what each operation contributes.
**Mode:** mvp (user story goal is valid: "As a learner, I want to follow AES round by round and attack a reduced version, so that I can explain what each operation contributes.")
**Verified:** 2026-12-23T19:58:40Z
**Status:** gaps_found
**Re-verification:** No, initial verification
**Commit verified:** 83e2aac (branch phase-02-aes-and-trace-format-freeze)

Method: the built site (`build/client`) was served with `scripts/serve-built.mjs` on port 4211 and exercised in headless Chromium at 1280 px and 320 px. Each interaction was scripted against the rendered DOM. Code was read for each claim. The orchestrator's full suites were not re-run, as instructed. No file was edited except this report. The server was stopped afterwards.

## User Flow Coverage (MVP mode)

User story: "As a learner, I want to follow AES round by round and attack a reduced version, so that I can explain what each operation contributes."

| Step | Expected | Evidence | Status |
| ---- | -------- | -------- | ------ |
| Open the AES page | The page loads with the Appendix B example and the Overview | `/crypts/ciphers/aes` renders; the default output matches the published result; 0 console errors | VERIFIED |
| Step round by round | Round strip jumps to a round, and the header and counter follow | Round 3 click gives "Encrypt, round 3 of 10, SubBytes" and "Step 10 of 40" | VERIFIED |
| See what each operation does | Before and after pictures, a "what happens" sentence and a "what it is for" sentence | "Before SubBytes" picture present; "What it is for" text present; round 10 shows the dashed box "No MixColumns in round 10" (D-45) | VERIFIED |
| Attack a reduced version | The 4-round square attack runs and recovers the key | Run attack gives "The attack used 513 chosen plaintexts and took ... in this browser." and "Recovered the cipher key. It matches the key you used." within about 1 s | VERIFIED |
| Explain the attack's scope | Demo parameters beside real AES, and "full AES is not broken" | "Demo versus real AES" table (4 rounds against 10, 12 or 14); "Full AES is not broken." | VERIFIED |
| Outcome: explain what each operation contributes | The user-visible explanation exists for every operation and every round | Per-step sentences, round structure note, finite field note, and a dependency card that says where each byte came from | VERIFIED with warning W-1 |

Technical checks (run after the user flow passed): vectors, example outputs, filler, format switching, share round trips, bad-link and wrong-cipher banners, 320 px overflow, console errors. See the Behavioral Spot-Checks table below. Every one passed except the trial-level item in gap G-1.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
| - | ----- | ------ | -------- |
| 1 | SC1: step through AES encryption, decryption and key schedule; enter and view text, hex, binary or Base64; results match the published vectors | VERIFIED | Browser: default Appendix B output with "Source: FIPS 197, Appendix B. Matches the published result."; C.2 (AES-192) reaches "Encrypt, round 12 of 12, AddRoundKey" with "Matches the published result."; C.3 (AES-256) reaches "round 14 of 14" with "Matches the published result."; Decrypt gives the published plaintext; Base64 field reads MkP2qIhaMI0xMZii4DcHNA==; binary shows 128 bits; Text (UTF-8) with "Hello" reads "5 of 16 bytes typed. 11 filler bytes (shown as 00)". Vectors: tests/engine/aes/vectors.test.ts (FIPS 197 Appendix B round states, Appendix C.1 to C.3 output and round-2 states, key schedule words). Key schedule section and round key text present. |
| 2 | SC2: jump by round or block; hover or focus an output byte to see its inputs; flip one input bit and compare spread by round | VERIFIED (warning W-1) | Round 3 jump works; Show each byte keeps the operation ("Step 121 of 532", same header). Hover on byte 9 after MixColumns gives "Byte 9 after MixColumns came from bytes 8, 9, 10 and 11 before it." Increase bit gives "Flipped plaintext bit 1. 1 of 128 bits changed after round 0." with per-round counts 1, 16, 78, 62, 70, 60, 69, 64, 70, 67, 59 of 128 and "Good diffusion is not proof of security." |
| 3 | SC3: reduced-round square attack with its demo parameters beside real AES; side-channel overview clearly separate from breaks of the algorithm | VERIFIED | Attack finishes and recovers the key in the browser (see above). "Demo versus real AES" table at AesAttacks.tsx:575-582 area (DemoBox mounted at AesAttacks.tsx:582). Side-channel block at AesAttacks.tsx:585 titled "Attacks on implementations, not on AES itself", labelled Simulated, and says "It does not measure real timing". Attack runs in a worker: app/workers/useAttack.ts:59, AesAttacks.tsx:336. |
| 4 | SC4: share link from the Vigenère or AES page restores exact input, settings and step, with no data sent to a server | VERIFIED | AES: Copy link writes a fragment-only URL (`#s1=v1.`, empty search; CopyLink.tsx:112-113). A fresh context restores plaintext "41 42", "Step 4 of 40" and "Encrypt, round 1 of 10, MixColumns". A Decrypt link restores aria-pressed=true on Decrypt, "Decrypt, round 5 of 10, InvShiftRows", and the exact field value at copy time (compared: equal). Request audit on the restored page: 26 requests, none carries the payload or the key hex. Bad link shows "This link was made by a version of this page that cannot read it. The page shows the example instead." Vigenère: Copy link restores "ATTACK AT DAWN" in a fresh context. A Vigenère link opened on AES shows "This link is for the Vigenère page, so this page shows its example instead." with "Open it on the Vigenère page" keeping the state (D-32). Codec: app/share/codec.ts:70-79 caps length before inflating, :100-106 caps the inflated size, :63 validates with valibot. The step is stored as a string id (payload key s, codec.ts:12-24). |
| 5 | SC5: throwaway trials of SHA-256, ECC, RC4 and a streaming attack work with the shared trace format, the step player and the attack runner; long traces stay responsive; only then is the format frozen | FAILED (BLOCKER G-1) | Trace format: traceViolations returns zero on all four trials (sha256.test.ts:47, rc4.test.ts:19, ecc.test.ts:86, streaming covered by runAttackJob). Attack runner: streaming trial uses runAttackJob (streaming.test.ts:139, 165, 178). Step player: not evidenced. No file in tests/trials imports app/player or the Player. No test in tests/engine or tests/ui drives the player over SHA-256, RC4 or ECC shapes. Long traces: only the RC4 3000-byte build time under 500 ms (rc4.test.ts:38-44). The freeze ran on this trace-level evidence (FORMAT.md:3). |

**Score:** 4/5 truths verified (SC5 failed).

### Requirements Coverage

Traceability (REQUIREMENTS.md) maps exactly these seven IDs to Phase 2, and each one is claimed by at least one plan. No ORPHANED IDs. REQUIREMENTS.md still shows them as Pending, which is expected until the phase is accepted.

| Requirement | Source plans | Description | Status | Evidence |
| ----------- | ------------ | ----------- | ------ | -------- |
| BLCK-05 | 8 plans | Explore AES: four round operations and key schedule, avalanche, reduced-round square attack, side-channel overview | SATISFIED | Browser checks in SC1 to SC3. Human check: clarity of the steps. |
| PAGE-05 | 4 plans | Enter and view data as text, hex, binary or Base64 | SATISFIED | Per-field Format select on Plaintext and Key (Text (UTF-8), Hex, Binary, Base64). Format change keeps the bytes (Base64 and binary checked). Text refuses non-UTF-8 bytes with the reason "These bytes are not valid UTF-8, so Text cannot show them. The field stays in Hex. The bytes were not changed." (AES page copy). |
| PLAY-04 | 8 plans | Hover or focus an output unit and see which inputs affected it | SATISFIED (warning W-1) | Hover gives "Byte 9 after MixColumns came from bytes 8, 9, 10 and 11 before it."; pinned card gives "Could affect this byte: 4 bytes of the state before this step."; grid cells carry data-could-affect (DependencyCard.tsx, dependencies.ts:270-318). The label on hover does not say "could affect" (see W-1). Screen reader pass is a human check. |
| PLAY-05 | 7 plans | Jump by round or block; long traces (such as SHA-256 and RC4) stay responsive | NOT SATISFIED (blocker G-1) | Jump by round and by byte step verified in the browser. The long-trace clause has no player-level evidence. The SHA-256 and RC4 pages on the built site are placeholders ("This page is planned and not built yet."), so the user-facing responsiveness is not yet testable in this phase. |
| PLAY-06 | 2 plans | Flip one input bit and compare how the change spreads by round | SATISFIED | Flip control (plaintext and key) and per-round count table; "Good diffusion is not proof of security." |
| ATTK-03 | 4 plans | See what a reduced or toy demo stands in for, with demo parameters beside real ones | SATISFIED | "Demo versus real AES" table; "Toy parameters"; "Full AES is not broken."; side-channel block separate and labelled Simulated. |
| SITE-04 | 4 plans | Share a link that restores exact input, settings and step, without data sent to the server | SATISFIED (AES and Vigenère on the built site; live site pending merge) | See SC4. Request audit found no payload in any request. |

## Warnings (human decision requested, not blocking)

**W-1. D-11 dependency wording (PLAY-04).** D-11 (02-CONTEXT.md line 33) says "The label says 'could affect'". On the built page the hover and focus line says "came from ... before it" (dependencies.ts:286, 294; DependencyCard.tsx:69-74). The phrase "Could affect this byte: N bytes of the state before this step." (dependencies.ts:309-318) appears only while a byte is pinned, and the note "It does not measure how strongly..." (DependencyCard.tsx:195) also appears only then. UI-SPEC lines 421-423 say the card opens while a cell is hovered and that the copy always says could affect. 02-25-SUMMARY.md:93 records the pinned-only behaviour as built, but no decision in 02-CONTEXT.md or the UI spec was amended. Fix: either add "could affect" to the hover line, or record an amendment to D-11 and UI-SPEC lines 421-423 and AES-74 in 02-MOUNT-AUDIT.md. The structure-not-influence caveat is on the page only when pinned, so the warning stands.

**W-2. Trace format amended in place after the freeze (D-20).** FORMAT.md:20 records that version 1 was amended in place on 2026-12-24 to add invariant rules 12 to 16 (FORMAT.md:270-274), and TRACE_FORMAT_VERSION stays 1. FORMAT.md:25 permits this before any release, and no release or published link exists yet, so this is not a gap. It is recorded, and D-19 asks that every format change be written down. The owner should confirm that the in-place amendment is accepted, since D-20 calls the format costly to change. Once released, any further change needs version 2.

## Information

**I-1. Dead duplicate copy.** `OVERVIEW` in app/algorithms/aes/copy.ts:429-445 is exported and read only by a test. The page reads AES_MANIFEST (manifest.ts), so the page cannot drift from it today, but the two copies can. Fix: delete `OVERVIEW` and its test reference.

**I-2. Planned pages are labelled as planned.** The AES copy refers to the ECB page ("Modes of operation are planned, see ECB mode."; "the ECB page will cover"). `/crypts/ciphers/ecb`, `/crypts/ciphers/sha256` and `/crypts/ciphers/rc4` each render the honest "This page is planned and not built yet." placeholder. This is not a stub presented as working.

**I-3. Dependency card label.** The Overview's "For the FIPS 197 Appendix B example, every round value can be checked against the standard." is accurate for Appendix B. The vectors test covers Appendix B round states, and only round-2 states for C.2 and C.3.

## Anti-Patterns

- Debt markers (TBD, FIXME, XXX, TODO, HACK, PLACEHOLDER) in the 190 app, e2e and test files changed by this phase: none found.
- Build-only components: none. Each AES UI component is imported by a mounted parent. CopyLink, KeySchedule, Avalanche, WhatItLeaks and AesAttacks are mounted in page.tsx (lines 769, 797, 803, 812, 816). CipherVisuals (page.tsx:656) mounts the player views, DependencyCard, ByteToggle, OperationPicture, RoundOperationList and AddRoundKeyGrids. AesAttacks mounts DemoBox, SumsView and SideChannel (AesAttacks.tsx:575-585). The other unreferenced exports are test helpers, except the item in I-1.
- Shared components moved as D-23 asked: app/ui/input/InputPanel.tsx and app/ui/attacks/RankedTable.tsx. ReliabilityHint stays in the Vigenère folder, which is acceptable because AES does not use it.
- Carry-over decisions: D-22 preload is wired (AesAttacks.tsx:344); D-24 "nearest measured length" wording is absent from app/ (no match).
- Commit trailers (D-36): none of the 255 commits on this branch carries a co-author line.
- Pins (D-30): fflate 0.8.4 and valibot 1.6.0 pinned exactly in package.json.

## Behavioral Spot-Checks

All checks ran against the built site at `http://localhost:4211/crypts/ciphers/aes` (and the Vigenère route) in headless Chromium at 1280 px unless noted. Zero page errors and zero console errors were recorded in every run.

| Behavior | Check | Result | Status |
| -------- | ----- | ------ | ------ |
| Round jump | Click "Round 3" | "Encrypt, round 3 of 10, SubBytes", "Step 10 of 40" | PASS |
| Byte steps keep place | Click "Show each byte" from round 3 | aria-pressed=true, "Step 121 of 532", same header | PASS |
| Dependency on hover | Hover byte 9 of the MixColumns after-grid | "Byte 9 after MixColumns came from bytes 8, 9, 10 and 11 before it." (no "could affect") | PASS (W-1) |
| Dependency pinned | Click the same byte | "Could affect this byte: 4 bytes of the state before this step." | PASS |
| Flip one bit | Increase bit, toggle Key | "Flipped plaintext bit 1. 1 of 128 bits changed after round 0."; key flip "Flipped key bit 0." | PASS |
| Decrypt | Click Decrypt | Output "Matches the published result." with header "Decrypt, start" at step 0 | PASS |
| Base64 format | Plaintext format Base64 | Field reads MkP2qIhaMI0xMZii4DcHNA== | PASS |
| Binary format | Plaintext format Binary | 128 bits in the field | PASS |
| Text format | Text (UTF-8) with "Hello" | "5 of 16 bytes typed. 11 filler bytes (shown as 00)." Text refuses the default non-UTF-8 bytes and says why | PASS |
| Over-length input | 17 bytes of hex | "Modes of operation are planned, see ECB mode." | PASS |
| Filler | "41 42" | "2 of 16 bytes typed. 14 filler bytes (shown as 00)." | PASS |
| Example C.2 (AES-192) | Example select, confirm Replace input | "Source: FIPS 197 (2001), Appendix C.2. Matches the published result."; "Encrypt, round 12 of 12, AddRoundKey" at the end | PASS |
| Example C.3 (AES-256) | Example select, confirm Replace input | "Encrypt, round 14 of 14, AddRoundKey"; "Source: FIPS 197 (2001), Appendix C.3. Matches the published result." | PASS |
| Square attack | Run attack | Finished and key-match lines within about 1 s | PASS |
| Sums view | Open "Why the sums balance" | Explanation with "After round 1" to "After round 4" tabs (three-round view for D-14) | PASS |
| Share link, AES | Copy link, open in fresh context | Plaintext "41 42", "Step 4 of 40", MixColumns header restored; no request carries the payload | PASS |
| Share link, Decrypt | Decrypt, round 5, Copy link, fresh context | Decrypt pressed, "Decrypt, round 5 of 10, InvShiftRows", field equal to copy-time value | PASS |
| Share link, Vigenère | Copy link, fresh context | Typed text "ATTACK AT DAWN" restored exactly | PASS |
| Wrong-cipher banner | Vigenère link opened on AES | D-32 copy and "Open it on the Vigenère page" link keep the state | PASS |
| Bad link | `#s1=v9.garbage` | Banner "This link was made by a version of this page that cannot read it. The page shows the example instead." | PASS |
| Layout 320 px | Load AES page | scrollWidth 320 equals clientWidth 320 (no horizontal overflow) | PASS |
| Trace validity | traceViolations on the four trials | Zero violations (sha256, rc4, ecc); streaming runs through runAttackJob | PASS |
| Long-trace player | Step reducer over SHA-256, RC4 (3000 bytes), ECC | Not exercised by any test | NOT EVIDENCED (G-1) |
| Probe execution | `scripts/*/tests/probe-*.sh` | No probe scripts exist and none is declared by any PLAN | SKIPPED (not applicable) |

## Required Artifacts (selected)

| Artifact | Expected | Status | Details |
| -------- | -------- | ------ | ------- |
| app/algorithms/aes/page.tsx | AES page with every section mounted | VERIFIED | Renders all four sections, Copy link, the attack and the key schedule. |
| app/engine/aes.ts | Encrypt, decrypt and key schedule engine | VERIFIED | Vectors pass (tests/engine/aes/vectors.test.ts). |
| app/share/codec.ts | Versioned, capped, validated link payload | VERIFIED | v1 prefix, 2000-character cap before inflate, valibot validation. |
| app/trace/FORMAT.md | Written contract for version 1 | VERIFIED (warning W-2) | Pane kinds tape, grid, words, bits and curve. |
| app/trace/version.ts | TRACE_FORMAT_VERSION = 1 | VERIFIED | Freeze test in tests/engine/trace-freeze.test.ts ties it to FORMAT.md. |
| tests/trials/*.test.ts | Four throwaway trials, outside app/ | VERIFIED for format and runner | No app/ file imports tests/trials (grep). Player leg missing (G-1). |

## Key Link Verification

| From | To | Via | Status | Details |
| ---- | -- | --- | ------ | ------- |
| page.tsx | CipherVisuals, KeySchedule, Avalanche, WhatItLeaks, AesAttacks, CopyLink | JSX in page.tsx (lines 656, 769, 797, 803, 812, 816) | WIRED | Rendered on the built page. |
| AesAttacks.tsx | app/workers/useAttack.ts | useAttack hook (line 336) | WIRED | Worker created at useAttack.ts:59. |
| CopyLink.tsx | fragment URL | window.location origin, path and search, then the fragment (lines 112-113, buildAesPayload) | WIRED | Restores in a fresh context. |
| trials | app/trace | traceViolations import | WIRED | Format checks run. |
| trials | app/player | none | NOT WIRED | No import. See G-1. |

## Gaps Summary

One blocker, G-1: success criterion 5 and the long-trace clause of PLAY-05 are not evidenced for the step player. Everything else in the five criteria was verified in the browser and in code. The fix is a test, not a rewrite: drive the existing reducer over the trial traces and record the result in the Freeze gate. If the owner accepts that the generic reducer already covers these shapes, record that decision explicitly, so the freeze is not left on unrecorded evidence.

W-1 (dependency wording) and W-2 (in-place amendment of the frozen format) need an owner decision. I-1 (dead duplicate copy) is a clean-up.

## Human Verification Required

The list is in the frontmatter `human_verification` field. Summary:

1. Screen reader pass on the 4 by 4 grid (PLAY-04).
2. Keyboard-only pass through the player, round strip, grid, dependency card and attacks (PLAY-04, PLAY-05).
3. Firefox pass (SITE-04, PLAY-05).
4. Safari pass (SITE-04, PLAY-05).
5. Step clarity for round 1 (BLCK-05, judgement).
6. Owner approval of the manual list in 02-VALIDATION.md (pending).
7. Owner decision on W-1 (dependency wording).
8. Owner confirmation of W-2 (in-place amendment of version 1).
9. Live-site check after the merge. This is pending and not a failure.
10. Owner confirmation of the doubts recorded in 02-REVIEW-UI.md (items 2, 3 and 6).

No learner testing is proposed here, per the owner's decision.

## What was not checked

- The orchestrator's full suites were not re-run. Their results were taken from the orchestrator's report.
- The long-trace player behaviour was not measured. No runner was available for the TypeScript sources outside vitest, and writing a test file into the repository was not permitted.
- Dark theme and visual fidelity were not compared with the captures in the UI review.
- Screen readers, Firefox and Safari were not run (human checks above).

---

_Verified: 2026-12-23T19:58:40Z_
_Verifier: Claude (gsd-verifier)_
