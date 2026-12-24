# Phase 3: Monoalphabetic Ciphers and Analysis Lab - Pattern Map

**Mapped:** 2026-12-24
**Sources read:** 03-CONTEXT.md, 03-RESEARCH.md, 03-UI-SPEC.md (approved, revision round 2), and the repository at branch `phase-03-monoalphabetic-ciphers-and-analysis-lab`.
**Files analyzed:** about 90 new or modified files, grouped in the classification tables (the four monoalphabetic folders each repeat the same file list)
**Analogs found:** most files have an exact or role-match analog; the "No Analog Found" section lists the rest

## How to use this file

- Every analog path below was listed with `git ls-files` (tracked source). No analog is a gitignored mirror, so no mirror path is emitted (tracked-source gate, #3645).
- Line numbers were read on 2026-12-24. Symbol names are given next to them so the planner can find the code if lines drift.
- Where UI-SPEC (approved, later) and RESEARCH disagree, this file follows UI-SPEC and lists the disagreement under "Mismatches found".
- Nothing in this file changes code. It is the input to the planner only.

## Read-first summary for the planner

1. **The page frame is shared, and each page is a folder.** `app/algorithms/registry.ts` (line 5) globs `./*/page.tsx`, so a new folder with a `page.tsx` is registered with no edit. The page is only shown when `catalogue.json` says `available: true` (`app/routes/cipher.tsx` shows `PlannedPage` otherwise).
2. **Four catalogue flags flip, not three.** `caesar`, `affine`, `substitution` and `atbash` are all `available: false` in `app/catalogue/catalogue.json`. RESEARCH lists three and omits Atbash. UI-SPEC needs six open pages.
3. **Two existing tests hard-code the current state and will fail after the flip.** `tests/engine/catalogue.test.ts` (lines 76-80 and 97-99) expects exactly `["vigenere", "aes"]` and "2 open". `tests/ui/page.test.tsx` (lines 151-161) expects `/ciphers/caesar` to show the planned page. Neither is in RESEARCH.
4. **The share codec needs its picklist widened, and the required fields cannot be omitted.** `app/share/codec.ts` line 13 is `a: v.picklist(["aes", "vig"])`. UI-SPEC says "key size and format are omitted" on the new pages, but `f` (line 18) and `s` (line 15) are required by the v1 schema. Use `f: "text"` and a step id.
5. **The leak components cannot move by path alone.** `IocChart` and `KasiskiTable` carry Vigenère copy in the component (`IocChart.tsx` lines 24-25 and 290; `KasiskiTable.tsx` lines 22, 38, 82). UI-SPEC requires that copy to come in as props, so the move is a small refactor plus test updates.
6. **Lint enforces the algorithm boundary only for `app/ui/**`.** `.oxlintrc.json` forbids `**/algorithms/**` imports from `app/ui/**`. RESEARCH puts the lab under `app/lab/`, which that rule does not cover. Either put lab components under `app/ui/` or add a lint override.
7. **The phone links row must sit outside the sticky header.** `app/root.tsx` renders `<header className="site-header">` and `.site-header` is `height: 56px` (`app/ui/base.css` lines 104-117). The 44px links row goes in `<main>` before the `<Outlet />`, not inside the header.
8. **Anchors already resolve through the page hash reader.** `sectionInHash` (`app/share/readLink.ts` line 14) returns a bare key with an empty value if it is in the list passed in. Adding `attack-*` and `demo-*` ids to `SECTION_IDS` on both pages is enough. Both pages already scroll to the target on the payload path (Vigenère lines 431-432; AES lines 419-420).
9. **The attack worker needs no edit, but its registry is a flat merge.** `app/workers/attack.worker.ts` globs `../algorithms/*/attacks/index.ts` (line 12) and merges with `Object.assign` (line 21). Two modules that export the same key silently overwrite each other. Use `caesar/...`, `affine/...`, `atbash/...`, `substitution/...` prefixes, as Vigenère does.
10. **Preload exists only in AES.** `app/algorithms/aes/ui/AesAttacks.tsx` lines 337-345 call `preload()` from an effect. The new pages must do the same.
11. **The research's engine-test claim is wrong.** `tests/engine/gen-bigram-table.test.ts` only runs the generator on three small fixtures. It never compares against the committed `english-bigrams.json`. The quadgram generator test must add that comparison itself.
12. **Postbuild aliases are not generic for the new routes.** `copyCipherPages` (`scripts/postbuild.mjs` lines 127-138) only walks `ciphers/`. `lab` and `attacks` need their own copy step after line 185. `linkPageStyles` (lines 101-109) links CSS only for `app/algorithms/<slug>/page.tsx`, so the new route CSS must be checked after the first build.

---

## File Classification

Columns: file (new or modified), role, data flow, closest analog, match quality. "exact" means same role and flow. "role-match" means same role, different detail. "partial" means a part of the job has an analog. "none" means no analog exists.

### Engine, analysis and data

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/engine/monoalphabetic.ts` | new | utility (pure cipher maths) | transform | `app/engine/vigenere.ts` | role-match |
| `app/analysis/ngram.ts` | new | utility | transform | `app/analysis/bigram.ts` | role-match |
| `app/analysis/entropy.ts` | new | utility | transform | `app/analysis/ioc.ts` | role-match |
| `app/analysis/data/english-trigrams.json` | new | data | batch | `app/analysis/data/english-bigrams.json` | exact |
| `app/analysis/data/english-quadgrams.q8` | new | data (binary, fetched by worker) | file-I/O | none for binary; source record pattern from `english-bigrams.json` | none |
| `app/analysis/data/english-autocorrelation.json` | new | data with source record | batch | `app/analysis/data/english-bigrams.json` | role-match |
| `scripts/gen-ngram-table.mjs` | new | script | batch | `scripts/gen-bigram-table.mjs` | exact |
| `tests/engine/gen-ngram-table.test.ts` | new | test | batch | `tests/engine/gen-bigram-table.test.ts` | exact |
| `app/attacks/techniques.ts` | new | utility (pure grouping) | transform | `app/catalogue/catalogue.ts` (`groupByFamily`, lines 22-33) | partial |
| `app/attacks/types.ts` | modified | model (`technique` on `AttackMapRow`) | n/a | itself | exact |
| `app/attacks/reliability.ts` | new (optional) | utility | transform | `app/algorithms/vigenere/attacks/reliability.ts` | role-match |
| `app/algorithms/vigenere/attack-map.ts` | modified (`technique` on 6 rows) | config | n/a | itself | exact |
| `app/algorithms/aes/attack-map.ts` | modified (`technique` on 3 rows) | config | n/a | itself | exact |

### Monoalphabetic algorithm folders (repeated for `caesar`, `affine`, `atbash`, `substitution`)

| File (per folder) | Status | Role | Data flow | Closest analog | Match |
|-------------------|--------|------|-----------|----------------|-------|
| `app/algorithms/<slug>/manifest.ts` | new | config | n/a | `app/algorithms/vigenere/manifest.ts` | exact |
| `app/algorithms/<slug>/attack-map.ts` | new | config | n/a | `app/algorithms/vigenere/attack-map.ts` | exact |
| `app/algorithms/<slug>/trace.ts` | new | service (trace builder) | transform | `app/algorithms/vigenere/trace.ts` | exact |
| `app/algorithms/<slug>/listing.ts` | new | config (pseudocode ids) | n/a | `app/algorithms/vigenere/listing.ts` | exact |
| `app/algorithms/<slug>/examples.ts` | new | config (examples with source) | n/a | `app/algorithms/vigenere/examples.ts` | exact |
| `app/algorithms/<slug>/share.ts` | new | service (payload build and check) | request-response | `app/algorithms/vigenere/share.ts` | exact |
| `app/algorithms/<slug>/page.tsx` | new | component (page) | request-response | `app/algorithms/vigenere/page.tsx` (frame, sections, attacks) | role-match |
| `app/algorithms/<slug>/attacks/index.ts` | new | registry | n/a | `app/algorithms/vigenere/attacks/index.ts` | exact |
| `app/algorithms/<slug>/attacks/bruteForce.ts` (caesar, affine) | new | worker attack (generator) | streaming | `app/algorithms/vigenere/attacks/bruteForce.ts` | exact |
| `app/algorithms/substitution/attacks/search.ts` | new | worker attack (hill climb with restarts, locks) | streaming | `app/algorithms/vigenere/attacks/bruteForce.ts` for the generator shape; `app/algorithms/aes/attacks/square.ts` for a second generator (not read in depth) | role-match |
| `app/algorithms/<slug>/attacks/reliability.json` and `.ts` | new | data and lookup | batch | `app/algorithms/vigenere/attacks/reliability.json`, `reliability.ts` | exact |
| `app/algorithms/<slug>/ui/*InputArea.tsx` (key slot) | new | component | request-response | `app/algorithms/aes/ui/AesInputPanel.tsx` (page-specific wrapper of the shared panel) | role-match |
| `app/algorithms/caesar/ui/ShiftWheel.tsx` | new | component (SVG ring with Slider) | event-driven | none for the ring; Base UI Slider in `app/algorithms/vigenere/leak/ColumnHistograms.tsx` | none |
| `app/algorithms/affine/ui/TwoPairSolve.tsx` | new | component (form and results) | request-response | none (`app/engine/vigenere.ts` `checkKey` for the input check) | partial |
| `app/algorithms/substitution/ui/HandBoard.tsx` | new | component (26-row form table, locks) | request-response | `app/ui/attacks/AttackMap.tsx` (stacked rows on phone); Base UI Toggle usage on the Vigenère page | partial |
| `app/algorithms/substitution/ui/Replay.tsx` | new | component (stepper over accepted swaps) | event-driven | `app/ui/player/Player.tsx` and `app/ui/player/Transport.tsx` | role-match |

### Shared UI (analysis, attacks, input, icons, header)

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/ui/analysis/LeakSection.tsx` | moved from `app/algorithms/vigenere/leak/` | component | n/a | itself | exact |
| `app/ui/analysis/IocChart.tsx` | moved, copy becomes props | component | transform | itself | exact |
| `app/ui/analysis/KasiskiTable.tsx` | moved, copy becomes props | component | transform | itself | exact |
| `app/ui/analysis/ColumnHistograms.tsx` | moved, import paths edited | component | event-driven | itself | exact |
| `app/ui/analysis/leak.css` | moved | style | n/a | itself | exact |
| `app/ui/analysis/LetterBars.tsx` | new | component (26 bars, reference line, role) | transform | `app/ui/analysis/ColumnHistograms.tsx` (bar drawing) | role-match |
| `app/ui/analysis/MappingPicture.tsx` | new | component (two alphabet rows and lines) | transform | none | none |
| `app/ui/analysis/Heatmap26.tsx` | new | component (SVG 26 by 26 roving grid) | event-driven | `app/algorithms/vigenere/views/TabulaRecta.tsx` with `app/ui/views/useRovingGrid.ts` | role-match |
| `app/ui/analysis/ScoreCurve.tsx` | new | component (SVG line with restart markers) | streaming | `app/algorithms/vigenere/leak/IocChart.tsx` (d3 linear and band scales) | role-match |
| `app/ui/analysis/BreakSource.tsx` | new | component (labelled ToggleGroup) | event-driven | `app/routes/home.tsx` filter ToggleGroup (around line 97) | role-match |
| `app/ui/attacks/AttackIndex.tsx` | new | component (props only) | request-response | `app/ui/attacks/AttackMap.tsx`; filter groups in `app/routes/home.tsx` | role-match |
| `app/ui/attacks/RankedTable.tsx` | modified (props) | component | transform | itself | exact |
| `app/ui/attacks/AttackMap.tsx` | modified (row anchor) | component | n/a | itself | exact |
| `app/ui/input/InputPanel.tsx` | modified (key slot) | component | request-response | itself | exact |
| `app/ui/Icon.tsx` | modified (`lock`) | component | n/a | itself | exact |
| `app/ui/base.css` | modified (header rules) | style | n/a | itself (`.site-header`, lines 104-117) | exact |
| `app/root.tsx` | modified (links, phone row) | layout | n/a | itself | exact |
| `app/routes/home.tsx` | modified (two links) | route | request-response | itself (`home-summary`, lines 88-92) | exact |

### Routes, lab, share and wiring

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `app/routes.ts` | modified (`lab`, `attacks` before `*`) | config | n/a | itself | exact |
| `app/routes/lab.tsx` | new | route (pre-rendered page with browser-only state) | request-response | `app/routes/cipher.tsx` (`meta`, `ErrorBoundary`, default export) | role-match |
| `app/routes/attacks.tsx` | new | route (eager manifest glob) | request-response | `app/routes/home.tsx`; glob pattern in `app/algorithms/registry.ts` line 5 | role-match |
| `app/lab/*` (view model, section components) | new | component and transform | transform | `app/ui/algorithm/SectionNav.tsx` (reused unchanged) | partial |
| `app/share/OpenInLab.tsx` | new | component (navigates with router state) | event-driven | `app/share/CopyLink.tsx` (button with a blocked reason) | role-match |
| `app/share/codec.ts` | modified (picklist values) | service | n/a | itself (line 13) | exact |
| `react-router.config.ts` | modified (`/lab`, `/attacks` in prerender) | config | n/a | itself (line 14) | exact |
| `scripts/postbuild.mjs` | modified (lab and attacks aliases) | script | file-I/O | itself (`copyCipherPages`, lines 127-138) | exact |
| `app/catalogue/catalogue.json` | modified (4 flags, subtitles) | config | n/a | itself (vigenere and aes entries carry `subtitle`) | exact |
| `app/algorithms/vigenere/page.tsx` | modified (import line 76, SECTION_IDS, attack anchors, "Open in the lab") | component | request-response | itself | exact |
| `app/algorithms/aes/page.tsx` | modified (SECTION_IDS, attack anchors) | component | request-response | itself | exact |
| `app/algorithms/vigenere/ui/ReliabilityHint.tsx` | optional change (shared wording) | component | transform | itself | exact |

### Tests and end-to-end

| File | Status | Role | Data flow | Closest analog | Match |
|------|--------|------|-----------|----------------|-------|
| `tests/engine/caesar.test.ts`, `atbash.test.ts`, `affine.test.ts`, `affine-solve.test.ts`, `substitution.test.ts`, `short-example.test.ts`, `ngram.test.ts`, `entropy.test.ts`, `displacement.test.ts`, `techniques.test.ts`, `reliability-table.test.ts` | new | test (engine, Node) | batch | `tests/engine/vigenere.test.ts`, `tests/engine/vigenere.property.test.ts` | exact |
| `tests/trials/monoalphabetic.test.ts` | new | test (trials, Node, seeded) | batch | `tests/trials/rc4.test.ts` | role-match |
| `tests/ui/lab-heatmap.test.tsx`, `tests/ui/hand-board.test.tsx`, `tests/ui/attack-index.test.tsx`, `tests/ui/caesar.test.tsx`, `tests/ui/affine.test.tsx` | new | test (ui, browser mode) | event-driven | `tests/ui/leak-ioc.test.tsx`, `tests/ui/attack-map.test.tsx`, `tests/ui/input-panel.test.tsx` | role-match |
| `tests/ui/histograms.test.tsx` | modified (import path, line 4) | test | n/a | itself | exact |
| `tests/ui/leak-ioc.test.tsx` | modified (import paths, lines 4-5) | test | n/a | itself | exact |
| `tests/ui/page.test.tsx` | modified (Caesar planned case, lines 151-161) | test | n/a | itself | exact |
| `tests/engine/catalogue.test.ts` | modified (available list, "2 open") | test | n/a | itself | exact |
| `tests/ui/attack-map.test.tsx` | modified (technique assertions) | test | n/a | itself (lines 17-24 hard-code ids) | exact |
| `e2e/lab.spec.ts`, `e2e/attacks.spec.ts` | new | e2e | request-response | `e2e/routes.spec.ts`, `e2e/aes.spec.ts` | role-match |
| `e2e/alias.spec.ts` | modified (PAGES list, lines 5-9) | e2e | n/a | itself | exact |
| `e2e/share.spec.ts` | modified (fragment with anchor) | e2e | n/a | itself | exact |
| `e2e/privacy-csp.spec.ts` | modified (lab text not in query) | e2e | n/a | itself | exact |

**Count:** the tables list about 90 distinct paths. The four monoalphabetic folders each use the file list in their own table, so the planner should count each folder's files separately.

---

## Pattern Assignments

Each assignment names the analog, the code to copy, and the change for the new file. Excerpts are short and marked with the file and symbol.

### Algorithm folder, all four new pages (role: config, component, service; flow: request-response, transform)

**Manifest.** Analog: `app/algorithms/vigenere/manifest.ts`. Copy the export shape:

```typescript
import type { AlgorithmManifest } from "../types";
import { VIGENERE_ATTACK_MAP } from "./attack-map";

export const VIGENERE_MANIFEST: AlgorithmManifest = {
  slug: "vigenere",
  summary: [ /* three sentences */ ],
  facts: { formulaGeneral, formulaDecrypt, keyRule, blockSize, alphabet,
           inputRule, securityStatus: "broken", quantum: "Not applicable" },
  notes: [ { title, body } ],
  attacks: VIGENERE_ATTACK_MAP,
};
```

Use a named export `<SLUG>_MANIFEST`. The attack index route (below) selects the named export by pattern, so the name matters.

**Attack map rows.** Analog: `app/algorithms/vigenere/attack-map.ts` (rows start at line 5). Each row has the same fields: `id`, `name`, `needs`, `exploits`, `result`, `complexity`, `cause`, `causeNote`, `feasibility`, `feasibilityNote`, `demo`, `demoNote`, and optional `demoLink`. Add `technique: { id, name }` (new field, see the shared patterns). The row id is a public anchor and must not change after release. Use the row ids from UI-SPEC "Attack map rows" tables for Caesar, affine, Atbash and substitution.

Excerpt to copy (Vigenère row, lines 7-19 of that file):

```typescript
  {
    id: "kasiski",
    name: "Kasiski examination",
    needs: "Ciphertext with repeated sequences",
    exploits: "Repeats recur at distances that are multiples of the key length",
    result: "Candidate key lengths (evidence, with chance repeats)",
    complexity: "O(n) to index repeats of a fixed length. ...",
    cause: "algorithm",
    causeNote: "repeating key",
    feasibility: "practical",
    feasibilityNote: "",
    demo: "live-above",
    demoNote: "Live, above",
  },
```

The `DemoKind` values are `live-above`, `live-below`, `live-below-limited`, `text-only`, `simulated-below` (`app/attacks/types.ts`). The UI-SPEC anchor rule needs `demo-<rowId>` only for the three live kinds.

**Trace.** Analog: `app/algorithms/vigenere/trace.ts`. Copy these parts:
- Limit the input with `PLAYER_CHAR_LIMIT` (`app/engine/limits.ts`, value 400) and slice with `Array.from(input.text).slice(0, PLAYER_CHAR_LIMIT)`.
- Build the same answer the engine gives, then throw if they differ: `if (outputCells.join("") !== expected) throw new Error("vigenere trace diverges from engine");`. The new monoalphabetic traces must do the same check against `app/engine/monoalphabetic.ts`.
- Build panes with a function of `filled`: `panes(filled: number): Pane[]` returns `{ kind: "tape", id, label, role, format, cells }` objects. Roles are `plain`, `cipher`, `key`, `state`, `recovered` (UI-SPEC data roles).
- Return with `arrayTrace(steps, segments)` (`app/trace/index.ts` line 8).
- Step ids use a prefix, `enc/` or `dec/` (Vigenère). The substitution replay uses one step per accepted swap (see below).
- The format is frozen (`app/trace/FORMAT.md`). Do not add a pane kind. Use `tape` for letters and `constant` for keys (UI-SPEC Out of scope).

**Listing.** Analog: `app/algorithms/vigenere/listing.ts`. Export `vigenereLines(mode)` returning `{ id, code }` rows. Use the same ids in encrypt and decrypt, so a step highlights the same line in both modes. The UI-SPEC listing ids (`init-k`, `loop`, `test`, `pass-output`, `pass-continue`, `shift`, `emit`, `unshift`, `inv-a`, `check-a`, `reflect`, `lookup`, `inv-key`) must each appear in the listing and in the step's `ran` list (`FORMAT.md` rule).

**Examples.** Analog: `app/algorithms/vigenere/examples.ts`. Copy the `ExampleSource` type (title, author, publisher, url, licence, retrieved, note) and `withCiphertext` helper (lines 1-40). The working example and every practice text need a source with `licence: "Public domain in the United States"` and the Pride and Prejudice record (Project Gutenberg eBook 1342). Practice keys are stored here, never in a link.

**Share.** Analog: `app/algorithms/vigenere/share.ts`. Copy the four exports: the state type, `buildXPayload(state): SharePayloadV1`, `applyXPayload(payload)` with `if (payload.a !== "<value>") return { ok: false, reason: "wrong-cipher" }`, and a text limit constant (`VIGENERE_SHARE_TEXT_LIMIT = 2000`). New payloads use `f: "text"` (see mismatch M3). The page's break state, checks, reveals and rankings are never in the payload (UI-SPEC Copy link rules).

**Page.** Analog: `app/algorithms/vigenere/page.tsx` for the frame, `app/algorithms/aes/page.tsx` for the second frame. Copy:
- Sections: `const SECTIONS: readonly SectionItem[] = [{ id: "overview", label: "Overview" }, ...]` (Vigenère lines 100-105), then `const SECTION_IDS = SECTIONS.map(...)` (line 106). Add the attack anchor ids after the four section ids for the hash reader only, not to `SECTIONS` (the nav must show four sections).
- Shell: `<AlgorithmHeader entry={entry} subtitle={entry.subtitle} />` and `<AlgorithmBody>` (`app/ui/algorithm/AlgorithmPage.tsx`) from `app/routes/cipher.tsx` lines 58-70. The page does not render its own header.
- Player: `Player` from `app/ui/player/Player`, with `PlayerStepBridge` (`app/share/PlayerStepBridge.tsx`) wiring the step id to the link.
- Input: `InputPanel` (`app/ui/input/InputPanel.tsx`) and `CopyLink` (`app/share/CopyLink.tsx`) with `buildPayload`.
- Attack section: `AttackMap rows={...}`, then `AttackRunner` (`app/ui/attacks/AttackRunner.tsx`), then `ReliabilityNote` (`app/ui/attacks/ReliabilityNote.tsx`, props `lead` and `body`).
- Reading the link on load: `readLink(readShareParam(window.location.hash))` and `sectionInHash(window.location.hash, SECTION_IDS)` inside `applyAddress` (Vigenère lines 384-392 and 428-433). Read in an effect only, never during render (pre-render rule, CLAUDE.md).

**Attacks index.** Analog: `app/algorithms/vigenere/attacks/index.ts`. Copy:

```typescript
import type { AttackRegistry } from "../../../attacks/types";
import { bruteForce, type BruteForceParams } from "./bruteForce";

export const attacks: AttackRegistry = {
  "vigenere/brute-force": (params) => bruteForce(params as BruteForceParams),
};
```

Use keys `caesar/brute-force`, `affine/brute-force`, `substitution/search` and so on. Keys must be unique across the whole registry (see the worker note).

**Attack generator.** Analog: `app/algorithms/vigenere/attacks/bruteForce.ts`. Copy the shape:
- Validate eagerly and throw `RangeError` for bad parameters, before the generator starts (the factory is called on the worker's `start` message, and the worker reports the error).
- Use a `function* search(...)` that yields `AttackProgress` `{ done, total, label, snapshot }` every `PROGRESS_EVERY` steps (4096 in Vigenère). The UI-SPEC throttle is about 10 to 20 messages a second, which the harness (`app/workers/harness.ts`) controls through its yield hooks.
- The yield contract (`app/attacks/types.ts`): at most a few milliseconds of work between yields. The affine 312-key run is small. The substitution climb must yield about every 500 evaluations (RESEARCH Pattern 4).
- The snapshot is bounded: top candidates and a histogram, never the full history.

**Reliability.** Analog: `app/algorithms/vigenere/attacks/reliability.ts`. It already uses the same bands as UI-SPEC C63: 0.9 or more is "usually-works", 0.5 or more is "marginal", below is "often-fails". Copy the structure (a JSON table with `source` and `asOf`, a `reliabilityFor(...)` lookup that returns `band`, `probability`, `rowN`, `reason`, `source`, `asOf`). The new tables for Caesar (one dimension) and substitution (length by restarts) need their own JSON, so the generic lookup in `app/attacks/reliability.ts` is optional.

**Input rules.** Analog: `app/algorithms/vigenere/inputRules.ts` (`keyErrorMessage`, `textLimitMessage`). Copy the message functions. The UI-SPEC copy for each error (affine, substitution key, lab limit) is in the Copywriting section of UI-SPEC.

---

### Worker attacks (role: service, flow: streaming)

Analog: `app/algorithms/vigenere/attacks/bruteForce.ts` and the registry `app/workers/attack.worker.ts`.

- The worker glob (`attack.worker.ts` line 12) is `import.meta.glob<{ attacks: AttackRegistry }>("../algorithms/*/attacks/index.ts", { eager: true })`. Every new `attacks/index.ts` is picked up with no edit to the worker.
- The merge (`attack.worker.ts` lines 19-21) is `Object.assign(registry, mod.attacks)`. A duplicate key silently wins. Use folder-prefixed keys.
- The page side uses `useAttack()` (`app/workers/useAttack.ts`), returning `{ state, preload, start, cancel, reset }`. Cancel is `terminate()` (line 179 region), so the generator never needs to read a cancel message.
- Preload (new pages must do this, UI-SPEC "Attack worker preload"): copy `app/algorithms/aes/ui/AesAttacks.tsx` lines 337-345:

```typescript
  const attack = useAttack();
  const { preload, start, reset } = attack;
  // Creates the worker before Run is pressed (D-22). The page calls it from an effect, never in render.
  useEffect(() => {
    preload();
  }, [preload]);
```

- The hook preloads a worker that can run one job. `preload` is at `useAttack.ts` line 117, `start` at line 127, `cancel` at line 179.
- Substitution search: the quadgram table is fetched inside the worker (same origin, `connect-src 'self'` in the CSP). Use `new URL("...", import.meta.url)` or a Vite `?url` import so the base path `/crypts/` is applied. There is no `public/` directory in the repository. Vite is already set to `worker: { format: "es" }` (`vite.config.ts`).

---

### Engine and analysis (role: utility, flow: transform)

**Monoalphabetic maths.** Analog: `app/engine/vigenere.ts`. It exports `encrypt` (line 62), `decrypt` (line 66), `checkKey` (line 73, returns `KeyCheck`), and `lettersOf` (line 94). Copy the pattern: a pure function per operation, a discriminated result for checks, and no DOM. Engine files must import nothing from `react`, `react-dom`, `react-router`, `**/ui/**` or `**/routes/**` (lint override in `.oxlintrc.json`). Reuse `lettersOf` from this file (do not move it).

New functions the research asks for (no analog, write them in `app/engine/monoalphabetic.ts`): `gcd`, `mod26`, `isValidMultiplier` (gcd with 26 equal to 1), `affineMap`, `inverseMultiplier` (extended Euclid, 26 lines), `solveTwoPairs` returning `none`, `one` or `several`, with the list of invalid candidates. RESEARCH Pattern 2 has the sketch. The enumeration is exact and tested against the outcomes in RESEARCH Q6 (0, 1 or 12 valid keys).

**N-gram scoring.** Analog: `app/analysis/bigram.ts`. It exports `BIGRAM_COUNTS` (from the JSON, line 9 region), `logProbability(a, b)`, `bigramScore(values)` (returns `null` for fewer than two values, otherwise the mean), and `toValues(letters)`. Copy these shapes:
- `toValues` maps A to Z to 0 to 25 and skips other characters (the same rule the generator uses).
- The quadgram score is a sum over windows, with the table read as `Float64Array` (RESEARCH Pattern 3). The sum form is the one UI-SPEC C29 names for substitution. The bigram form is the mean for affine.
- Put the trigram and quadgram table loaders in `app/analysis/ngram.ts`, not in the main bundle (lazy fetch from the worker, RESEARCH Pattern 5).

**Text statistics.** Reuse, do not rewrite:
- `letterCounts` (`app/analysis/frequency.ts` line 13), `letterPercentages` (line 25), `mostCommon` (line 35).
- `indexOfCoincidence` (`app/analysis/ioc.ts` line 6). It returns `null` under two letters (use this for the "not enough letters" copy).
- `ENGLISH_FREQUENCY_PERCENT` (`app/analysis/english.ts`), `ENGLISH_IOC` (line 13, value 0.0667), `RANDOM_IOC` (line 16, value 0.0385). UI-SPEC C68 keeps 0.0667 as a labelled reference value.
- `repeatedSequences` (`app/analysis/kasiski.ts` line 44) with `Repeat` (line 4) and `RepeatOptions` (line 15).
- `meanIocByLength` (`app/analysis/candidates.ts` line 18), with `topLength` (line 45), `suggestedLength` (line 63) and `flagFor` (line 103).
- `chiSquared(letters)` (`app/analysis/columns.ts` line 20). Note `bestShift` (line 52) returns only the best shift. The 26-shift ranking for Caesar is new code built on `chiSquared`.

New: `app/analysis/entropy.ts` (Shannon entropy in bits, displacement coincidence per lag, with the "not enough letters" nulls, RESEARCH Pitfall 14). Copy the null rule from `indexOfCoincidence`.

**Data generator.** Analog: `scripts/gen-bigram-table.mjs`. Copy:
- The argument shape: `node scripts/gen-bigram-table.mjs <path-to-local-source.txt> <output>`. The source text is read from a local path and never committed.
- Marker search (`*** START` and `*** END`, with the "not before" check), the letter filter that runs before uppercasing (`body.replace(/[^A-Za-z]/g, "").toUpperCase()`), and the counts loop.
- The `source` block in the output (title, author, publisher, url, licence, retrieved). The existing JSON hard-codes `retrieved: "2026-12-23"` in the script. The new generators should take `retrieved` from the source record file or a constant with the build date, and write the same block.

Extend it for trigrams (17,576 entries) and quadgrams (456,976 entries, 8-bit quantised, floor 0.01, per RESEARCH Q1). Quadgrams are binary (`.q8`), so write a sidecar JSON with the source block and the quantisation range (`lo`, `hi`, step), and check the file size and first bytes at load (UI-SPEC and RESEARCH Security table).

**Generator test.** Analog: `tests/engine/gen-bigram-table.test.ts`. Copy:
- `spawnSync(process.execPath, [SCRIPT, input, output])` against a temporary directory (`mkdtempSync(join(tmpdir(), "bigram-"))`), with `afterAll` cleanup.
- Fixtures with markers around a short body, and checks for letters, pairs and the non-ASCII case (dotless i and long s).
- The existing test does not compare with the committed JSON (mismatch M7). The quadgram test must add: regenerate from a fixture and compare with a committed fixture file, and check that the committed table's `source` block matches the record.

---

### Shared UI moves and changes

**Vigenère leak components to `app/ui/analysis/`.** Analog: the originals in `app/algorithms/vigenere/leak/`.

Import edits needed after the move (lint rule: `app/ui/**` may not import `**/algorithms/**`, so this step is required):
- `ColumnHistograms.tsx` lines 19-21: `../../../analysis/english` becomes `../../analysis/english`; `../../../analysis/frequency` becomes `../../analysis/frequency`; `../../../ui/Icon` becomes `../Icon`.
- `IocChart.tsx` line 10: `../../../analysis/english` becomes `../../analysis/english`.
- `KasiskiTable.tsx` line 3: `../../../analysis/kasiski` becomes `../../analysis/kasiski`.
- `LeakSection.tsx` lines 2-3: `../../../analysis/...` becomes `../../analysis/...`.
- `app/algorithms/vigenere/page.tsx` line 76: `import { LeakSection } from "./leak/LeakSection";` becomes `import { LeakSection } from "../../ui/analysis/LeakSection";`. The page already imports from `../../ui/...` elsewhere, so the path style matches. Do not add a re-export shim (RESEARCH recommends the one-line change).
- Tests: `tests/ui/histograms.test.tsx` line 4 and `tests/ui/leak-ioc.test.tsx` lines 4-5.

Copy that must become props (UI-SPEC "Shared Component Changes"):
- `IocChart.tsx` lines 24-25 hold `top: "Top"` and `multiple: "Multiple of top"`. Line 81-89 hold the summary sentence. Line 290 holds "Suggested". Pass these in as a `copy` prop. The Vigenère page keeps the same words, so its tests do not change.
- `KasiskiTable.tsx` line 22 ("No repeats found"), line 38 (caption "Repeated sequences") and line 82 ("Show all"). Pass the empty copy and caption in as props.
- `ColumnHistograms.tsx` is Vigenère-specific in wording only through its props (`keyLength`, `onUseKey`). Check the strings before moving.

**`LetterBars` (new).** Closest analog: `ColumnHistograms.tsx` bar drawing, which uses the same d3 band and linear scale style as `IocChart.tsx`. Props: `values` (26 numbers), `reference` (optional English line), `role` (`plain`, `cipher` or `state`), a shared `yMax`, and a text summary. Bars use the data-role tints from UI-SPEC; the lab uses `state` (C47).

**`Heatmap26` (new).** Analog: `app/algorithms/vigenere/views/TabulaRecta.tsx` (grid with roving focus). Copy the wiring:

```typescript
import { useRovingGrid } from "../../../ui/views/useRovingGrid";
// ...
const grid = useRovingGrid({ rows, cols, current, onCurrentChange, onEscape? });
// grid.frameProps on the container (role "grid", aria-readonly, onKeyDown)
// grid.cellProps(row, col) on each cell (role "gridcell", tabIndex 0 or -1, ref)
```

`useRovingGrid` (`app/ui/views/useRovingGrid.ts`) already handles Home and End (row ends) and Ctrl+Home and Ctrl+End (corners), at lines 84-88. Use it for the 26 by 26 SVG grid. The cells are SVG `<g role="gridcell">` or HTML overlay: pick one and test focus in the browser (UI-SPEC focus rules). Keep the cell name, the readout and the square-root ramp from the UI-SPEC "Heatmap ramp" paragraph. No existing SVG heatmap exists, so the drawing is new.

**`ScoreCurve` (new).** Analog: `app/algorithms/vigenere/leak/IocChart.tsx` (d3 `scaleLinear` and `scaleBand` for axes and bars, React owns the DOM, no D3 DOM mutation). Props: `points` (bounded to 500 by decimation, C42), `restartMarks` (x positions with labels), a table alternative in `Collapsible` (`@base-ui/react/collapsible`, already used by `IocChart`).

**`MappingPicture` (new).** No analog. Use the same SVG layout rules as `LetterBars`, with 26 cells of 20px in two rows and 26 lines. Props: `a`, `b`, `lineRole` (`key` or `state`), `collisions` (from the engine). The text alternative is the "Mapping as text" list, always in the DOM.

**`BreakSource` (new).** Analog: the filter `ToggleGroup` in `app/routes/home.tsx` (around line 97: `<ToggleGroup aria-label="Security status" className="filter-group" value={[filter]} onValueChange={...}>`). Props: `value`, `onChange`, plus the reset of checks and rankings on change (CR-02).

**`AttackIndex` (new, props only).** Analog: `app/ui/attacks/AttackMap.tsx` for the row layout and the stacked phone rule (`data-label` attributes, CSS turns rows into blocks). Filters: two `ToggleGroup` instances, like `home.tsx`. The view receives the grouped entries as props, so it imports nothing from `app/algorithms` (the lint rule for `app/ui/**`).

**`RankedTable` (modified).** Current signature: `candidates`, `matchedRank`, `closestRank`, `closestCorrect`, `keyLength`, `onUseKey`, `copy` (`RankedTableCopy`, lines 19-33). The constant `SHOWN = 10` (line 40) and `candidates.slice(0, SHOWN)` (line 52) must become a `limit` prop (default 10, Caesar 26). Add `scoreNote`, `direction` ("higher" or "lower", sets the Top rule), `sourceColumn` (for "Restart") and `practiceKeyRow`, as UI-SPEC C55 says.

**`InputPanel` (modified, key slot).** Current props (lines 26-50 of `app/ui/input/InputPanel.tsx`) hard-wire the key: `keyRaw`, `onKeyChange`, `keyMessage`, `keyLetterCount`. Add a `keyArea?: ReactNode` slot. When the slot is given, the text key field is skipped. Keep the example select, mode toggle, reset and the replace dialog (`ReplaceDialog.tsx`, copy constant lines 19-24) shared. The Vigenère page passes its current key field through the slot, so its output stays the same (UI-SPEC open item 4). Row 3 (actions) gets "Open in the lab" through a new prop, or a child slot.

**`AttackMap` (modified, anchors).** Currently `<tr key={row.id}>` (line 91) with no DOM id. Add `id={`attack-${row.id}`}` on the same `<tr>`. The phone stacked block is the same element, so the anchor also works on phone. The live demo wrapper (`demo-<rowId>`) lives on the page, next to the demo, and must render in the pre-rendered HTML (RESEARCH Pitfall 8).

**`Icon` (modified).** Pattern at `app/ui/Icon.tsx`: one `import x from "@material-symbols/svg-400/outlined/<name>.svg?raw";` per icon (lines 2-22, 21 icons), and one entry in the `ICONS` object (about lines 24-45). `IconName` is `keyof typeof ICONS`. Add `lock` in both places. Sizes are `16 | 20` (`Icon({ name, size })`). The file `node_modules/@material-symbols/svg-400/outlined/lock.svg` is installed (UI-SPEC).

**Site header (modified).** `app/root.tsx` lines 36-45 render `<header className="site-header">` containing the wordmark `Link` and `<ThemeSwitch />`, followed by `<main className="site-main"><Outlet /></main>`. Desktop and tablet: add the two links inside this header, between the wordmark and the switch, with `aria-current="page"` on the current one and the 2px accent underline. Phone: add a 44px links row as the first block inside `<main>`, outside the sticky header, so it scrolls away. Keep `.site-header` at `height: 56px` (`app/ui/base.css` lines 104-117). Phone padding is at about lines 398-400 of the same file.

**Home page (modified).** `app/routes/home.tsx` lines 88-92: the summary line (`summaryLine()`) and one filled `Link` (`button button--primary`) to `/ciphers/vigenere`. Add two plain underlined links after it, "Attack index" to `/attacks` and "Text analysis lab" to `/lab` (UI-SPEC Home page). `summaryLine()` (`app/catalogue/catalogue.ts` line 38 region) produces "42 pages in 10 families. 6 open." once the flags flip; no copy edit is needed.

---

### Routes, lab and the attack index

**Routes.** Analog: `app/routes.ts` lines 4-8. The array is `index`, `route("ciphers/:slug", ...)`, then `route("*", ...)`. Insert the two new routes before `*`:

```typescript
export default [
  index("routes/home.tsx"),
  route("ciphers/:slug", "routes/cipher.tsx"),
  route("lab", "routes/lab.tsx"),
  route("attacks", "routes/attacks.tsx"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
```

`*` must stay last (RESEARCH Pitfall 10).

**Route module shape.** Analog: `app/routes/cipher.tsx`. Copy the exported `meta({ params })` function (line 17 region, returns `[{ title }]`), the `ErrorBoundary` export (lines 22-36, which keeps the header up and gives a reload button), and the default export. `cipher.tsx` wraps lazy pages in `Suspense` and `HydrationGate` (`app/ui/HydrationGate.tsx`). The lab reads router state and the attack index reads only manifests, so decide per route whether `HydrationGate` is needed. The HydrationGate contract was not read in this research; check it before reuse.

**Attack index route.** Analog for the glob: `app/algorithms/registry.ts` line 5 (`import.meta.glob<{ default: ComponentType }>("./*/page.tsx")`) and the worker's glob (`attack.worker.ts` line 12). The new route globs manifests:

```typescript
const modules = import.meta.glob<Record<string, unknown>>(
  "../algorithms/*/manifest.ts",
  { eager: true },
);
// Each module exposes one *_MANIFEST export. Select it by pattern, check manifest.slug, then group rows.
```

Eager is safe because manifests import only types and the attack map (RESEARCH Q4). The AES manifest imports `OVERVIEW_SUMMARY` from `copy.ts`, which is type-only in its imports. The grouping goes in `app/attacks/techniques.ts` (pure, engine-typed). Use the `catalogue` `available` flag and `getPage(slug)` (`app/algorithms/registry.ts` line 22 region) to decide which pages count as built (D-13). Test that the two rules agree.

**Lab.** Analog for the section navigation: `app/ui/algorithm/SectionNav.tsx`. It takes `sections` (`{ id, label }[]`), tracks the active section by `document.getElementById`, and uses a 120px margin on desktop and 116px on phone (`DESKTOP_MARGIN` and `PHONE_MARGIN`, near the top of the file). The lab has seven entries (UI-SPEC), so no change is needed. The lab reuses the Vigenère `LeakSection` and `KasiskiTable` through props.

**Open in the lab (router state).** No analog exists in the repository: no code calls `navigate(..., { state })` and no code reads `location.state`. The closest pattern is `CopyLink` (`app/share/CopyLink.tsx`, props at lines 88-103: `buildPayload`, `onCopied`, `blockedReason`, `pending`, `blockedTooLong`), used for the button, the disabled reason and the "too long" state. Validate the carried state as untrusted: type `string` and length at most 4000 (`ANALYSIS_CHAR_LIMIT`, `app/engine/limits.ts` line 4), as UI-SPEC C46 and the research Security table require.

**Share codec (modified).** `app/share/codec.ts`:
- Line 8: `export const MAX_LINK_FRAGMENT_CHARS = 2000;`
- Line 13: `a: v.picklist(["aes", "vig"]),` becomes `a: v.picklist(["aes", "vig", "caesar", "atbash", "affine", "subst"]),`. The change is additive, so version 1 links that exist still decode (D-17). The tests `tests/engine/share/decode.test.ts` and `read-link.test.ts` use `a: "aes"` and `a: "vig"` and will still pass.
- Lines 14-19: `m` required, `s` (step id, max 40) required, `i` (max 2000) required, `k` (max 2000) required, `f` required (`text`, `hex`, `binary`, `base64`). `n` and `sec` are optional.

**Copy link on the new pages.** Analog: `app/algorithms/vigenere/page.tsx` line 933 (`<CopyLink ...>`) and `app/algorithms/aes/page.tsx` line 769 (`<CopyLink buildPayload={buildShare} pending={!addressHandled} />`). The AES page shows the `pending` prop for a link that is still being read. Copy that for the four new pages.

---

### Build and configuration

**Pre-render list.** Analog: `react-router.config.ts` line 14: `prerender: ["/", ...catalogue.map((entry) => "/ciphers/" + entry.slug)]`. Change to `prerender: ["/", "/lab", "/attacks", ...catalogue.map(...)]`.

**Postbuild aliases.** Analog: `scripts/postbuild.mjs` `copyCipherPages` (lines 127-138):

```javascript
function copyCipherPages(artifact) {
  const ciphers = join(artifact, "ciphers");
  // ...
  for (const slug of readdirSync(ciphers)) {
    const index = join(ciphers, slug, "index.html");
    if (!existsSync(index)) continue;
    copyFileSync(index, join(ciphers, `${slug}.html`));
    // ...
  }
}
```

It walks `ciphers/` only. Add a short loop after `const cipherPages = copyCipherPages(root);` (line 185):

```javascript
for (const page of ["lab", "attacks"]) {
  const index = join(root, page, "index.html");
  if (!existsSync(index)) throw new Error(`${page}/index.html is missing`);
  copyFileSync(index, join(root, `${page}.html`));
}
```

The CSP injection (`injectPolicy`, `verifyPolicy`, lines 141-170 region) runs over every `.html` file, so the new aliases get the policy with no change. `linkPageStyles` (lines 101-125) links CSS only for `app/algorithms/<slug>/page.tsx` (regex line 109). After the first build, check the stylesheet link in `lab/index.html` and `attacks/index.html`. If the route CSS is missing there, extend `linkPageStyles` to the two route modules, as the algorithm pages are handled.

**Catalogue.** `app/catalogue/catalogue.json`. Four entries flip `available` from `false` to `true`: `caesar` (index 0), `atbash` (index 3), `affine` (index 1), `substitution` (index 2). The `vigenere` and `aes` entries carry a `subtitle` field (used by `tests/engine/catalogue.test.ts` line 79). Add `subtitle` for the four new entries (UI-SPEC gives the Caesar subtitle and the others; see the copy tables). The test that checks `subtitle` is truthy for available entries applies to each new one.

**Engine tsconfig and lint.** `tsconfig.engine.json` includes `app/engine/**`, `app/analysis/**`, `app/attacks/**`, `app/share/**/*.ts`, `app/algorithms/*/trace.ts`, `listing.ts`, `examples.ts`, `attacks/**` and `analysis/**`, plus `tests/engine/**`. The new `app/algorithms/<slug>/manifest.ts` and `attack-map.ts` are not in that list, which is fine because they import only types. Lint (`oxlint --type-aware`) runs on `app tests scripts e2e` (package.json `lint`). The engine override forbids `react`, `react-router`, `**/ui/**` and `**/routes/**` imports inside those globs.

---

## Test layout (engine, ui, trials, e2e)

The Vitest config (`vitest.config.ts`) has three projects:

| Project | Environment | Include | Setup | Analog for new files |
|---------|-------------|---------|-------|----------------------|
| `engine` | Node | `tests/engine/**/*.test.ts` | none | `tests/engine/vigenere.test.ts`, `tests/engine/vigenere.property.test.ts` (fast-check), `tests/engine/analysis-basic.test.ts` |
| `ui` | Chromium (Playwright browser mode, headless) | `tests/ui/**/*.test.tsx` | `tests/ui/setup.ts` (loads Inter and JetBrains Mono so layout tests measure the site fonts) | `tests/ui/leak-ioc.test.tsx`, `tests/ui/attack-map.test.tsx`, `tests/ui/input-panel.test.tsx`, `tests/ui/attack-runner.test.tsx`, `tests/ui/use-attack.test.tsx` |
| `trials` | Node | `tests/trials/**/*.test.ts` | none | `tests/trials/rc4.test.ts` (RFC vectors, `traceViolations`), `tests/trials/streaming.test.ts` |

Patterns to copy:
- **Engine tests with published vectors.** `tests/engine/aes/vectors.test.ts` and `tests/trials/rc4.test.ts` (RFC 6229 bytes in a constant, then `expect(keystream).toEqual(expected)`). For Caesar, affine and Atbash there are no published vectors, so use hand-checked examples and round-trip properties (RESEARCH Test Vector Sources, CLAUDE.md).
- **Trace contract.** `tests/engine/trace-contract.test.ts` and `tests/trials/rc4.test.ts` (`traceViolations(trace, LINE_IDS)` must return `[]`). Apply the same check to each new trace.
- **UI tests.** `tests/ui/attack-map.test.tsx` renders `AttackMap` inside `MemoryRouter` and reads `tbody tr`. Use the same render and query style for the heatmap, the hand board and the attack index.
- **Trials.** `tests/trials/monoalphabetic.test.ts` (new): seeded runs with fewer trials than RESEARCH, assert the rate is inside the stored band. Read the measured table from its committed JSON, so the test and the copy cannot drift.
- **E2E.** Playwright (`playwright.config.ts`): `baseURL` `http://127.0.0.1:4173/crypts/`, `webServer` runs `node scripts/serve-built.mjs build/client 4173`. `e2e/alias.spec.ts` collects `pageerror` and `console` errors and checks the heading. `e2e/routes.spec.ts` checks status 200 for a route and the "No page at this address" case. `e2e/share.spec.ts` copies a link via a clipboard stub (`addInitScript`) and reopens it by address.
- **CI.** `.github/workflows/pages.yml` runs `npm ci`, installs Chromium with `npx playwright install --with-deps chromium`, then `typegen`, `typecheck`, `lint`, `test`, `build` and `test:e2e` (in that order). RESEARCH and the user memory note say to run e2e with the Playwright headless shell before a PR, because the CI browser differs from `/usr/bin/chromium`.

---

## Shared Patterns

Cross-cutting patterns that several new files must reuse. The planner should reference these by source.

### Page frame, sections and header
- **Source:** `app/ui/algorithm/AlgorithmPage.tsx` (`AlgorithmHeader`, `AlgorithmBody`), `app/ui/algorithm/SectionNav.tsx`, `app/routes/cipher.tsx`.
- **Apply to:** all four new pages, the lab (section nav only), and the attack index (header only).
- The teaching notice is always rendered by `AlgorithmHeader` (`TeachingNotice`, PAGE-08). Do not add a prop that hides it.

### Share state and the fragment
- **Source:** `app/share/codec.ts` (schema and `encodeShare`, `decodeShare`), `app/share/readLink.ts` (`readLink`, `sectionInHash`), `app/share/useFragmentState.ts` (`readShareParam`, `readFragmentParams`, `writeFragmentParams`, `useFragmentState`).
- **Rule:** the fragment key `s1` carries the payload. Bare keys (`attack-kasiski`, `how-it-works`) are section or anchor ids, and writes keep them (`writeFragmentParams` keeps every key). A link such as `/ciphers/vigenere#s1=...&attack-kasiski` is valid (RESEARCH Q4).
- **Wrong-cipher banner:** `bannerOf("wrong-cipher", { page, href })` (`app/share/BadLinkBanner.tsx` line 27). The Vigenère page hard-codes the AES target (`AES_PAGE_NAME` and `AES_ROUTE`, lines 107-109, and line 405). New pages need a shared map from algorithm value to name and route (mismatch M11).

### Attack run, progress and results
- **Source:** `app/workers/useAttack.ts` (hook), `app/ui/attacks/AttackRunner.tsx` (runner, states, copy), `app/ui/attacks/AttackMap.tsx`, `app/ui/attacks/RankedTable.tsx`, `app/ui/attacks/ReliabilityNote.tsx`, `app/ui/attacks/Markers.tsx` (`RoleMarker`, star or hollow square).
- **Rule:** the reliability note goes above Run (affine and substitution) or under the ranking (Caesar), as UI-SPEC C56. The result role is `recovered` (star) only after a verified comparison in encrypt mode, else `state` (hollow square).
- **Copy:** `RUNNER_COPY` (Vigenère page) passes title and states. Stopped copy is `stoppedCopy(message)` (`AttackRunner.tsx` line 75).

### Technique field (new, shared by the attack index)
- **Source:** `app/attacks/types.ts`, `AttackMapRow` interface (fields listed in the file). Add `technique: { id: string; name: string }`.
- **Rule:** the index groups rows by `technique.id` and takes the name from the first row in catalogue order (UI-SPEC C21). A test asserts that each id has one name everywhere it appears. The `technique.name` is separate from the row `name` (the affine row is "Solve from two known letter pairs" while the Vigenère known-plaintext row is "Known plaintext"; both group under `known-plaintext`).
- **Cause and feasibility** stay on each row (C53). `AttackCause` and `Feasibility` enums are in `app/attacks/types.ts` (lines 39-40 and 46-47 region).

### Errors and copy
- **Engine errors:** throw `RangeError` for impossible parameters (`bruteForce` in `app/algorithms/vigenere/attacks/bruteForce.ts`, the AES factory in `app/algorithms/aes/attacks/index.ts`), and return a discriminated union for user checks (`checkKey`, `KeyCheck` in `app/engine/vigenere.ts`).
- **UI errors:** show the copy from the input rules module (`app/algorithms/vigenere/inputRules.ts`), in a `role="alert"` or the polite message pattern used by the input panel.
- **Never** put user text in `dangerouslySetInnerHTML`. `Icon` is the only use of raw HTML, and only for the build-time SVG constants (`app/ui/Icon.tsx`).

### Data files with source records
- **Source:** `app/analysis/data/english-bigrams.json` (`source` block), `app/algorithms/vigenere/attacks/reliability.json` (`source`, `asOf`), `app/algorithms/vigenere/examples.ts` (`ExampleSource`).
- **Rule:** every data file for Phase 3 carries `source` (title, author, publisher, url, licence, retrieved) and, for measured values, `asOf`. The copy shows only values in the file (UI-SPEC Reliability rule).

### Accessibility and the roving grid
- **Source:** `app/ui/views/useRovingGrid.ts` (grid keys, roving tab stop), `app/algorithms/vigenere/views/TabulaRecta.tsx`, `app/algorithms/aes/ui/RoundStrip.tsx`, `app/algorithms/aes/ui/Avalanche.tsx` (other users).
- **Rule:** one tab stop per grid, arrow keys inside, Home and End, Ctrl+Home and Ctrl+End. Player keys do not fire inside grids or sliders (Phase 1 keymap, `app/player/keymap.ts`).

---

## Hard-coded lists to update

Every place that names algorithms, routes, workers or counts. The planner should give each one a task.

| # | Location | What is hard-coded | Change |
|---|----------|--------------------|--------|
| 1 | `app/catalogue/catalogue.json` (`available` flags) | Only vigenere and aes are open | Flip caesar, atbash, affine, substitution. Add `subtitle` |
| 2 | `tests/engine/catalogue.test.ts` lines 76-80 | `["vigenere", "aes"]` as the available list | Update to six slugs |
| 3 | `tests/engine/catalogue.test.ts` lines 97-99 | `"42 pages in 10 families. 2 open."` and `openCount` of 2 | Update to 6 open |
| 4 | `tests/ui/page.test.tsx` lines 151-161 | `/ciphers/caesar` is expected to show the planned page | Use another planned slug (for example `enigma`) |
| 5 | `e2e/routes.spec.ts` (SITE-01 test) | "lists all 42 catalogue rows" | Still 42 (no entry added). No change needed, confirm |
| 6 | `e2e/alias.spec.ts` lines 5-9 (`PAGES`) | aes, vigenere, caesar | Add atbash, affine, substitution, and cases for `lab.html` and `attacks.html` |
| 7 | `app/share/codec.ts` line 13 | `["aes", "vig"]` | Add `caesar`, `atbash`, `affine`, `subst` |
| 8 | `app/algorithms/vigenere/page.tsx` lines 107-109 and line 405 | AES as the only wrong-cipher target | Replace with a shared map |
| 9 | `react-router.config.ts` line 14 | prerender list | Add `/lab` and `/attacks` |
| 10 | `app/routes.ts` lines 4-8 | route list | Add `lab` and `attacks` before `*` |
| 11 | `scripts/postbuild.mjs` line 185 onward | aliases only for `ciphers/` | Add `lab` and `attacks` aliases |
| 12 | `scripts/postbuild.mjs` line 109 | CSS links only for `app/algorithms/<slug>/page.tsx` | Extend to the route modules if needed |
| 13 | `app/workers/attack.worker.ts` line 12 | glob `../algorithms/*/attacks/index.ts` | No change (the glob picks new folders). Watch for duplicate keys in the flat merge |
| 14 | `app/algorithms/registry.ts` line 5 | glob `./*/page.tsx` | No change |
| 15 | `app/ui/Icon.tsx` lines 2-22 and the `ICONS` object | 21 icons | Add `lock` |
| 16 | `app/algorithms/vigenere/attack-map.ts` (lines 5-...) and `app/algorithms/aes/attack-map.ts` (line 6-...) | row ids and no technique field | Add `technique` to the nine rows |
| 17 | `tests/ui/attack-map.test.tsx` lines 17-24 | the six Vigenère row ids | Keep, and add a `technique` check |
| 18 | `app/algorithms/vigenere/page.tsx` lines 100-106 and `app/algorithms/aes/page.tsx` lines 107-113 | section lists | Add attack anchor ids to the hash reader list only (`SECTION_IDS`), not to `SECTIONS` |
| 19 | `app/ui/attacks/RankedTable.tsx` line 40 | `SHOWN = 10` | Make it the `limit` prop |
| 20 | `app/analysis/english.ts` lines 13 and 16 | the English and random IoC constants | Keep. Add the measured corpus value as a separate, sourced constant (UI-SPEC C68) |
| 21 | `app/algorithms/vigenere/leak/IocChart.tsx` lines 24-25 and 290 | "Top", "Multiple of top", "Suggested" | Pass in as props |
| 22 | `app/algorithms/vigenere/leak/KasiskiTable.tsx` lines 22, 38, 82 | empty copy, caption, "Show all" | Pass in as props |
| 23 | `scripts/smoke-live.mjs` lines 67-76 and 109-111 | Vigenère load checks, CSP meta check on home | Add lab and attacks checks if the smoke script is used for release |
| 24 | `app/routes/home.tsx` line 90-91 | "Open Vigenère" filled button | Keep as the only filled button (UI-SPEC C24) |
| 25 | `app/share/BadLinkBanner.tsx` line 13 comment | example `"/ciphers/aes#s1=v1.…"` | No change |
| 26 | `tests/engine/share/vigenere-share.test.ts` and `tests/engine/aes/share-state.test.ts` | `a: "vig"` and `a: "aes"` payloads, cross-cipher checks | Add a case for each new algorithm value |

---

## Mismatches found

Where RESEARCH or UI-SPEC names something that does not match the code, or where the two documents disagree. Severity is the planner's risk: high means a task fails without a fix.

| ID | Severity | Source says | Code or other source says | Resolution used here |
|----|----------|-------------|---------------------------|----------------------|
| M1 | high | RESEARCH Q4: flip Caesar, affine and substitution (`catalogue.json` lines 9, 18, 27) | Atbash (index 3) is also `available: false`. UI-SPEC needs six open pages | Flip all four monoalphabetic entries |
| M2 | high | RESEARCH Q4 technique ids: `brute-force`, `repeat-distances`, `ngram-hill-climb`, `keyless-recognition`, `square-attack`, `cache-timing`, `full-key-search` | UI-SPEC (approved, later, and the orchestrator's settled item 5): `brute-force-keys`, `kasiski`, `language-score-search`, `recognition`, `square-balanced-sums`, `table-timing`, `full-key-recovery`. Frequency is `frequency-analysis` in both | Use the UI-SPEC ids. Name every id once in one shared list |
| M3 | high | UI-SPEC "Copy link on the new pages": key size, format and step are omitted | `app/share/codec.ts` requires `v`, `a`, `m`, `s` (step, string max 40), `i`, `k`, `f` (picklist). Only `n` and `sec` are optional. Omitting `f` or `s` fails `encodeShare` | Send `f: "text"` and a real step id. The schema stays at version 1 |
| M4 | medium | RESEARCH Q5 recommends the lab hand-off through a new picklist value in the fragment | UI-SPEC decision D (C50) uses router state, with the address `/lab` and no fragment | Follow UI-SPEC. The RESEARCH Q5 design is superseded. Do not add a lab value to `a` |
| M5 | high | RESEARCH and UI-SPEC: "Open in the lab" on classical pages | No code calls `navigate(..., { state })` or reads `location.state` today | New code. Validate the state as untrusted (type and length) |
| M6 | medium | RESEARCH file layout puts lab components under `app/lab/` | `.oxlintrc.json` restricts `**/algorithms/**` imports only inside `app/ui/**` | Either keep lab UI under `app/ui/` or add an override that covers `app/lab/` |
| M7 | medium | RESEARCH: the existing `tests/engine/gen-bigram-table.test.ts` makes sure the generator reproduces the committed output | The test only runs three small fixtures. Nothing compares with `english-bigrams.json` | The new quadgram test adds the comparison itself |
| M8 | high | RESEARCH Q8: move the leak components (a path change only) | `IocChart` and `KasiskiTable` hold Vigenère copy inside the component (lines 24-25, 290; 22, 38, 82). UI-SPEC requires props | Move plus a copy prop refactor, and update the two UI tests |
| M9 | medium | RESEARCH Q1 and UI-SPEC: a ranking helper exists for Caesar | `bestShift` (`app/analysis/columns.ts` line 52) returns only the best shift. No 26-shift ranking exists | Write a ranking helper on top of `chiSquared` |
| M10 | high | RESEARCH and UI-SPEC: the header gets two links, with the phone row not sticky | `app/root.tsx` puts all header content in one `.site-header` with `height: 56px` (`app/ui/base.css` lines 104-117). A second row inside it breaks the 56px rule | Put the phone links row in `<main>` before the Outlet |
| M11 | medium | RESEARCH and UI-SPEC: wrong-cipher banners for the new pages | Only the Vigenère page has a wrong-cipher branch, and it hard-codes AES (`AES_PAGE_NAME`, `AES_ROUTE`, lines 107-109, and line 405). No map from algorithm value to page exists | Add a shared map and use it from every page |
| M12 | medium | RESEARCH and UI-SPEC: `scripts/postbuild.mjs` aliases for new routes | `copyCipherPages` only walks `ciphers/`. `linkPageStyles` links CSS only for algorithm pages | Add explicit lab and attacks alias steps. Check the CSS link after the first build |
| M13 | medium | RESEARCH says the existing postbuild `default-src` value differs from CLAUDE.md (CLAUDE.md says `'self'`) | `scripts/postbuild.mjs` line 61 writes `default-src 'none'`, with explicit `font-src`, `img-src`, `connect-src`, `worker-src`, `style-src-elem` | The postbuild file is what ships. Note the CLAUDE.md wording for the user; do not change the CSP in this phase |
| M14 | low | CLAUDE.md package versions (react-router 8.5.5, @base-ui/react 1.10.0, TypeScript 7.1.2, Vite 8.4.5, oxlint 1.99.0, zustand 5.1.1) | `package.json` installs react-router 8.5.4, @base-ui/react 1.9.0, typescript 7.0.2, vite 8.4.4, oxlint 1.98.0, zustand 5.1.0 | Use the installed versions (RESEARCH and UI-SPEC do). Tell the user the CLAUDE.md table is ahead of the lock file |
| M15 | medium | RESEARCH Q4: the Vigenère and AES pages "not read" for their section lists | Read now. AES `SECTIONS` at lines 107-112, `SECTION_IDS` at 113, `sectionInHash` at 369, `scrollTargetOf` at 184. Same pattern as Vigenère (line 387, lines 100-106) | The AES change matches Vigenère. The ASSUMED pattern is confirmed |
| M16 | low | UI-SPEC: "Icon map holds 21 icons" | `app/ui/Icon.tsx` has 21 `?raw` imports | Matches. Add `lock` as the 22nd |
| M17 | low | UI-SPEC: nine Base UI modules, 39 import statements | Grep finds 39 imports across nine modules (Collapsible 6, csp-provider 1, dialog 2, number-field 3, select 3, slider 2, toggle 11, toggle-group 10, tooltip 1) | Matches |
| M18 | low | UI-SPEC: "42 pages in 10 families. 6 open" | `catalogue.json` has 42 entries, two open today | Matches once M1 is done. Family count was not re-counted here (confirm in the test) |
| M19 | medium | RESEARCH and the user memory note: CI browser differs from local chromium | `.github/workflows/pages.yml` installs Chromium with `npx playwright install --with-deps chromium` | Run e2e with the Playwright headless shell before a PR (as the research says). CI already does this step |
| M20 | low | UI-SPEC "Attack worker preload (D-22 carried)" test | Preload is used only by `AesAttacks.tsx` (lines 337-345). No test name is recorded | The new pages call `preload` in an effect (copy from AES). Add a browser test |
| M21 | low | RESEARCH Q4 says `scripts/gen-bigram-table.mjs` writes its source block from the script | The script hard-codes `retrieved: "2026-12-23"` | Keep the existing file. The new generators take the date from a source record |
| M22 | medium | UI-SPEC: the Vigenère input panel row 3 gains "Open in the lab" | `InputPanel` (`app/ui/input/InputPanel.tsx`) has no action-row slot. The Vigenère page renders `InputPanel` at line 905 and `CopyLink` as a separate element at line 933 | Add an action slot to `InputPanel`, or pass the button as a child, and check the rendered DOM order |
| M23 | low | RESEARCH Q4 claims `tests/ui/attack-map.test.tsx` covers the rows | It covers the Vigenère ids (lines 17-24) and one `AttackMap` render | Keep, and add technique and anchor checks |
| M24 | low | RESEARCH Q1 says the search is `app/workers/` attacks as generators | Confirmed: `app/attacks/types.ts` defines `AttackRun` and `AttackProgress`, and `app/workers/harness.ts` runs them | Matches |

---

## No Analog Found

Files with no close match in the codebase. The planner should use RESEARCH and UI-SPEC for these.

| File | Role | Data flow | Reason | Guidance |
|------|------|-----------|--------|----------|
| `app/analysis/data/english-quadgrams.q8` | data (binary) | file-I/O | No binary asset is loaded anywhere; no `public/` directory exists | Vite `?url` import or `new URL(..., import.meta.url)` in the worker, with a length and first-byte check (RESEARCH Security) |
| `app/algorithms/substitution/ui/HandBoard.tsx` | component | request-response | No form table with per-row inputs and locks | Build from `AttackMap` stacked rows and Base UI `Toggle` (lock). 52 tab stops (C39, C64) |
| `app/algorithms/caesar/ui/ShiftWheel.tsx` | component | event-driven | No SVG ring or rotation | Base UI `Slider` for control, SVG drawing with `aria-hidden` (UI-SPEC Caesar) |
| `app/ui/analysis/MappingPicture.tsx` | component | transform | No two-row alphabet picture | SVG, 26 cells at 20px, 26 lines, vertical on phone (UI-SPEC) |
| `app/algorithms/affine/ui/TwoPairSolve.tsx` | component | request-response | No two-pair solver exists | Engine `solveTwoPairs` (RESEARCH Pattern 2) |
| `app/algorithms/substitution/attacks/search.ts` (hill climb with locks, restarts, replay log) | service | streaming | No hill climb in the repository; `bruteForce.ts` is the generator shape only | RESEARCH Pattern 4 and Q3, with yields every 500 evaluations |
| Open in the lab hand-off (router state) | service | event-driven | No `navigate(..., { state })` and no `location.state` read | UI-SPEC lab hand-off, validate as untrusted (M5) |
| `app/attacks/techniques.ts` (grouping) | utility | transform | No grouping of attack rows exists | Pure function over manifests, one name per technique id (C21) |
| `app/ui/analysis/Heatmap26.tsx` drawing | component | event-driven | No SVG heatmap | Roving grid exists; drawing is new (RESEARCH Q4 recommends SVG) |
| `app/ui/analysis/ScoreCurve.tsx` restart markers | component | streaming | No score curve | `IocChart` gives the d3 scale pattern only |
| `app/analysis/entropy.ts` and displacement coincidence | utility | transform | No entropy or autocorrelation (research Q7 confirms) | Write new; reference values from the committed file (UI-SPEC open item 2) |
| Trigram and quadgram counts of the user's text | utility | transform | No text digram or trigram counter exists. `bigram.ts` only holds the reference table | Write `digramCounts` and `trigramCounts` in `app/analysis/ngram.ts` (RESEARCH code example) |

---

## Metadata

**Analog search scope:** `app/algorithms/` (vigenere, aes, registry, types), `app/analysis/`, `app/attacks/`, `app/engine/`, `app/share/`, `app/workers/`, `app/ui/` (attacks, input, algorithm, views, analysis, root-level components), `app/routes/`, `app/catalogue/`, `scripts/`, `tests/` (engine, ui, trials), `e2e/`, plus the configuration files (`vitest.config.ts`, `playwright.config.ts`, `react-router.config.ts`, `vite.config.ts`, `tsconfig.engine.json`, `tsconfig.json`, `.oxlintrc.json`, `package.json`, `.github/workflows/pages.yml`).

**Files read in full or in part:** about 60 source and config files. The large files (`app/algorithms/vigenere/page.tsx`, 1175 lines; `app/algorithms/aes/page.tsx`, 827 lines) were read by targeted ranges and grep, not in full.

**Not read in depth (flagged):** `app/ui/input/InputPanel.tsx` body, `app/ui/attacks/AttackRunner.tsx` body, `app/ui/HydrationGate.tsx`, `app/algorithms/aes/attacks/square.ts`, `app/workers/harness.ts`, `app/workers/protocol.ts`, `app/algorithms/vigenere/ui/ReliabilityHint.tsx` body, `tests/engine/vigenere.property.test.ts` body. Confirm each before the planner depends on it.

**Pattern extraction date:** 2026-12-24
